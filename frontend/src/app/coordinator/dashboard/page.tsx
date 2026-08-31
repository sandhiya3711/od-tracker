'use client';

import React, { useEffect, useState } from 'react';
import Sidebar from '@/components/Sidebar';
import StatusBadge from '@/components/StatusBadge';
import ProgressTimeline from '@/components/ProgressTimeline';
import { useAuth } from '@/context/AuthContext';
import {
  FileText,
  Clock,
  CheckCircle,
  AlertTriangle,
  Search,
  Filter,
  Eye,
  Calendar,
  XCircle,
  ExternalLink,
  ChevronRight,
  MessageSquare,
  ClipboardList
} from 'lucide-react';

export default function CoordinatorDashboard() {
  const { user, apiFetch } = useAuth();
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('SUBMITTED'); // Default show submitted/pending

  // Modal Review States
  const [selectedApp, setSelectedApp] = useState<any | null>(null);
  const [remarks, setRemarks] = useState('');
  const [reviewLoading, setReviewLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchApplications();
  }, [statusFilter, yearFilter]);

  const fetchApplications = async () => {
    try {
      setLoading(true);
      let query = '';
      const params = [];
      if (statusFilter) params.push(`status=${statusFilter}`);
      if (yearFilter) params.push(`year=${yearFilter}`);
      if (searchQuery) params.push(`search=${searchQuery}`);
      if (params.length > 0) query = `?${params.join('&')}`;

      const res = await apiFetch(`/applications${query}`);
      if (res.ok) {
        const data = await res.json();
        setApplications(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchApplications();
  };

  const handleReviewAction = async (action: 'APPROVE' | 'REJECT' | 'RETURN') => {
    if (!selectedApp) return;
    if ((action === 'REJECT' || action === 'RETURN') && !remarks.trim()) {
      setError('Please add remarks/reason for rejecting or returning.');
      return;
    }

    try {
      setError('');
      setSuccess('');
      setReviewLoading(true);

      const res = await apiFetch(`/applications/${selectedApp.id}/review`, {
        method: 'POST',
        body: JSON.stringify({ action, remarks })
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to complete review action.');
        return;
      }

      setSuccess(`Action: ${action} successful!`);
      setRemarks('');
      
      // Reload and Close
      setTimeout(() => {
        setSelectedApp(null);
        fetchApplications();
      }, 1000);

    } catch (err) {
      console.error(err);
      setError('Failed to review application.');
    } finally {
      setReviewLoading(false);
    }
  };

  // Stats
  // To get counts, let's fetch all applications for this department without filters
  const [stats, setStats] = useState({ pending: 0, today: 0, approved: 0, returned: 0 });
  
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await apiFetch('/applications');
        if (res.ok) {
          const all = await res.json();
          const p = all.filter((a: any) => a.status === 'SUBMITTED').length;
          const r = all.filter((a: any) => a.status === 'RETURNED').length;
          const a = all.filter((a: any) => ['COORDINATOR_APPROVED', 'HOD_REVIEW', 'APPROVED', 'COMPLETED'].includes(a.status)).length;
          
          // Today's requests
          const todayStr = new Date().toDateString();
          const t = all.filter((a: any) => new Date(a.createdAt).toDateString() === todayStr).length;

          setStats({ pending: p, today: t, approved: a, returned: r });
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchStats();
  }, [applications]);

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      <Sidebar />

      <div className="flex-1 p-8 overflow-y-auto max-h-screen">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-white">
              Coordinator Portal
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Class Coordinator of <strong>{user?.department}</strong> Department. Review pending On-Duty applications.
            </p>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm flex items-center gap-4 hover:border-slate-300 transition-all cursor-pointer" onClick={() => setStatusFilter('SUBMITTED')}>
            <div className="p-3 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-xl">
              <Clock className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Pending Review</span>
              <span className="text-xl font-extrabold text-blue-600 dark:text-blue-400">{stats.pending}</span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm flex items-center gap-4 hover:border-slate-300 transition-all" onClick={() => setStatusFilter('')}>
            <div className="p-3 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-xl">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Today's Requests</span>
              <span className="text-xl font-extrabold text-indigo-600 dark:text-indigo-400">{stats.today}</span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm flex items-center gap-4 hover:border-slate-300 transition-all" onClick={() => setStatusFilter('COORDINATOR_APPROVED')}>
            <div className="p-3 bg-green-50 dark:bg-green-950/40 text-green-600 dark:text-green-400 rounded-xl">
              <CheckCircle className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Recommended</span>
              <span className="text-xl font-extrabold text-green-600 dark:text-green-400">{stats.approved}</span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm flex items-center gap-4 hover:border-slate-300 transition-all" onClick={() => setStatusFilter('RETURNED')}>
            <div className="p-3 bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 rounded-xl">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Returned</span>
              <span className="text-xl font-extrabold text-amber-600 dark:text-amber-400">{stats.returned}</span>
            </div>
          </div>
        </div>

        {/* Filter panel */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl shadow-sm mb-6 flex flex-col md:flex-row gap-4 items-center justify-between">
          <form onSubmit={handleSearch} className="relative w-full md:max-w-md">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              placeholder="Search by student name or register number..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary"
            />
          </form>

          <div className="flex gap-3 w-full md:w-auto">
            <div className="relative">
              <select
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
                className="pl-3 pr-8 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary cursor-pointer"
              >
                <option value="">All Academic Years</option>
                <option value="1">1st Year</option>
                <option value="2">2nd Year</option>
                <option value="3">3rd Year</option>
                <option value="4">4th Year</option>
              </select>
            </div>

            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="pl-3 pr-8 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary cursor-pointer"
              >
                <option value="SUBMITTED">Pending Your Review</option>
                <option value="COORDINATOR_APPROVED">Coordinator Approved</option>
                <option value="RETURNED">Returned</option>
                <option value="COMPLETED">Fully Completed</option>
                <option value="REJECTED_BY_COORDINATOR">Rejected by You</option>
                <option value="">Show All Statuses</option>
              </select>
            </div>
          </div>
        </div>

        {/* List of Applications */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-8 text-center space-y-4">
              <div className="animate-spin w-8 h-8 border-4 border-brand-primary border-t-transparent rounded-full mx-auto"></div>
              <p className="text-slate-400 text-xs font-semibold">Loading department requests...</p>
            </div>
          ) : applications.length === 0 ? (
            <div className="p-12 text-center">
              <FileText className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
              <h3 className="font-bold text-slate-800 dark:text-white">No requests found</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                No On-Duty applications match the selected status or filter constraints.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/50 dark:bg-slate-950/20 border-b border-slate-100 dark:border-slate-800 text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                    <th className="px-6 py-4">Student Details</th>
                    <th className="px-6 py-4">Event Details</th>
                    <th className="px-6 py-4">Dates</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                  {applications.map((app) => (
                    <tr key={app.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-950/10">
                      <td className="px-6 py-4">
                        <div className="font-bold text-slate-800 dark:text-white">{app.student.user.name}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          {app.student.registerNumber} | Year {app.student.year} - {app.student.section}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-800 dark:text-white">{app.eventName}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{app.eventType} - {app.organization}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div>
                          {new Date(app.startDate).toLocaleDateString()} - {new Date(app.endDate).toLocaleDateString()}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{app.fromTime} - {app.toTime}</div>
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={app.status} />
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => {
                            setSelectedApp(app);
                            setRemarks('');
                            setError('');
                          }}
                          className="px-3.5 py-1.5 bg-brand-primary text-white font-bold hover:bg-brand-primary/95 rounded-lg inline-flex items-center gap-1.5 transition-all text-xs"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Review</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Review Modal */}
        {selectedApp && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-6">
            <div className="w-full max-w-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
              {/* Header */}
              <div className="p-6 bg-slate-50 dark:bg-slate-950/40 border-b border-slate-100 dark:border-slate-800/80 flex justify-between items-center">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Review Student OD</span>
                  <h2 className="font-extrabold text-lg text-slate-800 dark:text-white mt-0.5">
                    {selectedApp.student.user.name} ({selectedApp.student.registerNumber})
                  </h2>
                </div>
                <button
                  onClick={() => setSelectedApp(null)}
                  className="px-3 py-1.5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg hover:bg-slate-50 text-xs font-semibold"
                >
                  Close
                </button>
              </div>

              {/* Contents */}
              <div className="flex-1 p-6 space-y-6 overflow-y-auto">
                <ProgressTimeline status={selectedApp.status} />

                {error && (
                  <div className="p-3 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/50 rounded-lg text-xs text-red-600 dark:text-red-400 font-semibold">
                    {error}
                  </div>
                )}
                {success && (
                  <div className="p-3 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-900/50 rounded-lg text-xs text-green-600 dark:text-green-400 font-semibold">
                    {success}
                  </div>
                )}

                {/* Event summary grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 bg-slate-50/50 dark:bg-slate-950/20 p-5 rounded-xl border border-slate-100 dark:border-slate-800 text-xs">
                  <div className="space-y-4">
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Event Name & Organizer</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {selectedApp.eventName} ({selectedApp.organization})
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Dates & Time Range</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200 block mt-0.5">
                        {new Date(selectedApp.startDate).toLocaleDateString()} to {new Date(selectedApp.endDate).toLocaleDateString()} ({selectedApp.fromTime} - {selectedApp.toTime})
                      </span>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Location</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedApp.place}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Reason / Purpose</span>
                      <span className="font-medium text-slate-700 dark:text-slate-300 block mt-1 leading-relaxed bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-2 rounded-lg">
                        {selectedApp.reason}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Additional remarks by student */}
                {selectedApp.remarks && (
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800 text-xs">
                    <span className="font-bold text-slate-600 dark:text-slate-400 block mb-1">Student remarks:</span>
                    <p>{selectedApp.remarks}</p>
                  </div>
                )}

                {/* Proof attachment */}
                {selectedApp.proofUrl && (
                  <div>
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2.5">Proof Document</h3>
                    <a
                      href={`http://localhost:5000${selectedApp.proofUrl}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2.5 border border-slate-200 dark:border-slate-800 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 inline-flex items-center gap-2 text-xs font-semibold text-brand-primary"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>Verify & Download Uploaded Document</span>
                    </a>
                  </div>
                )}

                {/* Review Form Area (Only if status is SUBMITTED) */}
                {selectedApp.status === 'SUBMITTED' ? (
                  <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800/80">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                      Add Coordinator Review Remarks *
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Add comments. Required if returning for correction or rejecting."
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary text-xs"
                    />
                  </div>
                ) : (
                  <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800/80 text-xs">
                    <h3 className="font-bold text-slate-500 uppercase">Reviewer Audit Remarks</h3>
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800">
                      <span className="font-semibold text-slate-600 dark:text-slate-400 block mb-0.5">Your remarks:</span>
                      <p>{selectedApp.coordinatorRemarks || 'No remarks provided.'}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons Footer */}
              {selectedApp.status === 'SUBMITTED' && (
                <div className="p-5 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-col sm:flex-row justify-end gap-3.5">
                  <button
                    onClick={() => handleReviewAction('RETURN')}
                    disabled={reviewLoading}
                    className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all disabled:opacity-50"
                  >
                    <AlertTriangle className="w-4 h-4" />
                    <span>Return for Correction</span>
                  </button>

                  <button
                    onClick={() => handleReviewAction('REJECT')}
                    disabled={reviewLoading}
                    className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all disabled:opacity-50"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Reject Application</span>
                  </button>

                  <button
                    onClick={() => handleReviewAction('APPROVE')}
                    disabled={reviewLoading}
                    className="px-6 py-2.5 bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all disabled:opacity-50 shadow-md shadow-green-600/10"
                  >
                    <CheckCircle className="w-4 h-4" />
                    <span>Approve & Forward</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
