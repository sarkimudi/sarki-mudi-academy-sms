'use client';
import { useEffect, useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import type { UserRole, Section, StaffJobRole } from '@/types';
import { STAFF_JOB_LABELS, MANAGEMENT_JOB_ROLES } from '@/types';
import { Plus, X, Shield, Pencil } from 'lucide-react';

type Row = {
  staffId: string;
  fullName: string;
  gender?: string;
  section: Section;
  jobRole: StaffJobRole;
  role: string;
  basicSalary: number;
  bankName?: string;
  accountNumber?: string;
  phone?: string;
  status: string;
};

const emptyForm = {
  fullName: '',
  gender: 'male',
  jobRole: 'admin' as StaffJobRole,
  section: 'conventional' as Section,
  basicSalary: 0,
  bankName: '',
  accountNumber: '',
  phone: '',
  status: 'active' as 'active' | 'inactive',
};

export default function ManagementTeamPage() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string } | null>(null);
  const [staff, setStaff] = useState<Row[]>([]);
  const [show, setShow] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState({ ...emptyForm });

  const isSuper = session?.role === 'super_admin';
  const canAdd = session && ['super_admin', 'school_admin'].includes(session.role);
  const canEdit = isSuper;
  // Salary is only shown/edited in Payroll — not on Management Team profile

  function load() {
    fetch('/api/staff?category=management')
      .then((r) => r.json())
      .then((d) => setStaff(d.staff || []));
  }

  useEffect(() => {
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then((d) => {
        if (!d.authenticated) router.replace('/login');
        else if (!['super_admin', 'school_admin', 'staff_admin', 'proprietor'].includes(d.role)) {
          router.replace('/portal/dashboard');
        } else {
          setSession(d);
          load();
        }
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  function openAdd() {
    setEditingId(null);
    setForm({ ...emptyForm });
    setShow(true);
    setMsg('');
  }

  function openEdit(s: Row) {
    setEditingId(s.staffId);
    setForm({
      fullName: s.fullName,
      gender: s.gender || 'male',
      jobRole: s.jobRole,
      section: s.section,
      basicSalary: s.basicSalary || 0,
      bankName: s.bankName || '',
      accountNumber: s.accountNumber || '',
      phone: s.phone || '',
      status: (s.status as 'active' | 'inactive') || 'active',
    });
    setShow(true);
    setMsg('');
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!form.fullName.trim()) return;
    if (editingId) {
      if (!canEdit) return;
      const existing = staff.find((s) => s.staffId === editingId);
      const res = await fetch('/api/staff', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          staffId: editingId,
          fullName: form.fullName,
          gender: form.gender,
          jobRole: form.jobRole,
          section: form.section,
          basicSalary: existing?.basicSalary ?? 0, // salary only changed in Payroll
          bankName: form.bankName,
          accountNumber: form.accountNumber,
          phone: form.phone,
          status: form.status,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg(data.error || 'Update failed');
        return;
      }
      setMsg('Updated');
    } else {
      if (!canAdd) return;
      const res = await fetch('/api/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: form.fullName,
          gender: form.gender,
          jobRole: form.jobRole,
          section: form.section,
          basicSalary: 0, // set later in Payroll
          bankName: form.bankName,
          accountNumber: form.accountNumber,
          phone: form.phone,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg(data.error || 'Could not save');
        return;
      }
      setMsg('Saved');
    }
    setShow(false);
    setEditingId(null);
    setTimeout(() => setMsg(''), 2500);
    load();
  }

  if (!session) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-400">Loading...</div>;
  }

  const byRole = (role: StaffJobRole) => staff.filter((s) => s.jobRole === role);

  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Management Team">
      <div className="space-y-6">
        {msg && (
          <p className={`text-sm font-medium ${/fail|error/i.test(msg) ? 'text-red-700' : 'text-green-700'}`}>{msg}</p>
        )}

        <div className="flex flex-wrap gap-3 justify-end items-center">
          {canAdd && (
            <button
              type="button"
              onClick={openAdd}
              className="inline-flex items-center gap-2 bg-school-navy text-white font-semibold px-4 py-2 rounded-lg text-sm"
            >
              <Plus size={16} /> Add member
            </button>
          )}
        </div>

        {MANAGEMENT_JOB_ROLES.map((role) => {
          const rows = byRole(role);
          return (
            <div key={role} className="bg-white rounded-xl border overflow-hidden">
              <div className="px-4 py-3 border-b bg-slate-50 flex items-center gap-2">
                <Shield size={16} className="text-school-navy" />
                <h2 className="font-semibold text-school-navy">{STAFF_JOB_LABELS[role] || role}</h2>
                <span className="text-xs text-slate-400">{rows.length}</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-slate-500 border-b">
                      <th className="px-4 py-2">Name</th>
                      <th className="px-4 py-2">Gender</th>
                      <th className="px-4 py-2">ID</th>
                      <th className="px-4 py-2">Section</th>
                      <th className="px-4 py-2">Bank</th>
                      {canEdit && <th className="px-4 py-2"></th>}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.length === 0 ? (
                      <tr>
                        <td colSpan={canEdit ? 6 : 5} className="px-4 py-6 text-center text-slate-400">
                          —
                        </td>
                      </tr>
                    ) : (
                      rows.map((s) => (
                        <tr key={s.staffId} className="border-b border-slate-100">
                          <td className="px-4 py-3 font-medium">{s.fullName}</td>
                          <td className="px-4 py-3 capitalize">{s.gender || '—'}</td>
                          <td className="px-4 py-3 font-mono text-xs text-slate-500">{s.staffId}</td>
                          <td className="px-4 py-3 capitalize">{s.section}</td>
                          <td className="px-4 py-3 text-xs">
                            {s.bankName || '—'} {s.accountNumber ? `· ${s.accountNumber}` : ''}
                          </td>
                          {canEdit && (
                            <td className="px-4 py-3">
                              <button
                                type="button"
                                onClick={() => openEdit(s)}
                                className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded border border-school-navy/30 text-school-navy hover:bg-school-navy hover:text-white"
                              >
                                <Pencil size={12} /> Edit
                              </button>
                            </td>
                          )}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </div>

      {show && (editingId ? canEdit : canAdd) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShow(false)} />
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-3">
            <div className="flex justify-between">
              <h2 className="font-bold text-school-navy">{editingId ? 'Edit member' : 'Add member'}</h2>
              <button type="button" onClick={() => setShow(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={save} className="space-y-3">
              <input
                required
                placeholder="Full name"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full border rounded-lg px-3 py-2 text-sm"
              />
              <select
                required
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
                className="w-full border rounded-lg px-3 py-2 text-sm"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
              <select
                value={form.jobRole}
                onChange={(e) => setForm({ ...form, jobRole: e.target.value as StaffJobRole })}
                className="w-full border rounded-lg px-3 py-2 text-sm"
              >
                {MANAGEMENT_JOB_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {STAFF_JOB_LABELS[r] || r}
                  </option>
                ))}
              </select>
              <select
                value={form.section}
                onChange={(e) => setForm({ ...form, section: e.target.value as Section })}
                className="w-full border rounded-lg px-3 py-2 text-sm"
              >
                <option value="conventional">Conventional</option>
                <option value="islamiyya">Islamiyya</option>
              </select>
              <input
                placeholder="Bank name"
                value={form.bankName}
                onChange={(e) => setForm({ ...form, bankName: e.target.value })}
                className="w-full border rounded-lg px-3 py-2 text-sm"
              />
              <input
                placeholder="Account number"
                value={form.accountNumber}
                onChange={(e) => setForm({ ...form, accountNumber: e.target.value })}
                className="w-full border rounded-lg px-3 py-2 text-sm"
              />
              <input
                placeholder="Phone"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full border rounded-lg px-3 py-2 text-sm"
              />
              {editingId && (
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as 'active' | 'inactive' })}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              )}
              <button type="submit" className="w-full bg-school-navy text-white rounded-lg py-2.5 text-sm font-semibold">
                {editingId ? 'Save changes' : 'Save'}
              </button>
            </form>
          </div>
        </div>
      )}
    </PortalShell>
  );
}
