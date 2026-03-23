'use client';

import { useRouter } from 'next/navigation';
import { ShieldCheck, Stethoscope, CheckCircle2, AlertTriangle, FlaskConical } from 'lucide-react';

export default function Home() {
    const router = useRouter();

    const launchDemo = (mode: 'safe' | 'risk') => {
        const demoId = mode === 'safe' ? 'DEMO-SAFE' : 'DEMO-RISK';
        sessionStorage.setItem('npds_patient_auth', JSON.stringify({ patientId: demoId, timestamp: Date.now() }));
        router.push(`/patient/${demoId}`);
    };

    return (
        <div className="min-h-screen bg-slate-950 text-slate-200 font-sans flex items-center justify-center p-8">
            <div className="max-w-3xl w-full">
                <h1 className="text-4xl font-light tracking-wider text-center text-slate-100 mb-3">
                    Neuro-Adaptive Phobia Diagnostic System
                    <span className="text-emerald-500 font-bold block mt-2 text-2xl">NPDS v2.1</span>
                </h1>
                <p className="text-slate-400 text-center mb-14 text-base">
                    Select your portal to continue.
                </p>

                {/* Main portals */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">

                    <button onClick={() => router.push('/doctor/entry')} className="group text-left">
                        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 hover:bg-emerald-950/20 hover:border-emerald-900/40 transition-all duration-300 relative overflow-hidden h-full">
                            <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity">
                                <Stethoscope className="w-32 h-32 text-emerald-500" />
                            </div>
                            <div className="relative z-10 flex flex-col h-full justify-between">
                                <div>
                                    <h2 className="text-2xl font-light tracking-wide text-slate-200 group-hover:text-emerald-400 transition-colors">Doctor Portal</h2>
                                    <p className="text-slate-500 mt-4 leading-relaxed group-hover:text-slate-400">
                                        High-density clinical telemetry dashboard. Monitor live biofeedback matrices, VR tracking, and authorize patient clearance.
                                    </p>
                                </div>
                                <div className="mt-8">
                                    <span className="text-emerald-500 text-sm font-bold tracking-widest uppercase">Enter Secure Portal →</span>
                                </div>
                            </div>
                        </div>
                    </button>

                    <button onClick={() => router.push('/patient/login')} className="group text-left">
                        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 hover:bg-sky-950/20 hover:border-sky-900/40 transition-all duration-300 relative overflow-hidden h-full">
                            <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity">
                                <ShieldCheck className="w-32 h-32 text-sky-500" />
                            </div>
                            <div className="relative z-10 flex flex-col h-full justify-between">
                                <div>
                                    <h2 className="text-2xl font-light tracking-wide text-slate-200 group-hover:text-sky-400 transition-colors">Patient Portal</h2>
                                    <p className="text-slate-500 mt-4 leading-relaxed group-hover:text-slate-400">
                                        Empathetic insight and exposure history. Review your bioresonance profile, the Timeline of Courage, and download official reports.
                                    </p>
                                </div>
                                <div className="mt-8">
                                    <span className="text-sky-500 text-sm font-bold tracking-widest uppercase">Access Your Report →</span>
                                </div>
                            </div>
                        </div>
                    </button>

                </div>

                {/* Demo Scenarios */}
                <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6">
                    <div className="flex items-center space-x-2 mb-4">
                        <FlaskConical className="w-4 h-4 text-slate-500" />
                        <h3 className="text-slate-500 text-xs uppercase tracking-widest font-semibold">Demo Scenarios</h3>
                        <span className="text-slate-700 text-xs ml-auto">No login required</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                        <button
                            onClick={() => launchDemo('safe')}
                            className="group flex items-start space-x-4 p-4 rounded-xl bg-emerald-950/20 border border-emerald-900/30 hover:border-emerald-700/50 hover:bg-emerald-950/40 transition-all text-left"
                        >
                            <div className="bg-emerald-900/40 p-2 rounded-lg flex-shrink-0 mt-0.5">
                                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                            </div>
                            <div>
                                <div className="text-emerald-300 font-semibold text-sm">Safe Patient</div>
                                <div className="text-slate-500 text-xs mt-0.5 leading-relaxed">
                                    Normal heart rate throughout exposure. Patient clears the assessment and receives a downloadable certificate.
                                </div>
                            </div>
                        </button>

                        <button
                            onClick={() => launchDemo('risk')}
                            className="group flex items-start space-x-4 p-4 rounded-xl bg-red-950/20 border border-red-900/30 hover:border-red-700/50 hover:bg-red-950/40 transition-all text-left"
                        >
                            <div className="bg-red-900/40 p-2 rounded-lg flex-shrink-0 mt-0.5">
                                <AlertTriangle className="w-5 h-5 text-red-400" />
                            </div>
                            <div>
                                <div className="text-red-300 font-semibold text-sm">At-Risk Patient</div>
                                <div className="text-slate-500 text-xs mt-0.5 leading-relaxed">
                                    Acute tachycardia detected mid-exposure. AI analysis generated. Therapy recommended, certificate locked.
                                </div>
                            </div>
                        </button>

                    </div>
                </div>

            </div>
        </div>
    );
}
