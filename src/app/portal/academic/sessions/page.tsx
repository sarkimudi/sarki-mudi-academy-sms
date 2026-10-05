'use client';
import { useEffect, useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import { formatDate } from '@/lib/utils';
import type { UserRole, SessionRecord } from '@/types';
import { CheckCircle, Plus, X } from 'lucide-react';

export default function SessionsPage() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string } | null>(null);
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [msg, setMsg] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then((d) => {
        if (!d.authenticated) router.replace('/login');
        else {
          setSession(d);
          load();
        }
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  function load() {
    fetch('/api/sessions')
      .then((r) => r.json())
      .then((d) => setSessions(d.sessions || []));
  }

  async function setCurrent(sessionId: string, termOrder: number) {
    setMsg('');
    const res = await fetch('/api/sessions', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, termOrder }),
    });
    if (res.ok) {
      setMsg('Saved');
      load();
      setTimeout(() => setMsg(''), 2000);
    }
  }

  async function addSession(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    const res = await fetch('/api/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'add_session', name: name.trim(), startDate, endDate }),
    });
    if (res.ok) {
      setShowAdd(false);
      setName('');
      setStartDate('');
      setEndDate('');
      load();
      setMsg('Saved');
      setTimeout(() => setMsg(''), 2000);
    }
  }

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-400">Loading...</div>
    );
  }
  const canEdit = ['super_admin', 'school_admin'].includes(session.role);

  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Sessions & Terms">
      <div className="space-y-4 max-w-3xl">
        {msg && <div className="text-sm text-green-700 font-medium">{msg}</div>}

        {canEdit && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="inline-flex items-center gap-2 bg-school-navy text-white font-semibold px-4 py-2 rounded-lg text-sm"
            >
              <Plus size={16} /> Add session
            </button>
          </div>
        )}

        {sessions.length === 0 ? (
          <div className="bg-white rounded-xl border p-8 text-center text-slate-400">—</div>
        ) : (
          sessions.map((s) => (
            <div
              key={s.id}
              className={`bg-white rounded-xl border p-5 ${s.isCurrent ? 'ring-2 ring-school-gold' : ''}`}
            >
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="font-bold text-school-navy text-lg">{s.name}</h3>
                  {(s.startDate || s.endDate) && (
                    <p className="text-xs text-slate-500">
                      {s.startDate ? formatDate(s.startDate) : '—'} – {s.endDate ? formatDate(s.endDate) : '—'}
                    </p>
                  )}
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${
                    s.isCurrent
                      ? 'bg-school-gold/20 text-school-gold'
                      : s.status === 'closed'
                        ? 'bg-slate-100 text-slate-500'
                        : 'bg-blue-100 text-blue-700'
                  }`}
                >
                  {s.isCurrent ? 'Current' : s.status}
                </span>
              </div>
              <div className="space-y-2">
                {s.terms.map((t) => (
                  <div
                    key={t.order}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg border ${
                      t.isCurrent ? 'border-school-gold bg-school-gold/5' : 'border-slate-100'
                    }`}
                  >
                    <div>
                      <p className="font-medium text-sm">
                        {t.name}{' '}
                        {t.isCurrent && <CheckCircle size={14} className="inline text-school-gold ml-1" />}
                      </p>
                      {(t.startDate || t.endDate) && (
                        <p className="text-xs text-slate-400">
                          {t.startDate ? formatDate(t.startDate) : '—'} –{' '}
                          {t.endDate ? formatDate(t.endDate) : '—'}
                        </p>
                      )}
                    </div>
                    {canEdit && !t.isCurrent && s.status !== 'closed' && (
                      <button
                        type="button"
                        onClick={() => setCurrent(s.id, t.order)}
                        className="text-xs px-3 py-1.5 border rounded-lg hover:bg-school-navy hover:text-white transition"
                      >
                        Set as current
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      {showAdd && canEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowAdd(false)} />
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-3">
            <div className="flex justify-between">
              <h2 className="font-bold text-school-navy">Add session</h2>
              <button type="button" onClick={() => setShowAdd(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={addSession} className="space-y-3">
              <input
                required
                placeholder="e.g. 2025/2026"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-sm"
              />
              <button type="submit" className="w-full bg-school-navy text-white rounded-lg py-2.5 text-sm font-semibold">
                Save
              </button>
            </form>
          </div>
        </div>
      )}
    </PortalShell>
  );
}
