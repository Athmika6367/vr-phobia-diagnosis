'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Activity, UserPlus, LogIn, Stethoscope } from 'lucide-react';

export default function DoctorEntry() {
    const router = useRouter();

    // If already fully logged in, go straight to dashboard
    useEffect(() => {
        const auth = sessionStorage.getItem('npds_doctor_auth');
        const intake = sessionStorage.getItem('npds_patient_intake');
        if (auth && intake) { router.replace('/doctor'); return; }
        if (auth) { router.replace('/doctor/intake'); return; }
    }, [router]);

    return (
        <div className="min-h-screen bg-slate-950 text-slate-200 font-sans flex items-center justify-center p-8 relative overflow-hidden">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[300px] bg-emerald-500/5 blur-3xl rounded-full pointer-events-none" />

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="w-full max-w-lg relative z-10"
            >
                {/* Brand */}
                <div className="text-center mb-12">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-emerald-950/60 border border-emerald-900/40 mb-5">
                        <Activity className="w-8 h-8 text-emerald-400" />
                    </div>
                    <h1 className="text-2xl font-bold text-slate-100">NPDS Clinical Portal</h1>
                    <p className="text-slate-500 mt-1.5 text-sm">Doctor Access</p>
                </div>

                <div className="space-y-4">
                    {/* New User */}
                    <motion.button
                        whileHover={{ scale: 1.01 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => router.push('/doctor/register')}
                        className="w-full bg-slate-900 hover:bg-emerald-950/30 border border-slate-800 hover:border-emerald-800/50 rounded-2xl p-6 text-left transition-all group flex items-start space-x-5"
                    >
                        <div className="bg-emerald-950/60 border border-emerald-900/40 p-3 rounded-xl flex-shrink-0 group-hover:border-emerald-700/50 transition-colors">
                            <UserPlus className="w-6 h-6 text-emerald-400" />
                        </div>
                        <div>
                            <h2 className="text-slate-100 font-semibold text-lg group-hover:text-emerald-300 transition-colors">New User</h2>
                            <p className="text-slate-500 text-sm mt-1 leading-relaxed">
                                First time here? Register your profile — name, specialty, e-signature, and clinic details.
                            </p>
                            <span className="inline-block mt-3 text-emerald-500 text-xs font-bold tracking-widest uppercase">Create Profile →</span>
                        </div>
                    </motion.button>

                    {/* Existing User */}
                    <motion.button
                        whileHover={{ scale: 1.01 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => router.push('/doctor/login')}
                        className="w-full bg-slate-900 hover:bg-slate-800/60 border border-slate-800 hover:border-slate-700 rounded-2xl p-6 text-left transition-all group flex items-start space-x-5"
                    >
                        <div className="bg-slate-800 border border-slate-700 p-3 rounded-xl flex-shrink-0 group-hover:border-slate-600 transition-colors">
                            <LogIn className="w-6 h-6 text-slate-400 group-hover:text-slate-200 transition-colors" />
                        </div>
                        <div>
                            <h2 className="text-slate-100 font-semibold text-lg group-hover:text-slate-50 transition-colors">Existing User</h2>
                            <p className="text-slate-500 text-sm mt-1 leading-relaxed">
                                Already registered? Sign in with your credentials to access the clinical dashboard.
                            </p>
                            <span className="inline-block mt-3 text-slate-500 group-hover:text-slate-300 text-xs font-bold tracking-widest uppercase transition-colors">Sign In →</span>
                        </div>
                    </motion.button>
                </div>

                <div className="mt-10 text-center">
                    <div className="flex items-center justify-center space-x-2 text-slate-700 text-xs">
                        <Stethoscope className="w-3.5 h-3.5" />
                        <span>Authorized clinical personnel only · NPDS v2.1</span>
                    </div>
                </div>

                <div className="mt-6 text-center">
                    <a href="/" className="text-slate-700 hover:text-slate-500 text-sm transition-colors">← Back to Home</a>
                </div>
            </motion.div>
        </div>
    );
}
