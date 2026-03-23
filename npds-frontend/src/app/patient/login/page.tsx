'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ShieldCheck, CreditCard, Calendar, ShieldAlert } from 'lucide-react';

export default function PatientLogin() {
    const router = useRouter();
    const [patientId, setPatientId] = useState('');
    const [dateOfBirth, setDateOfBirth] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        await new Promise(resolve => setTimeout(resolve, 900));

        const normalized = patientId.toUpperCase().trim();
        const idPattern = /^PT-\d{4}$/;

        if (!idPattern.test(normalized)) {
            setError('Invalid Patient ID format. Expected format: PT-XXXX (e.g. PT-8942)');
            setLoading(false);
            return;
        }

        if (!dateOfBirth) {
            setError('Please enter your date of birth for identity verification.');
            setLoading(false);
            return;
        }

        sessionStorage.setItem('npds_patient_auth', JSON.stringify({
            patientId: normalized,
            timestamp: Date.now(),
        }));
        router.push(`/patient/${normalized}`);

    };

    return (
        <div
            className="min-h-screen bg-slate-950 text-slate-200 font-sans flex items-center justify-center p-8 relative overflow-hidden"
            style={{ backgroundImage: 'radial-gradient(circle at 50% 0%, rgba(56,189,248,0.08), transparent 60%)' }}
        >
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-sky-500/5 blur-3xl rounded-full pointer-events-none" />

            <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
                className="w-full max-w-md relative z-10"
            >
                {/* Brand header */}
                <div className="text-center mb-10">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-sky-950/60 border border-sky-900/50 mb-5 shadow-lg shadow-sky-900/20">
                        <ShieldCheck className="w-8 h-8 text-sky-400" />
                    </div>
                    <h1 className="text-2xl font-bold text-slate-100 tracking-wide">Patient Portal</h1>
                    <p className="text-slate-500 mt-1.5 text-sm">Access your NPDS diagnostic report securely</p>
                </div>

                {/* Card */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl shadow-black/40">
                    <div className="flex items-center space-x-2 mb-7">
                        <span className="w-2 h-2 rounded-full bg-sky-500 shadow-[0_0_8px_rgba(56,189,248,0.7)]" />
                        <h2 className="text-slate-300 font-semibold tracking-wide text-sm uppercase">Secure Patient Access</h2>
                    </div>

                    <form onSubmit={handleLogin} className="space-y-5">
                        <div>
                            <label className="text-[10px] uppercase tracking-widest text-slate-500 mb-2 block font-medium">
                                Patient ID
                            </label>
                            <div className="relative">
                                <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" />
                                <input
                                    type="text"
                                    value={patientId}
                                    onChange={e => setPatientId(e.target.value)}
                                    required
                                    autoFocus
                                    placeholder="PT-8942"
                                    className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-10 pr-4 py-3 text-slate-200 text-sm focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500/30 transition-colors placeholder:text-slate-700 font-mono tracking-wider uppercase"
                                />
                            </div>
                            <p className="text-slate-700 text-xs mt-1.5 ml-1">
                                Your Patient ID was provided by your clinician (format: PT-XXXX)
                            </p>
                        </div>

                        <div>
                            <label className="text-[10px] uppercase tracking-widest text-slate-500 mb-2 block font-medium">
                                Date of Birth (Verification)
                            </label>
                            <div className="relative">
                                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" />
                                <input
                                    type="date"
                                    value={dateOfBirth}
                                    onChange={e => setDateOfBirth(e.target.value)}
                                    required
                                    className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-10 pr-4 py-3 text-slate-300 text-sm focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500/30 transition-colors"
                                />
                            </div>
                        </div>

                        {error && (
                            <motion.div
                                initial={{ opacity: 0, y: -4 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="flex items-start space-x-3 bg-red-950/40 border border-red-900/50 text-red-400 text-sm px-4 py-3 rounded-lg"
                            >
                                <ShieldAlert className="w-4 h-4 flex-shrink-0 mt-0.5" />
                                <span>{error}</span>
                            </motion.div>
                        )}

                        <button
                            type="submit"
                            disabled={loading || !patientId || !dateOfBirth}
                            className="w-full bg-sky-600 hover:bg-sky-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-lg transition-all active:scale-[0.98] flex items-center justify-center shadow-lg shadow-sky-500/10"
                        >
                            {loading ? (
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            ) : (
                                'Access My Report'
                            )}
                        </button>
                    </form>

                    <div className="mt-7 pt-6 border-t border-slate-800">
                        <p className="text-slate-700 text-xs text-center">
                            Demo: use Patient ID{' '}
                            <span className="text-slate-500 font-mono">PT-8942</span>{' '}
                            with any date of birth
                        </p>
                    </div>
                </div>

                <div className="mt-8 text-center">
                    <a href="/" className="text-slate-600 hover:text-slate-400 text-sm transition-colors">
                        ← Back to Portal Selection
                    </a>
                </div>
            </motion.div>
        </div>
    );
}
