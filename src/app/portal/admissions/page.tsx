'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import type { UserRole } from '@/types';
import { Plus, X } from 'lucide-react';

type AppRow = {
  id: string;
  trackingNumber: string;
  fullName: string;
  gender: string;
  parentName: string;
  parentPhone: string;
  sectionPreference: string;
  classApplied: string;
  admissionType: string;
  status: string;
  enrolledStudentId?: string;
  rejectionReason?: string;
  statusHistory: { at: string; status: string; by: string; note?: string }[];
};

const STATUS_COLOR: Record<string, string> = {
  application: 'bg-slate-100 text-slate-700',
  documents: 'bg-sky-100 text-sky-800',
  interview: 'bg-indigo-100 text-indigo-800',
  review: 'bg-amber-100 text-amber-900',
  approved: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
  enrolled: 'bg-emerald-100 text-emerald-900',
};

const CLASSES = [
  'Nursery 1', 'Nursery 2', 'Nursery 3',
  'Primary 1', 'Primary 2', 'Primary 3', 'Primary 4', 'Primary 5',
  'Islamiyya Junior', 'Islamiyya Senior',
];

export default function AdmissionsPage() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string } | null>(null);
  const [list, setList] = useState<AppRow[]>([]);
  const [msg, setMsg] = useState('');
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    gender: 'male',
    parentName: '',
    parentPhone: '',
    sectionPreference: 'conventional',
    classApplied: 'Primary 1',
    admissionType: 'fresh_intake',
  });

  const load = useCallback(() => {
    fetch('/api/admissions')
      .then((r) => r.json())
      .then((d) => setList(d.applications || []));
  }, []);

  useEffect(() => {
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then((d) => {
        if (!d.authenticated) router.replace('/login');
        else {
          setSession(d);
          load();
        }
      })
      .catch(() => router.replace('/login'));
  }, [router, load]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/admissions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) setMsg(data.error || 'Failed');
    else {
      setMsg(`Created ${data.application.trackingNumber}`);
      setShow(false);
      setForm({
        fullName: '',
        gender: 'male',
        parentName: '',
        parentPhone: '',
        sectionPreference: 'conventional',
        classApplied: 'Primary 1',
        admissionType: 'fresh_intake',
      });
      load();
    }
  }

  async function setStatus(id: string, status: string, note?: string) {
    const res = await fetch('/api/admissions', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status, note }),
    });
    const data = await res.json();
    if (!res.ok) setMsg(data.error || 'Failed');
    load();
  }

  async function enroll(id: string) {
    const res = await fetch('/api/admissions', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, action: 'enroll' }),
    });
    const data = await res.json();
    if (!res.ok) setMsg(data.error || 'Failed');
    else setMsg(`Enrolled — student ID ${data.studentId}`);
    load();
  }

  if (!session) {
    return <div className="min-h-screen flex items-center justify-center text-slate-400">Loading...</div>;
  }

  const canWrite = ['super_admin', 'school_admin', 'staff_admin'].includes(session.role);

  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Admissions">
      <div className="space-y-4">
        {msg && (
          <div className="bg-sky-50 border border-sky-200 text-sky-900 text-sm rounded-lg px-4 py-2">{msg}</div>
        )}
        <div className="flex justify-between items-center flex-wrap gap-2">
          <p className="text-sm text-slate-600">
            Workflow: Application → Documents → Interview → Review → Approved → Enrolled
          </p>
          {canWrite && (
            <button
              type="button"
              onClick={() => setShow(true)}
              className="inline-flex items-center gap-1.5 bg-school-navy text-white text-sm font-semibold px-4 py-2 rounded-lg"
            >
              <Plus size={16} /> New application
            </button>
          )}
        </div>

        <div className="bg-white rounded-xl border overflow-x-auto">
          <table className="w-full text-sm min-w-[800px]">
            <thead>
              <tr className="bg-slate-50 border-b text-left text-slate-500">
                <th className="px-3 py-3">Tracking</th>
                <th className="px-3 py-3">Applicant</th>
                <th className="px-3 py-3">Parent</th>
                <th className="px-3 py-3">Class / Section</th>
                <th className="px-3 py-3">Type</th>
                <th className="px-3 py-3">Status</th>
                {canWrite && <th className="px-3 py-3">Advance</th>}
              </tr>
            </thead>
            <tbody>
              {list.map((a) => (
                <tr key={a.id} className="border-b border-slate-100 align-top">
                  <td className="px-3 py-2.5 font-mono text-xs">{a.trackingNumber}</td>
                  <td className="px-3 py-2.5">
                    <p className="font-medium">{a.fullName}</p>
                    <p className="text-xs text-slate-500 capitalize">{a.gender}</p>
                  </td>
                  <td className="px-3 py-2.5 text-xs">
                    {a.parentName}
                    <br />
                    {a.parentPhone}
                  </td>
                  <td className="px-3 py-2.5 text-xs">
                    {a.classApplied}
                    <br />
                    <span className="capitalize">{a.sectionPreference}</span>
                  </td>
                  <td className="px-3 py-2.5 text-xs capitalize">{a.admissionType.replace(/_/g, ' ')}</td>
                  <td className="px-3 py-2.5">
                    <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${STATUS_COLOR[a.status] || ''}`}>
                      {a.status}
                    </span>
                    {a.enrolledStudentId && (
                      <p className="text-[10px] font-mono mt-1 text-emerald-800">{a.enrolledStudentId}</p>
                    )}
                  </td>
                  {canWrite && (
                    <td className="px-3 py-2.5">
                      {a.status !== 'enrolled' && a.status !== 'rejected' && (
                        <select
                          className="text-xs border rounded px-1 py-1 max-w-[140px]"
                          defaultValue=""
                          onChange={(e) => {
                            const v = e.target.value;
                            if (!v) return;
                            if (v === 'enroll') enroll(a.id);
                            else if (v === 'rejected') {
                              const reason = prompt('Rejection reason?') || 'Not specified';
                              setStatus(a.id, 'rejected', reason);
                            } else setStatus(a.id, v);
                            e.target.value = '';
                          }}
                        >
                          <option value="">Update…</option>
                          <option value="documents">Documents</option>
                          <option value="interview">Interview</option>
                          <option value="review">Review</option>
                          <option value="approved">Approve</option>
                          <option value="enroll">Enroll (issue ID)</option>
                          <option value="rejected">Reject</option>
                        </select>
                      )}
                    </td>
                  )}
                </tr>
              ))}
              {list.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    No applications yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {show && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-4">
          <form onSubmit={create} className="bg-white rounded-2xl w-full max-w-lg p-5 space-y-3 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center">
              <h2 className="font-bold text-school-navy">New admission application</h2>
              <button type="button" onClick={() => setShow(false)}>
                <X size={20} />
              </button>
            </div>
            <input
              required
              placeholder="Applicant full name"
              className="w-full border rounded-lg px-3 py-2 text-sm"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                className="border rounded-lg px-3 py-2 text-sm"
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
              <select
                className="border rounded-lg px-3 py-2 text-sm"
                value={form.admissionType}
                onChange={(e) => setForm({ ...form, admissionType: e.target.value })}
              >
                <option value="fresh_intake">Fresh intake</option>
                <option value="returning">Returning</option>
                <option value="transfer">Transfer</option>
              </select>
            </div>
            <input
              required
              placeholder="Parent / guardian name"
              className="w-full border rounded-lg px-3 py-2 text-sm"
              value={form.parentName}
              onChange={(e) => setForm({ ...form, parentName: e.target.value })}
            />
            <input
              required
              placeholder="Parent phone"
              className="w-full border rounded-lg px-3 py-2 text-sm"
              value={form.parentPhone}
              onChange={(e) => setForm({ ...form, parentPhone: e.target.value })}
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                className="border rounded-lg px-3 py-2 text-sm"
                value={form.classApplied}
                onChange={(e) => setForm({ ...form, classApplied: e.target.value })}
              >
                {CLASSES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                className="border rounded-lg px-3 py-2 text-sm"
                value={form.sectionPreference}
                onChange={(e) => setForm({ ...form, sectionPreference: e.target.value })}
              >
                <option value="conventional">Conventional</option>
                <option value="islamiyya">Islamiyya</option>
                <option value="both">Both</option>
              </select>
            </div>
            <button type="submit" className="w-full bg-school-navy text-white font-semibold py-2.5 rounded-lg text-sm">
              Submit application
            </button>
          </form>
        </div>
      )}
    </PortalShell>
  );
}
