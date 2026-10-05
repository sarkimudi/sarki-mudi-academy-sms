'use client';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import type { UserRole, StudentResult } from '@/types';
import { CheckCircle, XCircle, Filter } from 'lucide-react';

const STATUS_COLORS: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-600',
  submitted: 'bg-yellow-100 text-yellow-800',
  rejected: 'bg-red-100 text-red-700',
  approved: 'bg-green-100 text-green-700',
  published: 'bg-blue-100 text-blue-700',
  hidden: 'bg-slate-200 text-slate-500',
};

const SUBJECTS = [
  'Mathematics',
  'English',
  'Basic Science',
  'Social Studies',
  'Islamic Studies',
  'Hausa',
  'Computer',
  "Qur'an",
  'Arabic',
  'Fiqh',
  'Hadith',
  'Tawheed',
];

type Row = {
  admissionNumber: string;
  studentName: string;
  ca: string;
  exam: string;
};

export default function AcademicResultsPage() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string } | null>(null);
  const [results, setResults] = useState<StudentResult[]>([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [showReject, setShowReject] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const [tab, setTab] = useState<'enter' | 'review'>('enter');

  const [classOptions, setClassOptions] = useState<{ name: string; section?: string }[]>([]);
  const [className, setClassName] = useState('');
  const [subject, setSubject] = useState('Mathematics');
  const [rows, setRows] = useState<Row[]>([]);
  const [saving, setSaving] = useState(false);

  const canEnter = session && ['super_admin', 'school_admin', 'staff_admin', 'teacher'].includes(session.role);
  const canApprove = session && ['super_admin', 'school_admin', 'proprietor'].includes(session.role);

  useEffect(() => {
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then((data) => {
        if (!data.authenticated) {
          router.replace('/login');
          return;
        }
        setSession(data);
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  function loadResults() {
    setLoading(true);
    const q = filter !== 'all' ? `?status=${filter}` : '';
    fetch(`/api/results${q}`)
      .then((r) => r.json())
      .then((data) => {
        setResults(data.results || []);
        if (Array.isArray(data.classes)) setClassOptions(data.classes);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }

  useEffect(() => {
    if (session) loadResults();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, session]);

  useEffect(() => {
    if (!session || !className) {
      setRows([]);
      return;
    }
    fetch(
      `/api/results?sheet=1&className=${encodeURIComponent(className)}&subject=${encodeURIComponent(subject)}`
    )
      .then((r) => r.json())
      .then((data) => {
        const students = Array.isArray(data.students) ? data.students : [];
        const existing: StudentResult[] = Array.isArray(data.results) ? data.results : [];
        setRows(
          students.map((s: { admissionNumber: string; fullName: string }) => {
            const found = existing.find(
              (r) =>
                r.admissionNumber === s.admissionNumber &&
                r.subject === subject &&
                r.className === className
            );
            const ca =
              found?.scores?.ca1 != null
                ? String(found.scores.ca1)
                : found?.scores && (found.scores as { ca?: number }).ca != null
                  ? String((found.scores as { ca?: number }).ca)
                  : '';
            return {
              admissionNumber: s.admissionNumber,
              studentName: s.fullName,
              ca,
              exam: found ? String(found.scores.exam ?? '') : '',
            };
          })
        );
      });
  }, [session, className, subject]);

  async function doAction(id: string, action: string, reason?: string) {
    setActionId(id);
    setMsg('');
    try {
      const res = await fetch(`/api/results/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, reason }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg(data.error || 'Action failed');
        setActionId(null);
        return;
      }
      setMsg('Saved');
      setShowReject(null);
      setRejectReason('');
      loadResults();
    } catch {
      setMsg('Network error');
    }
    setActionId(null);
  }

  function updateRow(i: number, field: keyof Row, value: string) {
    setRows((prev) => prev.map((r, idx) => (idx === i ? { ...r, [field]: value } : r)));
  }

  async function saveSheet() {
    if (!className || !subject) return;
    setSaving(true);
    setMsg('');
    try {
      const payload = rows.map((r) => ({
        admissionNumber: r.admissionNumber,
        studentName: r.studentName,
        className,
        subject,
        scores: {
          ca1: Number(r.ca) || 0,
          ca2: 0,
          assignment: 0,
          test: 0,
          exam: Number(r.exam) || 0,
        },
        status: 'draft',
      }));
      const res = await fetch('/api/results', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'bulk', rows: payload }),
      });
      const data = await res.json();
      if (!res.ok) setMsg(data.error || 'Could not save');
      else {
        setMsg('Saved');
        loadResults();
      }
    } catch {
      setMsg('Could not save');
    }
    setSaving(false);
  }

  const pending = useMemo(() => results.filter((r) => r.status === 'submitted').length, [results]);

  if (!session) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-400">Loading...</div>;
  }

  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Results">
      <div className="space-y-4">
        {msg && <div className="text-sm text-green-700 font-medium">{msg}</div>}

        <div className="flex gap-2">
          {canEnter && (
            <button
              type="button"
              onClick={() => setTab('enter')}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
                tab === 'enter' ? 'bg-school-navy text-white' : 'border'
              }`}
            >
              Enter results
            </button>
          )}
          <button
            type="button"
            onClick={() => setTab('review')}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
              tab === 'review' ? 'bg-school-navy text-white' : 'border'
            }`}
          >
            Review
          </button>
        </div>

        {tab === 'enter' && canEnter && (
          <div className="space-y-3">
            <div className="bg-white rounded-xl border p-4 flex flex-wrap gap-3 items-end">
              <div>
                <label className="block text-xs text-slate-500 mb-1">Class</label>
                <select
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  className="border rounded-lg px-3 py-2 text-sm min-w-[180px]"
                >
                  <option value="">Select class</option>
                  {classOptions.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">Subject</label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="border rounded-lg px-3 py-2 text-sm min-w-[180px]"
                >
                  {SUBJECTS.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                disabled={!className || saving || rows.length === 0}
                onClick={saveSheet}
                className="bg-school-navy text-white font-semibold px-4 py-2 rounded-lg text-sm disabled:opacity-50"
              >
                {saving ? 'Saving…' : 'Save class results'}
              </button>
            </div>

            {!className ? (
              <p className="text-sm text-slate-500 text-center py-8">Select a class</p>
            ) : rows.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-8">No students in this class</p>
            ) : (
              <div className="bg-white rounded-xl border overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-slate-50 border-b text-left text-slate-500">
                        <th className="px-3 py-2">Student</th>
                        <th className="px-2 py-2 text-center">CA /40</th>
                        <th className="px-2 py-2 text-center">Exam /60</th>
                        <th className="px-2 py-2 text-right">Total /100</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r, i) => {
                        const total = (Number(r.ca) || 0) + (Number(r.exam) || 0);
                        return (
                          <tr key={r.admissionNumber} className="border-b border-slate-100">
                            <td className="px-3 py-2">
                              <p className="font-medium">{r.studentName}</p>
                              <p className="text-xs font-mono text-slate-400">{r.admissionNumber}</p>
                            </td>
                            <td className="px-2 py-1">
                              <input
                                type="number"
                                min={0}
                                max={40}
                                value={r.ca}
                                onChange={(e) => updateRow(i, 'ca', e.target.value)}
                                className="w-20 border rounded px-1 py-1 text-center text-sm"
                              />
                            </td>
                            <td className="px-2 py-1">
                              <input
                                type="number"
                                min={0}
                                max={60}
                                value={r.exam}
                                onChange={(e) => updateRow(i, 'exam', e.target.value)}
                                className="w-20 border rounded px-1 py-1 text-center text-sm"
                              />
                            </td>
                            <td className="px-3 py-2 text-right font-semibold">{total}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'review' && (
          <>
            <div className="flex items-center gap-2">
              <Filter size={16} className="text-slate-400" />
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
              >
                <option value="all">All statuses</option>
                <option value="draft">Draft</option>
                <option value="submitted">Submitted</option>
                <option value="rejected">Rejected</option>
                <option value="approved">Approved</option>
                <option value="published">Published</option>
              </select>
              {pending > 0 && (
                <span className="bg-yellow-100 text-yellow-800 text-xs font-semibold px-2.5 py-1 rounded-full">
                  {pending} pending
                </span>
              )}
            </div>

            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b text-left text-slate-500">
                      <th className="px-4 py-3 font-medium">Student</th>
                      <th className="px-4 py-3 font-medium">Class</th>
                      <th className="px-4 py-3 font-medium">Subject</th>
                      <th className="px-4 py-3 font-medium text-right">Total</th>
                      <th className="px-4 py-3 font-medium">Grade</th>
                      <th className="px-4 py-3 font-medium">Teacher</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr>
                        <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                          Loading...
                        </td>
                      </tr>
                    ) : results.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                          —
                        </td>
                      </tr>
                    ) : (
                      results.map((r) => (
                        <tr key={r.id} className="border-b border-slate-100 hover:bg-slate-50">
                          <td className="px-4 py-3">
                            <p className="font-medium">{r.studentName}</p>
                            <p className="text-xs text-slate-400 font-mono">{r.admissionNumber}</p>
                          </td>
                          <td className="px-4 py-3">{r.className}</td>
                          <td className="px-4 py-3">{r.subject}</td>
                          <td className="px-4 py-3 text-right font-semibold">
                            {r.total}{' '}
                            <span className="text-slate-400 font-normal">({r.percentage}%)</span>
                          </td>
                          <td className="px-4 py-3">
                            <span className="font-bold text-school-navy">{r.grade}</span>
                          </td>
                          <td className="px-4 py-3 text-slate-500 text-xs">{r.teacherName}</td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium capitalize ${
                                STATUS_COLORS[r.status] || ''
                              }`}
                            >
                              {r.status}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1">
                              {canApprove && r.status === 'submitted' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => doAction(r.id, 'approve')}
                                    disabled={actionId === r.id}
                                    className="p-1.5 rounded-lg text-green-600 hover:bg-green-50"
                                  >
                                    <CheckCircle size={18} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setShowReject(r.id)}
                                    disabled={actionId === r.id}
                                    className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                                  >
                                    <XCircle size={18} />
                                  </button>
                                </>
                              )}
                              {canApprove && r.status === 'approved' && (
                                <button
                                  type="button"
                                  onClick={() => doAction(r.id, 'publish')}
                                  disabled={actionId === r.id}
                                  className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 text-xs font-medium px-2"
                                >
                                  Publish
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>

      {showReject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowReject(null)} />
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4">
            <h3 className="font-bold text-school-navy text-lg">Return</h3>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={3}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
            <div className="flex gap-3">
              <button type="button" onClick={() => setShowReject(null)} className="flex-1 border rounded-lg py-2.5 text-sm">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => doAction(showReject, 'reject', rejectReason)}
                disabled={!rejectReason.trim() || actionId === showReject}
                className="flex-1 bg-red-600 text-white rounded-lg py-2.5 text-sm font-semibold disabled:opacity-60"
              >
                Return
              </button>
            </div>
          </div>
        </div>
      )}
    </PortalShell>
  );
}
