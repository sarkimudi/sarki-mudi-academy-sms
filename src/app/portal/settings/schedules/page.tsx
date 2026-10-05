'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import type { UserRole, Section, SectionSchedule } from '@/types';
import { formatWorkingDays, sectionLabel } from '@/lib/sections';
import { Clock, Save } from 'lucide-react';

export default function SchedulesSettingsPage() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string; section?: Section } | null>(null);
  const [schedules, setSchedules] = useState<Record<Section, SectionSchedule> | null>(null);
  const [active, setActive] = useState<Section>('conventional');
  const [msg, setMsg] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/auth/session').then(r => r.json()).then(d => {
      if (!d.authenticated) router.replace('/login');
      else if (!['super_admin', 'school_admin'].includes(d.role)) router.replace('/portal/dashboard');
      else {
        setSession(d);
        if (d.section === 'islamiyya') setActive('islamiyya');
        load();
      }
    }).catch(() => router.replace('/login'));
  }, [router]);

  function load() {
    fetch('/api/schedules').then(r => r.json()).then(d => setSchedules(d.schedules));
  }

  async function save() {
    if (!schedules) return;
    setSaving(true); setMsg('');
    const s = schedules[active];
    const res = await fetch('/api/schedules', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        section: active,
        dayStart: s.dayStart,
        dayEnd: s.dayEnd,
        assemblyTime: s.assemblyTime,
        classStart: s.classStart,
        classEnd: s.classEnd,
        preClassActivity: s.preClassActivity,
        weekendOverride: s.weekendOverride,
        notes: s.notes,
      }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) { setMsg(data.error || 'Failed'); return; }
    setMsg('Saved');
    load();
  }

  function patch(field: string, value: string) {
    if (!schedules) return;
    setSchedules({
      ...schedules,
      [active]: { ...schedules[active], [field]: value },
    });
  }

  function patchWeekend(field: string, value: string) {
    if (!schedules) return;
    const wo = { ...(schedules[active].weekendOverride || { workingDays: [6, 0], dayStart: '12:00', dayEnd: '18:00', classStart: '12:00', classEnd: '18:00' }), [field]: value };
    setSchedules({ ...schedules, [active]: { ...schedules[active], weekendOverride: wo } });
  }

  if (!session || !schedules) return <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-400">Loading...</div>;
  const s = schedules[active];
  const canEdit = ['super_admin', 'school_admin'].includes(session.role);

  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Section Schedules">
      <div className="space-y-4 max-w-2xl">
        {msg && <div className="text-sm bg-green-50 text-green-700 rounded-lg px-4 py-2">{msg}</div>}

        <div className="flex gap-2">
          {(['conventional', 'islamiyya'] as Section[]).map((sec) => (
            <button key={sec} type="button" onClick={() => setActive(sec)}
              className={`px-4 py-2 rounded-lg text-sm font-medium capitalize ${active === sec ? 'bg-school-navy text-white' : 'bg-white border text-slate-600'}`}>
              {sectionLabel(sec)}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-xl border p-5 space-y-4">
          <div className="flex items-center gap-2 text-school-navy font-bold">
            <Clock size={20} /> {s.label}
          </div>
          <p className="text-xs text-slate-500">Working days: {formatWorkingDays(s.workingDays)}</p>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-500">Day opens</label>
              <input type="time" disabled={!canEdit} value={s.dayStart} onChange={(e) => patch('dayStart', e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="text-xs text-slate-500">Day closes</label>
              <input type="time" disabled={!canEdit} value={s.dayEnd} onChange={(e) => patch('dayEnd', e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" />
            </div>
            {s.assemblyTime !== undefined && (
              <div>
                <label className="text-xs text-slate-500">Assembly</label>
                <input type="time" disabled={!canEdit} value={s.assemblyTime || ''} onChange={(e) => patch('assemblyTime', e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" />
              </div>
            )}
            <div>
              <label className="text-xs text-slate-500">Classes start</label>
              <input type="time" disabled={!canEdit} value={s.classStart} onChange={(e) => patch('classStart', e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="text-xs text-slate-500">Classes end</label>
              <input type="time" disabled={!canEdit} value={s.classEnd} onChange={(e) => patch('classEnd', e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" />
            </div>
          </div>

          {s.preClassActivity && (
            <div className="border rounded-lg p-3 bg-slate-50">
              <p className="text-xs font-medium text-slate-600 mb-2">Pre-class activity</p>
              <div className="grid grid-cols-3 gap-2">
                <input disabled={!canEdit} value={s.preClassActivity.name} onChange={(e) => setSchedules({ ...schedules, [active]: { ...s, preClassActivity: { ...s.preClassActivity!, name: e.target.value } } })} className="border rounded-lg px-2 py-1.5 text-sm col-span-1" />
                <input type="time" disabled={!canEdit} value={s.preClassActivity.start} onChange={(e) => setSchedules({ ...schedules, [active]: { ...s, preClassActivity: { ...s.preClassActivity!, start: e.target.value } } })} className="border rounded-lg px-2 py-1.5 text-sm" />
                <input type="time" disabled={!canEdit} value={s.preClassActivity.end} onChange={(e) => setSchedules({ ...schedules, [active]: { ...s, preClassActivity: { ...s.preClassActivity!, end: e.target.value } } })} className="border rounded-lg px-2 py-1.5 text-sm" />
              </div>
            </div>
          )}

          {s.weekendOverride && (
            <div className="border rounded-lg p-3 bg-indigo-50/50">
              <p className="text-xs font-medium text-indigo-800 mb-2">Weekend hours</p>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-slate-500">Opens</label>
                  <input type="time" disabled={!canEdit} value={s.weekendOverride.dayStart} onChange={(e) => patchWeekend('dayStart', e.target.value)} className="w-full border rounded-lg px-2 py-1.5 text-sm" />
                </div>
                <div>
                  <label className="text-xs text-slate-500">Closes</label>
                  <input type="time" disabled={!canEdit} value={s.weekendOverride.dayEnd} onChange={(e) => patchWeekend('dayEnd', e.target.value)} className="w-full border rounded-lg px-2 py-1.5 text-sm" />
                </div>
              </div>
            </div>
          )}

          <div>
            <label className="text-xs text-slate-500">Notes</label>
            <textarea disabled={!canEdit} rows={2} value={s.notes || ''} onChange={(e) => patch('notes', e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" />
          </div>

          {canEdit && (
            <button type="button" onClick={save} disabled={saving} className="inline-flex items-center gap-2 bg-school-navy text-white font-semibold px-4 py-2.5 rounded-lg text-sm disabled:opacity-60">
              <Save size={16} /> {saving ? 'Saving...' : 'Save schedule'}
            </button>
          )}
        </div>
      </div>
    </PortalShell>
  );
}
