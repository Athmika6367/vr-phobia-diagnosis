'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ReferenceLine, ResponsiveContainer } from 'recharts';
import {
    Heart, FileText, Wind, ShieldCheck, Sparkles, Activity, BookOpen,
    Award, User, Calendar, Target, AlignLeft, Badge
} from 'lucide-react';
import { TelemetryData, VRTrigger } from '@/hooks/useMockTelemetry';

const API = 'http://127.0.0.1:8000';

// ── Trigger display map ────────────────────────────────────────────────────────
const TRIGGER_LABELS: Record<string, string> = {
    TRIGGER_HEIGHTS: 'Heights (Acrophobia)',
    TRIGGER_CLOSED_SPACES: 'Closed Spaces (Claustrophobia)',
    TRIGGER_WATER: 'Water (Aquaphobia)',
    TRIGGER_DARKNESS: 'Darkness (Nyctophobia)',
    TRIGGER_FOREST: 'Forest Environments',
};

// ── Historical Demo data ────────────────────────────────────────────────────────
function buildDemoHistory(safe: boolean) {
    return Array.from({ length: 120 }, (_, i) => ({
        time: i + 1,
        heartRate: safe
            ? Math.floor(65 + Math.random() * 13)
            : i < 55 ? Math.floor(67 + Math.random() * 9) : Math.floor(126 + Math.random() * 28),
    }));
}

const DEMO_SAFE_TELEMETRY: TelemetryData = {
    heartRate: 72,
    trigger: 'TRIGGER_HEIGHTS' as VRTrigger,
    anomalyDetected: false,
    ragExplanation: null,
    ragContext: null,
    ragCitationUrl: null,
    phase: 'SELECTION',
    countdown: 0,
    patientName: 'Alex Thompson',
    patientAge: '29',
    sessionPurpose: 'Pre-employment screening for adventure tourism operator license',
    sessionRemarks: 'No prior psychiatric history. Patient reports mild situational anxiety only.',
    aborted: false,
};

const DEMO_RISK_TELEMETRY: TelemetryData = {
    heartRate: 144,
    trigger: 'TRIGGER_HEIGHTS' as VRTrigger,
    anomalyDetected: true,
    ragExplanation:
        'TRIGGER: Heights / Acrophobia\nPEAK HR: 144 BPM\nSEVERITY: High\n\n' +
        'PHYSIOLOGICAL ASSESSMENT:\n' +
        'Patient exhibited acute tachycardia (144 BPM) during heights exposure, significantly exceeding the established resting baseline of 71 BPM. ' +
        'Autonomic arousal indicators are consistent with a clinically significant phobic stress response with potential for panic escalation.\n\n' +
        'RESEARCH ALIGNMENT:\n' +
        'These findings align with documented acrophobic responses. Coelho & Wallis (2010) report significant physiological arousal including tachycardia during height exposure, ' +
        'with posture and anxiety responses saturating at different elevations.\n\n' +
        'DIAGNOSTIC OBSERVATION:\n' +
        'Patient demonstrates moderate-to-severe acrophobia requiring structured exposure therapy intervention before clearance can be granted.',
    ragContext: 'Coelho & Wallis (2010), Acrophobia: The Fear of Heights — Journal of Anxiety Disorders',
    ragCitationUrl: 'https://pubmed.ncbi.nlm.nih.gov/20466510/',
    phase: 'SIMULATION',
    countdown: 0,
    patientName: 'Sam Rivera',
    patientAge: '34',
    sessionPurpose: 'Commercial airline pilot certification — acrophobia screening',
    sessionRemarks: 'Significant anxiety at heights since childhood. Propranolol 10 mg PRN. No contraindications to VR.',
    aborted: false,
};

// ── Clinical insight (patient-friendly) ───────────────────────────────────────
function PatientClinicalInsight({ text, citationUrl, citationSource }: {
    text: string; citationUrl?: string | null; citationSource?: string | null;
}) {
    const lines = text.split('\n');
    let physAssessment = '', diagnosticObs = '', currentKey = '';
    const buf: string[] = [];
    const flush = () => {
        if (currentKey === 'phys') physAssessment = buf.join('\n').trim();
        if (currentKey === 'diag') diagnosticObs = buf.join('\n').trim();
        buf.length = 0;
    };
    for (const line of lines) {
        const t = line.trim();
        if (t === 'PHYSIOLOGICAL ASSESSMENT:') { flush(); currentKey = 'phys'; }
        else if (t === 'RESEARCH ALIGNMENT:') { flush(); currentKey = 'res'; }
        else if (t === 'DIAGNOSTIC OBSERVATION:') { flush(); currentKey = 'diag'; }
        else if (currentKey) buf.push(line);
    }
    flush();
    const hasStruct = physAssessment || diagnosticObs;
    return (
        <div className="space-y-4">
            {hasStruct ? (
                <>
                    {physAssessment && <p className="text-lg leading-relaxed text-slate-200/90 font-light">{physAssessment}</p>}
                    {diagnosticObs && <p className="text-base leading-relaxed text-slate-300/80 font-light border-l-2 border-white/20 pl-4 italic">{diagnosticObs}</p>}
                </>
            ) : (
                <p className="text-lg leading-relaxed text-slate-200/90 font-light">{text}</p>
            )}
            {citationUrl && (
                <div className="flex items-center space-x-2 pt-1">
                    <BookOpen className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
                    <span className="text-slate-500 text-xs">Based on peer-reviewed research:</span>
                    <a href={citationUrl} target="_blank" rel="noopener noreferrer"
                        className="text-slate-400 hover:text-slate-200 text-xs underline underline-offset-2 transition-colors truncate max-w-[220px]"
                        title={citationSource || citationUrl}>
                        {citationSource || 'View Research'}
                    </a>
                </div>
            )}
        </div>
    );
}

// ── Certificate Modal ──────────────────────────────────────────────────────────
function CertificateModal({
    patientName, patientId, patientAge, sessionPurpose, triggers, onClose
}: {
    patientName: string; patientId: string; patientAge: string;
    sessionPurpose: string; triggers: string[]; onClose: () => void;
}) {
    const doctorProfile = (() => {
        try { return JSON.parse(sessionStorage.getItem('npds_doctor_profile') || '{}'); } catch { return {}; }
    })();
    const intakeData = (() => {
        try { return JSON.parse(sessionStorage.getItem('npds_patient_intake') || '{}'); } catch { return {}; }
    })();
    const allTriggers = triggers.length ? triggers : (intakeData.triggers || ['TRIGGER_HEIGHTS']);
    const issueDate = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

    const handlePrint = () => {
        window.print();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm print:bg-white print:p-0">
            <div id="certificate" className="bg-white text-gray-900 rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden print:rounded-none print:shadow-none print:max-w-none">
                {/* Certificate header */}
                <div className="bg-gradient-to-r from-emerald-700 to-teal-700 px-10 py-8 text-white text-center">
                    <div className="flex items-center justify-center space-x-2 mb-3">
                        <Activity className="w-6 h-6 opacity-80" />
                        <span className="text-sm font-semibold tracking-widest uppercase opacity-80">NPDS · Neuro-Adaptive Phobia Diagnostic System</span>
                    </div>
                    <h1 className="text-3xl font-serif font-bold tracking-wide">Certificate of Clearance</h1>
                    <p className="text-emerald-100 text-sm mt-1">Official Diagnostic Assessment Result</p>
                </div>

                {/* Body */}
                <div className="px-10 py-8 space-y-6">
                    <div className="text-center text-gray-600 text-sm">This is to certify that</div>

                    {/* Patient */}
                    <div className="text-center border border-gray-200 rounded-xl py-5 px-6 bg-gray-50">
                        <div className="text-2xl font-bold text-gray-900 font-serif">{patientName || 'Patient'}</div>
                        <div className="text-gray-500 text-sm mt-1">Patient ID: <span className="font-mono font-semibold text-gray-700">{patientId}</span>  ·  Age: {patientAge}</div>
                    </div>

                    <div className="text-center text-gray-600 text-sm leading-relaxed max-w-md mx-auto">
                        has successfully completed the <strong>Neuro-Adaptive Phobia Diagnostic Assessment</strong> and demonstrated
                        appropriate physiological regulation during VR-based exposure simulation.
                    </div>

                    {/* Purpose */}
                    {sessionPurpose && (
                        <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-5 py-3 text-sm text-emerald-800">
                            <span className="font-semibold">Assessment Purpose: </span>{sessionPurpose}
                        </div>
                    )}

                    {/* Cleared for */}
                    <div>
                        <div className="text-xs uppercase tracking-widest text-gray-500 font-semibold mb-3">Cleared for activities involving:</div>
                        <div className="space-y-2">
                            {allTriggers.map((t: string) => (
                                <div key={t} className="flex items-center space-x-2 bg-emerald-50 border border-emerald-100 rounded-lg px-4 py-2">
                                    <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                                    <span className="text-emerald-800 text-sm font-medium">{TRIGGER_LABELS[t] || t}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Footer info */}
                    <div className="border-t border-gray-200 pt-6 grid grid-cols-2 gap-6">
                        <div>
                            <div className="text-xs text-gray-400 uppercase tracking-widest mb-1">Issuing Clinician</div>
                            <div className="text-sm font-semibold text-gray-800">{doctorProfile.name || 'NPDS Clinical Staff'}</div>
                            {doctorProfile.specialty && (
                                <div className="text-xs text-gray-500 capitalize">{doctorProfile.specialty} Psychiatrist</div>
                            )}
                            {doctorProfile.hospitalName && (
                                <div className="text-xs text-gray-500">{doctorProfile.hospitalName}</div>
                            )}
                            {doctorProfile.eSignature && (
                                <div className="mt-2">
                                    <div className="text-[10px] text-gray-400 mb-1">E-Signature</div>
                                    <img src={doctorProfile.eSignature} alt="E-Signature" className="h-10 object-contain" />
                                </div>
                            )}
                        </div>
                        <div className="text-right">
                            <div className="text-xs text-gray-400 uppercase tracking-widest mb-1">Issue Date</div>
                            <div className="text-sm font-semibold text-gray-800">{issueDate}</div>
                            <div className="mt-3">
                                <div className="inline-flex items-center space-x-1.5 bg-emerald-100 border border-emerald-200 rounded-full px-3 py-1">
                                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                                    <span className="text-emerald-700 text-xs font-semibold">APPROVED</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <p className="text-[10px] text-gray-400 text-center border-t border-gray-100 pt-4">
                        This certificate is generated by NPDS and is valid for official use. Assessment ID: {patientId}-{Date.now().toString(36).toUpperCase()}
                    </p>
                </div>

                {/* Actions */}
                <div className="px-10 pb-6 flex items-center justify-between print:hidden">
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-700 text-sm transition-colors">← Close</button>
                    <button
                        onClick={handlePrint}
                        className="flex items-center space-x-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg transition-all active:scale-95 shadow-md shadow-emerald-500/20"
                    >
                        <FileText className="w-4 h-4" />
                        <span>Print / Save as PDF</span>
                    </button>
                </div>
            </div>
        </div>
    );
}

// ── Breathing Widget ───────────────────────────────────────────────────────────
function BreathingWidget() {
    const [phase, setPhase] = useState<'inhale' | 'exhale'>('inhale');
    React.useEffect(() => {
        const timers: ReturnType<typeof setTimeout>[] = [];
        const cycle = () => {
            setPhase('inhale');
            timers.push(setTimeout(() => {
                setPhase('exhale');
                timers.push(setTimeout(cycle, 6000));
            }, 4000));
        };
        cycle();
        return () => timers.forEach(clearTimeout);
    }, []);
    return (
        <div className="bg-gradient-to-br from-sky-900/40 to-indigo-900/40 border border-sky-800/50 rounded-3xl p-10 flex flex-col md:flex-row items-center justify-between shadow-2xl overflow-hidden relative">
            <div className="md:w-1/2 relative z-10 mb-8 md:mb-0">
                <h2 className="text-2xl font-light text-sky-100 mb-4 flex items-center">
                    <Wind className="w-7 h-7 mr-3 text-sky-400" /> Grounding Intervention
                </h2>
                <p className="text-sky-200/80 leading-relaxed mb-6">
                    Your physiological responses peaked during the simulation. This is a natural response. Practice this 4-6 breathing technique to recalibrate your autonomic nervous system.
                </p>
                <div className="text-sm uppercase tracking-widest font-bold text-sky-400">
                    {phase === 'inhale' ? 'Inhale gently for 4s...' : 'Exhale slowly for 6s...'}
                </div>
            </div>
            <div className="md:w-1/2 flex justify-center items-center h-52 relative z-10">
                <motion.div animate={{ scale: phase === 'inhale' ? 1.5 : 0.8, opacity: phase === 'inhale' ? 0.8 : 0.3 }}
                    transition={{ duration: phase === 'inhale' ? 4 : 6, ease: 'easeInOut' }}
                    className="w-28 h-28 rounded-full bg-sky-400 blur-2xl absolute" />
                <motion.div animate={{ scale: phase === 'inhale' ? 1.2 : 0.9 }}
                    transition={{ duration: phase === 'inhale' ? 4 : 6, ease: 'easeInOut' }}
                    className="w-24 h-24 rounded-full border-4 border-sky-300 flex items-center justify-center bg-sky-900/50 backdrop-blur-md shadow-[0_0_30px_rgba(56,189,248,0.3)] z-10">
                    <Wind className="w-10 h-10 text-sky-200" />
                </motion.div>
            </div>
        </div>
    );
}

// ── Main Patient Portal ────────────────────────────────────────────────────────
export default function PatientPortal() {
    const params = useParams();
    const router = useRouter();
    const { id } = params as { id: string };

    const [mounted, setMounted] = useState(false);
    useEffect(() => setMounted(true), []);

    // Historical mode detection
    const isRisk = id.includes('RISK');
    const demoSafe = !isRisk;

    const baseTelemetry: TelemetryData = demoSafe ? DEMO_SAFE_TELEMETRY : DEMO_RISK_TELEMETRY;
    const history = useMemo(() => buildDemoHistory(demoSafe), [demoSafe]);
    const clearanceStatus: 'Approved' | 'Requires Therapy' = demoSafe ? 'Approved' : 'Requires Therapy';

    // Prioritize actual user-input intake data if available
    const intake = useMemo(() => {
        if (!mounted) return {};
        try { return JSON.parse(sessionStorage.getItem('npds_patient_intake') || '{}'); } catch { return {}; }
    }, [mounted]);

    const telemetry = {
        ...baseTelemetry,
        patientName: intake.name || baseTelemetry.patientName,
        patientAge: intake.age || baseTelemetry.patientAge,
        sessionPurpose: intake.purpose || baseTelemetry.sessionPurpose,
        trigger: intake.triggers?.[0] || baseTelemetry.trigger
    };

    const avgBpm = Math.round(history.reduce((s, h) => s + h.heartRate, 0) / Math.max(history.length, 1));
    const peakBpm = Math.max(...history.map(h => h.heartRate));

    const handleDownloadReport = () => {
        const reportContent = `NPDS CLINICAL SESSION REPORT\n----------------------------\nPatient: ${patientName} (ID: ${id})\nAge: ${telemetry.patientAge}\nSession Purpose: ${telemetry.sessionPurpose}\n\nPHYSIOLOGICAL METRICS\n---------------------\nAverage Heart Rate: ${avgBpm} BPM\nPeak Heart Rate: ${peakBpm} BPM\nClearance Status: ${clearanceStatus}\n\nCLINICAL INSIGHT\n----------------\n${telemetry.ragExplanation || 'Physiological responses indicate a completely normal and healthy reaction.'}`;
        const blob = new Blob([reportContent], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `NPDS_Report_${patientName.replace(/\s+/g, '_')}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    // Auth guard
    useEffect(() => {
        const auth = sessionStorage.getItem('npds_patient_auth');
        if (!auth) router.replace('/patient/login');
    }, [router]);

    const [hoveredBpm, setHoveredBpm] = useState<number | null>(null);
    const [abortConfirmed, setAbortConfirmed] = useState(false);
    const [abortLoading, setAbortLoading] = useState(false);
    const [showCertificate, setShowCertificate] = useState(false);

    useEffect(() => { if (telemetry.aborted) setAbortConfirmed(true); }, [telemetry.aborted]);

    const handleAbort = async () => {
        setAbortLoading(true);
        try { await fetch(`${API}/abort`, { method: 'POST' }); } catch { /* no-op */ }
        setAbortConfirmed(true);
        setAbortLoading(false);
    };

    const displayBpm = hoveredBpm ?? peakBpm;
    const patientName = telemetry.patientName || (demoSafe ? 'Alex Thompson' : 'Sam Rivera');

    const theme = clearanceStatus === 'Approved'
        ? { gradient: 'rgba(56,189,248,0.1)', accent: 'text-sky-400', fill: '#0ea5e9', stroke: '#38bdf8', card: 'bg-sky-950/20 border-sky-900/30', statusBorder: 'border-sky-500/50 bg-sky-500/10 text-sky-300' }
        : { gradient: 'rgba(56,189,248,0.1)', accent: 'text-sky-400', fill: '#0ea5e9', stroke: '#38bdf8', card: 'bg-sky-950/20 border-sky-900/30', statusBorder: 'border-sky-500/50 bg-sky-500/10 text-sky-300' };

    // Triggers to display in certificate
    const sessionTriggers = (() => {
        try {
            const d = JSON.parse(sessionStorage.getItem('npds_patient_intake') || '{}');
            return d.triggers || [];
        } catch { return []; }
    })();
    const displayTriggers = sessionTriggers.length ? sessionTriggers
        : (telemetry.trigger && telemetry.trigger !== 'TRIGGER_NONE' ? [telemetry.trigger] : ['TRIGGER_HEIGHTS']);

    if (!mounted) {
        return (
            <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center space-y-4">
                <div className="w-10 h-10 border-4 border-slate-700 border-t-emerald-500 rounded-full animate-spin" />
                <div className="text-slate-500 text-sm font-mono tracking-widest uppercase">Initializing Portal...</div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-950 text-slate-200 font-sans overflow-x-hidden"
            style={{ backgroundImage: `radial-gradient(circle at 50% 0%, ${theme.gradient}, transparent 65%)` }}>

            {/* Certificate Modal */}
            <AnimatePresence>
                {showCertificate && (
                    <CertificateModal
                        patientName={patientName}
                        patientId={id}
                        patientAge={telemetry.patientAge}
                        sessionPurpose={telemetry.sessionPurpose}
                        triggers={displayTriggers}
                        onClose={() => setShowCertificate(false)}
                    />
                )}
            </AnimatePresence>

            {/* Abort overlay */}
            <AnimatePresence>
                {abortConfirmed && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                        className="fixed inset-0 z-40 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-6">
                        <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }}
                            className="bg-slate-900 border border-slate-700 rounded-3xl p-10 max-w-lg w-full text-center shadow-2xl">
                            <div className="w-16 h-16 rounded-full bg-orange-950/60 border border-orange-800/50 flex items-center justify-center mx-auto mb-5">
                                <span className="text-3xl">🛑</span>
                            </div>
                            <h2 className="text-2xl font-bold text-slate-100 mb-3">Session Paused</h2>
                            <p className="text-slate-400 leading-relaxed mb-8">
                                You chose to exit the simulation. That took courage, and it&apos;s completely okay. Your clinician has been notified. Take a moment to breathe.
                            </p>
                            <button onClick={() => setAbortConfirmed(false)}
                                className="px-6 py-3 bg-sky-600 hover:bg-sky-500 text-white font-semibold rounded-xl transition-all active:scale-95 w-full mb-3">
                                I&apos;m Okay — Return to My Report
                            </button>
                            <p className="text-slate-600 text-xs">This event has been logged as a voluntary termination.</p>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ── Sticky Personal Details Header ── */}
            <div className="sticky top-0 z-30 bg-slate-950/95 border-b border-slate-800/80 backdrop-blur-md shadow-lg shadow-black/30">
                <div className="max-w-5xl mx-auto px-6 py-3 flex items-center justify-between flex-wrap gap-y-2">

                    {/* Left: identity */}
                    <div className="flex items-center space-x-4 min-w-0">
                        <div className={`w-9 h-9 rounded-full flex-shrink-0 flex items-center justify-center text-sm font-bold ${clearanceStatus === 'Approved' ? 'bg-sky-900/50 text-sky-300' : 'bg-sky-900/50 text-sky-300'}`}>
                            {patientName.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                            <div className="flex items-center space-x-2 flex-wrap gap-x-2">
                                <span className="text-slate-100 font-semibold text-sm truncate">{patientName}</span>
                                <span className="text-slate-600 text-xs font-mono">#{id}</span>
                                {telemetry.patientAge && (
                                    <span className="text-slate-600 text-xs">· Age {telemetry.patientAge}</span>
                                )}
                            </div>
                            {telemetry.sessionPurpose && (
                                <p className="text-slate-500 text-xs truncate max-w-xs md:max-w-sm" title={telemetry.sessionPurpose}>
                                    {telemetry.sessionPurpose}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Right: status + live HR */}
                    <div className="flex items-center space-x-3 flex-shrink-0">
                        <div className="flex items-center space-x-1.5 bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5">
                            <Heart className={`w-3.5 h-3.5 ${telemetry.heartRate > 120 ? 'text-red-400' : 'text-emerald-400'}`} fill="currentColor" />
                            <span className={`font-mono text-sm font-bold ${telemetry.heartRate > 120 ? 'text-red-400' : 'text-emerald-400'}`}>
                                {displayBpm} <span className="text-slate-600 font-normal text-xs">bpm</span>
                            </span>
                        </div>
                        <div className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center space-x-1.5 ${theme.statusBorder}`}>
                            {clearanceStatus === 'Approved' ? <ShieldCheck className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
                            <span>{clearanceStatus}</span>
                        </div>
                    </div>
                </div>

                {/* Secondary row: session details */}
                {(telemetry.sessionRemarks || displayTriggers.length > 0) && (
                    <div className="max-w-5xl mx-auto px-6 pb-2.5 flex items-center space-x-4 flex-wrap gap-y-1">
                        {displayTriggers.map((t: string) => (
                            <span key={t} className="text-[10px] bg-slate-800 border border-slate-700 rounded-md px-2 py-0.5 text-slate-400 font-mono">
                                {TRIGGER_LABELS[t]?.split(' ')[0] || t}
                            </span>
                        ))}
                        {telemetry.sessionRemarks && (
                            <span className="text-slate-600 text-xs truncate max-w-xs" title={telemetry.sessionRemarks}>
                                · {telemetry.sessionRemarks}
                            </span>
                        )}
                    </div>
                )}
            </div>

            {/* ── Main Content ── */}
            <main className="max-w-5xl mx-auto px-6 py-8 space-y-10 pb-36">

                {/* Top cards: Bioresonance + Clinical Insight */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

                    {/* Bioresonance */}
                    <div className={`col-span-1 rounded-3xl border backdrop-blur-md p-7 flex flex-col items-center justify-center relative overflow-hidden ${clearanceStatus === 'Approved' ? 'bg-sky-950/10 border-sky-900/20' : 'bg-slate-900/40 border-slate-800'}`}>
                        <h2 className="text-slate-400 text-xs tracking-widest font-medium uppercase mb-7 w-full text-center">Bioresonance</h2>
                        <motion.div
                            animate={{ scale: [1, 1.15, 1] }}
                            transition={{ duration: displayBpm > 0 ? 60 / displayBpm : 1, repeat: Infinity, ease: 'easeInOut' }}
                            className="relative"
                        >
                            <div className={`absolute inset-0 blur-2xl rounded-full opacity-30 ${clearanceStatus === 'Approved' ? 'bg-sky-500' : 'bg-rose-500'}`} />
                            <Heart className={`w-20 h-20 relative z-10 drop-shadow-lg ${clearanceStatus === 'Approved' ? 'text-sky-400' : 'text-slate-300'}`} fill="currentColor" />
                        </motion.div>
                        <div className="mt-7 text-center">
                            <div className={`text-5xl font-light tabular-nums tracking-tight ${theme.accent}`}>
                                {displayBpm} <span className="text-xl text-slate-500 font-normal">bpm</span>
                            </div>
                            <p className="text-xs text-slate-500 mt-2 font-mono">{hoveredBpm ? 'Chart Hover' : 'Peak Session BPM'}</p>
                            <div className="text-[10px] text-slate-600 uppercase tracking-widest mt-1">
                                Session Average: {avgBpm} BPM
                            </div>
                        </div>
                    </div>

                    {/* Clinical Insight */}
                    <div className={`col-span-2 rounded-3xl border backdrop-blur-xl p-7 ${theme.card} relative overflow-hidden flex flex-col justify-between`}>
                        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3" />
                        <div>
                            <h2 className="text-xs tracking-widest font-semibold uppercase mb-4 flex items-center text-slate-300">
                                <Activity className="w-3.5 h-3.5 mr-2 opacity-70" /> Clinical Insight
                            </h2>
                            {telemetry.ragExplanation ? (
                                <PatientClinicalInsight
                                    text={telemetry.ragExplanation}
                                    citationUrl={telemetry.ragCitationUrl}
                                    citationSource={telemetry.ragContext}
                                />
                            ) : (
                                <p className="text-lg leading-relaxed text-slate-200/90 font-light">
                                    Your physiological responses indicate a completely normal and healthy reaction. When exposed to the simulation, your body prepared itself appropriately. These metrics confirm your readiness and resilience.
                                </p>
                            )}
                        </div>
                        <div className="mt-7 pt-5 border-t border-white/10 flex items-center justify-between flex-wrap gap-3">
                            {/* Report download */}
                            <button onClick={handleDownloadReport} className="flex items-center space-x-2 px-5 py-2.5 rounded-xl font-medium text-sm transition-all active:scale-95 bg-sky-600 hover:bg-sky-500 text-white shadow-lg shadow-sky-500/20">
                                <FileText className="w-4 h-4" />
                                <span>Download Report</span>
                            </button>
                            {/* Certificate */}
                            <button
                                onClick={() => clearanceStatus === 'Approved' && setShowCertificate(true)}
                                disabled={clearanceStatus !== 'Approved'}
                                title={clearanceStatus !== 'Approved' ? 'Certificate is only available for cleared patients' : ''}
                                className={`flex items-center space-x-2 px-5 py-2.5 rounded-xl font-medium text-sm transition-all border ${clearanceStatus === 'Approved'
                                        ? 'border-sky-500/50 bg-sky-950/40 text-sky-300 hover:bg-sky-900/40 active:scale-95 cursor-pointer'
                                        : 'border-slate-700 bg-slate-800/30 text-slate-600 cursor-not-allowed opacity-50'
                                    }`}
                            >
                                <Award className="w-4 h-4" />
                                <span>Download Certificate</span>
                                {clearanceStatus !== 'Approved' && <span className="text-[10px] ml-1 text-slate-700">(locked)</span>}
                            </button>
                        </div>
                    </div>

                </div>

                {/* Timeline of Courage */}
                <div className="bg-slate-900/40 border border-slate-800 rounded-3xl p-7 backdrop-blur-sm">
                    <h2 className="text-slate-300 text-lg font-medium mb-1">The Timeline of Courage</h2>
                    <p className="text-slate-500 text-sm mb-7">An interactive map of your physiological journey during the exposure session.</p>
                    <div className="h-72 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart
                                data={history.length > 0 ? history : [{ time: 0, heartRate: 72 }]}
                                onMouseMove={(e: { isTooltipActive?: boolean; activePayload?: Array<{ value: number }> }) => {
                                    if (e.isTooltipActive && e.activePayload?.length) {
                                        setHoveredBpm(e.activePayload[0].value);
                                    }
                                }}
                                onMouseLeave={() => setHoveredBpm(null)}
                            >
                                <defs>
                                    <linearGradient id="hrGrad" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor={theme.fill} stopOpacity={0.3} />
                                        <stop offset="95%" stopColor={theme.fill} stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <XAxis dataKey="time" stroke="#475569" tick={{ fill: '#64748b', fontSize: 11 }} tickMargin={8} />
                                <YAxis stroke="#475569" tick={{ fill: '#64748b', fontSize: 11 }} domain={['dataMin - 10', 'dataMax + 10']}
                                    tickFormatter={(v) => Math.round(v).toString()} />
                                <Tooltip
                                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '10px', color: '#f8fafc' }}
                                    itemStyle={{ color: theme.stroke, fontWeight: 'bold' }}
                                    formatter={(v: unknown) => [`${v} BPM`, 'Heart Rate']}
                                    labelFormatter={(l) => `Second: ${l}`}
                                />
                                <ReferenceLine y={120} stroke="#ef4444" strokeDasharray="3 3"
                                    label={{ position: 'top', value: 'Stress Threshold (120 BPM)', fill: '#fca5a5', fontSize: 11 }} />
                                <Area type="monotone" dataKey="heartRate" stroke={theme.stroke} strokeWidth={2.5}
                                    fillOpacity={1} fill="url(#hrGrad)" animationDuration={400} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Session Summary */}
                {clearanceStatus === 'Approved' && (
                    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                        className="bg-sky-950/20 border border-sky-900/30 rounded-3xl p-7">
                        <h2 className="text-sky-300 font-semibold text-lg mb-4 flex items-center">
                            <ShieldCheck className="w-6 h-6 mr-2" /> Assessment Passed
                        </h2>
                        <p className="text-sky-200/80 leading-relaxed mb-6">
                            You maintained healthy physiological responses throughout the entire exposure protocol.
                            Your heart rate remained within the normal range, confirming strong stress regulation.
                            Your certificate of clearance is now available.
                        </p>
                        <div className="grid grid-cols-3 gap-4">
                            {[
                                { label: 'Avg Heart Rate', value: `${Math.round(history.reduce((s, h) => s + h.heartRate, 0) / Math.max(history.length, 1))} BPM` },
                                { label: 'Peak Heart Rate', value: `${Math.max(...history.map(h => h.heartRate), displayBpm)} BPM` },
                                { label: 'Result', value: 'Cleared ✓' },
                            ].map(stat => (
                                <div key={stat.label} className="bg-sky-950/40 border border-sky-900/30 rounded-xl p-4 text-center">
                                    <div className="text-[10px] text-sky-400 uppercase tracking-widest mb-1">{stat.label}</div>
                                    <div className="text-sky-300 font-bold text-lg">{stat.value}</div>
                                </div>
                            ))}
                        </div>
                    </motion.div>
                )}

                {/* Grounding Intervention */}
                <AnimatePresence>
                    {(clearanceStatus === 'Requires Therapy' || telemetry.aborted) && (
                        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mb-8">
                            {telemetry.aborted && (
                                <div className="mb-5 flex items-center space-x-3 bg-orange-950/30 border border-orange-900/40 rounded-2xl px-5 py-3">
                                    <span className="text-orange-400 text-sm font-semibold">Voluntary Termination Recorded</span>
                                    <span className="text-orange-600 text-xs">Session ended at your request. Your data has been saved for clinical review.</span>
                                </div>
                            )}
                            <BreathingWidget />
                        </motion.div>
                    )}
                </AnimatePresence>

            </main>
        </div>
    );
}
