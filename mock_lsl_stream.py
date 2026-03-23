import time
import random
from pylsl import StreamInfo, StreamOutlet

def main():
    # 1. Float Outlet (Heart Rate) - 1 channel, 1 Hz
    hr_info = StreamInfo('BioHeartRate', 'HeartRate', 1, 1, 'float32', 'myuidw43536')
    hr_outlet = StreamOutlet(hr_info)

    # 2. String Outlet (Markers/Triggers) - 1 channel, irregular rate
    marker_info = StreamInfo('VRTriggers', 'Markers', 1, 0, 'string', 'myuidw87345')
    marker_outlet = StreamOutlet(marker_info)

    print("Starting mock streams...")
    # These triggers must match the frontend exactly
    triggers = ['TRIGGER_HEIGHTS', 'TRIGGER_CLOSED_SPACES', 'TRIGGER_WATER', 'TRIGGER_DARKNESS', 'TRIGGER_FOREST']
    
    start_time = time.time()

    print("\n" + "="*50)
    print("MOCK LSL STREAM ACTIVE")
    print("="*50)
    print("Controls:")
    for i, t in enumerate(triggers):
        print(f"  [{i+1}] Send {t}")
    print("  [Q] Quit\n")

    def input_listener():
        while True:
            try:
                cmd = input("Marker Control > ").strip().upper()
                if cmd == 'Q':
                    break
                idx = int(cmd) - 1
                if 0 <= idx < len(triggers):
                    t = triggers[idx]
                    marker_outlet.push_sample([t])
                    print(f"\n[MANUAL] >>> Sent Trigger: {t}")
                    # Simulate heart rate spike
                    for _ in range(5):
                        spike_hr = random.uniform(135, 155)
                        hr_outlet.push_sample([spike_hr])
                        print(f"  [SPIKE] Sent HR: {spike_hr:.1f}")
                        time.sleep(1)
                else:
                    print("Invalid trigger index.")
            except (ValueError, EOFError):
                pass

    import threading
    threading.Thread(target=input_listener, daemon=True).start()

    try:
        while True:
            elapsed = time.time() - start_time
            
            # Resting HR for first 120s calibration
            if elapsed < 120:
                hr = random.uniform(60, 75)
                status = f"CALIBRATING ({int(elapsed)}/120s)"
            else:
                hr = random.uniform(65, 80)
                status = "SYSTEM ACTIVE"
                
            hr_outlet.push_sample([hr])
            # Avoid \r for better compatibility in all terminal views
            print(f"[{status}] Heart Rate: {hr:.1f} BPM")
            
            time.sleep(1)
    except KeyboardInterrupt:
        print("\nStopping mock stream...")

if __name__ == '__main__':
    main()
