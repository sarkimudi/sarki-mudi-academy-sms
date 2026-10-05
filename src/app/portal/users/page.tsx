'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import type { StaffMember, StaffJobRole, StaffQualification, UserRole, Section } from '@/types';
import { STAFF_JOB_LABELS, STAFF_QUALIFICATIONS } from '@/types';
import { Plus, UserCog, ArrowUpDown, X } from 'lucide-react';

const JOB_OPTIONS = Object.keys(STAFF_JOB_LABELS) as StaffJobRole[];

export default function UsersStaffPage() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string } | null>(null);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [msg, setMsg] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [promoteId, setPromoteId] = useState<string | null>(null);
  const [filter, setFilter] = useState('');

  const [form, setForm] = useState({
    fullName: '',
    section: 'conventional' as Section,
    jobRole: 'teacher' as StaffJobRole,
    qualifications: [] as StaffQualification[],
    basicSalary: 20000,
    bankName: '',
    accountNumber: '',
    phone: '',
  });
  const [newJob, setNewJob] = useState<StaffJobRole>('teacher');
  const [note, setNote] = useState('');

  const load = useCallback(() => {
    fetch('/api/staff?all=1')
      .then((r) => r.json())
      .then((d) => setStaff(d.staff || []));
  }, []);

  useEffect(() => {
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then((d) => {
        if (!d.authenticated) router.replace('/login');
        else if (!['super_admin', 'school_admin', 'proprietor', 'staff_admin'].includes(d.role))
          router.replace('/portal/dashboard');
        else {
          setSession(d);
          load();
        }
      })
      .catch(() => router.replace('/login'));
  }, [router, load]);

  async function addStaff(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    const res = await fetch('/api/staff', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || 'Failed');
      return;
    }
    setMsg(`Added ${data.staff.fullName} as ${STAFF_JOB_LABELS[data.staff.jobRole]} (${data.staff.staffId})`);
    setShowAdd(false);
    setForm({
      fullName: '',
      section: 'conventional',
      jobRole: 'teacher',
      qualifications: [],
      basicSalary: 20000,
      bankName: '',
      accountNumber: '',
      phone: '',
    });
    load();
  }

  async function promoteDemote() {
    if (!promoteId) return;
    setMsg('');
    const res = await fetch('/api/staff', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        staffId: promoteId,
        action: 'change_role',
        jobRole: newJob,
        note: note || undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || 'Failed');
      return;
    }
    setMsg(
      `${data.staff.fullName}: ${STAFF_JOB_LABELS[data.staff.jobRole]} (portal: ${data.staff.portalRole})`
    );
    setPromoteId(null);
    setNote('');
    load();
  }

  function toggleQual(q: StaffQualification) {
    setForm((f) => ({
      ...f,
      qualifications: f.qualifications.includes(q)
        ? f.qualifications.filter((x) => x !== q)
        : [...f.qualifications, q],
    }));
  }

  if (!session) {
    return <div className="min-h-screen flex items-center justify-center text-slate-400">Loading...</div>;
  }

  const q = filter.toLowerCase();
  const filtered = staff.filter(
    (s) =>
      !q ||
      s.fullName.toLowerCase().includes(q) ||
      s.staffId.toLowerCase().includes(q) ||
      (s.jobRole || '').includes(q) ||
      (s.role || '').toLowerCase().includes(q)
  );

  const canEdit = ['super_admin', 'school_admin', 'proprietor'].includes(session.role);

  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Users & Staff">
      <div className="space-y-4">
        {msg && (
          <div className="bg-green-50 border border-green-200 text-green-800 text-sm rounded-lg px-4 py-2">{msg}</div>
        )}

        <div className="flex flex-wrap gap-3 items-center justify-between">
          <input
            type="search"
            placeholder="Search name, ID, role…"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="border rounded-lg px-3 py-2 text-sm w-full sm:w-64"
          />
          {canEdit && (
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="inline-flex items-center gap-2 bg-school-navy text-white font-semibold px-4 py-2 rounded-lg text-sm"
            >
              <Plus size={16} /> Add staff
            </button>
          )}
        </div>

        <div className="bg-white rounded-xl border overflow-x-auto">
          <table className="w-full text-sm min-w-[720px]">
            <thead>
              <tr className="bg-slate-50 border-b text-left text-slate-500">
                <th className="px-3 py-3">Staff ID</th>
                <th className="px-3 py-3">Name</th>
                <th className="px-3 py-3">Job role</th>
                <th className="px-3 py-3">Portal</th>
                <th className="px-3 py-3">Qualifications</th>
                <th className="px-3 py-3">Section</th>
                <th className="px-3 py-3 text-right">Salary</th>
                <th className="px-3 py-3">Status</th>
                {canEdit && <th className="px-3 py-3">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr key={s.staffId} className="border-b border-slate-100">
                  <td className="px-3 py-2.5 font-mono text-xs">{s.staffId}</td>
                  <td className="px-3 py-2.5 font-medium">{s.fullName}</td>
                  <td className="px-3 py-2.5">
                    <span className="px-2 py-0.5 rounded-full text-xs bg-school-navy/10 text-school-navy font-medium">
                      {STAFF_JOB_LABELS[s.jobRole] || s.role}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-xs capitalize text-slate-600">
                    {(s.portalRole || '').replace(/_/g, ' ')}
                  </td>
                  <td className="px-3 py-2.5 text-xs text-slate-600">
                    {(s.qualifications || []).join(', ') || '—'}
                  </td>
                  <td className="px-3 py-2.5 capitalize text-xs">{s.section}</td>
                  <td className="px-3 py-2.5 text-right">₦{Number(s.basicSalary).toLocaleString()}</td>
                  <td className="px-3 py-2.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs ${
                        s.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {s.status}
                    </span>
                  </td>
                  {canEdit && (
                    <td className="px-3 py-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setPromoteId(s.staffId);
                          setNewJob(s.jobRole || 'teacher');
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-school-navy hover:underline"
                      >
                        <ArrowUpDown size={14} /> Promote / demote
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="text-xs text-slate-400">
          Super Admin / HM can add staff and tag roles (HM, Admin, Teacher, Nanny, Security, …), set qualifications
          (SSCE, NCE, BSc, …), and promote or demote later. Portal login role updates with job (e.g. HM → school admin).
        </p>
      </div>

      {/* Add modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-4">
          <form
            onSubmit={addStaff}
            className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-5 space-y-3 shadow-xl"
          >
            <div className="flex justify-between items-center">
              <h2 className="font-bold text-school-navy flex items-center gap-2">
                <UserCog size={18} /> Add staff
              </h2>
              <button type="button" onClick={() => setShowAdd(false)}>
                <X size={20} />
              </button>
            </div>
            <div>
              <label className="text-xs text-slate-500">Full name *</label>
              <input
                required
                className="w-full border rounded-lg px-3 py-2 text-sm"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-500">Section *</label>
                <select
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                  value={form.section}
                  onChange={(e) => setForm({ ...form, section: e.target.value as Section })}
                >
                  <option value="conventional">Conventional</option>
                  <option value="islamiyya">Islamiyya</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-500">Job role / tag *</label>
                <select
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                  value={form.jobRole}
                  onChange={(e) => setForm({ ...form, jobRole: e.target.value as StaffJobRole })}
                >
                  {JOB_OPTIONS.map((j) => (
                    <option key={j} value={j}>
                      {STAFF_JOB_LABELS[j]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="text-xs text-slate-500">Qualifications</label>
              <div className="flex flex-wrap gap-2 mt-1">
                {STAFF_QUALIFICATIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => toggleQual(q)}
                    className={`px-2.5 py-1 rounded-full text-xs border ${
                      form.qualifications.includes(q)
                        ? 'bg-school-navy text-white border-school-navy'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-500">Basic salary (₦)</label>
                <input
                  type="number"
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                  value={form.basicSalary}
                  onChange={(e) => setForm({ ...form, basicSalary: Number(e.target.value) })}
                />
              </div>
              <div>
                <label className="text-xs text-slate-500">Phone</label>
                <input
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-500">Bank name</label>
                <input
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                  value={form.bankName}
                  onChange={(e) => setForm({ ...form, bankName: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs text-slate-500">Account number</label>
                <input
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                  value={form.accountNumber}
                  onChange={(e) => setForm({ ...form, accountNumber: e.target.value })}
                />
              </div>
            </div>
            <button type="submit" className="w-full bg-school-navy text-white font-semibold py-2.5 rounded-lg text-sm">
              Create staff record
            </button>
          </form>
        </div>
      )}

      {/* Promote / demote modal */}
      {promoteId && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-5 space-y-3 shadow-xl">
            <div className="flex justify-between items-center">
              <h2 className="font-bold text-school-navy">Promote / demote</h2>
              <button type="button" onClick={() => setPromoteId(null)}>
                <X size={20} />
              </button>
            </div>
            <p className="text-sm text-slate-600">
              Staff: <strong>{staff.find((s) => s.staffId === promoteId)?.fullName}</strong>
            </p>
            <div>
              <label className="text-xs text-slate-500">New job role</label>
              <select
                className="w-full border rounded-lg px-3 py-2 text-sm"
                value={newJob}
                onChange={(e) => setNewJob(e.target.value as StaffJobRole)}
              >
                {JOB_OPTIONS.map((j) => (
                  <option key={j} value={j}>
                    {STAFF_JOB_LABELS[j]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-500">Note (optional)</label>
              <input
                className="w-full border rounded-lg px-3 py-2 text-sm"
                placeholder="e.g. Promoted to Class Teacher"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
            <p className="text-xs text-slate-400">
              Portal access updates automatically (e.g. Headmaster → school admin). History is kept on the staff
              record.
            </p>
            <button
              type="button"
              onClick={promoteDemote}
              className="w-full bg-school-navy text-white font-semibold py-2.5 rounded-lg text-sm"
            >
              Save role change
            </button>
          </div>
        </div>
      )}
    </PortalShell>
  );
}
