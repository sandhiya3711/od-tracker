'use client';

import React from 'react';

interface StatusBadgeProps {
  status: string;
}

export default function StatusBadge({ status }: StatusBadgeProps) {
  const getStyles = () => {
    switch (status) {
      case 'DRAFT':
        return 'bg-slate-100 text-slate-700 dark:bg-slate-800/80 dark:text-slate-300';
      case 'SUBMITTED':
      case 'COORDINATOR_REVIEW':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300';
      case 'RETURNED':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300';
      case 'COORDINATOR_APPROVED':
      case 'HOD_REVIEW':
        return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300';
      case 'REJECTED_BY_COORDINATOR':
      case 'REJECTED_BY_HOD':
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300';
      case 'APPROVED':
        return 'bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-300';
      case 'COMPLETED':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300';
      default:
        return 'bg-slate-100 text-slate-700';
    }
  };

  const getLabel = () => {
    switch (status) {
      case 'COORDINATOR_REVIEW':
        return 'Under Coordinator Review';
      case 'COORDINATOR_APPROVED':
      case 'HOD_REVIEW':
        return 'Pending HOD Approval';
      case 'REJECTED_BY_COORDINATOR':
        return 'Coordinator Rejected';
      case 'REJECTED_BY_HOD':
        return 'HOD Rejected';
      default:
        return status.replace(/_/g, ' ');
    }
  };

  return (
    <span className={`px-2.5 py-1 rounded-full text-xs font-bold tracking-wide uppercase ${getStyles()}`}>
      {getLabel()}
    </span>
  );
}
