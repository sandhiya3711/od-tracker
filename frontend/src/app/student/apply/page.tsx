'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import { useAuth } from '@/context/AuthContext';
import {
  FileText,
  Save,
  Send,
  ArrowLeft,
  Loader,
  Calendar,
  Clock,
  MapPin,
  HelpCircle,
  Upload,
  AlertCircle
} from 'lucide-react';
import Link from 'next/link';

function ApplyODContent() {
  const { user, apiFetch } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get('edit');

  const [coordinators, setCoordinators] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchingDetails, setFetchingDetails] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [form, setForm] = useState({
    eventName: '',
    eventType: 'Symposium',
    organization: '',
    startDate: '',
    endDate: '',
    fromTime: '09:00 AM',
    toTime: '04:30 PM',
    place: '',
    reason: '',
    facultyInChargeId: '',
    remarks: ''
  });

  const [proofFile, setProofFile] = useState<File | null>(null);
  const [existingProof, setExistingProof] = useState<string | null>(null);

  useEffect(() => {
    if (user?.department) {
      fetchCoordinators(user.department);
    }
  }, [user]);

  useEffect(() => {
    if (editId) {
      fetchApplicationDetail(editId);
    }
  }, [editId]);

  const fetchCoordinators = async (dept: string) => {
    try {
      const res = await apiFetch(`/auth/coordinators?department=${dept}`);
      if (res.ok) {
        const data = await res.json();
        setCoordinators(data);
        if (data.length > 0 && !form.facultyInChargeId) {
          setForm(prev => ({ ...prev, facultyInChargeId: data[0].id }));
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchApplicationDetail = async (id: string) => {
    try {
      setFetchingDetails(true);
      const res = await apiFetch(`/applications/${id}`);
      if (res.ok) {
        const data = await res.json();
        
        // Format dates to YYYY-MM-DD for html date inputs
        const fmtDate = (dStr: string) => new Date(dStr).toISOString().split('T')[0];
        
        setForm({
          eventName: data.eventName,
          eventType: data.eventType,
          organization: data.organization,
          startDate: fmtDate(data.startDate),
          endDate: fmtDate(data.endDate),
          fromTime: data.fromTime,
          toTime: data.toTime,
          place: data.place,
          reason: data.reason,
          facultyInChargeId: data.facultyInChargeId || '',
          remarks: data.remarks || ''
        });

        if (data.proofUrl) {
          setExistingProof(data.proofUrl);
        }
      }
    } catch (err) {
      console.error(err);
      setError('Failed to fetch draft details.');
    } finally {
      setFetchingDetails(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 5 * 1024 * 1024) {
        setError('File size must be less than 5MB.');
        return;
      }
      setError('');
      setProofFile(file);
    }
  };

  const handleSubmit = async (status: 'DRAFT' | 'SUBMITTED') => {
    setError('');
    setSuccess('');
    
    // Validations
    if (!form.eventName || !form.organization || !form.startDate || !form.endDate || !form.place || !form.reason) {
      setError('Please fill in all required fields.');
      return;
    }

    if (new Date(form.startDate) > new Date(form.endDate)) {
      setError('Start date cannot be after end date.');
      return;
    }

    if (status === 'SUBMITTED' && !proofFile && !existingProof) {
      setError('Please upload a proof document to submit.');
      return;
    }

    try {
      setLoading(true);

      const formData = new FormData();
      formData.append('eventName', form.eventName);
      formData.append('eventType', form.eventType);
      formData.append('organization', form.organization);
      formData.append('startDate', form.startDate);
      formData.append('endDate', form.endDate);
      formData.append('fromTime', form.fromTime);
      formData.append('toTime', form.toTime);
      formData.append('place', form.place);
      formData.append('reason', form.reason);
      formData.append('facultyInChargeId', form.facultyInChargeId);
      formData.append('remarks', form.remarks);
      formData.append('status', status);

      if (proofFile) {
        formData.append('proof', proofFile);
      }

      const fetchUrl = editId ? `/applications/${editId}` : '/applications';
      const method = editId ? 'PUT' : 'POST';

      const res = await apiFetch(fetchUrl, {
        method,
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to submit application.');
        return;
      }

      setSuccess(status === 'DRAFT' ? 'Draft saved successfully!' : 'OD Application submitted successfully!');
      setTimeout(() => {
        router.push('/student/dashboard');
      }, 1500);

    } catch (err) {
      console.error(err);
      setError('Failed to submit. Please check connection to server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      <Sidebar />

      <div className="flex-1 p-8 overflow-y-auto max-h-screen">
        {/* Back Link */}
        <Link href="/student/dashboard" className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 hover:text-brand-primary font-semibold mb-6">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </Link>

        {/* Heading */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-white">
            {editId ? 'Modify OD Application' : 'Submit New On-Duty Application'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Fill in the details of the event and upload verification documents.
          </p>
        </div>

        {/* Loading overlay if fetching edit details */}
        {fetchingDetails ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 rounded-2xl text-center space-y-3">
            <Loader className="w-8 h-8 animate-spin text-brand-primary mx-auto" />
            <p className="text-xs text-slate-400">Fetching application data...</p>
          </div>
        ) : (
          <div className="w-full max-w-4xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
            {error && (
              <div className="mb-6 p-4 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/50 rounded-xl text-xs text-red-600 dark:text-red-400 font-semibold flex items-start gap-2">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            {success && (
              <div className="mb-6 p-4 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-900/50 rounded-xl text-xs text-green-600 dark:text-green-400 font-semibold">
                {success}
              </div>
            )}

            <div className="space-y-6 text-xs">
              {/* Event Header details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                    Event Name *
                  </label>
                  <input
                    type="text"
                    name="eventName"
                    placeholder="e.g. SRM Tech Symposium"
                    value={form.eventName}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                    Event Type *
                  </label>
                  <select
                    name="eventType"
                    value={form.eventType}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary text-sm cursor-pointer"
                  >
                    <option value="Symposium">Symposium</option>
                    <option value="Sports">Sports</option>
                    <option value="Workshop">Workshop</option>
                    <option value="Conference">Conference</option>
                    <option value="Culturals">Culturals</option>
                    <option value="Others">Others</option>
                  </select>
                </div>
              </div>

              {/* Organization, Location */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                    Host Organization *
                  </label>
                  <input
                    type="text"
                    name="organization"
                    placeholder="e.g. SRM University"
                    value={form.organization}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                    Event Place/Location *
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                      <MapPin className="w-4 h-4" />
                    </span>
                    <input
                      type="text"
                      name="place"
                      placeholder="e.g. Kattankulathur Campus"
                      value={form.place}
                      onChange={handleInputChange}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Dates & Times */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                    Start Date *
                  </label>
                  <input
                    type="date"
                    name="startDate"
                    value={form.startDate}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary text-sm cursor-pointer"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                    End Date *
                  </label>
                  <input
                    type="date"
                    name="endDate"
                    value={form.endDate}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary text-sm cursor-pointer"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                    From Time *
                  </label>
                  <input
                    type="text"
                    name="fromTime"
                    placeholder="e.g. 09:00 AM"
                    value={form.fromTime}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                    To Time *
                  </label>
                  <input
                    type="text"
                    name="toTime"
                    placeholder="e.g. 04:30 PM"
                    value={form.toTime}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary text-sm"
                  />
                </div>
              </div>

              {/* Reason */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                  Reason for OD *
                </label>
                <textarea
                  name="reason"
                  rows={3}
                  placeholder="Summarize your role (e.g. participating in Paper Presentation or Chess competition)"
                  value={form.reason}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary text-sm leading-relaxed"
                />
              </div>

              {/* Reviewer Coordinator selection */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                    Assign Coordinator *
                  </label>
                  <select
                    name="facultyInChargeId"
                    value={form.facultyInChargeId}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary text-sm cursor-pointer"
                  >
                    {coordinators.length === 0 ? (
                      <option value="">No department coordinators found</option>
                    ) : (
                      coordinators.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.email})
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                    Additional Remarks / Notes
                  </label>
                  <input
                    type="text"
                    name="remarks"
                    placeholder="e.g. requesting lab attendance exemption"
                    value={form.remarks}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary text-sm"
                  />
                </div>
              </div>

              {/* File upload */}
              <div className="space-y-2">
                <label className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide block">
                  Upload Proof Document * (PDF, PNG, JPG - Max 5MB)
                </label>
                
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 bg-slate-50 dark:bg-slate-950 p-4 border border-slate-200 dark:border-slate-800 rounded-xl">
                  <div className="relative">
                    <input
                      type="file"
                      id="proof"
                      onChange={handleFileChange}
                      accept=".pdf,.png,.jpg,.jpeg"
                      className="hidden"
                    />
                    <label
                      htmlFor="proof"
                      className="px-4 py-2 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 rounded-lg font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer transition-all"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{proofFile ? 'Change File' : 'Choose File'}</span>
                    </label>
                  </div>

                  <div className="text-slate-500 dark:text-slate-400 text-xs">
                    {proofFile ? (
                      <span className="font-bold text-slate-800 dark:text-slate-200 truncate block max-w-sm">
                        Selected: {proofFile.name} ({(proofFile.size / 1024 / 1024).toFixed(2)} MB)
                      </span>
                    ) : existingProof ? (
                      <span>
                        Current file:{' '}
                        <a
                          href={`http://localhost:5000${existingProof}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-bold text-brand-primary hover:underline"
                        >
                          View existing proof
                        </a>
                      </span>
                    ) : (
                      <span>No document selected yet. (Required for submission)</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800/80">
                <Link
                  href="/student/dashboard"
                  className="px-5 py-2.5 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl font-bold text-center"
                >
                  Cancel
                </Link>
                
                <button
                  onClick={() => handleSubmit('DRAFT')}
                  disabled={loading}
                  className="px-5 py-2.5 border border-brand-primary text-brand-primary hover:bg-brand-primary/5 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-all disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Draft</span>
                </button>

                <button
                  onClick={() => handleSubmit('SUBMITTED')}
                  disabled={loading}
                  className="px-5 py-2.5 bg-brand-primary hover:bg-brand-primary/95 text-white rounded-xl font-bold flex items-center justify-center gap-1.5 transition-all disabled:opacity-50 shadow-md shadow-brand-primary/10"
                >
                  {loading ? (
                    <>
                      <Loader className="w-4 h-4 animate-spin" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Submit Application</span>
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

export default function ApplyOD() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950 items-center justify-center">
        <Loader className="w-8 h-8 animate-spin text-brand-primary" />
      </div>
    }>
      <ApplyODContent />
    </Suspense>
  );
}
