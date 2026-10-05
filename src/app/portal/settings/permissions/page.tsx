'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import type { UserRole } from '@/types';
import { Shield, Users } from 'lucide-react';

type Acc = {
  id: string;
  fullName: string;
  role: string;
  grantedPowers: string[];
  mustChangePassword: boolean;
  status: string;
};

export default function PermissionsPage() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string } | null>(null);
  const [powers, setPowers] = useState<Record<string, string>>({});
  const [accounts, setAccounts] = useState<Acc[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [draft, setDraft] = useState<string[]>([]);
  const [msg, setMsg] = useState('');
  const [resetMsg, setResetMsg] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);

  const load = useCallback(() => {
    fetch('/api/permissions')
      .then((r) => r.json())
      .then((d) => {
        if (d.error) {
          setMsg(d.error);
          return;
        }
        setPowers(d.powers || {});
        setAccounts(d.accounts || []);
        if (Array.isArray(d.purged) && d.purged.length) {
          setMsg(`Removed ${d.purged.length} demo/legacy account(s)`);
        }
      });
  }, []);

  useEffect(() => {
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then((d) => {
        if (!d.authenticated) router.replace('/login');
        else if (d.role !== 'super_admin') router.replace('/portal/dashboard');
        else {
          setSession(d);
          load();
        }
      })
      .catch(() => router.replace('/login'));
  }, [router, load]);

  function openEdit(a: Acc) {
    setSelected(a.id);
    setDraft([...(a.grantedPowers || [])]);
    setMsg('');
  }

  function togglePower(p: string) {
    setDraft((d) => (d.includes(p) ? d.filter((x) => x !== p) : [...d, p]));
  }

  async function savePowers() {
    if (!selected) return;
    const res = await fetch('/api/permissions', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: selected, grantedPowers: draft }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || 'Failed');
      return;
    }
    setMsg(`Powers updated for ${selected}`);
    setSelected(null);
    load();
  }

  async function grantAllTeachersEditNames() {
    if (!confirm('Allow all class teachers to edit full student profiles in their class?')) return;
    setBulkBusy(true);
    setMsg('');
    try {
      const res = await fetch('/api/permissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'grant_all_teachers',
          power: 'edit_class_student_names',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg(data.error || 'Failed');
      } else {
        setMsg(
          `Granted to ${data.updated} teacher(s) (${data.teachersTotal} total). Teachers already granted were skipped.`
        );
        load();
      }
    } catch {
      setMsg('Could not update');
    }
    setBulkBusy(false);
  }

  async function resetPw(userId: string) {
    setResetMsg('');
    const res = await fetch('/api/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId }),
    });
    const data = await res.json();
    if (!res.ok) {
      setResetMsg(data.error || 'Reset failed');
      return;
    }
    setResetMsg(data.message);
    load();
  }

  if (!session) {
    return <div className="min-h-screen flex items-center justify-center text-slate-400">Loading...</div>;
  }

  const powerKeys = Object.keys(powers);
  const teacherCount = accounts.filter((a) => a.role === 'teacher').length;

  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Permissions">
      <div className="space-y-4 max-w-4xl">
        <div className="bg-school-navy text-white rounded-xl p-4 flex gap-3 items-start">
          <Shield size={22} className="shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-semibold">Super Admin control centre</p>
            <p className="opacity-80 mt-1">
              Only you can grant elevated powers. HM and Admin start with normal operations. Proprietor stays view-only for permission control.
            </p>
          </div>
        </div>

        <div className="bg-white border rounded-xl p-4 flex flex-wrap gap-3 items-center justify-between">
          <div className="text-sm text-slate-700">
            <p className="font-medium text-school-navy">Class teachers — edit student profiles</p>
            <p className="text-xs text-slate-500 mt-0.5">
              {teacherCount} teacher account(s)
            </p>
          </div>
          <button
            type="button"
            disabled={bulkBusy || teacherCount === 0}
            onClick={grantAllTeachersEditNames}
            className="inline-flex items-center gap-2 bg-school-navy text-white px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-50"
          >
            <Users size={16} />
            {bulkBusy ? 'Applying…' : 'Allow all teachers'}
          </button>
        </div>

        {msg && <div className="bg-green-50 border border-green-200 text-green-800 text-sm rounded-lg px-4 py-2">{msg}</div>}
        {resetMsg && (
          <div className="bg-amber-50 border border-amber-200 text-amber-900 text-sm rounded-lg px-4 py-2">{resetMsg}</div>
        )}

        <div className="bg-white rounded-xl border overflow-x-auto">
          <table className="w-full text-sm min-w-[640px]">
            <thead>
              <tr className="bg-slate-50 border-b text-left text-slate-500">
                <th className="px-3 py-3">User ID</th>
                <th className="px-3 py-3">Name</th>
                <th className="px-3 py-3">Role</th>
                <th className="px-3 py-3">Granted powers</th>
                <th className="px-3 py-3">Password</th>
                <th className="px-3 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((a) => (
                <tr key={a.id} className="border-b border-slate-100">
                  <td className="px-3 py-2 font-mono text-xs">{a.id}</td>
                  <td className="px-3 py-2 font-medium">{a.fullName}</td>
                  <td className="px-3 py-2 capitalize text-xs">{a.role.replace(/_/g, ' ')}</td>
                  <td className="px-3 py-2 text-xs text-slate-600">
                    {a.role === 'super_admin'
                      ? 'All powers'
                      : a.grantedPowers?.length
                        ? a.grantedPowers.map((p) => powers[p] || p).join('; ')
                        : 'None'}
                  </td>
                  <td className="px-3 py-2 text-xs">
                    {a.mustChangePassword ? (
                      <span className="text-amber-700">Must change</span>
                    ) : (
                      <span className="text-green-700">Set</span>
                    )}
                  </td>
                  <td className="px-3 py-2 space-x-2 whitespace-nowrap">
                    {a.role !== 'super_admin' && (
                      <button
                        type="button"
                        onClick={() => openEdit(a)}
                        className="text-xs font-medium text-school-navy hover:underline"
                      >
                        Grant powers
                      </button>
                    )}
                    {a.id !== 'SMA' && (
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm(`Reset password for ${a.id} to temporary 1234?`)) resetPw(a.id);
                        }}
                        className="text-xs font-medium text-amber-800 hover:underline"
                      >
                        Reset password
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-5 space-y-3 max-h-[90vh] overflow-y-auto">
            <h2 className="font-bold text-school-navy">Grant powers — {selected}</h2>
            <div className="space-y-2">
              {powerKeys.map((p) => (
                <label key={p} className="flex items-start gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={draft.includes(p)}
                    onChange={() => togglePower(p)}
                    disabled={
                      accounts.find((a) => a.id === selected)?.role === 'proprietor' &&
                      (p === 'manage_permissions' || p === 'manage_users')
                    }
                  />
                  <span>
                    <span className="font-medium">{powers[p]}</span>
                    <span className="block text-xs text-slate-400 font-mono">{p}</span>
                  </span>
                </label>
              ))}
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={savePowers}
                className="flex-1 bg-school-navy text-white font-semibold py-2 rounded-lg text-sm"
              >
                Save
              </button>
              <button type="button" onClick={() => setSelected(null)} className="px-4 border rounded-lg text-sm">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </PortalShell>
  );
}
