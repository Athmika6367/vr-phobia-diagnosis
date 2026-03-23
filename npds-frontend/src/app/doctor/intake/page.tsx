'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
    Activity, User, Hash, Calendar, FileText, MessageSquare,
    Mountain, Boxes, Droplets, EyeOff, TreePine, RefreshCw, ArrowRight
} from 'lucide-react';

const API = 'http://127.0.0.1:8000';

const PHOBIA_OPTIONS = [
    { id: 'TRIGGER_HEIGHTS', label: 'Heights', subtitle: 'Acrophobia', emoji: '🏔️', icon: Mountain },
    { id: 'TRIGGER_CLOSED_SPACES', label: 'Closed Spaces', subtitle: 'Claustrophobia', emoji: '📦', icon: Boxes },
    { id: 'TRIGGER_WATER', label: 'Water', subtitle: 'Aquaphobia', emoji: '🌊', icon: Droplets },
    { id: 'TRIGGER_DARKNESS', label: 'Darkness', subtitle: 'Nyctophobia', emoji: '🌑', icon: EyeOff },
    { id: 'TRIGGER_FOREST', label: 'Forest', subtitle: 'Hylophobia', emoji: '🌲', icon: TreePine },
];

function generatePatientId(): string {
    const num = Math.floor(1000 + Math.random() * 9000);
    return `PT-${num}`;
}

export default function PatientIntake() {
    const router = useRouter();
    const [patientId, setPatientId] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [form, setForm] = useState({
        name: '',
        age: '',
        purpose: '',
        remarks: '',
        triggers: [] as string[],
    });

    // Auth guard + generate ID on mount
    useEffect(() => {
        const auth = sessionStorage.getItem('npds_doctor_auth');
        if (!auth) {
            router.replace('/doctor/login');
            return;
        }
        setPatientId(generatePatientId());
    }, [router]);

    const regenerateId = () => setPatientId(generatePatientId());

    const toggleTrigger = (id: string) => {
        setForm(p => ({
            ...p,
            triggers: p.triggers.includes(id)
                ? p.triggers.filter(t => t !== id)
                : [...p.triggers, id],
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (form.triggers.length === 0) return;
        setSubmitting(true);

        const sessionData = { ...form, patientId };

        // Store locally for the doctor dashboard
        sessionStorage.setItem('npds_patient_intake', JSON.stringify(sessionData));

        // Push to backend so the patient portal can read it
        try {
            await fetch(`${API}/patient-intake`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(sessionData),
            });
        } catch {
            // Backend might not be running yet; session data still saved locally
        }

        router.push('/doctor');
    };

    return (
        <div className="min-h-screen bg-slate-950 text-slate-200 font-sans relative overflow-hidden">
            {/* Ambient glow */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[300px] bg-emerald-500/5 blur-3xl rounded-full pointer-events-none" />

            {/* Header */}
            <header className="px-8 py-5 border-b border-slate-800 bg-slate-900/60 backdrop-blur-md flex items-center justify-between sticky top-0 z-10">
                <div className="flex items-center space-x-3">
                    <Activity className="w-7 h-7 text-emerald-400" />
                    <span className="text-lg font-bold tracking-wide text-slate-100">NPDS</span>
                    <span className="text-slate-700 text-sm">/</span>
                    <span className="text-slate-400 text-sm">New Patient Session</span>
                </div>
                <div className="flex items-center space-x-2 bg-emerald-900/20 border border-emerald-900/40 px-3 py-1.5 rounded-full">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-emerald-400 text-xs font-mono font-semibold">INTAKE FORM</span>
                </div>
            </header>

            <main className="max-w-4xl mx-auto px-6 py-10">
                <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4 }}
                >
                    <div className="mb-8">
                        <h1 className="text-2xl font-bold text-slate-100">Patient Session Setup</h1>
                        <p className="text-slate-500 mt-1.5 text-sm">
                            Complete the intake form before beginning the VR exposure protocol.
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-8">

                        {/* ── Patient Identity ── */}
                        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                            <h2 className="text-xs uppercase tracking-widest text-slate-500 font-semibold mb-5 flex items-center">
                                <User className="w-3.5 h-3.5 mr-2" /> Patient Identity
                            </h2>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

                                {/* Auto-generated Patient ID */}
                                <div className="md:col-span-1">
                                    <label className="text-[10px] uppercase tracking-widest text-slate-500 mb-2 block font-medium">
                                        Patient ID (Auto-Generated)
                                    </label>
                                    <div className="flex items-center space-x-2">
                                        <div className="flex-1 bg-slate-950 border border-emerald-900/40 rounded-lg px-4 py-3 font-mono text-emerald-400 font-bold text-sm tracking-widest select-all">
                                            {patientId}
                                        </div>
                                        <button
                                            type="button"
                                            onClick={regenerateId}
                                            title="Regenerate ID"
                                            className="p-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-slate-400 hover:text-slate-200 transition-all"
                                        >
                                            <RefreshCw className="w-4 h-4" />
                                        </button>
                                    </div>
                                    <p className="text-slate-700 text-xs mt-1.5 ml-1">Share this ID with the patient for portal access.</p>
                                </div>

                                {/* Full Name */}
                                <div>
                                    <label className="text-[10px] uppercase tracking-widest text-slate-500 mb-2 block font-medium">
                                        Full Name
                                    </label>
                                    <div className="relative">
                                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" />
                                        <input
                                            type="text"
                                            required
                                            placeholder="Patient full name"
                                            value={form.name}
                                            onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                                            className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-10 pr-4 py-3 text-slate-200 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 transition-colors placeholder:text-slate-700"
                                        />
                                    </div>
                                </div>

                                {/* Age */}
                                <div>
                                    <label className="text-[10px] uppercase tracking-widest text-slate-500 mb-2 block font-medium">
                                        Age
                                    </label>
                                    <div className="relative">
                                        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" />
                                        <input
                                            type="number"
                                            required
                                            min={5}
                                            max={99}
                                            placeholder="e.g. 28"
                                            value={form.age}
                                            onChange={e => setForm(p => ({ ...p, age: e.target.value }))}
                                            className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-10 pr-4 py-3 text-slate-200 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 transition-colors placeholder:text-slate-700"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* ── Session Purpose ── */}
                        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                            <h2 className="text-xs uppercase tracking-widest text-slate-500 font-semibold mb-5 flex items-center">
                                <FileText className="w-3.5 h-3.5 mr-2" /> Session Purpose & Remarks
                            </h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                <div>
                                    <label className="text-[10px] uppercase tracking-widest text-slate-500 mb-2 block font-medium">
                                        Purpose of Treatment
                                    </label>
                                    <textarea
                                        required
                                        rows={4}
                                        placeholder="e.g. Pre-flight anxiety screening for commercial pilot certification. Patient reports intense fear of heights that may affect professional performance..."
                                        value={form.purpose}
                                        onChange={e => setForm(p => ({ ...p, purpose: e.target.value }))}
                                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 text-slate-200 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 transition-colors placeholder:text-slate-700 resize-none"
                                    />
                                </div>
                                <div>
                                    <label className="text-[10px] uppercase tracking-widest text-slate-500 mb-2 block font-medium">
                                        Additional Clinical Remarks
                                    </label>
                                    <textarea
                                        rows={4}
                                        placeholder="e.g. Patient has prior history of panic disorder (2019). Medication: Propranolol 10mg. No contraindications to VR exposure identified..."
                                        value={form.remarks}
                                        onChange={e => setForm(p => ({ ...p, remarks: e.target.value }))}
                                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 text-slate-200 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 transition-colors placeholder:text-slate-700 resize-none"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* ── Exposure Triggers ── */}
                        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                            <h2 className="text-xs uppercase tracking-widest text-slate-500 font-semibold mb-2 flex items-center">
                                <Hash className="w-3.5 h-3.5 mr-2" /> Planned Exposure Triggers
                            </h2>
                            <p className="text-slate-600 text-xs mb-5">Select all phobia categories this patient will undergo. At least one is required.</p>
                            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                                {PHOBIA_OPTIONS.map(opt => {
                                    const selected = form.triggers.includes(opt.id);
                                    return (
                                        <button
                                            type="button"
                                            key={opt.id}
                                            onClick={() => toggleTrigger(opt.id)}
                                            className={`flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all duration-200 ${
                                                selected
                                                    ? 'bg-emerald-950/40 border-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.15)]'
                                                    : 'bg-slate-950 border-slate-800 hover:border-slate-700 text-slate-500'
                                            }`}
                                        >
                                            <span className={`text-2xl mb-2.5 transition-all ${selected ? '' : 'grayscale opacity-40'}`}>
                                                {opt.emoji}
                                            </span>
                                            <span className={`text-xs font-semibold ${selected ? 'text-emerald-300' : 'text-slate-500'}`}>
                                                {opt.label}
                                            </span>
                                            <span className={`text-[10px] mt-0.5 ${selected ? 'text-emerald-600' : 'text-slate-700'}`}>
                                                {opt.subtitle}
                                            </span>
                                            {selected && (
                                                <span className="mt-2 w-4 h-4 rounded-full bg-emerald-500 flex items-center justify-center">
                                                    <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                                    </svg>
                                                </span>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                            {form.triggers.length === 0 && (
                                <p className="text-red-400/70 text-xs mt-3">Please select at least one exposure trigger.</p>
                            )}
                        </div>

                        {/* ── Submit ── */}
                        <div className="flex items-center justify-between pt-2">
                            <div className="text-slate-600 text-sm">
                                Session will be registered under <span className="text-emerald-400 font-mono font-bold">{patientId}</span>
                            </div>
                            <button
                                type="submit"
                                disabled={submitting || form.triggers.length === 0 || !form.name || !form.age || !form.purpose}
                                className="flex items-center space-x-2 px-8 py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition-all active:scale-[0.98] shadow-lg shadow-emerald-500/15"
                            >
                                {submitting ? (
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                ) : (
                                    <>
                                        <span>Begin Session</span>
                                        <ArrowRight className="w-4 h-4" />
                                    </>
                                )}
                            </button>
                        </div>

                    </form>
                </motion.div>
            </main>
        </div>
    );
}
