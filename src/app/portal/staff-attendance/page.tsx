'use client';
import { useEffect, useState, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import { formatDate } from '@/lib/utils';
import type { UserRole, StaffAttendanceStatus, Section } from '@/types';
import { lockedSectionFor, type ElevatedPower } from '@/lib/permissions';

type StaffRow = {
  staffId: string;
  fullName: string;
  section: string;
  role: string;
  jobRole?: string;
};

type AttRecord = {
  id?: string;
  staffId: string;
  staffName?: string;
  date: string;
  status: StaffAttendanceStatus;
  section?: string;
};

const STATUS_OPTS: { value: StaffAttendanceStatus; label: string; color: string }[] = [
  { value: 'present', label: 'P', color: 'border-green-500 bg-green-50 text-green-800' },
  { value: 'late', label: 'L', color: 'border-yellow-500 bg-yellow-50 text-yellow-900' },
  { value: 'absent', label: 'A', color: 'border-red-500 bg-red-50 text-red-800' },
  { value: 'leave', label: 'Lv', color: 'border-blue-500 bg-blue-50 text-blue-800' },
  { value: 'excused', label: 'Ex', color: 'border-slate-400 bg-slate-50 text-slate-700' },
];

const MARK_ROLES = ['super_admin', 'school_admin', 'staff_admin', 'proprietor'];

export default function StaffAttendancePage() {
  const router = useRouter();
  const [session, setSession] = useState<{
    userId: string;
    role: UserRole;
    fullName: string;
    section?: Section | null;
    grantedPowers?: ElevatedPower[];
  } | null>(null);
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [records, setRecords] = useState<AttRecord[]>([]);
  const [draft, setDraft] = useState<Record<string, StaffAttendanceStatus>>({});
  const [section, setSection] = useState<Section | 'all'>('all');
  const [sectionLocked, setSectionLocked] = useState(false);
  const [canEditSubmitted, setCanEditSubmitted] = useState(false);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  const canMark = session && MARK_ROLES.includes(session.role);

  const submittedIds = useMemo(() => {
    const set = new Set<string>();
    for (const r of records) {
      if (String(r.date) === date && r.status) set.add(r.staffId);
    }
    return set;
  }, [records, date]);

  const load = useCallback(() => {
    setLoading(true);
    const q = new URLSearchParams();
    if (section !== 'all') q.set('section', section);
    q.set('date', date);
    fetch(`/api/staff-attendance?${q}`)
      .then((r) => r.json())
      .then((data) => {
        const list: StaffRow[] = data.staff || [];
        const recs: AttRecord[] = data.records || [];
        setStaff(list);
        setRecords(recs);
        if (data.sectionLock) {
          setSection(data.sectionLock);
          setSectionLocked(true);
        }
        setCanEditSubmitted(!!data.canEditSubmitted);
        const next: Record<string, StaffAttendanceStatus> = {};
        for (const s of list) {
          const r = recs.find((x) => x.staffId === s.staffId && x.date === date);
          if (r?.status) next[s.staffId] = r.status;
        }
        setDraft(next);
        setDirty(false);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [section, date]);

  useEffect(() => {
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then((data) => {
        if (!data.authenticated) {
          router.replace('/login');
          return;
        }
        setSession(data);
        const lock = lockedSectionFor(data.role, data.section, data.grantedPowers);
        if (lock) {
          setSection(lock);
          setSectionLocked(true);
        }
        setCanEditSubmitted(data.role === 'super_admin');
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  useEffect(() => {
    if (session) load();
  }, [session, load]);

  function canChange(staffId: string) {
    if (!canMark) return false;
    if (canEditSubmitted) return true;
    // HM/Admin: only mark if not already submitted for this date
    return !submittedIds.has(staffId);
  }

  function setStatus(staffId: string, status: StaffAttendanceStatus) {
    if (!canChange(staffId)) return;
    setDraft((prev) => {
      const next = { ...prev };
      if (prev[staffId] === status) {
        delete next[staffId];
      } else {
        next[staffId] = status;
      }
      return next;
    });
    setDirty(true);
    setMsg('');
  }

  function markAll(status: StaffAttendanceStatus) {
    const next: Record<string, StaffAttendanceStatus> = { ...draft };
    for (const s of staff) {
      if (canChange(s.staffId)) next[s.staffId] = status;
    }
    setDraft(next);
    setDirty(true);
    setMsg('');
  }

  function clearDraft() {
    const next: Record<string, StaffAttendanceStatus> = {};
    for (const s of staff) {
      const r = records.find((x) => x.staffId === s.staffId && x.date === date);
      if (r?.status) next[s.staffId] = r.status;
    }
    setDraft(next);
    setDirty(false);
    setMsg('');
  }

  async function submit() {
    if (!canMark) return;
    const marks = staff
      .filter((s) => draft[s.staffId] && canChange(s.staffId))
      .map((s) => ({
        staffId: s.staffId,
        staffName: s.fullName,
        section: s.section,
        date,
        status: draft[s.staffId],
      }));
    if (marks.length === 0) {
      setMsg(
        submittedIds.size > 0 && !canEditSubmitted
          ? 'Already submitted — only Super Admin can change'
          : 'Select status for at least one staff'
      );
      return;
    }
    setSaving(true);
    setMsg('');
    try {
      const res = await fetch('/api/staff-attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ marks }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg(data.error || 'Failed');
        setSaving(false);
        return;
      }
      setMsg(`Saved ${data.count || marks.length}`);
      setDirty(false);
      setRecords((prev) => {
        const map = new Map(prev.map((r) => [`${r.staffId}|${r.date}`, r]));
        for (const m of marks) {
          map.set(`${m.staffId}|${m.date}`, {
            id: `att-${m.staffId}-${m.date}`,
            staffId: m.staffId,
            staffName: m.staffName,
            date: m.date,
            status: m.status,
            section: m.section,
          });
        }
        return Array.from(map.values());
      });
    } catch {
      setMsg('Failed');
    }
    setSaving(false);
  }

  const counts = useMemo(() => {
    let present = 0,
      late = 0,
      absent = 0,
      leave = 0,
      blank = 0;
    for (const s of staff) {
      const st = draft[s.staffId];
      if (st === 'present') present++;
      else if (st === 'late') late++;
      else if (st === 'absent') absent++;
      else if (st === 'leave' || st === 'excused') leave++;
      else blank++;
    }
    return { present, late, absent, leave, blank };
  }, [staff, draft]);

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-400">Loading...</div>
    );
  }

  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Staff Attendance">
      <div className="space-y-4">
        {msg && (
          <div className="text-sm bg-slate-50 text-slate-700 rounded-lg px-4 py-2 border">{msg}</div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-end justify-between bg-white rounded-xl border p-4">
          <div className="flex flex-wrap gap-3 items-end">
            <div>
              <label className="text-xs text-slate-500 block mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="border rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-slate-500 block mb-1">Section</label>
              {sectionLocked ? (
                <p className="border rounded-lg px-3 py-2 text-sm bg-slate-50 capitalize min-w-[8rem]">
                  {section}
                </p>
              ) : (
                <select
                  value={section}
                  onChange={(e) => setSection(e.target.value as Section | 'all')}
                  className="border rounded-lg px-3 py-2 text-sm"
                >
                  <option value="all">All sections</option>
                  <option value="conventional">Conventional</option>
                  <option value="islamiyya">Islamiyya</option>
                </select>
              )}
            </div>
            <p className="text-xs text-slate-500 pb-2">
              P {counts.present} · L {counts.late} · A {counts.absent}
              {counts.leave ? ` · Lv ${counts.leave}` : ''}
              {counts.blank ? ` · — ${counts.blank}` : ''}
            </p>
          </div>

          {canMark && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => markAll('present')}
                className="text-xs border rounded-lg px-3 py-2 hover:bg-green-50"
              >
                All present
              </button>
              <button
                type="button"
                onClick={clearDraft}
                className="text-xs border rounded-lg px-3 py-2 hover:bg-slate-50"
                disabled={!dirty}
              >
                Reset
              </button>
              <button
                type="button"
                onClick={submit}
                disabled={saving || !dirty}
                className="text-sm font-semibold bg-school-navy text-white rounded-lg px-4 py-2 disabled:opacity-50"
              >
                {saving ? 'Saving…' : 'Submit'}
              </button>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b text-left text-slate-500">
                  <th className="px-4 py-3">Staff ID</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Section</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                      Loading...
                    </td>
                  </tr>
                ) : staff.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                      —
                    </td>
                  </tr>
                ) : (
                  staff.map((s) => {
                    const st = draft[s.staffId];
                    const locked = !canChange(s.staffId);
                    return (
                      <tr key={s.staffId} className="border-b border-slate-100">
                        <td className="px-4 py-2.5 font-mono text-xs">{s.staffId}</td>
                        <td className="px-4 py-2.5 font-medium">{s.fullName}</td>
                        <td className="px-4 py-2.5 capitalize">{s.section}</td>
                        <td className="px-4 py-2.5 text-slate-500">{s.role}</td>
                        <td className="px-4 py-2.5">
                          {canMark && !locked ? (
                            <div className="flex flex-wrap gap-1.5">
                              {STATUS_OPTS.map((o) => {
                                const selected = st === o.value;
                                return (
                                  <button
                                    key={o.value}
                                    type="button"
                                    onClick={() => setStatus(s.staffId, o.value)}
                                    className={`min-w-[2.25rem] h-9 px-2 rounded-md border-2 text-xs font-bold transition ${
                                      selected
                                        ? o.color
                                        : 'border-slate-200 bg-white text-slate-400 hover:border-slate-300'
                                    }`}
                                    title={o.value}
                                  >
                                    {o.label}
                                  </button>
                                );
                              })}
                            </div>
                          ) : st ? (
                            <span className="capitalize text-xs font-medium">{st}</span>
                          ) : (
                            <span className="text-slate-400 text-xs">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-2 text-xs text-slate-400 border-t">
            {formatDate(date)}
            {dirty ? ' · unsaved changes' : ''}
          </div>
        </div>

        {canMark && dirty && (
          <div className="sticky bottom-4 flex justify-end">
            <button
              type="button"
              onClick={submit}
              disabled={saving}
              className="shadow-lg text-sm font-semibold bg-school-navy text-white rounded-lg px-6 py-3 disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Submit attendance'}
            </button>
          </div>
        )}
      </div>
    </PortalShell>
  );
}
