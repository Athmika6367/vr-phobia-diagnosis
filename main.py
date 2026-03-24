import time
import threading
import json
import logging
import random
from typing import Optional
from dataclasses import dataclass, asdict

# ── FastAPI (always imported – these MUST work) ──────────────────────────────
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn

# ── Optional heavy imports – failures are non-fatal ─────────────────────────
try:
    from pylsl import resolve_byprop, StreamInlet
    _LSL_AVAILABLE = True
except Exception as e:
    print(f"[WARN] pylsl not available ({e}). Internal simulation will be used.")
    _LSL_AVAILABLE = False

try:
    from ml_engine import MLEngine
    _ML_AVAILABLE = True
except Exception as e:
    print(f"[WARN] MLEngine not available ({e}). Anomaly detection disabled.")
    _ML_AVAILABLE = False

try:
    from rag_engine import RAGEngine
    _RAG_AVAILABLE = True
except Exception as e:
    print(f"[WARN] RAGEngine not available ({e}). AI explanations disabled.")
    _RAG_AVAILABLE = False

# ─────────────────────────────────────────────────────────────────────────────

@dataclass
class TelemetryState:
    heartRate: int = 0
    trigger: str = "TRIGGER_NONE"
    anomalyDetected: bool = False
    ragExplanation: Optional[str] = None
    ragContext: Optional[str] = None
    ragCitationUrl: Optional[str] = None
    phase: str = "WAITING_FOR_PORTAL"
    countdown: int = 120
    # Patient session info (set via /patient-intake)
    patientName: str = ""
    patientAge: str = ""
    sessionPurpose: str = ""
    sessionRemarks: str = ""
    # Abort state
    aborted: bool = False


class BiofeedbackSystem:
    def __init__(self):
        # ML Engine (optional)
        if _ML_AVAILABLE:
            try:
                self.ml = MLEngine()
            except Exception as e:
                print(f"[WARN] MLEngine init failed: {e}")
                self.ml = None
        else:
            self.ml = None

        # RAG Engine (optional)
        if _RAG_AVAILABLE:
            try:
                self.rag = RAGEngine()
            except Exception as e:
                print(f"[WARN] RAGEngine init failed: {e}")
                self.rag = None
        else:
            self.rag = None

        self.hr_inlet = None
        self.marker_inlet = None

        self.current_trigger = "TRIGGER_NONE"
        self.calibration_data = []
        self.telemetry = TelemetryState()
        self.stop_event = threading.Event()

        # Internal simulation state
        self.is_simulating = True   # default to sim until LSL found
        self.sim_hr = 0.0
        self.spike_active = False

    def connect_lsl(self):
        """Try to connect to LSL. Silently enable simulation if not found."""
        if not _LSL_AVAILABLE:
            self.is_simulating = True
            return

        try:
            streams = resolve_byprop('type', 'HeartRate', timeout=0.5)
            if streams:
                self.hr_inlet = StreamInlet(streams[0])
                self.is_simulating = False
                print("[LSL] Connected to HeartRate stream.")
            else:
                self.is_simulating = True
                print("[SIM] No HeartRate LSL found – using internal simulation.")
        except Exception as e:
            self.is_simulating = True
            print(f"[SIM] LSL probe failed ({e}) – using internal simulation.")

        try:
            streams = resolve_byprop('type', 'Markers', timeout=0.5)
            if streams:
                self.marker_inlet = StreamInlet(streams[0])
                print("[LSL] Connected to Markers stream.")
                threading.Thread(target=self.marker_listener, daemon=True).start()
        except Exception:
            pass

    def run_engine(self):
        print("\n" + "="*50)
        print(" NPDS UNIFIED BACKEND ACTIVE")
        print(" API SERVER  +  SIMULATION ENGINE")
        print("="*50 + "\n")
        print("[STATUS] Waiting for Doctor Portal connection...")

        while not self.stop_event.is_set():
            try:
                # ── Phase: WAITING_FOR_PORTAL ──────────────────────────────
                if self.telemetry.phase == "WAITING_FOR_PORTAL":
                    self.telemetry.heartRate = 0
                    time.sleep(0.5)
                    continue

                # ── Decide heart-rate value this tick ─────────────────────
                hr = 0
                if self.hr_inlet and not self.is_simulating:
                    try:
                        sample, _ = self.hr_inlet.pull_sample(timeout=0.1)
                        if sample:
                            hr = int(sample[0])
                    except Exception as e:
                        print(f"[WARN] LSL stream error: {e}. Falling back to simulation to prevent freezing.")
                        self.is_simulating = True
                        self.hr_inlet = None
                else:
                    # Internal simulation
                    if self.telemetry.phase == "RECORDING":
                        self.sim_hr = random.uniform(65, 75)
                    elif self.telemetry.phase == "SIMULATION":
                        if self.spike_active:
                            self.sim_hr = random.uniform(140, 160)
                        else:
                            self.sim_hr = random.uniform(70, 85)
                    else:
                        self.sim_hr = 0
                    hr = int(self.sim_hr)
                    time.sleep(1)

                # ── Phase: RECORDING (calibration) ────────────────────────
                if self.telemetry.phase == "RECORDING":
                    if hr > 0:
                        self.calibration_data.append(hr)
                        self.telemetry.heartRate = hr
                        self.telemetry.countdown = max(0, 120 - len(self.calibration_data))
                        if len(self.calibration_data) % 10 == 0:
                            print(f"[CALIB] {len(self.calibration_data)}/120 | HR: {hr}")

                        if len(self.calibration_data) >= 120:
                            print("\n[ML] Establishing baseline...")
                            if self.ml:
                                try:
                                    self.ml.calibrate(self.calibration_data)
                                except Exception as e:
                                    print(f"[WARN] ML calibration failed: {e}")
                            self.telemetry.phase = "SELECTION"
                            self.telemetry.heartRate = 0
                            print("[ML] Baseline done. Waiting for phobia selection.")
                    continue

                # ── Phase: SELECTION (standby) ────────────────────────────
                if self.telemetry.phase == "SELECTION":
                    self.telemetry.heartRate = 0
                    time.sleep(0.5)
                    continue

                # ── Phase: SIMULATION (exposure) ──────────────────────────
                if self.telemetry.phase == "SIMULATION":
                    if hr == 0:
                        continue
                    self.telemetry.heartRate = hr

                    anomaly_json = None

                    # Try ML anomaly detection first
                    if self.ml and getattr(self.ml, 'is_calibrated', False):
                        try:
                            anomaly_json = self.ml.detect_anomaly(hr, self.current_trigger)
                        except Exception:
                            pass

                    # Threshold-based fallback: treat HR > 120 as anomaly regardless
                    if hr > 120 and not self.telemetry.anomalyDetected:
                        import json as _json
                        anomaly_json = _json.dumps({
                            "trigger_name": self.current_trigger,
                            "peak_HR": hr,
                            "anomaly_score": -0.5,
                        })

                    if anomaly_json:
                        payload = json.loads(anomaly_json)
                        self.telemetry.anomalyDetected = True
                        print(f"\n[!] ANOMALY: {payload['trigger_name']} | HR: {hr}")
                        if self.rag:
                            try:
                                explanation, citation_url, source = self.rag.generate_explanation(anomaly_json)
                                self.telemetry.ragExplanation = explanation
                                self.telemetry.ragContext = source
                                self.telemetry.ragCitationUrl = citation_url
                            except Exception as e:
                                print(f"[WARN] RAG failed: {e}")
                        # Auto-clear anomaly blink after 10 seconds (keep explanation visible)
                        def _clear_blink():
                            time.sleep(10)
                            self.telemetry.anomalyDetected = False
                            print("[INFO] Anomaly blink cleared. AI explanation remains for doctor review.")
                        threading.Thread(target=_clear_blink, daemon=True).start()
                        self.spike_active = False

                    elif not self.telemetry.anomalyDetected and hr < 100:
                        # HR returned to normal, allow future anomaly detection
                        pass

            except Exception as e:
                print(f"[ERROR] Engine: {e}")
                time.sleep(1)

    def marker_listener(self):
        while not self.stop_event.is_set():
            if self.marker_inlet:
                try:
                    sample, _ = self.marker_inlet.pull_sample(timeout=1.0)
                    if sample:
                        self.apply_trigger(sample[0])
                except Exception as e:
                    print(f"[WARN] Marker LSL Error: {e}.")
                    self.marker_inlet = None
            time.sleep(0.5)

    def apply_trigger(self, trigger_name: str):
        self.current_trigger = trigger_name
        self.telemetry.trigger = trigger_name
        self.telemetry.phase = "SIMULATION"
        self.telemetry.aborted = False  # Reset abort on new simulation
        self.spike_active = True
        print(f"[TRIGGER] {trigger_name} -> SIMULATION started, HR spike active.")


# ── FastAPI app ───────────────────────────────────────────────────────────────

system = BiofeedbackSystem()
app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
    allow_credentials=False,
)


@app.get("/")
@app.get("/health")
async def health():
    return {
        "status": "online",
        "engine_phase": system.telemetry.phase,
        "heart_rate": system.telemetry.heartRate,
        "lsl_connected": system.hr_inlet is not None,
        "is_simulating": system.is_simulating,
    }


@app.get("/telemetry")
async def get_telemetry():
    return asdict(system.telemetry)


@app.post("/start-calibration")
async def start_calibration():
    # Trigger calibration explicitly over API
    if system.telemetry.phase == "WAITING_FOR_PORTAL":
        print("[API] Manual /start-calibration trigger detected – starting calibration.")
        system.telemetry.phase = "RECORDING"
    return {"status": "ok", "phase": system.telemetry.phase}


@app.post("/trigger")
async def set_trigger(trigger: dict):
    name = trigger.get("name", "TRIGGER_NONE")
    system.apply_trigger(name)
    return {"status": "ok", "trigger": name}


@app.post("/patient-intake")
async def set_patient_intake(data: dict):
    """Store patient session details submitted from the intake form."""
    system.telemetry.patientName = data.get("name", "")
    system.telemetry.patientAge = str(data.get("age", ""))
    system.telemetry.sessionPurpose = data.get("purpose", "")
    system.telemetry.sessionRemarks = data.get("remarks", "")
    system.telemetry.aborted = False
    print(f"[INTAKE] Session registered: {data.get('name', 'Unknown')} | ID: {data.get('patientId', '—')}")
    return {"status": "ok"}


@app.post("/abort")
async def abort_simulation():
    """Emergency stop: immediately halts the simulation and logs a voluntary termination."""
    system.telemetry.phase = "SELECTION"
    system.telemetry.trigger = "TRIGGER_NONE"
    system.telemetry.anomalyDetected = False
    system.telemetry.aborted = True
    system.spike_active = False
    system.current_trigger = "TRIGGER_NONE"
    print("[ABORT] ⚠ Emergency stop triggered — voluntary termination logged.")
    return {"status": "aborted"}


# ── Entry point ───────────────────────────────────────────────────────────────

def start_api():
    """Run uvicorn in blocking mode (called from a daemon thread)."""
    try:
        print("[API] Server starting on http://0.0.0.0:8000 ...")
        uvicorn.run(app, host="0.0.0.0", port=8000, log_level="warning")
    except Exception as e:
        print(f"[CRITICAL] API failed to start: {e}")
        print("[TIP] Is another process already using port 8000?")


if __name__ == "__main__":
    # 1. Probe LSL (non-blocking)
    system.connect_lsl()

    # 2. Run the engine in a background thread
    engine_thread = threading.Thread(target=system.run_engine, daemon=True)
    engine_thread.start()

    # 3. Start API in main thread (blocking – keeps the process alive and handles signals correctly)
    start_api()
