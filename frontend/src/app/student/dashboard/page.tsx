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
  XCircle,
  AlertTriangle,
  Search,
  Filter,
  Eye,
  Download,
  Calendar,
  MapPin,
  MessageSquare,
  ChevronRight,
  ExternalLink
} from 'lucide-react';
import Link from 'next/link';

export default function StudentDashboard() {
  const { user, apiFetch } = useAuth();
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  
  // Detail Modal State
  const [selectedApp, setSelectedApp] = useState<any | null>(null);

  useEffect(() => {
    fetchApplications();
  }, [statusFilter]);

  const fetchApplications = async () => {
    try {
      setLoading(true);
      let query = '';
      const params = [];
      if (statusFilter) params.push(`status=${statusFilter}`);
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

  // Stats Counters
  const total = applications.length;
  const pending = applications.filter(a => ['SUBMITTED', 'COORDINATOR_APPROVED', 'HOD_REVIEW'].includes(a.status)).length;
  const approved = applications.filter(a => ['APPROVED', 'COMPLETED'].includes(a.status)).length;
  const rejected = applications.filter(a => ['REJECTED_BY_COORDINATOR', 'REJECTED_BY_HOD'].includes(a.status)).length;
  const returned = applications.filter(a => a.status === 'RETURNED').length;

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      <Sidebar />
      
      <div className="flex-1 p-8 overflow-y-auto max-h-screen">
        {/* Top greeting */}
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-white">
              Student Dashboard
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Welcome back, {user?.name}. Register Number: {user?.studentDetails?.registerNumber}
            </p>
          </div>
          <Link
            href="/student/apply"
            className="px-4 py-2.5 bg-brand-primary hover:bg-brand-primary/95 text-white rounded-xl text-sm font-bold shadow-md shadow-brand-primary/10 transition-all text-center"
          >
            Apply for On-Duty
          </Link>
        </div>

        {/* Stats Cards Grid */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm flex items-center gap-4 hover:border-slate-300 dark:hover:border-slate-700 transition-all">
            <div className="p-3 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Total</span>
              <span className="text-xl font-extrabold">{total}</span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm flex items-center gap-4 hover:border-slate-300 dark:hover:border-slate-700 transition-all">
            <div className="p-3 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-xl">
              <Clock className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Pending</span>
              <span className="text-xl font-extrabold text-blue-600 dark:text-blue-400">{pending}</span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm flex items-center gap-4 hover:border-slate-300 dark:hover:border-slate-700 transition-all">
            <div className="p-3 bg-green-50 dark:bg-green-950/40 text-green-600 dark:text-green-400 rounded-xl">
              <CheckCircle className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Approved</span>
              <span className="text-xl font-extrabold text-green-600 dark:text-green-400">{approved}</span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm flex items-center gap-4 hover:border-slate-300 dark:hover:border-slate-700 transition-all">
            <div className="p-3 bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 rounded-xl">
              <XCircle className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Rejected</span>
              <span className="text-xl font-extrabold text-red-600 dark:text-red-400">{rejected}</span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm flex items-center gap-4 hover:border-slate-300 dark:hover:border-slate-700 transition-all">
            <div className="p-3 bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 rounded-xl">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Returned</span>
              <span className="text-xl font-extrabold text-amber-600 dark:text-amber-400">{returned}</span>
            </div>
          </div>
        </div>

        {/* Filter and Search Panel */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl shadow-sm mb-6 flex flex-col md:flex-row gap-4 items-center justify-between">
          <form onSubmit={handleSearch} className="relative w-full md:max-w-md">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              placeholder="Search by event name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary"
            />
          </form>

          <div className="flex gap-3 w-full md:w-auto">
            <div className="relative flex-1 md:flex-none">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                <Filter className="w-4 h-4" />
              </span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full pl-9 pr-8 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary appearance-none cursor-pointer"
              >
                <option value="">All Statuses</option>
                <option value="DRAFT">Draft</option>
                <option value="SUBMITTED">Submitted</option>
                <option value="RETURNED">Returned</option>
                <option value="COORDINATOR_APPROVED">Pending HOD Approval</option>
                <option value="COMPLETED">Completed/Approved</option>
                <option value="REJECTED_BY_COORDINATOR">Rejected by Coordinator</option>
                <option value="REJECTED_BY_HOD">Rejected by HOD</option>
              </select>
            </div>
            
            <button onClick={fetchApplications} className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl text-sm font-semibold transition-all">
              Reload
            </button>
          </div>
        </div>

        {/* Applications List */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-8 text-center space-y-4">
              <div className="animate-spin w-8 h-8 border-4 border-brand-primary border-t-transparent rounded-full mx-auto"></div>
              <p className="text-slate-400 text-xs font-semibold">Loading applications...</p>
            </div>
          ) : applications.length === 0 ? (
            <div className="p-12 text-center">
              <FileText className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
              <h3 className="font-bold text-slate-800 dark:text-white">No applications found</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Submit an On-Duty request using the "Apply for On-Duty" button at the top right to start.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/50 dark:bg-slate-950/20 border-b border-slate-100 dark:border-slate-800 text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                    <th className="px-6 py-4">Event Details</th>
                    <th className="px-6 py-4">Dates</th>
                    <th className="px-6 py-4">Type / Location</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                  {applications.map((app) => (
                    <tr key={app.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-950/10">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-800 dark:text-white">{app.eventName}</div>
                        <div className="text-[10px] text-slate-400 font-medium mt-0.5">{app.organization}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div>
                          {new Date(app.startDate).toLocaleDateString()} - {new Date(app.endDate).toLocaleDateString()}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{app.fromTime} - {app.toTime}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-medium text-slate-700 dark:text-slate-300">{app.eventType}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{app.place}</div>
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={app.status} />
                      </td>
                      <td className="px-6 py-4 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          onClick={() => setSelectedApp(app)}
                          className="p-2 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg text-slate-600 dark:text-slate-300 inline-flex items-center justify-center gap-1.5 transition-all font-semibold"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Track</span>
                        </button>
                        
                        {app.status === 'COMPLETED' && app.pdfUrl && (
                          <a
                            href={`http://localhost:5000${app.pdfUrl}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 bg-brand-primary text-white rounded-lg inline-flex items-center justify-center gap-1.5 transition-all font-semibold hover:bg-brand-primary/95"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Letter</span>
                          </a>
                        )}

                        {(app.status === 'DRAFT' || app.status === 'RETURNED') && (
                          <Link
                            href={`/student/apply?edit=${app.id}`}
                            className="p-2 bg-brand-accent text-white rounded-lg inline-flex items-center justify-center gap-1.5 transition-all font-semibold hover:bg-brand-accent/90"
                          >
                            <span>Edit</span>
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Detail Modal Overlay */}
        {selectedApp && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-6">
            <div className="w-full max-w-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
              {/* Header */}
              <div className="p-6 bg-slate-50 dark:bg-slate-950/40 border-b border-slate-100 dark:border-slate-800/80 flex justify-between items-center">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">On-Duty Details</span>
                  <h2 className="font-extrabold text-lg text-slate-800 dark:text-white mt-0.5">{selectedApp.eventName}</h2>
                </div>
                <button
                  onClick={() => setSelectedApp(null)}
                  className="px-3 py-1.5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold"
                >
                  Close
                </button>
              </div>

              {/* Scrollable Contents */}
              <div className="flex-1 p-6 space-y-6 overflow-y-auto">
                {/* Timeline */}
                <ProgressTimeline status={selectedApp.status} />

                {/* Grid info */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 bg-slate-50/50 dark:bg-slate-950/20 p-5 rounded-xl border border-slate-100 dark:border-slate-800 text-xs">
                  <div className="space-y-4">
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Organizing Association</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedApp.organization}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Event Type</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedApp.eventType}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Dates & Duration</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 mt-0.5">
                        <Calendar className="w-3.5 h-3.5 text-brand-primary" />
                        {new Date(selectedApp.startDate).toLocaleDateString()} to {new Date(selectedApp.endDate).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Place / Location</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-brand-primary" />
                        {selectedApp.place}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Reason / Purpose</span>
                      <span className="font-medium text-slate-700 dark:text-slate-300 block mt-1 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-2 rounded-lg leading-relaxed">
                        {selectedApp.reason}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Coordinator / HOD remarks */}
                {(selectedApp.coordinatorRemarks || selectedApp.hodRemarks || selectedApp.remarks) && (
                  <div className="space-y-4">
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide">Review Remarks</h3>
                    <div className="space-y-3">
                      {selectedApp.remarks && (
                        <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800 text-xs">
                          <span className="font-bold text-slate-600 dark:text-slate-400 block mb-1">Your remarks:</span>
                          <p>{selectedApp.remarks}</p>
                        </div>
                      )}
                      
                      {selectedApp.coordinatorRemarks && (
                        <div className="p-3 bg-blue-50/30 dark:bg-blue-900/10 rounded-xl border border-blue-100/30 text-xs">
                          <span className="font-bold text-blue-600 dark:text-blue-400 block mb-1">Coordinator Remarks:</span>
                          <p>{selectedApp.coordinatorRemarks}</p>
                        </div>
                      )}

                      {selectedApp.hodRemarks && (
                        <div className="p-3 bg-green-50/30 dark:bg-green-900/10 rounded-xl border border-green-100/30 text-xs">
                          <span className="font-bold text-green-600 dark:text-green-400 block mb-1">HOD Remarks:</span>
                          <p>{selectedApp.hodRemarks}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Proof Attachment */}
                {selectedApp.proofUrl && (
                  <div>
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2.5">Uploaded Proof</h3>
                    <a
                      href={`http://localhost:5000${selectedApp.proofUrl}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2.5 border border-slate-200 dark:border-slate-800 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 inline-flex items-center gap-2 text-xs font-semibold text-brand-primary"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>View uploaded proof document</span>
                    </a>
                  </div>
                )}
              </div>

              {/* Footer */}
              {selectedApp.status === 'COMPLETED' && selectedApp.pdfUrl && (
                <div className="p-5 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex justify-end">
                  <a
                    href={`http://localhost:5000${selectedApp.pdfUrl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-6 py-2.5 bg-brand-primary hover:bg-brand-primary/95 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-1.5 transition-all"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Approved OD Letter PDF</span>
                  </a>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
