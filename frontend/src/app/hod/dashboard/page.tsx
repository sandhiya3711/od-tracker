'use client';

import React, { useEffect, useState } from 'react';
import Sidebar from '@/components/Sidebar';
import StatusBadge from '@/components/StatusBadge';
import ProgressTimeline from '@/components/ProgressTimeline';
import { useAuth } from '@/context/AuthContext';
import {
  Clock,
  CheckCircle,
  XCircle,
  Eye,
  Calendar,
  ExternalLink,
  Loader,
  BarChart2,
  PieChart as PieIcon,
  Download,
  Award,
  Signature
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell
} from 'recharts';

export default function HodDashboard() {
  const { user, apiFetch } = useAuth();
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Modal Review States
  const [selectedApp, setSelectedApp] = useState<any | null>(null);
  const [remarks, setRemarks] = useState('');
  const [signatureData, setSignatureData] = useState(''); // Base64 signature
  const [reviewLoading, setReviewLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Analytics Charting Data
  const [chartData, setChartData] = useState<any[]>([]);
  const [pieData, setPieData] = useState<any[]>([]);

  useEffect(() => {
    fetchApplications();
  }, []);

  const fetchApplications = async () => {
    try {
      setLoading(true);
      const res = await apiFetch('/applications');
      if (res.ok) {
        const data = await res.json();
        setApplications(data);

        // Compile Analytics Charts locally for HOD's department
        const months: { [key: string]: number } = {};
        const eventTypes: { [key: string]: number } = {};

        data.forEach((app: any) => {
          const m = new Date(app.startDate).toLocaleString('default', { month: 'short' });
          months[m] = (months[m] || 0) + 1;
          
          eventTypes[app.eventType] = (eventTypes[app.eventType] || 0) + 1;
        });

        setChartData(Object.keys(months).map(k => ({ month: k, count: months[k] })));
        setPieData(Object.keys(eventTypes).map(k => ({ name: k, value: eventTypes[k] })));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleReviewAction = async (action: 'APPROVE' | 'REJECT') => {
    if (!selectedApp) return;
    if (action === 'REJECT' && !remarks.trim()) {
      setError('Please add HOD remarks for rejecting the On-Duty request.');
      return;
    }

    try {
      setError('');
      setSuccess('');
      setReviewLoading(true);

      const res = await apiFetch(`/applications/${selectedApp.id}/review`, {
        method: 'POST',
        body: JSON.stringify({
          action,
          remarks,
          // If approved, send the digital signature url/base64 representation
          signatureUrl: action === 'APPROVE' ? signatureData : undefined
        })
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to complete final approval.');
        return;
      }

      setSuccess(`Action: ${action} successful! OD approved.`);
      setRemarks('');
      setSignatureData('');
      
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
  const pendingApprovals = applications.filter(a => a.status === 'COORDINATOR_APPROVED').length;
  const approvedTotal = applications.filter(a => ['APPROVED', 'COMPLETED'].includes(a.status)).length;
  const rejectedTotal = applications.filter(a => a.status === 'REJECTED_BY_HOD').length;

  const COLORS = ['#1e3a8a', '#0f766e', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6'];

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      <Sidebar />

      <div className="flex-1 p-8 overflow-y-auto max-h-screen">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-white">
              HOD Portal - Department of {user?.department}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Final sign-off panel for academic On-Duty permissions.
            </p>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm flex items-center gap-4 hover:border-slate-300 transition-all">
            <div className="p-3 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-xl">
              <Clock className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Pending Sign-off</span>
              <span className="text-xl font-extrabold text-blue-600 dark:text-blue-400">{pendingApprovals}</span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm flex items-center gap-4 hover:border-slate-300 transition-all">
            <div className="p-3 bg-green-50 dark:bg-green-950/40 text-green-600 dark:text-green-400 rounded-xl">
              <CheckCircle className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Fully Approved</span>
              <span className="text-xl font-extrabold text-green-600 dark:text-green-400">{approvedTotal}</span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm flex items-center gap-4 hover:border-slate-300 transition-all">
            <div className="p-3 bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 rounded-xl">
              <XCircle className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Rejected Applications</span>
              <span className="text-xl font-extrabold text-red-600 dark:text-red-400">{rejectedTotal}</span>
            </div>
          </div>
        </div>

        {/* Charts & Analytics Dashboard */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-4 flex items-center gap-1.5">
              <BarChart2 className="w-4 h-4 text-brand-primary" />
              <span>Monthly Application Volume</span>
            </h3>
            <div className="h-56">
              {chartData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-slate-400 text-xs">No chart data available.</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <XAxis dataKey="month" stroke="#9ca3af" fontSize={10} tickLine={false} />
                    <YAxis stroke="#9ca3af" fontSize={10} tickLine={false} />
                    <Tooltip cursor={{ fill: 'transparent' }} contentStyle={{ fontSize: 11, borderRadius: 8, background: '#1e293b', border: 'none', color: '#fff' }} />
                    <Bar dataKey="count" fill="#1e3a8a" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-4 flex items-center gap-1.5">
              <PieIcon className="w-4 h-4 text-brand-primary" />
              <span>Event Type Distribution</span>
            </h3>
            <div className="h-56 flex items-center justify-between">
              {pieData.length === 0 ? (
                <div className="h-full w-full flex items-center justify-center text-slate-400 text-xs">No events to show.</div>
              ) : (
                <>
                  <div className="w-1/2 h-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={2}>
                          {pieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ fontSize: 10, borderRadius: 8 }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="w-1/2 text-[10px] space-y-1.5">
                    {pieData.map((d, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full inline-block shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }}></span>
                        <span className="font-semibold text-slate-600 dark:text-slate-400 truncate max-w-[120px]">{d.name}</span>
                        <span className="font-extrabold ml-auto">{d.value}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Requests Queue Table */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 dark:border-slate-800/80">
            <h3 className="font-bold text-sm text-slate-800 dark:text-white">Pending Final Approval Queue</h3>
            <p className="text-[10px] text-slate-400 mt-0.5">Requests recommended by coordinators that require your digital sign-off.</p>
          </div>
          {loading ? (
            <div className="p-8 text-center">
              <Loader className="w-6 h-6 animate-spin text-brand-primary mx-auto" />
            </div>
          ) : applications.filter(a => a.status === 'COORDINATOR_APPROVED').length === 0 ? (
            <div className="p-12 text-center text-slate-400">
              <CheckCircle className="w-10 h-10 text-slate-200 dark:text-slate-800 mx-auto mb-2" />
              <p className="text-xs font-semibold">Workspace is clear!</p>
              <p className="text-[10px] text-slate-500 mt-0.5">No pending final approvals at the moment.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/50 dark:bg-slate-950/20 border-b border-slate-100 dark:border-slate-800 text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                    <th className="px-6 py-4">Student Details</th>
                    <th className="px-6 py-4">Event Details</th>
                    <th className="px-6 py-4">Dates</th>
                    <th className="px-6 py-4">Recommended By</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                  {applications.filter(a => a.status === 'COORDINATOR_APPROVED').map((app) => (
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
                        <div className="font-medium text-indigo-600 dark:text-indigo-400">{app.approvedByCoordinator?.name || 'Class Coordinator'}</div>
                        <div className="text-[9px] text-slate-400 italic">"{app.coordinatorRemarks || 'Approved'}"</div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => {
                            setSelectedApp(app);
                            setRemarks('');
                            setSignatureData('');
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

        {/* Final Approval Modal */}
        {selectedApp && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-6">
            <div className="w-full max-w-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
              {/* Header */}
              <div className="p-6 bg-slate-50 dark:bg-slate-950/40 border-b border-slate-100 dark:border-slate-800/80 flex justify-between items-center">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Final HOD Approval Sign-off</span>
                  <h2 className="font-extrabold text-lg text-slate-800 dark:text-white mt-0.5">
                    OD Request: {selectedApp.student.user.name} ({selectedApp.student.registerNumber})
                  </h2>
                </div>
                <button
                  onClick={() => setSelectedApp(null)}
                  className="px-3 py-1.5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-lg hover:bg-slate-50 text-xs font-semibold"
                >
                  Close
                </button>
              </div>

              {/* Body */}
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
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Event Name & Host</span>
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
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Place / Location</span>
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

                {/* Recommendation audit log */}
                <div className="p-3 bg-blue-50/20 dark:bg-blue-900/10 rounded-xl border border-blue-100/20 text-xs">
                  <span className="font-bold text-blue-600 dark:text-blue-400 block mb-1">Coordinator Recommendation:</span>
                  <p><strong>Approved by:</strong> {selectedApp.approvedByCoordinator?.name}</p>
                  <p className="mt-1"><strong>Coordinator Remarks:</strong> "{selectedApp.coordinatorRemarks || 'Approved'}"</p>
                </div>

                {/* Proof attachment link */}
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

                {/* HOD digital signature upload representation */}
                <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3 text-xs">
                  <h3 className="font-bold text-slate-800 dark:text-white uppercase tracking-wide flex items-center gap-1">
                    <Signature className="w-4 h-4 text-brand-primary" />
                    <span>Digital Signature Sign-Off</span>
                  </h3>
                  <p className="text-[10px] text-slate-400">
                    The signature uploaded here will be embedded directly onto the generated PDF approval letter. Paste a Base64 Image URL or draw-stamp.
                  </p>
                  <input
                    type="text"
                    placeholder="Signature Base64 Data (Leave blank to use default digital certificate stamp)"
                    value={signatureData}
                    onChange={(e) => setSignatureData(e.target.value)}
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary font-mono text-[10px]"
                  />
                </div>

                {/* Review Form Remarks */}
                <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800/80 text-xs">
                  <label className="font-bold text-slate-500 uppercase tracking-wide">
                    HOD Sign-Off Remarks *
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Add final review comments. Required if rejecting."
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary text-xs"
                  />
                </div>
              </div>

              {/* Action Buttons Footer */}
              <div className="p-5 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex justify-end gap-3.5">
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
                  className="px-6 py-2.5 bg-brand-secondary hover:bg-brand-secondary/95 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all disabled:opacity-50 shadow-md shadow-brand-secondary/10"
                >
                  {reviewLoading ? (
                    <>
                      <Loader className="w-4 h-4 animate-spin" />
                      <span>Generating PDF Letter...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-4 h-4" />
                      <span>Approve & Generate PDF</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
