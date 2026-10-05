'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import type { UserRole, DutyAssignment, Section } from '@/types';
import { lockedSectionFor, type ElevatedPower } from '@/lib/permissions';
import { Calendar, RefreshCw, Printer, Save, Users } from 'lucide-react';

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function addDays(iso: string, n: number) {
  const d = new Date(iso + 'T12:00:00');
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

function readUrlSection(): Section | null {
  if (typeof window === 'undefined') return null;
  const s = new URLSearchParams(window.location.search).get('section');
  if (s === 'conventional' || s === 'islamiyya') return s;
  return null;
}

const STATUS_CLASS: Record<string, string> = {
  scheduled: 'bg-sky-100 text-sky-800',
  confirmed: 'bg-green-100 text-green-800',
  completed: 'bg-slate-100 text-slate-700',
  absent: 'bg-red-100 text-red-800',
  replaced: 'bg-amber-100 text-amber-900',
  cancelled: 'bg-slate-200 text-slate-500',
};

const TOPIC_SUGGESTIONS = [
  'Tauheed',
  "Qur'anic Recitation",
  'Sports',
  'Islamic Quiz',
  'Current Affairs',
  'Jolly Phonics',
  'Spelling Bee',
  'Quiz',
  'Debate',
];

type PoolPerson = { id: string; name: string };

export default function DutyPage() {
  const router = useRouter();
  const [session, setSession] = useState<{
    userId: string;
    role: UserRole;
    fullName: string;
    section?: Section | null;
    grantedPowers?: ElevatedPower[];
  } | null>(null);
  const [date, setDate] = useState(todayStr());
  const [fromDate, setFromDate] = useState(todayStr());
  const [toDate, setToDate] = useState(addDays(todayStr(), 14));
  const [section, setSection] = useState<Section>('conventional');
  const [sectionLocked, setSectionLocked] = useState(false);
  const [list, setList] = useState<DutyAssignment[]>([]);
  const [upcoming, setUpcoming] = useState<DutyAssignment[]>([]);
  const [assemblyTopic, setAssemblyTopic] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPair, setShowPair] = useState(false);
  const [staffPool, setStaffPool] = useState<PoolPerson[]>([]);
  const [studentPool, setStudentPool] = useState<PoolPerson[]>([]);
  const [teacher1, setTeacher1] = useState('');
  const [pairTopic, setPairTopic] = useState('');
  const [prefectId, setPrefectId] = useState('');

  const canWrite = session && ['super_admin', 'school_admin', 'staff_admin'].includes(session.role);
  const isCon = section === 'conventional';

  const loadDay = useCallback(() => {
    const q = new URLSearchParams({ date, section });
    fetch(`/api/duty?${q}`)
      .then((r) => r.json())
      .then((d) => {
        setList(d.assignments || []);
        setAssemblyTopic(d.assemblyTopic || '');
      });
  }, [date, section]);

  const loadUpcoming = useCallback(() => {
    const q = new URLSearchParams({ upcoming: '1', section });
    fetch(`/api/duty?${q}`)
      .then((r) => r.json())
      .then((d) => setUpcoming(d.assignments || []));
  }, [section]);

  const loadPool = useCallback(() => {
    const q = new URLSearchParams({ pool: '1', section });
    fetch(`/api/duty?${q}`)
      .then((r) => r.json())
      .then((d) => {
        setStaffPool(d.staffPool || []);
        setStudentPool(d.studentPool || []);
      })
      .catch(() => {
        setStaffPool([]);
        setStudentPool([]);
      });
  }, [section]);

  useEffect(() => {
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then((d) => {
        if (!d.authenticated) {
          router.replace('/login');
          return;
        }
        setSession(d);
        const lock = lockedSectionFor(d.role, d.section, d.grantedPowers);
        if (lock) {
          setSection(lock);
          setSectionLocked(true);
        } else {
          const urlSec = readUrlSection();
          if (urlSec) setSection(urlSec);
        }
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  useEffect(() => {
    if (session) {
      loadDay();
      loadUpcoming();
      loadPool();
    }
  }, [date, section, session, loadDay, loadUpcoming, loadPool]);

  async function generate() {
    setLoading(true);
    setMsg('');
    try {
      const res = await fetch('/api/duty', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate',
          from: fromDate,
          to: toDate,
          section,
          assemblyTopic: fromDate === toDate ? assemblyTopic : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) setMsg(data.error || 'Failed');
      else if (data.days != null) setMsg(`Saved ${data.count} across ${data.days} day(s)`);
      else setMsg(`Saved ${data.count || 0} for ${fromDate}`);
      loadDay();
      loadUpcoming();
    } finally {
      setLoading(false);
    }
  }

  async function saveAssembly() {
    setLoading(true);
    try {
      await fetch('/api/duty', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'assembly', date, section, topic: assemblyTopic }),
      });
      setMsg('Topic saved');
    } finally {
      setLoading(false);
    }
  }

  async function setStatus(id: string, status: string) {
    await fetch('/api/duty', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, action: 'status', status }),
    });
    loadDay();
    loadUpcoming();
  }

  function openPair() {
    loadPool();
    setPairTopic(assemblyTopic);
    setTeacher1('');
    setPrefectId('');
    setShowPair(true);
  }

  async function savePair(e: React.FormEvent) {
    e.preventDefault();
    if (!teacher1) {
      setMsg('Select a teacher');
      return;
    }

    const t1 = staffPool.find((p) => p.id === teacher1);
    const teachers = [{ id: teacher1, name: t1?.name || teacher1 }];

    let prefect: { id: string; name: string } | null = null;
    if (isCon) {
      if (prefectId) {
        const p = studentPool.find((x) => x.id === prefectId);
        prefect = { id: prefectId, name: p?.name || prefectId };
      } else if (studentPool.length > 0) {
        const pick = studentPool[Math.floor(Math.random() * studentPool.length)];
        prefect = { id: pick.id, name: pick.name };
      }
    }

    setLoading(true);
    setMsg('');
    try {
      const res = await fetch('/api/duty', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'pair',
          date,
          section,
          teachers,
          topic: pairTopic,
          prefect,
        }),
      });
      const data = await res.json();
      if (!res.ok) setMsg(data.error || 'Failed');
      else {
        setMsg('Saved');
        setShowPair(false);
        setAssemblyTopic(pairTopic);
        loadDay();
        loadUpcoming();
      }
    } finally {
      setLoading(false);
    }
  }

  const staff = list.filter((a) => a.kind === 'staff');
  const students = list.filter((a) => a.kind === 'student');

  const upcomingByDate = useMemo(() => {
    const map = new Map<string, DutyAssignment[]>();
    for (const a of upcoming) {
      if (a.date < todayStr()) continue;
      const arr = map.get(a.date) || [];
      arr.push(a);
      map.set(a.date, arr);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [upcoming]);

  if (!session) {
    return <div className="min-h-screen flex items-center justify-center text-slate-400">Loading...</div>;
  }

  const sectionTitle = isCon ? 'Conventional' : 'Islamiyya';

  return (
    <PortalShell
      role={session.role}
      fullName={session.fullName}
      userId={session.userId}
      title={`Duty Roster — ${sectionTitle}`}
    >
      <div className="space-y-4">
        {msg && (
          <div className="bg-sky-50 border border-sky-200 text-sky-900 text-sm rounded-lg px-4 py-2 print:hidden">
            {msg}
          </div>
        )}

        <div className="flex flex-wrap gap-3 items-end bg-white border rounded-xl p-4 print:hidden">
          <div>
            <label className="text-xs text-slate-500">View date</label>
            <input
              type="date"
              className="block border rounded-lg px-3 py-2 text-sm"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div>
            <label className="text-xs text-slate-500">Section</label>
            {sectionLocked ? (
              <p className="border rounded-lg px-3 py-2 text-sm bg-slate-50 capitalize">{section}</p>
            ) : (
              <select
                className="block border rounded-lg px-3 py-2 text-sm"
                value={section}
                onChange={(e) => {
                  const s = e.target.value as Section;
                  setSection(s);
                  router.replace(`/portal/duty?section=${s}`);
                }}
              >
                <option value="conventional">Conventional</option>
                <option value="islamiyya">Islamiyya</option>
              </select>
            )}
          </div>

          {canWrite && (
            <>
              <div>
                <label className="text-xs text-slate-500">Generate from</label>
                <input
                  type="date"
                  className="block border rounded-lg px-3 py-2 text-sm"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                />
              </div>
              <div>
                <label className="text-xs text-slate-500">Generate to</label>
                <input
                  type="date"
                  className="block border rounded-lg px-3 py-2 text-sm"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                />
              </div>
            </>
          )}

          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setDate(todayStr())} className="text-sm px-3 py-2 border rounded-lg">
              Today
            </button>
            {canWrite && (
              <>
                <button
                  type="button"
                  disabled={loading}
                  onClick={generate}
                  className="inline-flex items-center gap-1.5 text-sm px-3 py-2 bg-school-navy text-white rounded-lg font-medium disabled:opacity-50"
                >
                  <RefreshCw size={14} /> Auto-generate
                </button>
                <button
                  type="button"
                  onClick={openPair}
                  className="inline-flex items-center gap-1.5 text-sm px-3 py-2 border border-school-navy text-school-navy rounded-lg font-medium"
                >
                  <Users size={14} /> Set duty
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 text-sm px-3 py-2 border rounded-lg"
            >
              <Printer size={14} /> Print upcoming
            </button>
          </div>
        </div>

        <div className="bg-white border rounded-xl p-4 flex flex-wrap gap-3 items-end print:hidden">
          <div className="flex-1 min-w-[200px]">
            <label className="text-xs text-slate-500">Topic — {date}</label>
            <input
              className="w-full border rounded-lg px-3 py-2 text-sm"
              value={assemblyTopic}
              onChange={(e) => setAssemblyTopic(e.target.value)}
              list="topic-suggestions"
              readOnly={!canWrite}
              placeholder="e.g. Tauheed, Sports"
            />
            <datalist id="topic-suggestions">
              {TOPIC_SUGGESTIONS.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
          </div>
          {canWrite && (
            <button
              type="button"
              onClick={saveAssembly}
              disabled={loading}
              className="inline-flex items-center gap-1.5 text-sm px-3 py-2 bg-school-navy text-white rounded-lg font-medium disabled:opacity-50"
            >
              <Save size={14} /> Save topic
            </button>
          )}
        </div>

        <div className={`grid gap-4 print:hidden ${isCon ? 'md:grid-cols-2' : 'md:grid-cols-1'}`}>
          <div className="bg-white rounded-xl border overflow-hidden">
            <div className="px-4 py-3 border-b bg-slate-50 font-semibold text-school-navy flex items-center gap-2">
              <Calendar size={16} /> Duty teacher — {date}
            </div>
            {staff.length === 0 ? (
              <p className="p-6 text-sm text-slate-400 text-center">—</p>
            ) : (
              <ul className="divide-y">
                {staff.map((a) => (
                  <li key={a.id} className="px-4 py-3 flex flex-wrap gap-2 items-center justify-between">
                    <div>
                      <p className="font-medium text-sm">{a.participantName}</p>
                      <p className="text-xs text-slate-500 font-mono">
                        {a.participantId} · {a.roleLabel || '—'}
                      </p>
                      {a.notes && <p className="text-xs text-slate-600 mt-0.5">{a.notes}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${STATUS_CLASS[a.status]}`}>
                        {a.status}
                      </span>
                      {canWrite && a.status === 'scheduled' && (
                        <select
                          className="text-xs border rounded px-1 py-1"
                          defaultValue=""
                          onChange={(e) => {
                            if (e.target.value) setStatus(a.id, e.target.value);
                          }}
                        >
                          <option value="">Update…</option>
                          <option value="confirmed">Confirm</option>
                          <option value="completed">Completed</option>
                          <option value="absent">Absent</option>
                          <option value="cancelled">Cancel</option>
                        </select>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {isCon && (
            <div className="bg-white rounded-xl border overflow-hidden">
              <div className="px-4 py-3 border-b bg-slate-50 font-semibold text-school-navy">
                Prefect on duty — {date}
              </div>
              {students.length === 0 ? (
                <p className="p-6 text-sm text-slate-400 text-center">—</p>
              ) : (
                <ul className="divide-y">
                  {students.map((a) => (
                    <li key={a.id} className="px-4 py-3 flex flex-wrap gap-2 items-center justify-between">
                      <div>
                        <p className="font-medium text-sm">{a.participantName}</p>
                        <p className="text-xs text-slate-500 font-mono">
                          {a.participantId} · {a.roleLabel || 'Prefect'}
                        </p>
                      </div>
                      <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${STATUS_CLASS[a.status]}`}>
                        {a.status}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <div id="duty-print-upcoming" className="bg-white rounded-xl border overflow-hidden">
          <div className="px-4 py-3 border-b bg-slate-50 font-semibold text-school-navy">
            <span className="print:hidden">Coming days — {sectionTitle}</span>
            <span className="hidden print:inline">
              Sarki Mudi Academy — Duty Roster ({sectionTitle}) · from {todayStr()}
            </span>
          </div>
          {upcomingByDate.length === 0 ? (
            <p className="p-6 text-sm text-slate-400 text-center">—</p>
          ) : (
            <div className="divide-y">
              {upcomingByDate.map(([d, rows]) => (
                <div key={d} className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => setDate(d)}
                    className="text-sm font-semibold text-school-navy hover:underline mb-2 print:pointer-events-none"
                  >
                    {d}
                  </button>
                  <ul className="space-y-1">
                    {rows.map((a) => (
                      <li key={a.id} className="text-sm flex flex-wrap gap-x-2">
                        <span className="font-medium">{a.participantName}</span>
                        <span className="text-slate-400 text-xs">
                          {a.roleLabel || a.kind}
                          {a.notes ? ` · ${a.notes}` : ''}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showPair && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-4 print:hidden">
          <form onSubmit={savePair} className="bg-white rounded-2xl w-full max-w-md p-5 space-y-3 max-h-[90vh] overflow-y-auto">
            <h2 className="font-bold text-school-navy">Set duty — {date}</h2>

            <div>
              <label className="text-xs text-slate-500">Duty teacher</label>
              <select
                required
                className="w-full border rounded-lg px-3 py-2 text-sm"
                value={teacher1}
                onChange={(e) => setTeacher1(e.target.value)}
              >
                <option value="">—</option>
                {staffPool.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.id})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs text-slate-500">Topic</label>
              <input
                className="w-full border rounded-lg px-3 py-2 text-sm"
                value={pairTopic}
                onChange={(e) => setPairTopic(e.target.value)}
                list="pair-topic-list"
                placeholder="e.g. Tauheed, Sports, Spelling Bee"
              />
              <datalist id="pair-topic-list">
                {TOPIC_SUGGESTIONS.map((t) => (
                  <option key={t} value={t} />
                ))}
              </datalist>
            </div>

            {isCon && (
              <div>
                <label className="text-xs text-slate-500">Prefect (leave blank for random)</label>
                <select
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                  value={prefectId}
                  onChange={(e) => setPrefectId(e.target.value)}
                >
                  <option value="">Random</option>
                  {studentPool.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {staffPool.length === 0 && (
              <p className="text-sm text-amber-700">No teachers in this section. Add them under Teachers first.</p>
            )}

            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                disabled={loading || !teacher1}
                className="flex-1 bg-school-navy text-white font-semibold py-2 rounded-lg text-sm disabled:opacity-50"
              >
                Save
              </button>
              <button type="button" onClick={() => setShowPair(false)} className="px-4 border rounded-lg text-sm">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </PortalShell>
  );
}
