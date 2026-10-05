'use client';
import { useEffect, useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import type { UserRole, TimetableEntry } from '@/types';
import { Plus, Printer, X } from 'lucide-react';

const DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];

export default function TimetablePage() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string } | null>(null);
  const [entries, setEntries] = useState<TimetableEntry[]>([]);
  const [classOptions, setClassOptions] = useState<string[]>([]);
  const [classFilter, setClassFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [sectionFilter, setSectionFilter] = useState('all');
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ day: 'Monday', startTime: '08:00', endTime: '08:40', className: '', subject: '', teacherName: '', venue: '', type: 'regular' });

  useEffect(() => {
    fetch('/api/auth/session').then(r => r.json()).then(async d => {
      if (!d.authenticated) { router.replace('/login'); return; }
      if (d.role === 'teacher') {
        router.replace('/portal/teacher/timetable');
        return;
      }
      setSession(d);
      try {
        const cRes = await fetch('/api/school-data?resource=classes');
        const cData = await cRes.json();
        const names = Array.isArray(cData.items)
          ? cData.items.filter((c: { status?: string }) => c.status !== 'inactive').map((c: { name: string }) => c.name)
          : [];
        setClassOptions(names);
        if (names[0]) {
          setClassFilter(names[0]);
          setForm((f) => ({ ...f, className: names[0] }));
        }
      } catch {}
    }).catch(() => router.replace('/login'));
  }, [router]);

  function load() {
    const q = new URLSearchParams();
    if (classFilter) q.set('className', classFilter);
    if (typeFilter !== 'all') q.set('type', typeFilter);
    if (sectionFilter !== 'all') q.set('section', sectionFilter);
    fetch(`/api/timetable?${q}`).then(r => r.json()).then(d => setEntries(d.entries || []));
  }
  useEffect(() => { if (session) load(); }, [classFilter, typeFilter, sectionFilter, session]);

  async function add(e: FormEvent) {
    e.preventDefault();
    await fetch('/api/timetable', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
    setShow(false); load();
  }

  const byDay = DAYS.map(day => ({ day, slots: entries.filter(e => e.day === day).sort((a,b) => a.startTime.localeCompare(b.startTime)) })).filter(d => d.slots.length > 0);
  const canEdit = session && ['super_admin','school_admin'].includes(session.role);
  if (!session) return <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-400">Loading...</div>;

  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Timetable">
      <div className="space-y-4">
        <div className="flex flex-wrap gap-3 items-center justify-between no-print">
          <div className="flex gap-2">
            <select value={classFilter} onChange={e => setClassFilter(e.target.value)} className="border rounded-lg px-3 py-2 text-sm">
              {classOptions.length === 0 && <option value="">—</option>}
              {classOptions.map(c => <option key={c}>{c}</option>)}
            </select>
            <select value={sectionFilter} onChange={e => setSectionFilter(e.target.value)} className="border rounded-lg px-3 py-2 text-sm">
              <option value="all">Both sections</option>
              <option value="conventional">Conventional</option>
              <option value="islamiyya">Islamiyya</option>
            </select>
            <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="border rounded-lg px-3 py-2 text-sm">
              <option value="all">All types</option>
              <option value="regular">Class timetable</option>
              <option value="ca">C.A. timetable</option>
              <option value="exam">Examination</option>
            </select>
          </div>
          <div className="flex gap-2">
            {canEdit && <button onClick={() => setShow(true)} className="inline-flex items-center gap-1 bg-school-navy text-white px-3 py-2 rounded-lg text-sm font-semibold"><Plus size={16}/> Add Slot</button>}
            <button onClick={() => window.print()} className="inline-flex items-center gap-1 border px-3 py-2 rounded-lg text-sm"><Printer size={16}/> Print</button>
          </div>
        </div>

        <div className="bg-white rounded-xl border p-4 print:border-0">
          <div className="text-center mb-4 print:block">
            <h2 className="font-bold text-school-navy text-lg">SARKI MUDI ACADEMY</h2>
            <p className="text-sm text-slate-600">Timetable — {classFilter || '—'}</p>
          </div>
          {byDay.length === 0 && <p className="text-center text-slate-400 py-8">No entries for this filter</p>}
          {byDay.map(({ day, slots }) => (
            <div key={day} className="mb-4">
              <h3 className="font-semibold text-school-navy text-sm bg-slate-50 px-3 py-1.5 rounded mb-2">{day}</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="text-left text-slate-500 text-xs">
                    <th className="px-3 py-1">Time</th><th className="px-3 py-1">Subject</th><th className="px-3 py-1">Teacher</th><th className="px-3 py-1">Venue</th><th className="px-3 py-1">Type</th>
                  </tr></thead>
                  <tbody>
                    {slots.map(s => (
                      <tr key={s.id} className="border-t border-slate-100">
                        <td className="px-3 py-2 font-mono text-xs">{s.startTime}–{s.endTime}</td>
                        <td className="px-3 py-2 font-medium">{s.subject}</td>
                        <td className="px-3 py-2 text-slate-600">{s.teacherName}</td>
                        <td className="px-3 py-2 text-slate-500">{s.venue || '–'}</td>
                        <td className="px-3 py-2"><span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 capitalize">{s.type}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      </div>

      {show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShow(false)}/>
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-3">
            <div className="flex justify-between"><h2 className="font-bold text-school-navy">Add Timetable Slot</h2><button onClick={() => setShow(false)}><X size={20}/></button></div>
            <form onSubmit={add} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div><label className="text-xs text-slate-500">Day</label>
                  <select value={form.day} onChange={e => setForm({...form, day: e.target.value})} className="w-full border rounded-lg px-2 py-2 text-sm">{DAYS.map(d=><option key={d}>{d}</option>)}</select></div>
                <div><label className="text-xs text-slate-500">Class</label>
                  <select value={form.className} onChange={e => setForm({...form, className: e.target.value})} className="w-full border rounded-lg px-2 py-2 text-sm">{classOptions.map(c=><option key={c}>{c}</option>)}</select></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="text-xs text-slate-500">Start</label>
                  <input type="time" value={form.startTime} onChange={e => setForm({...form, startTime: e.target.value})} className="w-full border rounded-lg px-2 py-2 text-sm"/></div>
                <div><label className="text-xs text-slate-500">End</label>
                  <input type="time" value={form.endTime} onChange={e => setForm({...form, endTime: e.target.value})} className="w-full border rounded-lg px-2 py-2 text-sm"/></div>
              </div>
              <input placeholder="Subject" required value={form.subject} onChange={e => setForm({...form, subject: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm"/>
              <input placeholder="Teacher" required value={form.teacherName} onChange={e => setForm({...form, teacherName: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm"/>
              <input placeholder="Venue" value={form.venue} onChange={e => setForm({...form, venue: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm"/>
              <select value={form.type} onChange={e => setForm({...form, type: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm">
                <option value="regular">Regular</option><option value="ca">C.A.</option><option value="exam">Examination</option>
              </select>
              <button type="submit" className="w-full bg-school-navy text-white rounded-lg py-2.5 text-sm font-semibold">Add</button>
            </form>
          </div>
        </div>
      )}
    </PortalShell>
  );
}
