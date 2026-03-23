import { useState, useEffect } from 'react';

export type VRTrigger = 'TRIGGER_NONE' | 'TRIGGER_WATER' | 'TRIGGER_HEIGHTS' | 'TRIGGER_CLOSED_SPACES' | 'TRIGGER_DARKNESS' | 'TRIGGER_FOREST';

export interface TelemetryData {
    heartRate: number;
    trigger: VRTrigger;
    anomalyDetected: boolean;
    ragExplanation: string | null;
    ragContext?: string | null;
    ragCitationUrl?: string | null;
    phase: 'WAITING_FOR_PORTAL' | 'RECORDING' | 'SELECTION' | 'SIMULATION';
    countdown: number;
    patientName: string;
    patientAge: string;
    sessionPurpose: string;
    sessionRemarks: string;
    aborted: boolean;
}

export function useMockTelemetry(activeTriggers: string[] = []) {
    const [telemetry, setTelemetry] = useState<TelemetryData>({
        heartRate: 0,
        trigger: 'TRIGGER_NONE',
        anomalyDetected: false,
        ragExplanation: null,
        ragContext: null,
        ragCitationUrl: null,
        phase: 'WAITING_FOR_PORTAL',
        countdown: 120,
        patientName: '',
        patientAge: '',
        sessionPurpose: '',
        sessionRemarks: '',
        aborted: false,
    });

    const [history, setHistory] = useState<{ time: number; heartRate: number }[]>([]);

    useEffect(() => {
        let time = 0;

        const fetchData = async () => {
            try {
                const response = await fetch('http://127.0.0.1:8000/telemetry');
                if (response.ok) {
                    const data = await response.json();

                    setTelemetry(data);

                    time += 1;
                    setHistory((h) => {
                        const newHistory = [...h, { time, heartRate: data.heartRate }];
                        if (newHistory.length > 180) newHistory.shift();
                        return newHistory;
                    });
                }
            } catch (error) {
                console.error("TELEMETRY FETCH ERROR:", {
                    message: error instanceof Error ? error.message : "Network error",
                    endpoint: 'http://127.0.0.1:8000/telemetry',
                    timestamp: new Date().toISOString()
                });
            }
        };

        const interval = setInterval(fetchData, 1000);
        return () => clearInterval(interval);
    }, []);

    return { telemetry, history };
}
