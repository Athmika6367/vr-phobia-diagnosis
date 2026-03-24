'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Activity, Lock, User, Eye, EyeOff, ShieldAlert } from 'lucide-react';

const VALID_CREDENTIALS = [
    { username: 'dr.sharma', password: 'npds2024' },
    { username: 'doctor', password: 'npds2024' },
];

export default function DoctorLogin() {
    const router = useRouter();
    const [credentials, setCredentials] = useState({ username: '', password: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        await new Promise(resolve => setTimeout(resolve, 900));

        const isValid = VALID_CREDENTIALS.some(
            c => c.username === credentials.username && c.password === credentials.password
        );

        if (isValid) {
            sessionStorage.setItem('npds_doctor_auth', JSON.stringify({
                username: credentials.username,
                timestamp: Date.now(),
            }));
            // Clear any previous intake so fresh session starts fresh
            sessionStorage.removeItem('npds_patient_intake');
            
            try {
                await fetch('http://127.0.0.1:8000/start-calibration', { method: 'POST' });
            } catch (err) {
                console.error('Failed to remotely trigger calibration:', err);
            }
            
            router.push('/doctor/intake');
        } else {
            setError('Invalid credentials. Please verify your username and password.');
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-950 text-slate-200 font-sans flex items-center justify-center p-8 relative overflow-hidden">
            {/* Ambient glow */}
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-950/20 via-transparent to-transparent pointer-events-none" />
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-emerald-500/5 blur-3xl rounded-full pointer-events-none" />

            <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
                className="w-full max-w-md relative z-10"
            >
                {/* Brand header */}
                <div className="text-center mb-10">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-emerald-950/60 border border-emerald-900/50 mb-5 shadow-lg shadow-emerald-900/20">
                        <Activity className="w-8 h-8 text-emerald-400" />
                    </div>
                    <h1 className="text-2xl font-bold text-slate-100 tracking-wide">NPDS Clinical Portal</h1>
                    <p className="text-slate-500 mt-1.5 text-sm">Authorized Medical Personnel Only</p>
                </div>

                {/* Card */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl shadow-black/40">
                    <div className="flex items-center space-x-2 mb-7">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.7)]" />
                        <h2 className="text-slate-300 font-semibold tracking-wide text-sm uppercase">Doctor Authentication</h2>
                    </div>

                    <form onSubmit={handleLogin} className="space-y-5">
                        <div>
                            <label className="text-[10px] uppercase tracking-widest text-slate-500 mb-2 block font-medium">
                                Practitioner ID / Username
                            </label>
                            <div className="relative">
                                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" />
                                <input
                                    type="text"
                                    value={credentials.username}
                                    onChange={e => setCredentials(p => ({ ...p, username: e.target.value }))}
                                    required
                                    autoFocus
                                    placeholder="dr.username"
                                    className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-10 pr-4 py-3 text-slate-200 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30 transition-colors placeholder:text-slate-700"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="text-[10px] uppercase tracking-widest text-slate-500 mb-2 block font-medium">
                                Security Passphrase
                            </label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" />
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    value={credentials.password}
                                    onChange={e => setCredentials(p => ({ ...p, password: e.target.value }))}
                                    required
                                    placeholder="••••••••"
                                    className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-10 pr-12 py-3 text-slate-200 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30 transition-colors placeholder:text-slate-700"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(p => !p)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-600 hover:text-slate-400 transition-colors"
                                    tabIndex={-1}
                                >
                                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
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
                            disabled={loading || !credentials.username || !credentials.password}
                            className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-lg transition-all active:scale-[0.98] flex items-center justify-center shadow-lg shadow-emerald-500/10"
                        >
                            {loading ? (
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            ) : (
                                'Access Clinical Dashboard'
                            )}
                        </button>
                    </form>

                    <div className="mt-7 pt-6 border-t border-slate-800">
                        <p className="text-slate-700 text-xs text-center">
                            Demo credentials:{' '}
                            <span className="text-slate-500 font-mono">doctor</span>
                            {' / '}
                            <span className="text-slate-500 font-mono">npds2024</span>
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
