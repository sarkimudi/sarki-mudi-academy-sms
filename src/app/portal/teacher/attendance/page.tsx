'use client';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import type { UserRole } from '@/types';

type StaffRow = { staffId: string; fullName: string; section?: string; role?: string };
type AttRecord = { staffId: string; staffName?: string; date: string; status: string };

const STATUS_COLOR: Record<string, string> = {
  present: 'bg-green-100 text-green-700',
  late: 'bg-yellow-100 text-yellow-800',
  absent: 'bg-red-100 text-red-700',
  leave: 'bg-blue-100 text-blue-700',
  excused: 'bg-slate-100 text-slate-600',
};

export default function TeacherAttendancePage() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string } | null>(null);
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [records, setRecords] = useState<AttRecord[]>([]);
  const [tab, setTab] = useState<'all' | 'present' | 'late' | 'absent'>('all');
  const today = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then(async (d) => {
        if (!d.authenticated) {
          router.replace('/login');
          return;
        }
        setSession(d);
        try {
          const res = await fetch(`/api/staff-attendance?date=${today}`);
          const data = await res.json();
          setStaff(Array.isArray(data.staff) ? data.staff : []);
          setRecords(Array.isArray(data.records) ? data.records : []);
        } catch {
          setStaff([]);
          setRecords([]);
        }
      })
      .catch(() => router.replace('/login'));
  }, [router, today]);

  const dayRecords = useMemo(
    () => records.filter((r) => String(r.date) === today),
    [records, today]
  );

  const byId = useMemo(() => {
    const m = new Map<string, AttRecord>();
    for (const r of dayRecords) m.set(r.staffId, r);
    return m;
  }, [dayRecords]);

  const rows = useMemo(() => {
    const list = staff.map((s) => {
      const rec = byId.get(s.staffId);
      return {
        staffId: s.staffId,
        fullName: s.fullName || rec?.staffName || s.staffId,
        section: s.section || '',
        status: rec?.status || 'not marked',
      };
    });
    // include any marked person not in staff list
    for (const r of dayRecords) {
      if (!list.some((x) => x.staffId === r.staffId)) {
        list.push({
          staffId: r.staffId,
          fullName: r.staffName || r.staffId,
          section: '',
          status: r.status,
        });
      }
    }
    if (tab === 'all') return list;
    return list.filter((x) => x.status === tab);
  }, [staff, byId, dayRecords, tab]);

  const counts = useMemo(() => {
    const present = dayRecords.filter((r) => r.status === 'present').length;
    const late = dayRecords.filter((r) => r.status === 'late').length;
    const absent = dayRecords.filter((r) => r.status === 'absent').length;
    return { present, late, absent, total: staff.length };
  }, [dayRecords, staff]);

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-400">Loading...</div>
    );
  }

  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Staff Attendance">
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white border rounded-xl p-4 text-center">
            <p className="text-xs text-slate-500">Present</p>
            <p className="text-2xl font-bold text-green-700">{counts.present}</p>
          </div>
          <div className="bg-white border rounded-xl p-4 text-center">
            <p className="text-xs text-slate-500">Late</p>
            <p className="text-2xl font-bold text-amber-600">{counts.late}</p>
          </div>
          <div className="bg-white border rounded-xl p-4 text-center">
            <p className="text-xs text-slate-500">Absent</p>
            <p className="text-2xl font-bold text-red-600">{counts.absent}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {(['all', 'present', 'late', 'absent'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3 py-1.5 rounded-lg text-sm border capitalize ${
                tab === t
                  ? 'bg-school-navy text-white border-school-navy'
                  : 'bg-white hover:border-school-navy'
              }`}
            >
              {t === 'all' ? 'All staff' : t}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-xl border overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b text-left text-slate-500">
                <th className="px-4 py-3">Staff ID</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Section</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                    —
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.staffId} className="border-b border-slate-100">
                    <td className="px-4 py-2 font-mono text-xs">{r.staffId}</td>
                    <td className="px-4 py-2 font-medium">{r.fullName}</td>
                    <td className="px-4 py-2 capitalize text-slate-500">{r.section || '—'}</td>
                    <td className="px-4 py-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${
                          STATUS_COLOR[r.status] || 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          <div className="px-4 py-2 text-xs text-slate-400 border-t">
            {today} · {counts.total} staff on register
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
