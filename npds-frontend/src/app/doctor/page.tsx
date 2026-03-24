'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useMockTelemetry } from '@/hooks/useMockTelemetry';
import {
    Activity, Heart, Info, CheckCircle, Stethoscope,
    Clock, ShieldCheck, Zap, TreePine, Droplets, Mountain, EyeOff, Boxes,
    ExternalLink, BookOpen, Microscope, Brain, ClipboardList
} from 'lucide-react';

const API = 'http://127.0.0.1:8000';

// ── Structured AI Report Renderer ────────────────────────────────────────────
function parseReport(text: string) {
    const sections: Record<string, string> = {};
    const lines = text.split('\n');
    let currentKey = '';
    let buffer: string[] = [];

    const flush = () => {
        if (currentKey) sections[currentKey] = buffer.join('\n').trim();
        buffer = [];
    };

    for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.startsWith('TRIGGER:')) {
            flush(); currentKey = 'trigger'; buffer = [trimmed.replace('TRIGGER:', '').trim()];
        } else if (trimmed.startsWith('PEAK HR:')) {
            flush(); currentKey = 'peakHr'; buffer = [trimmed.replace('PEAK HR:', '').trim()];
        } else if (trimmed.startsWith('SEVERITY:')) {
            flush(); currentKey = 'severity'; buffer = [trimmed.replace('SEVERITY:', '').trim()];
        } else if (trimmed === 'PHYSIOLOGICAL ASSESSMENT:') {
            flush(); currentKey = 'physAssessment'; buffer = [];
        } else if (trimmed === 'RESEARCH ALIGNMENT:') {
            flush(); currentKey = 'researchAlignment'; buffer = [];
        } else if (trimmed === 'DIAGNOSTIC OBSERVATION:') {
            flush(); currentKey = 'diagnosticObs'; buffer = [];
        } else if (currentKey) {
            buffer.push(line);
        }
    }
    flush();
    return sections;
}

function SeverityBadge({ severity }: { severity: string }) {
    const s = severity.toLowerCase();
    const cfg = s.includes('high')
        ? 'bg-red-900/50 text-red-300 border-red-700'
        : s.includes('moderate')
            ? 'bg-orange-900/50 text-orange-300 border-orange-700'
            : 'bg-yellow-900/50 text-yellow-300 border-yellow-700';
    return (
        <span className={`px-2.5 py-0.5 rounded-full border text-xs font-bold uppercase tracking-wider ${cfg}`}>
            {severity || '—'}
        </span>
    );
}

function ClinicalReport({ text, citationUrl, citationSource }: { text: string; citationUrl?: string | null; citationSource?: string | null }) {
    const s = parseReport(text);
    const hasStructure = s.trigger || s.peakHr || s.physAssessment;

    if (!hasStructure) {
        // Fallback: show raw text if parsing fails
        return <p className="text-red-200/80 leading-relaxed text-sm whitespace-pre-wrap">{text}</p>;
    }

    return (
        <div className="space-y-5">
            {/* Summary row */}
            <div className="grid grid-cols-3 gap-3">
                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3">
                    <div className="text-[10px] uppercase tracking-widest text-slate-500 mb-1">Trigger</div>
                    <div className="text-slate-200 text-sm font-semibold leading-snug">{s.trigger || '—'}</div>
                </div>
                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3">
                    <div className="text-[10px] uppercase tracking-widest text-slate-500 mb-1">Peak HR</div>
                    <div className="text-red-400 text-sm font-bold font-mono">{s.peakHr || '—'}</div>
                </div>
                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3">
                    <div className="text-[10px] uppercase tracking-widest text-slate-500 mb-1.5">Severity</div>
                    <SeverityBadge severity={s.severity || ''} />
                </div>
            </div>

            {/* Physiological Assessment */}
            {s.physAssessment && (
                <div className="bg-slate-900/40 border border-slate-800/60 rounded-xl p-4">
                    <h4 className="text-[10px] uppercase tracking-widest text-slate-500 mb-2 flex items-center">
                        <Microscope className="w-3 h-3 mr-1.5" /> Physiological Assessment
                    </h4>
                    <p className="text-slate-300 text-sm leading-relaxed">{s.physAssessment}</p>
                </div>
            )}

            {/* Research Alignment */}
            {s.researchAlignment && (
                <div className="bg-slate-900/40 border border-slate-800/60 rounded-xl p-4">
                    <h4 className="text-[10px] uppercase tracking-widest text-slate-500 mb-2 flex items-center">
                        <BookOpen className="w-3 h-3 mr-1.5" /> Research Alignment
                    </h4>
                    <p className="text-slate-300 text-sm leading-relaxed">{s.researchAlignment}</p>
                </div>
            )}

            {/* Diagnostic Observation */}
            {s.diagnosticObs && (
                <div className="bg-red-950/20 border border-red-900/40 rounded-xl p-4">
                    <h4 className="text-[10px] uppercase tracking-widest text-red-400/70 mb-2 flex items-center">
                        <Brain className="w-3 h-3 mr-1.5" /> Diagnostic Observation
                    </h4>
                    <p className="text-red-200/90 text-sm leading-relaxed font-medium">{s.diagnosticObs}</p>
                </div>
            )}

            {/* Citation */}
            {citationUrl && (
                <div className="flex items-center justify-between pt-2 border-t border-slate-800/60">
                    <div className="flex flex-col">
                        <span className="text-[10px] uppercase tracking-widest text-slate-600 mb-0.5">Research Reference</span>
                        {citationSource && (
                            <span className="text-slate-500 text-xs italic">{citationSource}</span>
                        )}
                    </div>
                    <a
                        href={citationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-slate-600 rounded-lg text-xs text-slate-300 hover:text-slate-100 transition-all"
                    >
                        <ExternalLink className="w-3 h-3" />
                        <span>View on PubMed</span>
                    </a>
                </div>
            )}
        </div>
    );
}

export default function DoctorPortal() {
    const router = useRouter();

    // Auth guard + load intake data + pre-populate triggers in one pass
    const [intake, setIntake] = useState<{ name: string; age: string; patientId: string; purpose: string; triggers: string[] } | null>(null);
    const [activeTriggers, setActiveTriggers] = useState<string[]>([]);
    useEffect(() => {
        const auth = sessionStorage.getItem('npds_doctor_auth');
        if (!auth) { router.replace('/doctor/login'); return; }
        const raw = sessionStorage.getItem('npds_patient_intake');
        if (!raw) { router.replace('/doctor/intake'); return; }
        const parsed = JSON.parse(raw);
        setIntake(parsed);
        if (parsed?.triggers?.length) setActiveTriggers(parsed.triggers);
    }, [router]);

    const { telemetry } = useMockTelemetry(activeTriggers);
    const patientId = intake?.patientId ?? '—';
    const [actionDecision, setActionDecision] = useState<'approve' | 'therapy' | null>(null);
    const [abortConfirmed, setAbortConfirmed] = useState(false);

    // 10-second blink auto-clear: track when anomaly started
    const blinkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [blinkActive, setBlinkActive] = useState(false);

    // Submit Final Call Notification
    const [showSubmitNotification, setShowSubmitNotification] = useState(false);
    const handleSubmitFinalCall = () => {
        setShowSubmitNotification(true);
        setTimeout(() => setShowSubmitNotification(false), 5000);
    };

    useEffect(() => {
        if (telemetry.anomalyDetected && !blinkActive) {
            setBlinkActive(true);
            blinkTimerRef.current = setTimeout(() => setBlinkActive(false), 10000);
        }
        if (!telemetry.anomalyDetected) {
            setBlinkActive(false);
            if (blinkTimerRef.current) clearTimeout(blinkTimerRef.current);
        }
        return () => { if (blinkTimerRef.current) clearTimeout(blinkTimerRef.current); };
    }, [telemetry.anomalyDetected]);

    // Sync aborted state from backend
    useEffect(() => {
        if (telemetry.aborted) setAbortConfirmed(true);
    }, [telemetry.aborted]);

    const handleAbort = async () => {
        try {
            await fetch(`${API}/abort`, { method: 'POST' });
        } catch {
            // Still update locally even if backend unreachable
        }
        setAbortConfirmed(true);
    };

    // Derived state from backend
    const phase = telemetry.phase || 'WAITING_FOR_PORTAL';
    const countdown = telemetry.countdown ?? 120;
    const isAnomalous = telemetry.anomalyDetected || telemetry.heartRate > 120;
    const isHighRisk = isAnomalous && phase === 'SIMULATION';

    // Phase label for the Physiological Status card
    const phaseLabel: Record<string, string> = {
        WAITING_FOR_PORTAL: 'Connecting...',
        RECORDING: 'Calibration',
        SELECTION: 'Standby',
        SIMULATION: 'Exposure',
    };

    const phobiaOptions = useMemo(() => [
        { id: 'TRIGGER_HEIGHTS', label: 'Heights', icon: <Mountain className="w-5 h-5" />, emoji: '🏔️' },
        { id: 'TRIGGER_CLOSED_SPACES', label: 'Closed Spaces', icon: <Boxes className="w-5 h-5" />, emoji: '📦' },
        { id: 'TRIGGER_WATER', label: 'Water', icon: <Droplets className="w-5 h-5" />, emoji: '🌊' },
        { id: 'TRIGGER_DARKNESS', label: 'Darkness', icon: <EyeOff className="w-5 h-5" />, emoji: '🌑' },
        { id: 'TRIGGER_FOREST', label: 'Forest', icon: <TreePine className="w-5 h-5" />, emoji: '🌲' },
    ], []);

    const toggleTrigger = useCallback((trigger: string) => {
        setActiveTriggers(prev =>
            prev.includes(trigger) ? prev.filter(t => t !== trigger) : [...prev, trigger]
        );
    }, []);

    const isAllSelected = activeTriggers.length === phobiaOptions.length;
    const toggleAll = useCallback(() => {
        setActiveTriggers(prev => prev.length === phobiaOptions.length ? [] : phobiaOptions.map(p => p.id));
    }, [phobiaOptions]);

    const handleSubmitPhobias = useCallback(async () => {
        if (activeTriggers.length === 0) return;
        try {
            const triggerName = activeTriggers[0];
            await fetch(`${API}/trigger`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: triggerName }),
            });
        } catch (error) {
            console.error('Failed to submit trigger:', error);
        }
    }, [activeTriggers]);

    if (!intake) return null;

    const containerClasses = [
        'min-h-screen bg-slate-950 text-slate-200 font-sans pb-24 transition-all duration-300',
        blinkActive ? 'ring-4 ring-red-500/60 animate-pulse' : '',
    ].join(' ');

    return (
        <div className={containerClasses}>
            {/* Header */}
            <header className="px-8 py-4 border-b border-slate-800 bg-slate-900/60 backdrop-blur-md flex justify-between items-center sticky top-0 z-10">
                <div className="flex items-center space-x-4">
                    <Activity className="w-7 h-7 text-emerald-400" />
                    <div>
                        <h1 className="text-lg font-bold tracking-wide text-slate-100 leading-tight">
                            NPDS Dashboard
                        </h1>
                        {intake && (
                            <p className="text-slate-500 text-xs font-mono">
                                Patient: <span className="text-slate-300">{intake.name}</span>
                                <span className="mx-2 text-slate-700">·</span>
                                Age {intake.age}
                                <span className="mx-2 text-slate-700">·</span>
                                <span className="text-emerald-400">{patientId}</span>
                            </p>
                        )}
                    </div>
                </div>
                <div className="flex items-center space-x-4">
                    {(phase === 'SIMULATION' || abortConfirmed) && (
                        <motion.button
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            onClick={handleAbort}
                            disabled={abortConfirmed}
                            className={`flex items-center space-x-2 px-5 py-2.5 rounded-xl font-bold text-sm transition-all border-2 ${abortConfirmed
                                    ? 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed'
                                    : 'bg-red-600 hover:bg-red-500 border-red-500 text-white shadow-lg shadow-red-500/30 active:scale-95 animate-pulse hover:animate-none'
                                }`}
                        >
                            <span className="text-base">⛔</span>
                            <span>{abortConfirmed ? 'SIMULATION ABORTED' : 'PANIC ABORT'}</span>
                        </motion.button>
                    )}
                    <div className="flex items-center space-x-2">
                        <span className="text-slate-500 font-mono text-xs">Session: ACTIVE</span>
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.7)] animate-pulse" />
                    </div>
                </div>
            </header>

            <main className="p-8 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">

                {/* ── Left Column: Vitals ── */}
                <div className="lg:col-span-1 space-y-8">

                    {/* Live Vitals Card */}
                    <div className={`bg-slate-900 border rounded-2xl p-6 shadow-xl relative overflow-hidden group transition-all duration-500 ${isHighRisk ? 'border-red-800 shadow-red-900/20' : 'border-slate-800'}`}>
                        <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-slate-400 uppercase text-xs font-semibold tracking-widest">Live Patient Vitals</h2>
                            {phase === 'RECORDING' && (
                                <div className="flex items-center space-x-2 bg-indigo-500/10 border border-indigo-500/30 px-3 py-1 rounded-full">
                                    <Clock className="w-3 h-3 text-indigo-400 animate-pulse" />
                                    <span className="text-indigo-400 font-mono text-[10px] font-bold">CALIBRATING: {countdown}s</span>
                                </div>
                            )}
                            {phase === 'SIMULATION' && (
                                <div className="flex items-center space-x-2 bg-red-500/10 border border-red-500/30 px-3 py-1 rounded-full">
                                    <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                                    <span className="text-red-400 font-mono text-[10px] font-bold">EXPOSURE LIVE</span>
                                </div>
                            )}
                        </div>

                        <div className="flex flex-col items-center justify-center py-8">
                            <motion.div
                                animate={{ scale: (phase === 'RECORDING' || phase === 'SIMULATION') && telemetry.heartRate > 0 ? [1, 1.12, 1] : [1] }}
                                transition={{
                                    duration: telemetry.heartRate > 0 ? 60 / telemetry.heartRate : 1,
                                    repeat: Infinity,
                                    ease: 'easeInOut',
                                }}
                                className="relative"
                            >
                                <div className={`absolute inset-0 blur-2xl rounded-full transition-all duration-500 ${telemetry.heartRate > 120 ? 'bg-red-500/40 animate-pulse'
                                    : telemetry.heartRate > 0 ? 'bg-emerald-500/20'
                                        : 'bg-slate-500/10'
                                    }`} />
                                <Heart
                                    className={`w-24 h-24 relative z-10 drop-shadow-2xl transition-colors duration-500 ${telemetry.heartRate > 120 ? 'text-red-500'
                                        : telemetry.heartRate > 0 ? 'text-emerald-500'
                                            : 'text-slate-700'
                                        }`}
                                    fill="currentColor"
                                />
                            </motion.div>

                            <div className="mt-8 text-center">
                                <div className={`text-6xl font-black tabular-nums tracking-tighter transition-all duration-500 ${telemetry.heartRate > 120
                                    ? 'text-red-400 drop-shadow-[0_0_20px_rgba(248,113,113,0.6)]'
                                    : telemetry.heartRate > 0
                                        ? 'text-emerald-400 drop-shadow-[0_0_15px_rgba(52,211,153,0.4)]'
                                        : 'text-slate-800'
                                    }`}>
                                    {telemetry.heartRate > 0 ? telemetry.heartRate : '--'}
                                </div>
                                <div className="text-slate-500 font-mono text-sm mt-1">
                                    {telemetry.heartRate > 0 ? 'BPM' : 'STANDBY'}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Physiological Status — fully dynamic */}
                    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
                        <h2 className="text-slate-400 uppercase text-xs font-semibold tracking-widest mb-4">Physiological Status</h2>
                        <div className="space-y-4">
                            <div className="flex justify-between items-center py-2 border-b border-slate-800/50">
                                <span className="text-slate-400">Baseline Target</span>
                                <span className="text-slate-200 font-mono">60–80 BPM</span>
                            </div>
                            <div className="flex justify-between items-center py-2 border-b border-slate-800/50">
                                <span className="text-slate-400">Current Phase</span>
                                <span className={`font-mono font-semibold ${phase === 'SIMULATION' ? 'text-red-400'
                                    : phase === 'RECORDING' ? 'text-indigo-400'
                                        : phase === 'SELECTION' ? 'text-emerald-400'
                                            : 'text-slate-500'
                                    }`}>
                                    {phaseLabel[phase] ?? phase}
                                </span>
                            </div>
                            <div className="flex justify-between items-center py-2">
                                <span className="text-slate-400">Stress Risk</span>
                                <span className={`font-mono font-bold ${isHighRisk ? 'text-red-400' : 'text-emerald-400'}`}>
                                    {isHighRisk ? 'HIGH' : 'Nominal'}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ── Right Column ── */}
                <div className="lg:col-span-2 space-y-8 flex flex-col">

                    {/* Trigger Controls */}
                    <div id="trigger-controls" className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl relative overflow-hidden">
                        {/* Lock overlay during calibration */}
                        {(phase === 'WAITING_FOR_PORTAL' || phase === 'RECORDING') && (
                            <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm z-10 flex items-center justify-center rounded-2xl">
                                <div className="text-slate-500 font-mono text-xs flex items-center">
                                    <Clock className="w-4 h-4 mr-2" />
                                    {phase === 'RECORDING' ? `UNLOCKS IN ${countdown}s` : 'UNLOCKS AFTER BASELINE RECORDING'}
                                </div>
                            </div>
                        )}
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-slate-400 uppercase text-xs font-semibold tracking-widest">Simulation Triggers</h2>
                            <button
                                onClick={toggleAll}
                                className={`text-xs px-3 py-1 rounded border transition-colors ${isAllSelected ? 'bg-indigo-900/40 text-indigo-300 border-indigo-700' : 'bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700'
                                    }`}
                            >
                                {isAllSelected ? 'Deselect All' : 'Select All Triggers'}
                            </button>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                            {phobiaOptions.map(option => (
                                <button
                                    key={option.id}
                                    onClick={() => toggleTrigger(option.id)}
                                    className={`flex flex-col items-center justify-center p-4 rounded-xl border transition-all ${activeTriggers.includes(option.id)
                                        ? 'bg-indigo-900/30 border-indigo-500 shadow-[0_0_15px_rgba(99,102,241,0.2)]'
                                        : 'bg-slate-950 border-slate-800 text-slate-500 hover:border-slate-700'
                                        }`}
                                >
                                    <span className={`text-2xl mb-2 ${activeTriggers.includes(option.id) ? 'opacity-100' : 'opacity-40 grayscale'}`}>{option.emoji}</span>
                                    <span className={`text-xs font-medium ${activeTriggers.includes(option.id) ? 'text-indigo-400' : ''}`}>{option.label}</span>
                                </button>
                            ))}
                        </div>
                        <div className="mt-6 flex justify-end">
                            <button
                                onClick={handleSubmitPhobias}
                                disabled={activeTriggers.length === 0 || phase === 'WAITING_FOR_PORTAL' || phase === 'RECORDING'}
                                className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-bold rounded-lg shadow-lg shadow-indigo-500/20 transition-all flex items-center"
                            >
                                <Zap className="w-4 h-4 mr-2" /> Activate VR Simulation
                            </button>
                        </div>
                    </div>

                    {/* VR Telemetry Feed */}
                    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl flex-grow flex flex-col">
                        <div className="p-4 border-b border-slate-800 bg-slate-900 flex justify-between items-center">
                            <h2 className="text-slate-400 uppercase text-xs font-semibold tracking-widest flex items-center">
                                <Info className="w-4 h-4 mr-2" /> Active VR Telemetry
                            </h2>
                            <span className="text-xs font-mono bg-slate-800 px-2 py-1 rounded text-slate-300">
                                {telemetry.trigger}
                            </span>
                        </div>

                        <div className="relative flex-grow min-h-[300px] bg-slate-950 flex items-center justify-center overflow-hidden">
                            <AnimatePresence mode="wait">
                                {/* Simulation scenes */}
                                {telemetry.trigger === 'TRIGGER_HEIGHTS' ? (
                                    <motion.div key="heights" initial={{ opacity: 0, scale: 1.1 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                                        className="absolute inset-0 bg-gradient-to-br from-blue-900 to-slate-900 flex items-center justify-center">
                                        <div className="text-center"><div className="text-6xl mb-4">🏔️</div><div className="text-slate-400 font-mono">Simulation: Mountain Peak</div></div>
                                    </motion.div>
                                ) : telemetry.trigger === 'TRIGGER_WATER' ? (
                                    <motion.div key="water" initial={{ opacity: 0, scale: 1.1 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                                        className="absolute inset-0 bg-gradient-to-b from-blue-900 to-cyan-900 flex items-center justify-center">
                                        <div className="text-center"><div className="text-6xl mb-4">🌊</div><div className="text-slate-400 font-mono">Simulation: Deep Ocean</div></div>
                                    </motion.div>
                                ) : telemetry.trigger === 'TRIGGER_CLOSED_SPACES' ? (
                                    <motion.div key="closed" initial={{ opacity: 0, scale: 1.1 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                                        className="absolute inset-0 bg-gradient-to-br from-slate-800 to-zinc-900 flex items-center justify-center border-8 border-slate-900/50">
                                        <div className="text-center"><div className="text-6xl mb-4">📦</div><div className="text-slate-400 font-mono">Simulation: Confined Chamber</div></div>
                                    </motion.div>
                                ) : telemetry.trigger === 'TRIGGER_DARKNESS' ? (
                                    <motion.div key="dark" initial={{ opacity: 0, scale: 1.1 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                                        className="absolute inset-0 bg-black flex items-center justify-center">
                                        <div className="text-center"><div className="text-6xl mb-4 opacity-50">🌑</div><div className="text-slate-600 font-mono">Simulation: Total Sensory Deprivation</div></div>
                                    </motion.div>
                                ) : telemetry.trigger === 'TRIGGER_FOREST' ? (
                                    <motion.div key="forest" initial={{ opacity: 0, scale: 1.1 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                                        className="absolute inset-0 bg-gradient-to-br from-emerald-950 to-slate-950 flex items-center justify-center">
                                        <div className="text-center"><div className="text-6xl mb-4">🌲</div><div className="text-slate-400 font-mono">Simulation: Midnight Forest</div></div>
                                    </motion.div>

                                    /* Phase-based holding screens */
                                ) : phase === 'WAITING_FOR_PORTAL' ? (
                                    <motion.div key="waiting" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                                        className="text-slate-600 font-mono flex items-center justify-center flex-col h-full bg-slate-950 absolute inset-0">
                                        <Activity className="w-16 h-16 text-slate-800 mb-4 animate-pulse" />
                                        <div className="text-slate-600 font-bold mb-2">CONNECTING TO ENGINE...</div>
                                        <div className="text-slate-700 text-xs">Waiting for backend at 127.0.0.1:8000</div>
                                    </motion.div>
                                ) : phase === 'RECORDING' ? (
                                    <motion.div key="recording" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                                        className="text-slate-600 font-mono flex items-center justify-center flex-col h-full bg-slate-950 absolute inset-0">
                                        <div className="w-16 h-16 border-4 border-indigo-700 border-t-indigo-400 rounded-full animate-spin mb-4" />
                                        <div className="text-indigo-400 font-bold mb-2">INITIAL VITALS RECORDING</div>
                                        <div className="text-slate-500 text-sm">Please ensure goggles are fitted correctly.</div>
                                        <div className="mt-4 text-2xl font-black text-indigo-300">{countdown}s remaining</div>
                                    </motion.div>
                                ) : phase === 'SELECTION' ? (
                                    <motion.div key="selection" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                                        className="absolute inset-0 flex items-center justify-center bg-slate-950">
                                        <div className="text-center p-8 max-w-md bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl">
                                            <ShieldCheck className="w-16 h-16 text-emerald-400 mx-auto mb-4" />
                                            <h3 className="text-xl font-bold text-slate-100 mb-2">Recording Complete</h3>
                                            <p className="text-slate-400 text-sm mb-6">Baseline recorded. Heartbeat monitoring on standby. Select a phobia category to begin exposure simulation.</p>
                                            <button
                                                onClick={() => document.getElementById('trigger-controls')?.scrollIntoView({ behavior: 'smooth' })}
                                                className="px-6 py-2 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-500 transition-colors"
                                            >
                                                Select Phobias ↑
                                            </button>
                                        </div>
                                    </motion.div>
                                ) : (
                                    <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                                        className="text-slate-600 font-mono flex items-center justify-center flex-col h-full">
                                        <div className="w-16 h-16 border-4 border-slate-700 border-t-slate-500 rounded-full animate-spin mb-4" />
                                        Loading Simulation Environment...
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            {/* HUD overlay */}
                            <div className="absolute inset-0 pointer-events-none border-[20px] border-black/20" />
                            <div className="absolute top-4 left-4 text-xs font-mono text-white/50">CAM 1 – OPTICAL</div>
                            <div className="absolute bottom-4 right-4 text-xs font-mono text-white/50">REC •</div>
                        </div>
                    </div>

                    {/* AI Analysis drawer — shown for 10 seconds after anomaly, then stays visible for review */}
                    <AnimatePresence>
                        {telemetry.ragExplanation && (
                            <motion.div
                                initial={{ opacity: 0, y: 20, height: 0 }}
                                animate={{ opacity: 1, y: 0, height: 'auto' }}
                                exit={{ opacity: 0, y: -20, height: 0 }}
                                className="bg-slate-900/80 border border-red-900/40 rounded-2xl overflow-hidden shadow-2xl relative"
                            >
                                <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-red-500 to-orange-500 rounded-l-2xl" />
                                <div className="p-6 pl-7">
                                    {/* Header */}
                                    <div className="flex items-center space-x-3 mb-5">
                                        <div className="bg-red-900/40 p-2.5 rounded-xl flex-shrink-0">
                                            <ClipboardList className="w-5 h-5 text-red-400" />
                                        </div>
                                        <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                                            <h3 className="text-slate-200 font-semibold">
                                                Evidence-Based Clinical Analysis
                                            </h3>
                                            <span className="px-2 py-0.5 bg-red-900/50 text-red-300 text-[10px] uppercase rounded font-bold tracking-wider border border-red-800/50">
                                                Critical Event
                                            </span>
                                        </div>
                                    </div>

                                    {/* Structured report */}
                                    <ClinicalReport
                                        text={telemetry.ragExplanation}
                                        citationUrl={telemetry.ragCitationUrl}
                                        citationSource={telemetry.ragContext}
                                    />
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </main>

            {/* Sticky Footer Action Bar */}
            <div className="fixed bottom-0 left-0 right-0 bg-slate-900/95 border-t border-slate-800 shadow-[0_-10px_30px_rgba(0,0,0,0.5)] z-40 backdrop-blur-md">
                {abortConfirmed && (
                    <div className="bg-orange-950/60 border-b border-orange-900/40 px-8 py-2 flex items-center space-x-3">
                        <span className="text-orange-400 text-xs font-mono font-bold uppercase tracking-widest">⛔ Voluntary Termination Logged</span>
                        <span className="text-orange-600 text-xs">Simulation ended at patient/doctor request. Proceed to final assessment.</span>
                    </div>
                )}
                <div className="max-w-7xl mx-auto px-8 py-4 flex items-center justify-between">
                    <div className="flex items-center space-x-6">
                        <div className="flex flex-col">
                            <label className="text-[10px] uppercase tracking-widest text-slate-500 mb-1">Patient ID</label>
                            <div className="bg-slate-950 border border-emerald-900/30 rounded px-3 py-1.5 text-emerald-400 font-mono text-sm font-bold tracking-wider select-all">
                                {patientId}
                            </div>
                        </div>

                        <div className="h-10 w-px bg-slate-800" />

                        <div className="flex items-center space-x-4">
                            <label className={`cursor-pointer flex items-center space-x-2 px-4 py-2 border rounded-lg transition-colors ${actionDecision === 'approve' ? 'bg-emerald-900/30 border-emerald-500 text-emerald-400' : 'border-slate-700 text-slate-400 hover:border-slate-500'}`}>
                                <input type="radio" className="hidden" name="decision" value="approve" onChange={() => setActionDecision('approve')} />
                                <CheckCircle className="w-4 h-4" />
                                <span className="text-sm font-medium">Approve Clearance</span>
                            </label>

                            <label className={`cursor-pointer flex items-center space-x-2 px-4 py-2 border rounded-lg transition-colors ${actionDecision === 'therapy' ? 'bg-indigo-900/30 border-indigo-500 text-indigo-400' : 'border-slate-700 text-slate-400 hover:border-slate-500'}`}>
                                <input type="radio" className="hidden" name="decision" value="therapy" onChange={() => setActionDecision('therapy')} />
                                <Stethoscope className="w-4 h-4" />
                                <span className="text-sm font-medium">Recommend Therapy</span>
                            </label>
                        </div>
                    </div>

                    <div className="flex flex-col items-end relative">
                        <AnimatePresence>
                            {showSubmitNotification && (
                                <motion.div
                                    initial={{ opacity: 0, y: 15 }}
                                    animate={{ opacity: 1, y: -50 }}
                                    exit={{ opacity: 0, y: 0 }}
                                    className="absolute right-0 bottom-full mb-3 whitespace-nowrap bg-emerald-950/90 border border-emerald-500/50 text-emerald-400 px-5 py-2.5 rounded-xl shadow-lg shadow-emerald-500/20 flex items-center space-x-2 z-50 pointer-events-none"
                                >
                                    <CheckCircle className="w-5 h-5 flex-shrink-0" />
                                    <span className="font-bold text-sm tracking-wide">Final Call Submitted Successfully in Patient Ledger!</span>
                                </motion.div>
                            )}
                        </AnimatePresence>
                        <button
                            onClick={handleSubmitFinalCall}
                            disabled={!patientId || !actionDecision || showSubmitNotification}
                            className="px-8 py-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-lg shadow-lg shadow-indigo-500/20 transition-all active:scale-95"
                        >
                            {showSubmitNotification ? 'Submitted ✓' : 'Submit Final Call'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
