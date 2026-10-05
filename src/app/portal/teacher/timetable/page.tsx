'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import type { UserRole, TimetableEntry } from '@/types';
import { Printer } from 'lucide-react';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function teacherClasses(t: Record<string, unknown> | undefined): string[] {
  if (!t) return [];
  const names: string[] = [];
  if (t.conventionalClass) names.push(String(t.conventionalClass));
  if (t.islamiyyaClass) names.push(String(t.islamiyyaClass));
  if (Array.isArray(t.classNames)) names.push(...t.classNames.map(String));
  if (t.classes) {
    String(t.classes)
      .split(/[,;|/]+/)
      .map((s) => s.replace(/^(Con|Isl):\s*/i, '').trim())
      .filter(Boolean)
      .forEach((n) => names.push(n));
  }
  return Array.from(new Set(names.filter(Boolean)));
}

export default function TeacherTimetablePage() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string } | null>(null);
  const [myClasses, setMyClasses] = useState<string[]>([]);
  const [className, setClassName] = useState('');
  const [entries, setEntries] = useState<TimetableEntry[]>([]);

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
          const tRes = await fetch('/api/school-data?resource=teachers');
          const tData = await tRes.json();
          const teachers = Array.isArray(tData.items) ? tData.items : [];
          const me = teachers.find(
            (t: { staffId?: string; id?: string }) =>
              String(t.staffId || t.id).toUpperCase() === String(d.userId).toUpperCase()
          );
          const classes = teacherClasses(me);
          setMyClasses(classes);
          if (classes[0]) setClassName(classes[0]);
        } catch {
          setMyClasses([]);
        }
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  useEffect(() => {
    if (!session || !className) {
      setEntries([]);
      return;
    }
    fetch(`/api/timetable?className=${encodeURIComponent(className)}`)
      .then((r) => r.json())
      .then((d) => setEntries(d.entries || []))
      .catch(() => setEntries([]));
  }, [session, className]);

  const byDay = DAYS.map((day) => ({
    day,
    slots: entries.filter((e) => e.day === day).sort((a, b) => a.startTime.localeCompare(b.startTime)),
  })).filter((d) => d.slots.length > 0);

  if (!session) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-400">Loading...</div>;
  }

  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="My Class Timetable">
      <div className="space-y-4">
        <div className="flex flex-wrap gap-3 items-center justify-between no-print">
          {myClasses.length > 1 ? (
            <select
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              className="border rounded-lg px-3 py-2 text-sm"
            >
              {myClasses.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          ) : (
            <p className="text-sm font-medium text-school-navy">{className || 'No class assigned'}</p>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1 border px-3 py-2 rounded-lg text-sm"
          >
            <Printer size={16} /> Print
          </button>
        </div>

        <div className="bg-white rounded-xl border p-4 print:border-0">
          <div className="text-center mb-4">
            <h2 className="font-bold text-school-navy text-lg">SARKI MUDI ACADEMY</h2>
            <p className="text-sm text-slate-600">Timetable — {className || '—'}</p>
          </div>
          {!className && <p className="text-center text-slate-400 py-8">No class assigned</p>}
          {className && byDay.length === 0 && <p className="text-center text-slate-400 py-8">No timetable yet</p>}
          {byDay.map(({ day, slots }) => (
            <div key={day} className="mb-4">
              <h3 className="font-semibold text-school-navy text-sm bg-slate-50 px-3 py-1.5 rounded mb-2">{day}</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-slate-500 text-xs">
                      <th className="px-3 py-1">Time</th>
                      <th className="px-3 py-1">Subject</th>
                      <th className="px-3 py-1">Teacher</th>
                      <th className="px-3 py-1">Venue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {slots.map((s) => (
                      <tr key={s.id} className="border-t border-slate-100">
                        <td className="px-3 py-2 font-mono text-xs">
                          {s.startTime}–{s.endTime}
                        </td>
                        <td className="px-3 py-2 font-medium">{s.subject}</td>
                        <td className="px-3 py-2 text-slate-600">{s.teacherName}</td>
                        <td className="px-3 py-2 text-slate-500">{s.venue || '–'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      </div>
    </PortalShell>
  );
}
