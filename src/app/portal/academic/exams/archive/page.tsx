'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { PortalShell } from '@/components/layout/PortalShell';
import type { UserRole } from '@/types';
import { statusLabel, type ExamPaperRecord, type ExamPaperStatus } from '@/lib/exam-paper-types';
import { Archive, Check, Copy, Eye, FileText, Loader2, RefreshCw, Send, X } from 'lucide-react';

type SessionUser = { userId: string; role: UserRole; fullName: string };

export default function ExamArchivePage() {
  const router = useRouter();
  const [session, setSession] = useState<SessionUser | null>(null);
  const [items, setItems] = useState<ExamPaperRecord[]>([]);
  const [canReview, setCanReview] = useState(false);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [filter, setFilter] = useState<'' | ExamPaperStatus>('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [reviewId, setReviewId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch('/api/exam-papers');
      const data = await res.json();
      setItems(Array.isArray(data.items) ? data.items : []);
      setCanReview(Boolean(data.canReview));
    } catch {
      setItems([]);
    }
    setLoading(false);
  }

  useEffect(() => {
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then((d) => {
        if (!d.authenticated) return router.replace('/login');
        setSession({ userId: d.userId, role: d.role, fullName: d.fullName });
        load();
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  const visible = useMemo(() => {
    if (!filter) return items;
    return items.filter((x) => x.status === filter);
  }, [items, filter]);

  async function post(action: string, body: Record<string, unknown>) {
    setBusyId(String(body.id || 'x'));
    setMsg('');
    try {
      const res = await fetch('/api/exam-papers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...body }),
      });
      const data = await res.json();
      if (!res.ok) setMsg(data.error || 'Failed');
      else {
        setMsg(action === 'clone' ? 'Cloned as new draft' : 'Updated');
        await load();
        if (action === 'clone' && data.item?.id) {
          const kind = data.item.kind;
          try {
            localStorage.setItem(
              kind === 'nursery' ? 'sma_nursery_exam_load' : 'sma_primary_exam_load',
              JSON.stringify(data.item)
            );
          } catch { /* ignore */ }
          router.push(
            kind === 'nursery'
              ? '/portal/academic/exams?mode=nursery&from=archive'
              : '/portal/academic/exams?from=archive'
          );
        }
      }
    } catch {
      setMsg('Network error');
    }
    setBusyId(null);
    setReviewId(null);
    setNote('');
  }

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-400">Loading…</div>
    );
  }

  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Exam paper archive">
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="rounded-xl border bg-white p-4 shadow-sm flex flex-wrap justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-school-navy">
              <Archive size={20} /> Term exam records
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Staff write → Send for review → HM approves → stays for future terms. Clone to reuse.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/portal/academic/exams" className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-slate-50">
              <FileText size={16} /> Primary
            </Link>
            <Link href="/portal/academic/exams?mode=nursery" className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-slate-50">
              Nursery
            </Link>
            <button type="button" onClick={() => load()} className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-slate-50">
              <RefreshCw size={16} /> Refresh
            </button>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {(['', 'draft', 'pending_review', 'approved', 'rejected'] as const).map((id) => (
            <button
              key={id || 'all'}
              type="button"
              onClick={() => setFilter(id)}
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                filter === id ? 'bg-school-navy text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {id ? statusLabel(id) : 'All'}
            </button>
          ))}
        </div>
        {msg ? <p className="text-sm text-slate-700 bg-slate-50 rounded-lg px-3 py-2">{msg}</p> : null}
        {loading ? (
          <div className="flex justify-center gap-2 py-16 text-slate-400">
            <Loader2 className="animate-spin" size={18} /> Loading…
          </div>
        ) : visible.length === 0 ? (
          <div className="rounded-xl border border-dashed py-16 text-center text-slate-500">No exam papers yet.</div>
        ) : (
          <ul className="space-y-3">
            {visible.map((p) => {
              const busy = busyId === p.id;
              const mine = p.createdBy === session.userId;
              return (
                <li key={p.id} className="rounded-xl border bg-white p-4 shadow-sm">
                  <div className="flex flex-wrap justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap gap-2 items-center">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold">
                          {statusLabel(p.status)}
                        </span>
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] uppercase">{p.kind}</span>
                      </div>
                      <h3 className="font-bold">
                        {p.subject} · {p.className}
                      </h3>
                      <p className="text-sm text-slate-600">
                        {[p.session, p.term].filter(Boolean).join(' · ') || 'Session/term not set'}
                      </p>
                      <p className="text-xs text-slate-500">By {p.createdByName || p.createdBy}</p>
                      {p.reviewNote ? <p className="text-xs text-rose-700">Note: {p.reviewNote}</p> : null}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(p.status === 'draft' || p.status === 'rejected') && mine && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => post('submit', { id: p.id })}
                          className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                        >
                          <Send size={14} className="inline" /> Send for review
                        </button>
                      )}
                      {p.status === 'pending_review' && mine && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => post('withdraw', { id: p.id })}
                          className="rounded-lg border px-3 py-1.5 text-xs font-semibold disabled:opacity-50"
                        >
                          Withdraw
                        </button>
                      )}
                      {canReview && p.status === 'pending_review' && (
                        <>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => post('review', { id: p.id, decision: 'approved' })}
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                          >
                            <Check size={14} className="inline" /> Approve
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setReviewId(p.id)}
                            className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                          >
                            <X size={14} className="inline" /> Return
                          </button>
                        </>
                      )}
                      {(p.status === 'approved' || mine) && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => post('clone', { id: p.id, session: p.session, term: p.term })}
                          className="rounded-lg border border-school-navy px-3 py-1.5 text-xs font-semibold text-school-navy disabled:opacity-50"
                        >
                          <Copy size={14} className="inline" /> Clone for this term
                        </button>
                      )}
                      <Link
                        href={p.kind === 'nursery' ? '/portal/academic/exams?mode=nursery' : '/portal/academic/exams'}
                        className="rounded-lg border px-3 py-1.5 text-xs font-semibold hover:bg-slate-50"
                      >
                        <Eye size={14} className="inline" /> Open builder
                      </Link>
                    </div>
                  </div>
                  {reviewId === p.id && (
                    <div className="mt-3 flex flex-wrap gap-2 border-t pt-3">
                      <input
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Note for teacher (optional)"
                        className="min-w-[200px] flex-1 rounded-lg border px-3 py-1.5 text-sm"
                      />
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => post('review', { id: p.id, decision: 'rejected', note })}
                        className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Confirm return
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setReviewId(null);
                          setNote('');
                        }}
                        className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </PortalShell>
  );
}
