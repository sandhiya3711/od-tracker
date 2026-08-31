'use client';

import React, { useEffect, useState } from 'react';
import Sidebar from '@/components/Sidebar';
import StatusBadge from '@/components/StatusBadge';
import { useAuth } from '@/context/AuthContext';
import {
  Users as UsersIcon,
  Building,
  Calendar,
  FileText,
  Clock,
  CheckCircle,
  XCircle,
  Plus,
  Trash2,
  Download,
  ShieldAlert,
  Loader,
  BarChart2,
  Edit2
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';

type Tab = 'users' | 'depts' | 'years' | 'reports' | 'logs';

export default function AdminDashboard() {
  const { apiFetch } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('users');
  const [analytics, setAnalytics] = useState<any>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);

  // DB Lists
  const [users, setUsers] = useState<any[]>([]);
  const [depts, setDepts] = useState<any[]>([]);
  const [years, setYears] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [loadingTab, setLoadingTab] = useState(false);

  // Form States
  const [userForm, setUserForm] = useState({
    email: '',
    password: '',
    role: 'STUDENT',
    name: '',
    mobile: '',
    department: 'CSE',
    registerNumber: '',
    year: '1',
    section: 'A'
  });
  
  const [deptForm, setDeptForm] = useState({ name: '', code: '' });
  const [yearForm, setYearForm] = useState({ year: '', isActive: false });
  
  const [reportFilter, setReportFilter] = useState({
    department: '',
    status: '',
    startDate: '',
    endDate: ''
  });

  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [showUserModal, setShowUserModal] = useState(false);

  useEffect(() => {
    fetchAnalytics();
    loadTabData();
  }, [activeTab]);

  const fetchAnalytics = async () => {
    try {
      setLoadingAnalytics(true);
      const res = await apiFetch('/admin/analytics');
      if (res.ok) {
        const data = await res.json();
        setAnalytics(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingAnalytics(false);
    }
  };

  const loadTabData = async () => {
    try {
      setLoadingTab(true);
      setFormError('');
      setFormSuccess('');

      if (activeTab === 'users') {
        const res = await apiFetch('/admin/users');
        if (res.ok) setUsers(await res.json());
      } else if (activeTab === 'depts') {
        const res = await apiFetch('/admin/departments');
        if (res.ok) setDepts(await res.json());
      } else if (activeTab === 'years') {
        const res = await apiFetch('/admin/academic-years');
        if (res.ok) setYears(await res.json());
      } else if (activeTab === 'logs') {
        const res = await apiFetch('/admin/audit-logs');
        if (res.ok) setLogs(await res.json());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingTab(false);
    }
  };

  // CRUD User
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!userForm.email || !userForm.password || !userForm.name) {
      setFormError('Please fill in Name, Email, and Password.');
      return;
    }

    try {
      const res = await apiFetch('/admin/users', {
        method: 'POST',
        body: JSON.stringify(userForm)
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || 'Failed to create user account.');
        return;
      }

      setFormSuccess('User account created successfully!');
      setShowUserModal(false);
      setUserForm({
        email: '',
        password: '',
        role: 'STUDENT',
        name: '',
        mobile: '',
        department: 'CSE',
        registerNumber: '',
        year: '1',
        section: 'A'
      });
      loadTabData();
      fetchAnalytics();
    } catch (err) {
      setFormError('Failed to save user.');
    }
  };

  const handleDeleteUser = async (id: string) => {
    if (!confirm('Are you sure you want to delete this user?')) return;
    try {
      const res = await apiFetch(`/admin/users/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setFormSuccess('User deleted successfully.');
        loadTabData();
        fetchAnalytics();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // CRUD Dept
  const handleCreateDept = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptForm.name || !deptForm.code) return;
    try {
      const res = await apiFetch('/admin/departments', {
        method: 'POST',
        body: JSON.stringify(deptForm)
      });
      if (res.ok) {
        setDeptForm({ name: '', code: '' });
        loadTabData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteDept = async (id: string) => {
    try {
      const res = await apiFetch(`/admin/departments/${id}`, { method: 'DELETE' });
      if (res.ok) loadTabData();
    } catch (err) {
      console.error(err);
    }
  };

  // CRUD Year
  const handleCreateYear = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!yearForm.year) return;
    try {
      const res = await apiFetch('/admin/academic-years', {
        method: 'POST',
        body: JSON.stringify(yearForm)
      });
      if (res.ok) {
        setYearForm({ year: '', isActive: false });
        loadTabData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteYear = async (id: string) => {
    try {
      const res = await apiFetch(`/admin/academic-years/${id}`, { method: 'DELETE' });
      if (res.ok) loadTabData();
    } catch (err) {
      console.error(err);
    }
  };

  // Reports Excel/CSV trigger
  const handleExport = (format: 'csv' | 'excel') => {
    let query = `?format=${format}`;
    if (reportFilter.department) query += `&department=${reportFilter.department}`;
    if (reportFilter.status) query += `&status=${reportFilter.status}`;
    if (reportFilter.startDate) query += `&startDate=${reportFilter.startDate}`;
    if (reportFilter.endDate) query += `&endDate=${reportFilter.endDate}`;

    // Redirect to export url directly to trigger download
    const token = localStorage.getItem('token');
    window.open(`http://localhost:5000/api/admin/export-report${query}&Authorization=Bearer ${token}`);
  };

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      <Sidebar />

      <div className="flex-1 p-8 overflow-y-auto max-h-screen">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-white">Admin Control Console</h1>
          <p className="text-xs text-slate-500 mt-1">Manage departments, system users, academic years, export reports, and inspect audit logs.</p>
        </div>

        {/* Analytics Grid */}
        {loadingAnalytics ? (
          <div className="p-8 text-center"><Loader className="w-6 h-6 animate-spin text-brand-primary mx-auto" /></div>
        ) : (
          analytics && (
            <div className="space-y-6 mb-8">
              {/* Cards */}
              <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
                <div className="bg-white dark:bg-slate-900 p-4 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col justify-between">
                  <span className="text-[9px] uppercase font-bold text-slate-400">Total Students</span>
                  <span className="text-xl font-extrabold mt-1">{analytics.cards.totalStudents}</span>
                </div>
                <div className="bg-white dark:bg-slate-900 p-4 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col justify-between">
                  <span className="text-[9px] uppercase font-bold text-slate-400">Total Faculty</span>
                  <span className="text-xl font-extrabold mt-1">{analytics.cards.totalFaculty}</span>
                </div>
                <div className="bg-white dark:bg-slate-900 p-4 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col justify-between">
                  <span className="text-[9px] uppercase font-bold text-slate-400">Total Requests</span>
                  <span className="text-xl font-extrabold mt-1">{analytics.cards.totalApplications}</span>
                </div>
                <div className="bg-white dark:bg-slate-900 p-4 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col justify-between">
                  <span className="text-[9px] uppercase font-bold text-slate-400 text-green-600 dark:text-green-400">Approved</span>
                  <span className="text-xl font-extrabold text-green-600 dark:text-green-400 mt-1">{analytics.cards.approved}</span>
                </div>
                <div className="bg-white dark:bg-slate-900 p-4 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col justify-between">
                  <span className="text-[9px] uppercase font-bold text-slate-400 text-blue-600 dark:text-blue-400">Pending</span>
                  <span className="text-xl font-extrabold text-blue-600 dark:text-blue-400 mt-1">{analytics.cards.pending}</span>
                </div>
                <div className="bg-white dark:bg-slate-900 p-4 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col justify-between">
                  <span className="text-[9px] uppercase font-bold text-slate-400 text-red-600 dark:text-red-400">Rejected</span>
                  <span className="text-xl font-extrabold text-red-600 dark:text-red-400 mt-1">{analytics.cards.rejected}</span>
                </div>
              </div>

              {/* Chart */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-4 flex items-center gap-1.5">
                  <BarChart2 className="w-4 h-4 text-brand-primary" />
                  <span>Applications by College Department</span>
                </h3>
                <div className="h-44">
                  {analytics.departmentWise.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-slate-400 text-xs">No records available.</div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics.departmentWise}>
                        <XAxis dataKey="name" stroke="#9ca3af" fontSize={9} tickLine={false} />
                        <YAxis stroke="#9ca3af" fontSize={9} tickLine={false} />
                        <Tooltip cursor={{ fill: 'transparent' }} contentStyle={{ fontSize: 10, borderRadius: 8 }} />
                        <Bar dataKey="value" fill="#0f766e" radius={[3, 3, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            </div>
          )
        )}

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 mb-6 gap-2 text-xs font-bold uppercase tracking-wider">
          {(['users', 'depts', 'years', 'reports', 'logs'] as Tab[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`pb-2.5 px-3 border-b-2 transition-all ${
                activeTab === tab
                  ? 'border-brand-primary text-brand-primary font-extrabold'
                  : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              {tab === 'depts' ? 'Departments' : tab === 'years' ? 'Academic Years' : tab === 'logs' ? 'Audit Log' : tab}
            </button>
          ))}
        </div>

        {/* Tab content screens */}
        {loadingTab ? (
          <div className="p-8 text-center"><Loader className="w-6 h-6 animate-spin text-brand-primary mx-auto" /></div>
        ) : (
          <div className="text-xs">
            {/* Users Tab */}
            {activeTab === 'users' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl">
                  <h3 className="font-bold text-slate-800 dark:text-white">Active Accounts Directory</h3>
                  <button
                    onClick={() => {
                      setFormError('');
                      setFormSuccess('');
                      setShowUserModal(true);
                    }}
                    className="px-3.5 py-2 bg-brand-primary text-white font-bold rounded-lg inline-flex items-center gap-1 hover:bg-brand-primary/95 text-xs transition-all shadow-sm"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Create Account</span>
                  </button>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-slate-50/50 dark:bg-slate-950/20 border-b border-slate-100 dark:border-slate-800 font-bold text-slate-400 text-[10px] uppercase">
                        <th className="px-6 py-3.5">Name</th>
                        <th className="px-6 py-3.5">Email</th>
                        <th className="px-6 py-3.5">Role</th>
                        <th className="px-6 py-3.5">Details</th>
                        <th className="px-6 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((u) => (
                        <tr key={u.id} className="border-b border-slate-100 dark:border-slate-800/80 hover:bg-slate-50/40">
                          <td className="px-6 py-3 font-semibold text-slate-800 dark:text-white">{u.name}</td>
                          <td className="px-6 py-3 text-slate-500 dark:text-slate-400">{u.email}</td>
                          <td className="px-6 py-3">
                            <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                              u.role === 'ADMIN' ? 'bg-red-50 text-red-600 dark:bg-red-900/10' :
                              u.role === 'HOD' ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-900/10' :
                              u.role === 'COORDINATOR' ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/10' : 'bg-slate-50 text-slate-600'
                            }`}>
                              {u.role}
                            </span>
                          </td>
                          <td className="px-6 py-3 text-slate-400">
                            {u.role === 'STUDENT' && u.studentProfile ? (
                              <span>Reg: {u.studentProfile.registerNumber} | {u.studentProfile.department} ({u.studentProfile.year})</span>
                            ) : u.facultyProfile ? (
                              <span>Dept: {u.facultyProfile.department}</span>
                            ) : 'System Admin'}
                          </td>
                          <td className="px-6 py-3 text-right">
                            {u.email !== 'admin@smartod.edu' && (
                              <button onClick={() => handleDeleteUser(u.id)} className="p-1.5 hover:bg-red-50 dark:hover:bg-red-950/20 text-red-500 rounded-lg transition-all">
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Departments Tab */}
            {activeTab === 'depts' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-xl h-fit space-y-4">
                  <h3 className="font-bold text-sm text-slate-800 dark:text-white">Create Department</h3>
                  <form onSubmit={handleCreateDept} className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] uppercase font-bold text-slate-500">Department Name</label>
                      <input
                        type="text"
                        placeholder="e.g. Information Technology"
                        value={deptForm.name}
                        onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 rounded-lg text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] uppercase font-bold text-slate-500">Department Code</label>
                      <input
                        type="text"
                        placeholder="e.g. IT"
                        value={deptForm.code}
                        onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 rounded-lg text-xs"
                      />
                    </div>
                    <button type="submit" className="w-full py-2 bg-brand-primary text-white font-bold rounded-lg text-xs hover:bg-brand-primary/95 transition-all">
                      Add Department
                    </button>
                  </form>
                </div>

                <div className="md:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-slate-50/50 dark:bg-slate-950/20 border-b border-slate-100 dark:border-slate-800 font-bold text-slate-400 text-[10px] uppercase">
                        <th className="px-6 py-3.5">Code</th>
                        <th className="px-6 py-3.5">Name</th>
                        <th className="px-6 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {depts.map((d) => (
                        <tr key={d.id} className="border-b border-slate-100 dark:border-slate-800/80 hover:bg-slate-50/40">
                          <td className="px-6 py-3 font-bold text-brand-primary">{d.code}</td>
                          <td className="px-6 py-3 font-semibold text-slate-800 dark:text-white">{d.name}</td>
                          <td className="px-6 py-3 text-right">
                            <button onClick={() => handleDeleteDept(d.id)} className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Academic Year Tab */}
            {activeTab === 'years' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-xl h-fit space-y-4">
                  <h3 className="font-bold text-sm text-slate-800 dark:text-white">Create Academic Year</h3>
                  <form onSubmit={handleCreateYear} className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] uppercase font-bold text-slate-500">Year Name</label>
                      <input
                        type="text"
                        placeholder="e.g. 2026-2027"
                        value={yearForm.year}
                        onChange={(e) => setYearForm({ ...yearForm, year: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 rounded-lg text-xs"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="isActive"
                        checked={yearForm.isActive}
                        onChange={(e) => setYearForm({ ...yearForm, isActive: e.target.checked })}
                        className="w-4 h-4 cursor-pointer"
                      />
                      <label htmlFor="isActive" className="cursor-pointer font-bold text-slate-500">Set as Active Year</label>
                    </div>
                    <button type="submit" className="w-full py-2 bg-brand-primary text-white font-bold rounded-lg text-xs hover:bg-brand-primary/95 transition-all">
                      Add Academic Year
                    </button>
                  </form>
                </div>

                <div className="md:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-slate-50/50 dark:bg-slate-950/20 border-b border-slate-100 dark:border-slate-800 font-bold text-slate-400 text-[10px] uppercase">
                        <th className="px-6 py-3.5">Academic Year</th>
                        <th className="px-6 py-3.5">Active Status</th>
                        <th className="px-6 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {years.map((y) => (
                        <tr key={y.id} className="border-b border-slate-100 dark:border-slate-800/80 hover:bg-slate-50/40">
                          <td className="px-6 py-3 font-semibold text-slate-800 dark:text-white">{y.year}</td>
                          <td className="px-6 py-3">
                            <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${y.isActive ? 'bg-green-50 text-green-600 dark:bg-green-900/10' : 'bg-slate-100 text-slate-400'}`}>
                              {y.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="px-6 py-3 text-right">
                            <button onClick={() => handleDeleteYear(y.id)} className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Reports Tab */}
            {activeTab === 'reports' && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-xl space-y-6">
                <div>
                  <h3 className="font-bold text-sm text-slate-800 dark:text-white">Export Applications Reports</h3>
                  <p className="text-[10px] text-slate-400 mt-0.5">Filter applications database and generate downloadable CSV or Microsoft Excel spreadsheets.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] uppercase font-bold text-slate-500">Department</label>
                    <select
                      value={reportFilter.department}
                      onChange={(e) => setReportFilter({ ...reportFilter, department: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs"
                    >
                      <option value="">All Departments</option>
                      <option value="CSE">CSE</option>
                      <option value="CSBS">CSBS</option>
                      <option value="IT">IT</option>
                      <option value="ECE">ECE</option>
                      <option value="EEE">EEE</option>
                      <option value="MECH">MECH</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] uppercase font-bold text-slate-500">Approval Status</label>
                    <select
                      value={reportFilter.status}
                      onChange={(e) => setReportFilter({ ...reportFilter, status: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs"
                    >
                      <option value="">All Statuses</option>
                      <option value="SUBMITTED">Submitted</option>
                      <option value="COORDINATOR_APPROVED">Coordinator Approved</option>
                      <option value="COMPLETED">Approved & Completed</option>
                      <option value="RETURNED">Returned</option>
                      <option value="REJECTED_BY_COORDINATOR">Rejected by Coordinator</option>
                      <option value="REJECTED_BY_HOD">Rejected by HOD</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] uppercase font-bold text-slate-500">Start Date</label>
                    <input
                      type="date"
                      value={reportFilter.startDate}
                      onChange={(e) => setReportFilter({ ...reportFilter, startDate: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] uppercase font-bold text-slate-500">End Date</label>
                    <input
                      type="date"
                      value={reportFilter.endDate}
                      onChange={(e) => setReportFilter({ ...reportFilter, endDate: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs cursor-pointer"
                    />
                  </div>
                </div>

                <div className="flex gap-4 pt-4 border-t border-slate-100 dark:border-slate-800/80">
                  <button
                    onClick={() => handleExport('csv')}
                    className="px-5 py-2.5 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-xl font-bold flex items-center gap-1.5 transition-all text-xs text-brand-primary"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download CSV Sheet</span>
                  </button>

                  <button
                    onClick={() => handleExport('excel')}
                    className="px-5 py-2.5 bg-brand-primary hover:bg-brand-primary/95 text-white font-bold rounded-xl flex items-center gap-1.5 transition-all text-xs shadow-md shadow-brand-primary/10"
                  >
                    <FileText className="w-4 h-4" />
                    <span>Download Excel Workbook</span>
                  </button>
                </div>
              </div>
            )}

            {/* Audit Logs Tab */}
            {activeTab === 'logs' && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="p-4 border-b border-slate-100 dark:border-slate-800/80">
                  <h3 className="font-bold text-slate-800 dark:text-white flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-brand-error animate-pulse" />
                    <span>System Audit Trail Log</span>
                  </h3>
                </div>
                <div className="overflow-x-auto max-h-[500px]">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-slate-50/50 dark:bg-slate-950/20 border-b border-slate-100 dark:border-slate-800 font-bold text-slate-400 text-[10px] uppercase">
                        <th className="px-6 py-3">Timestamp</th>
                        <th className="px-6 py-3">Actor (Role)</th>
                        <th className="px-6 py-3">Action Type</th>
                        <th className="px-6 py-3">Context/Remarks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-mono text-[10px]">
                      {logs.map((l) => (
                        <tr key={l.id} className="hover:bg-slate-50/40">
                          <td className="px-6 py-2.5 text-slate-400 whitespace-nowrap">{new Date(l.createdAt).toLocaleString()}</td>
                          <td className="px-6 py-2.5 font-bold text-slate-800 dark:text-slate-200">{l.user.name} ({l.user.role})</td>
                          <td className="px-6 py-2.5">
                            <span className={`px-1.5 py-0.5 rounded font-extrabold ${
                              l.action.startsWith('REJECT') ? 'bg-red-50 text-red-600 dark:bg-red-950/10' :
                              l.action.startsWith('APPROVED') ? 'bg-green-50 text-green-600 dark:bg-green-950/10' : 'bg-slate-50 text-slate-600 dark:bg-slate-800'
                            }`}>
                              {l.action}
                            </span>
                          </td>
                          <td className="px-6 py-2.5 text-slate-500 dark:text-slate-400 leading-normal max-w-sm truncate">{l.remarks}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Create User Modal */}
        {showUserModal && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-6">
            <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-2xl space-y-6">
              <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800/80 pb-3">
                <h3 className="font-bold text-sm text-slate-800 dark:text-white">Create New User Account</h3>
                <button onClick={() => setShowUserModal(false)} className="text-slate-400 hover:text-slate-600 text-xs font-bold">Close</button>
              </div>

              {formError && <div className="p-3 bg-red-50 border border-red-200 text-red-600 font-bold rounded-lg text-xs">{formError}</div>}

              <form onSubmit={handleCreateUser} className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="font-bold text-slate-500">Full Name</label>
                    <input
                      type="text"
                      placeholder="Name"
                      value={userForm.name}
                      onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg bg-slate-50"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-slate-500">Role</label>
                    <select
                      value={userForm.role}
                      onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg bg-slate-50"
                    >
                      <option value="STUDENT">Student</option>
                      <option value="COORDINATOR">Class Coordinator</option>
                      <option value="HOD">HOD</option>
                      <option value="ADMIN">System Administrator</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="font-bold text-slate-500">Email Address</label>
                    <input
                      type="email"
                      placeholder="Email"
                      value={userForm.email}
                      onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg bg-slate-50"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-slate-500">Password</label>
                    <input
                      type="password"
                      placeholder="Password"
                      value={userForm.password}
                      onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg bg-slate-50"
                    />
                  </div>
                </div>

                {/* Conditional Fields */}
                {userForm.role === 'STUDENT' ? (
                  <div className="p-4 bg-slate-50 rounded-xl space-y-4 border border-slate-200">
                    <h4 className="font-bold text-[10px] uppercase text-slate-400">Student Profile Fields</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="font-bold text-slate-600">Register Number</label>
                        <input
                          type="text"
                          placeholder="e.g. 310623104001"
                          value={userForm.registerNumber}
                          onChange={(e) => setUserForm({ ...userForm, registerNumber: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-bold text-slate-600">Department</label>
                        <select
                          value={userForm.department}
                          onChange={(e) => setUserForm({ ...userForm, department: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                        >
                          <option value="CSE">CSE</option>
                          <option value="CSBS">CSBS</option>
                          <option value="IT">IT</option>
                          <option value="ECE">ECE</option>
                          <option value="EEE">EEE</option>
                          <option value="MECH">MECH</option>
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="font-bold text-slate-600">Year</label>
                        <select
                          value={userForm.year}
                          onChange={(e) => setUserForm({ ...userForm, year: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                        >
                          <option value="1">1</option>
                          <option value="2">2</option>
                          <option value="3">3</option>
                          <option value="4">4</option>
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="font-bold text-slate-600">Section</label>
                        <input
                          type="text"
                          value={userForm.section}
                          onChange={(e) => setUserForm({ ...userForm, section: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  (userForm.role === 'COORDINATOR' || userForm.role === 'HOD') && (
                    <div className="p-4 bg-slate-50 rounded-xl space-y-3 border border-slate-200">
                      <h4 className="font-bold text-[10px] uppercase text-slate-400">Faculty Profile Fields</h4>
                      <div className="space-y-1">
                        <label className="font-bold text-slate-600">Faculty Department</label>
                        <select
                          value={userForm.department}
                          onChange={(e) => setUserForm({ ...userForm, department: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                        >
                          <option value="CSE">CSE</option>
                          <option value="CSBS">CSBS</option>
                          <option value="IT">IT</option>
                          <option value="ECE">ECE</option>
                          <option value="EEE">EEE</option>
                          <option value="MECH">MECH</option>
                        </select>
                      </div>
                    </div>
                  )
                )}

                <button type="submit" className="w-full py-3 bg-brand-primary text-white font-bold rounded-lg hover:bg-brand-primary/95 transition-all shadow-md">
                  Save Account
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
