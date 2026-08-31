'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { ShieldCheck, XCircle, Calendar, User, FileText, CheckCircle2, Bookmark } from 'lucide-react';

export default function VerificationPage() {
  const params = useParams();
  const token = params?.id;

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (token) {
      verifyToken(token.toString());
    }
  }, [token]);

  const verifyToken = async (tk: string) => {
    try {
      setLoading(true);
      const res = await fetch(`http://localhost:5000/api/verify/${tk}`);
      const result = await res.json();
      
      if (!res.ok) {
        setError(result.error || 'Failed to verify certificate.');
        return;
      }
      
      setData(result);
    } catch (err) {
      console.error(err);
      setError('Could not connect to verification server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-900 text-slate-100 items-center justify-center p-6 relative">
      {/* Background decoration */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(16,185,129,0.1),rgba(255,255,255,0))] -z-10" />

      {loading ? (
        <div className="text-center space-y-4">
          <div className="animate-spin w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full mx-auto"></div>
          <p className="text-slate-400 text-sm font-semibold">Verifying On-Duty authenticity...</p>
        </div>
      ) : error ? (
        <div className="w-full max-w-md bg-slate-950/80 border border-red-500/30 rounded-2xl p-8 text-center space-y-4 shadow-xl">
          <XCircle className="w-16 h-16 text-red-500 mx-auto" />
          <h2 className="text-xl font-bold tracking-tight text-white">Verification Failed</h2>
          <p className="text-xs text-slate-400 leading-relaxed">{error}</p>
          <div className="pt-4">
            <button
              onClick={() => token && verifyToken(token.toString())}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition-all"
            >
              Try Again
            </button>
          </div>
        </div>
      ) : (
        data && (
          <div className="w-full max-w-2xl bg-slate-950/80 border border-slate-800 rounded-3xl p-8 shadow-2xl flex flex-col items-center relative">
            
            {/* Top Certificate Badges */}
            <div className="flex flex-col items-center gap-3 text-center mb-8">
              <ShieldCheck className="w-16 h-16 text-emerald-400 filter drop-shadow-[0_0_15px_rgba(16,185,129,0.3)] animate-pulse" />
              <div>
                <span className="px-3 py-1 bg-emerald-500/20 text-emerald-400 text-[10px] font-bold uppercase tracking-widest rounded-full border border-emerald-500/30">
                  Document Verified
                </span>
                <h2 className="text-2xl font-extrabold tracking-tight mt-3 text-white">EASWARI ENGINEERING COLLEGE</h2>
                <p className="text-xs text-slate-400 mt-1 uppercase font-bold tracking-wider">OFFICIAL ON-DUTY VALIDATION RECORD</p>
              </div>
            </div>

            {/* Verification card grid */}
            <div className="w-full bg-slate-900/60 border border-slate-800/80 rounded-2xl p-6 space-y-6 text-xs mb-6">
              
              {/* Row 1: Student Information */}
              <div>
                <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-brand-primary" />
                  <span>Student Details</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-slate-300">
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">Name</span>
                    <span className="font-bold text-sm text-white mt-0.5 block">{data.studentName}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">Register Number</span>
                    <span className="font-bold text-sm text-white mt-0.5 block">{data.registerNumber}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">Department</span>
                    <span className="font-semibold block">{data.department}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">Year / Section</span>
                    <span className="font-semibold block">Year {data.year} - Section {data.section}</span>
                  </div>
                </div>
              </div>

              {/* Divider */}
              <div className="h-[1px] bg-slate-800" />

              {/* Row 2: Event Information */}
              <div>
                <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                  <Bookmark className="w-3.5 h-3.5 text-brand-primary" />
                  <span>Approved Event Details</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-slate-300">
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">Event Name</span>
                    <span className="font-bold text-sm text-white mt-0.5 block">{data.eventName}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">Organizer</span>
                    <span className="font-semibold block">{data.organization}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">Event Duration</span>
                    <span className="font-semibold flex items-center gap-1.5 mt-0.5">
                      <Calendar className="w-3.5 h-3.5 text-brand-primary" />
                      {new Date(data.startDate).toLocaleDateString()} to {new Date(data.endDate).toLocaleDateString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">Location</span>
                    <span className="font-semibold block">{data.place}</span>
                  </div>
                </div>
              </div>

              {/* Divider */}
              <div className="h-[1px] bg-slate-800" />

              {/* Approval status stamp */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-950/40 p-4 border border-slate-800 rounded-xl">
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">Approval Stamp</span>
                  <span className="font-bold text-emerald-400 mt-1 flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>APPROVED & VERIFIED</span>
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">Approval Date</span>
                  <span className="font-semibold text-slate-300 mt-0.5 block">
                    {data.approvedDate ? new Date(data.approvedDate).toLocaleString() : 'N/A'}
                  </span>
                </div>
              </div>
            </div>

            <div className="text-[10px] text-slate-500 text-center max-w-md mt-2">
              Verification ID: <span className="font-bold text-slate-400 font-mono">{data.verificationId}</span>
              <p className="mt-2 leading-relaxed">This record represents a live validation from the college ERP database. Any discrepancy should be reported to the academic cell.</p>
            </div>
          </div>
        )
      )}
    </div>
  );
}
