'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import type { UserRole, Section, SectionSchedule } from '@/types';
import { sectionLabel } from '@/lib/sections';

export default function ParentTimetablePage() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string } | null>(null);
  const [entries, setEntries] = useState<any[]>([]);
  const [schedules, setSchedules] = useState<Record<Section, SectionSchedule> | null>(null);
  const [section, setSection] = useState<Section | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState('all');

  useEffect(() => {
    fetch('/api/auth/session').then(r => r.json()).then(d => {
      if (!d.authenticated) router.replace('/login');
      else {
        setSession(d);
        // Parent of dual-enrolled child sees both sections
        fetch('/api/timetable').then(r => r.json()).then(data => {
          setEntries(data.entries || []);
          setSchedules(data.schedules || null);
        });
      }
    }).catch(() => router.replace('/login'));
  }, [router]);

  if (!session) return <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-400">Loading...</div>;

  let list = entries;
  if (section !== 'all') list = list.filter((e) => e.section === section || !e.section);
  if (typeFilter !== 'all') list = list.filter((e) => e.type === typeFilter);

  const byDay: Record<string, any[]> = {};
  list.forEach((e) => {
    if (!byDay[e.day]) byDay[e.day] = [];
    byDay[e.day].push(e);
  });

  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Children's Timetable">
      <div className="space-y-4 max-w-3xl">
        <div className="bg-white rounded-xl border p-4 text-sm text-slate-600">
          <p className="font-medium text-school-navy">Aisha Yusuf · Dual enrollment</p>
          <p className="text-xs mt-1">Conventional (Primary 3) + Islamiyya (Junior). Ibrahim Musa · Conventional only (Primary 1).</p>
        </div>

        {schedules && (
          <div className="grid sm:grid-cols-2 gap-3">
            {(['conventional', 'islamiyya'] as Section[]).map((sec) => (
              <div key={sec} className="bg-white rounded-xl border p-4 text-xs">
                <p className="font-semibold text-school-navy">{sectionLabel(sec)} hours</p>
                <p className="text-slate-500 mt-1">{schedules[sec].notes}</p>
                <p className="mt-1 font-mono">{schedules[sec].dayStart} – {schedules[sec].dayEnd} · class {schedules[sec].classStart}</p>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <select value={section} onChange={(e) => setSection(e.target.value as any)} className="border rounded-lg px-3 py-2 text-sm">
            <option value="all">Both sections</option>
            <option value="conventional">Conventional only</option>
            <option value="islamiyya">Islamiyya only</option>
          </select>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="border rounded-lg px-3 py-2 text-sm">
            <option value="all">Lessons + C.A. + Exams</option>
            <option value="regular">Class lessons</option>
            <option value="ca">Continuous Assessment</option>
            <option value="exam">Examinations</option>
          </select>
        </div>

        <div className="bg-white rounded-xl border p-4 space-y-4">
          {Object.keys(byDay).length === 0 && <p className="text-center text-slate-400 py-6">No timetable entries</p>}
          {Object.entries(byDay).map(([day, slots]) => (
            <div key={day}>
              <h3 className="font-semibold text-sm text-school-navy mb-2">{day}</h3>
              <div className="space-y-1">
                {slots.sort((a, b) => a.startTime.localeCompare(b.startTime)).map((s) => (
                  <div key={s.id} className="flex flex-wrap gap-2 text-sm border-b border-slate-50 py-2">
                    <span className="font-mono text-xs w-24 shrink-0">{s.startTime}–{s.endTime}</span>
                    <span className="font-medium flex-1">{s.subject}</span>
                    <span className="text-xs text-slate-500">{s.className}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${s.section === 'islamiyya' ? 'bg-indigo-100 text-indigo-700' : 'bg-sky-100 text-sky-700'}`}>
                      {s.section || '—'}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 capitalize">{s.type}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </PortalShell>
  );
}
