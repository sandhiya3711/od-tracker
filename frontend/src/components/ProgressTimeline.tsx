'use client';

import React from 'react';
import { Check, AlertTriangle, XCircle, Clock } from 'lucide-react';

interface ProgressTimelineProps {
  status: string;
}

export default function ProgressTimeline({ status }: ProgressTimelineProps) {
  // Define steps
  // 1: Draft / Submitted
  // 2: Coordinator Approved (HOD Review)
  // 3: HOD Approved
  // 4: Completed (PDF Generated)
  
  const getStepState = (step: number) => {
    // Returns 'completed', 'active', 'inactive', 'failed', 'returned'
    switch (step) {
      case 1:
        if (status === 'DRAFT') return 'returned';
        if (status === 'RETURNED') return 'returned';
        return 'completed';
      case 2:
        if (status === 'REJECTED_BY_COORDINATOR') return 'failed';
        if (status === 'SUBMITTED') return 'active';
        if (['COORDINATOR_APPROVED', 'HOD_REVIEW', 'APPROVED', 'COMPLETED'].includes(status)) return 'completed';
        return 'inactive';
      case 3:
        if (status === 'REJECTED_BY_HOD') return 'failed';
        if (status === 'COORDINATOR_APPROVED' || status === 'HOD_REVIEW') return 'active';
        if (['APPROVED', 'COMPLETED'].includes(status)) return 'completed';
        return 'inactive';
      case 4:
        if (status === 'COMPLETED') return 'completed';
        if (status === 'APPROVED') return 'active';
        return 'inactive';
      default:
        return 'inactive';
    }
  };

  const steps = [
    { label: 'Apply/Submit', desc: status === 'RETURNED' ? 'Returned for correction' : 'Application filed' },
    { label: 'Coordinator Review', desc: status === 'REJECTED_BY_COORDINATOR' ? 'Rejected' : 'Department recommendation' },
    { label: 'HOD Review', desc: status === 'REJECTED_BY_HOD' ? 'Rejected' : 'Final sign-off' },
    { label: 'Letter Generated', desc: 'Ready to print' }
  ];

  return (
    <div className="w-full py-6 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm">
      <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 mb-6 uppercase tracking-wider">
        Approval Track Timeline
      </h3>

      <div className="relative flex justify-between items-center w-full max-w-3xl mx-auto">
        {/* Connecting Lines */}
        <div className="absolute top-1/2 left-0 right-0 h-1 bg-slate-100 dark:bg-slate-800 -translate-y-1/2 -z-10 rounded">
          <div
            className="h-full bg-brand-primary rounded transition-all duration-500"
            style={{
              width:
                status === 'COMPLETED' ? '100%' :
                status === 'APPROVED' ? '75%' :
                ['COORDINATOR_APPROVED', 'HOD_REVIEW'].includes(status) ? '50%' :
                status === 'SUBMITTED' ? '25%' : '0%'
            }}
          />
        </div>

        {/* Step Circles */}
        {steps.map((s, idx) => {
          const stepNum = idx + 1;
          const state = getStepState(stepNum);

          return (
            <div key={idx} className="flex flex-col items-center">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center border-2 font-bold text-sm shadow-sm transition-all duration-300 ${
                  state === 'completed'
                    ? 'bg-brand-success border-brand-success text-white'
                    : state === 'active'
                    ? 'bg-brand-primary border-brand-primary text-white ring-4 ring-brand-primary/20 animate-pulse'
                    : state === 'returned'
                    ? 'bg-brand-accent border-brand-accent text-white ring-4 ring-brand-accent/20'
                    : state === 'failed'
                    ? 'bg-brand-error border-brand-error text-white'
                    : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-400'
                }`}
              >
                {state === 'completed' ? (
                  <Check className="w-5 h-5" />
                ) : state === 'failed' ? (
                  <XCircle className="w-5 h-5" />
                ) : state === 'returned' ? (
                  <AlertTriangle className="w-5 h-5" />
                ) : state === 'active' ? (
                  <Clock className="w-5 h-5" />
                ) : (
                  <span>{stepNum}</span>
                )}
              </div>

              {/* Step Info */}
              <div className="mt-3 text-center max-w-[120px]">
                <h4 className={`text-xs font-bold ${state !== 'inactive' ? 'text-slate-800 dark:text-slate-200' : 'text-slate-400'}`}>
                  {s.label}
                </h4>
                <p className="text-[10px] text-slate-400 mt-0.5 leading-tight font-medium">
                  {s.desc}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
