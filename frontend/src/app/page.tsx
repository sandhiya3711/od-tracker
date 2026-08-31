'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { Shield, CheckCircle, FileText, QrCode, ArrowRight } from 'lucide-react';

export default function LandingPage() {
  const { user } = useAuth();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className="flex flex-col min-h-screen bg-gradient-to-tr from-slate-900 via-slate-950 to-slate-900 text-slate-100">
      {/* Header */}
      <header className="px-6 py-4 flex justify-between items-center border-b border-slate-800/80 bg-slate-950/20 backdrop-blur-md sticky top-0 z-50">
        <div className="flex items-center gap-2.5">
          <img src="/public/assets/college-logo.png" alt="Logo" className="w-8 h-8 rounded p-0.5 bg-white" />
          <span className="font-bold text-lg tracking-wider text-brand-success">SmartOD</span>
        </div>
        
        <div>
          {mounted && user ? (
            <Link
              href={
                user.role === 'STUDENT' ? '/student/dashboard' :
                user.role === 'COORDINATOR' ? '/coordinator/dashboard' :
                user.role === 'HOD' ? '/hod/dashboard' : '/admin/dashboard'
              }
              className="px-4 py-2 bg-brand-primary text-white rounded-lg hover:bg-brand-primary/80 transition-all font-semibold text-sm flex items-center gap-1.5"
            >
              <span>Go to Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          ) : (
            <div className="flex gap-4">
              <Link href="/login" className="px-4 py-2 border border-slate-800 text-slate-300 hover:text-white rounded-lg text-sm font-semibold hover:bg-slate-800">
                Log In
              </Link>
              <Link href="/register" className="px-4 py-2 bg-brand-primary text-white hover:bg-brand-primary/80 rounded-lg text-sm font-semibold">
                Register (Student)
              </Link>
            </div>
          )}
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 flex flex-col justify-center items-center px-6 py-16 text-center max-w-4xl mx-auto gap-8">
        <div className="space-y-4">
          <span className="px-3 py-1 bg-brand-primary/20 text-brand-success text-xs font-bold uppercase tracking-widest rounded-full border border-brand-primary/30">
            College Automation System
          </span>
          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-200 to-brand-success bg-clip-text text-transparent mt-2">
            SmartOD - Digital On-Duty Tracker
          </h1>
          <p className="text-lg text-slate-400 max-w-2xl mx-auto mt-4 font-medium leading-relaxed">
            Replace the slow, paper-based college On-Duty approval process with a secure, automated digital workflow. Connect students, coordinators, and HODs instantly.
          </p>
        </div>

        {/* Call to Actions */}
        <div className="flex flex-col sm:flex-row gap-4 mt-2">
          <Link
            href="/login"
            className="px-8 py-3.5 bg-brand-primary text-white text-base font-bold rounded-xl shadow-lg hover:bg-brand-primary/95 transition-all flex items-center justify-center gap-2 group"
          >
            <span>Enter Portal</span>
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </Link>
          <Link
            href="/register"
            className="px-8 py-3.5 bg-slate-900 hover:bg-slate-800 text-slate-200 text-base font-bold rounded-xl border border-slate-800 flex items-center justify-center"
          >
            Create Student Account
          </Link>
        </div>

        {/* Feature Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 w-full mt-12">
          <div className="p-6 bg-slate-900/60 border border-slate-800 rounded-2xl text-left flex flex-col gap-3 shadow-md hover:border-brand-primary/30 transition-all">
            <div className="p-3 bg-brand-primary/20 text-brand-primary w-fit rounded-xl">
              <FileText className="w-5 h-5 text-blue-400" />
            </div>
            <h3 className="font-bold text-sm">Paperless Submission</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Students fill application forms online and attach PDF/image certificates directly as digital proof.
            </p>
          </div>

          <div className="p-6 bg-slate-900/60 border border-slate-800 rounded-2xl text-left flex flex-col gap-3 shadow-md hover:border-brand-primary/30 transition-all">
            <div className="p-3 bg-brand-secondary/20 text-brand-secondary w-fit rounded-xl">
              <CheckCircle className="w-5 h-5 text-teal-400" />
            </div>
            <h3 className="font-bold text-sm">2-Step Verification</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Applications auto-forward to assigned Class Coordinators and then to the HOD for online approval.
            </p>
          </div>

          <div className="p-6 bg-slate-900/60 border border-slate-800 rounded-2xl text-left flex flex-col gap-3 shadow-md hover:border-brand-primary/30 transition-all">
            <div className="p-3 bg-yellow-500/20 text-yellow-500 w-fit rounded-xl">
              <Shield className="w-5 h-5 text-yellow-400" />
            </div>
            <h3 className="font-bold text-sm">Digital Signatures</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Approved letters contain HOD digital sign validation, making approvals authoritative and secure.
            </p>
          </div>

          <div className="p-6 bg-slate-900/60 border border-slate-800 rounded-2xl text-left flex flex-col gap-3 shadow-md hover:border-brand-primary/30 transition-all">
            <div className="p-3 bg-emerald-500/20 text-emerald-500 w-fit rounded-xl">
              <QrCode className="w-5 h-5 text-emerald-400" />
            </div>
            <h3 className="font-bold text-sm">QR Code Validation</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Printed letters embed a verification QR code that links to a public authenticity portal.
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-8 text-center text-xs text-slate-500 border-t border-slate-900">
        <p>© 2026 Easwari Engineering College. All rights reserved.</p>
        <p className="mt-1 font-semibold text-slate-600">SmartOD Tracker System</p>
      </footer>
    </div>
  );
}
