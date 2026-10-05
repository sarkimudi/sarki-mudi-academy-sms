'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import type { UserRole, Section, SectionSchedule } from '@/types';
import { sectionLabel } from '@/lib/sections';

export default function StudentTimetablePage() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string; sections?: Section[] } | null>(null);
  const [entries, setEntries] = useState<any[]>([]);
  const [schedules, setSchedules] = useState<Record<Section, SectionSchedule> | null>(null);
  const [typeFilter, setTypeFilter] = useState('all');

  useEffect(() => {
    fetch('/api/auth/session').then(r => r.json()).then(d => {
      if (!d.authenticated) router.replace('/login');
      else {
        setSession(d);
        const secs: Section[] = d.sections || (d.section ? [d.section] : ['conventional']);
        // Load all then filter client-side for dual
        fetch('/api/timetable').then(r => r.json()).then(data => {
          const all = data.entries || [];
          setEntries(all.filter((e: any) => !e.section || secs.includes(e.section)));
          setSchedules(data.schedules || null);
        });
      }
    }).catch(() => router.replace('/login'));
  }, [router]);

  if (!session) return <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-400">Loading...</div>;

  const list = typeFilter === 'all' ? entries : entries.filter((e) => e.type === typeFilter);
  const byDay: Record<string, any[]> = {};
  list.forEach((e) => { if (!byDay[e.day]) byDay[e.day] = []; byDay[e.day].push(e); });
  const mySections = session.sections || [];

  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="My Timetable">
      <div className="space-y-4 max-w-3xl">
        <div className="bg-white rounded-xl border p-4">
          <p className="font-medium text-school-navy">{session.fullName}</p>
          <p className="text-xs text-slate-500 mt-1">
            Sections: {mySections.length ? mySections.map(sectionLabel).join(' + ') : '—'}
          </p>
        </div>

        {schedules && mySections.map((sec) => (
          <div key={sec} className="bg-slate-50 rounded-lg border px-4 py-2 text-xs text-slate-600">
            <strong>{sectionLabel(sec)}:</strong> {schedules[sec]?.notes}
          </div>
        ))}

        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="border rounded-lg px-3 py-2 text-sm">
          <option value="all">All (lessons, C.A., exams)</option>
          <option value="regular">Class lessons only</option>
          <option value="ca">C.A. only</option>
          <option value="exam">Exams only</option>
        </select>

        <div className="bg-white rounded-xl border p-4 space-y-4">
          {Object.keys(byDay).length === 0 && <p className="text-center text-slate-400 py-6">No timetable entries</p>}
          {Object.entries(byDay).map(([day, slots]) => (
            <div key={day}>
              <h3 className="font-semibold text-sm text-school-navy mb-2">{day}</h3>
              {slots.sort((a,b)=>a.startTime.localeCompare(b.startTime)).map((s) => (
                <div key={s.id} className="flex flex-wrap gap-2 text-sm border-b border-slate-50 py-2">
                  <span className="font-mono text-xs w-24">{s.startTime}–{s.endTime}</span>
                  <span className="font-medium flex-1">{s.subject}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${s.section==='islamiyya'?'bg-indigo-100 text-indigo-700':'bg-sky-100 text-sky-700'}`}>{s.section||'—'}</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 capitalize">{s.type}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </PortalShell>
  );
}
