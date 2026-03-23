'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Activity, User, Building2, ChevronDown, Pen, RotateCcw, ArrowRight } from 'lucide-react';

// ── Canvas E-Signature Pad ────────────────────────────────────────────────────
function SignaturePad({ onChange }: { onChange: (dataUrl: string) => void }) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const drawing = useRef(false);
    const lastPos = useRef<{ x: number; y: number } | null>(null);
    const [hasSig, setHasSig] = useState(false);

    const getPos = (e: React.MouseEvent | React.TouchEvent) => {
        const canvas = canvasRef.current!;
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        if ('touches' in e) {
            return {
                x: (e.touches[0].clientX - rect.left) * scaleX,
                y: (e.touches[0].clientY - rect.top) * scaleY,
            };
        }
        return {
            x: (e.clientX - rect.left) * scaleX,
            y: (e.clientY - rect.top) * scaleY,
        };
    };

    const startDraw = (e: React.MouseEvent | React.TouchEvent) => {
        drawing.current = true;
        lastPos.current = getPos(e);
    };

    const draw = (e: React.MouseEvent | React.TouchEvent) => {
        if (!drawing.current || !lastPos.current) return;
        e.preventDefault();
        const canvas = canvasRef.current!;
        const ctx = canvas.getContext('2d')!;
        const pos = getPos(e);
        ctx.beginPath();
        ctx.moveTo(lastPos.current.x, lastPos.current.y);
        ctx.lineTo(pos.x, pos.y);
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();
        lastPos.current = pos;
        setHasSig(true);
        onChange(canvas.toDataURL());
    };

    const stopDraw = () => {
        drawing.current = false;
        lastPos.current = null;
    };

    const clear = () => {
        const canvas = canvasRef.current!;
        canvas.getContext('2d')!.clearRect(0, 0, canvas.width, canvas.height);
        setHasSig(false);
        onChange('');
    };

    return (
        <div className="space-y-2">
            <div className="relative rounded-xl overflow-hidden border border-slate-700 bg-slate-950">
                <canvas
                    ref={canvasRef}
                    width={600}
                    height={120}
                    className="w-full h-24 cursor-crosshair touch-none"
                    onMouseDown={startDraw}
                    onMouseMove={draw}
                    onMouseUp={stopDraw}
                    onMouseLeave={stopDraw}
                    onTouchStart={startDraw}
                    onTouchMove={draw}
                    onTouchEnd={stopDraw}
                />
                {!hasSig && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className="flex items-center space-x-2 text-slate-700">
                            <Pen className="w-4 h-4" />
                            <span className="text-sm">Draw your signature here</span>
                        </div>
                    </div>
                )}
                <div className="absolute bottom-0 left-6 right-6 border-b border-slate-700/50 pointer-events-none" />
            </div>
            <button
                type="button"
                onClick={clear}
                className="flex items-center space-x-1.5 text-slate-600 hover:text-slate-400 text-xs transition-colors"
            >
                <RotateCcw className="w-3 h-3" />
                <span>Clear Signature</span>
            </button>
        </div>
    );
}

export default function DoctorRegister() {
    const router = useRouter();
    const [form, setForm] = useState({
        name: '',
        specialty: '' as 'junior' | 'senior' | '',
        hospitalName: '',
        eSignature: '',
    });
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        const auth = sessionStorage.getItem('npds_doctor_auth');
        if (auth) router.replace('/doctor/intake');
    }, [router]);

    const isSenior = form.specialty === 'senior';
    const canSubmit = form.name && form.specialty && form.hospitalName &&
        (isSenior ? form.eSignature !== '' : true);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!canSubmit) { setError('Please complete all required fields.'); return; }
        setSubmitting(true);

        // Save doctor profile to sessionStorage
        sessionStorage.setItem('npds_doctor_profile', JSON.stringify({
            name: form.name,
            specialty: form.specialty,
            hospitalName: form.hospitalName,
            eSignature: form.eSignature,
            registeredAt: new Date().toISOString(),
        }));

        // Brief artificial delay for UX
        await new Promise(r => setTimeout(r, 700));
        router.push('/doctor/login');
    };

    return (
        <div className="min-h-screen bg-slate-950 text-slate-200 font-sans relative overflow-hidden">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[300px] bg-emerald-500/5 blur-3xl rounded-full pointer-events-none" />

            <header className="px-8 py-5 border-b border-slate-800 bg-slate-900/60 backdrop-blur-md flex items-center space-x-3 sticky top-0 z-10">
                <Activity className="w-6 h-6 text-emerald-400" />
                <span className="text-slate-100 font-bold">NPDS</span>
                <span className="text-slate-700">/</span>
                <span className="text-slate-400 text-sm">Doctor Registration</span>
            </header>

            <main className="max-w-2xl mx-auto px-6 py-10">
                <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
                    <div className="mb-8">
                        <h1 className="text-2xl font-bold text-slate-100">Create Your Clinician Profile</h1>
                        <p className="text-slate-500 text-sm mt-1.5">
                            This profile will be linked to all sessions you conduct and appears on patient certificates.
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">

                        {/* Full Name */}
                        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
                            <h2 className="text-xs uppercase tracking-widest text-slate-500 font-semibold flex items-center">
                                <User className="w-3.5 h-3.5 mr-2" /> Personal Details
                            </h2>

                            <div>
                                <label className="text-[10px] uppercase tracking-widest text-slate-500 mb-2 block font-medium">Full Name *</label>
                                <input
                                    type="text"
                                    required
                                    autoFocus
                                    placeholder="Dr. Firstname Lastname"
                                    value={form.name}
                                    onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 text-slate-200 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 transition-colors placeholder:text-slate-700"
                                />
                            </div>

                            {/* Specialty */}
                            <div>
                                <label className="text-[10px] uppercase tracking-widest text-slate-500 mb-3 block font-medium">Specialty *</label>
                                <div className="grid grid-cols-2 gap-3">
                                    {(['junior', 'senior'] as const).map(s => (
                                        <button
                                            key={s}
                                            type="button"
                                            onClick={() => setForm(p => ({ ...p, specialty: s }))}
                                            className={`p-4 rounded-xl border-2 text-left transition-all ${
                                                form.specialty === s
                                                    ? 'bg-emerald-950/40 border-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.1)]'
                                                    : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                                            }`}
                                        >
                                            <div className={`text-sm font-semibold capitalize mb-0.5 ${form.specialty === s ? 'text-emerald-300' : 'text-slate-400'}`}>
                                                {s} Psychiatrist
                                            </div>
                                            <div className="text-xs text-slate-600">
                                                {s === 'junior' ? 'Resident / Associate' : 'Attending / Consultant'}
                                            </div>
                                            {s === 'senior' && (
                                                <div className="text-[10px] text-emerald-700 mt-1">Requires e-signature</div>
                                            )}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Hospital / Clinic */}
                        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                            <h2 className="text-xs uppercase tracking-widest text-slate-500 font-semibold mb-5 flex items-center">
                                <Building2 className="w-3.5 h-3.5 mr-2" /> Institution
                            </h2>
                            <div>
                                <label className="text-[10px] uppercase tracking-widest text-slate-500 mb-2 block font-medium">Hospital / Clinic Name *</label>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g. Apollo Institute of Mental Health"
                                    value={form.hospitalName}
                                    onChange={e => setForm(p => ({ ...p, hospitalName: e.target.value }))}
                                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 text-slate-200 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 transition-colors placeholder:text-slate-700"
                                />
                            </div>
                        </div>

                        {/* E-Signature (senior only) */}
                        {isSenior && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                className="bg-slate-900 border border-emerald-900/30 rounded-2xl p-6"
                            >
                                <h2 className="text-xs uppercase tracking-widest text-slate-500 font-semibold mb-2 flex items-center">
                                    <Pen className="w-3.5 h-3.5 mr-2" /> Electronic Signature
                                    <span className="ml-2 text-emerald-600 text-[10px] normal-case tracking-normal">Required for Senior Psychiatrists</span>
                                </h2>
                                <p className="text-slate-600 text-xs mb-4">
                                    This signature will appear on all approved patient certificates you issue.
                                </p>
                                <SignaturePad onChange={sig => setForm(p => ({ ...p, eSignature: sig }))} />
                            </motion.div>
                        )}

                        {error && (
                            <div className="bg-red-950/40 border border-red-900/40 text-red-400 text-sm px-4 py-3 rounded-lg">
                                {error}
                            </div>
                        )}

                        {/* Actions */}
                        <div className="flex items-center justify-between pt-2">
                            <a href="/doctor/entry" className="text-slate-600 hover:text-slate-400 text-sm transition-colors">← Back</a>
                            <button
                                type="submit"
                                disabled={submitting || !canSubmit}
                                className="flex items-center space-x-2 px-8 py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition-all active:scale-[0.98] shadow-lg shadow-emerald-500/10"
                            >
                                {submitting ? (
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                ) : (
                                    <>
                                        <span>Save & Continue to Login</span>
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
