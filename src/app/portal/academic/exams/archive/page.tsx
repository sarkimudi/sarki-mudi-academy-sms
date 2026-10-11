'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { PortalShell } from '@/components/layout/PortalShell';
import type { UserRole } from '@/types';
import {
  statusLabel,
  type ExamPaperRecord,
  type ExamPaperStatus,
} from '@/lib/exam-paper-types';
import {
  Archive,
  Check,
  Copy,
  Eye,
  FileText,
  Loader2,
  RefreshCw,
  Send,
  X,
} from 'lucide-react';

type SessionUser = { userId: string; role: UserRole; fullName: string };

const STATUS_FILTERS: { id: '' | ExamPaperStatus; label: string }[] = [
  { id: '', label: 'All' },
  { id: 'draft', label: 'Drafts' },
  { id: 'pending_review', label: 'Pending review' },
  { id: 'approved', label: 'Approved archive' },
  { id: 'rejected', label: 'Returned' },
];

function statusBadge(status: ExamPaperStatus) {
  const map: Record<ExamPaperStatus, string> = {
    draft: 'bg-slate-100 text-slate-700',
    pending_review: 'bg-amber-100 text-amber-900',
    approved: 'bg-emerald-100 text-emerald-800',
    rejected: 'bg-rose-100 text-rose-800',
  };
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${map[status]}`}>
      {statusLabel(status)}
    </span>
  );
}

export default function ExamArchivePage() {
  const router = useRouter();
  const [session, setSession] = useState<SessionUser | null>(null);
  const [items, setItems] = useState<ExamPaperRecord[]>([]);
  const [canReview, setCanReview] = useState(false);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [filter, setFilter] = useState<'' | ExamPaperStatus>('');
  const [q, setQ] = useState('');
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
        if (!d.authenticated) {
          router.replace('/login');
          return;
        }
        setSession({ userId: d.userId, role: d.role, fullName: d.fullName });
        load();
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  const visible = useMemo(() => {
    let list = items;
    if (filter) list = list.filter((x) => x.status === filter);
    const term = q.trim().toLowerCase();
    if (term) {
      list = list.filter((x) =>
        [x.subject, x.className, x.session, x.term, x.createdByName, x.kind]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(term)
      );
    }
    return list;
  }, [items, filter, q]);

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
      if (!res.ok) {
        setMsg(data.error || 'Failed');
      } else {
        setMsg(
          body.decision === 'approved'
            ? 'Approved — paper stays in archive for future terms'
            : action === 'clone'
              ? 'Cloned as new draft — open builder to edit'
              : 'Updated'
        );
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
              ? '/portal/academic/exams/nursery?from=archive'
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
      <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-400">
        Loading…
      </div>
    );
  }

  return (
    <PortalShell
      role={session.role}
      fullName={session.fullName}
      userId={session.userId}
      title="Exam paper archive"
    >
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="rounded-xl border border-school-navy/15 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold text-school-navy">
                <Archive size={20} /> Term exam records
              </h2>
              <p className="mt-1 text-sm text-slate-600 max-w-2xl">
                Staff write a paper → <strong>Send for review</strong> → HM approves →
                it stays on the site. Next term, open an approved paper and{' '}
                <strong>Clone for this term</strong> to reuse or edit.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/portal/academic/exams"
                className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-slate-50"
              >
                <FileText size={16} /> Primary builder
              </Link>
              <Link
                href="/portal/academic/exams/nursery"
                className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-slate-50"
              >
                Nursery builder
              </Link>
              <button
                type="button"
                onClick={() => load()}
                className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-slate-50"
              >
                <RefreshCw size={16} /> Refresh
              </button>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.id || 'all'}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  filter === f.id
                    ? 'bg-school-navy text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search subject, class, session, teacher…"
            className="mt-3 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />

          {msg ? (
            <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">{msg}</p>
          ) : null}
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-slate-400">
            <Loader2 className="animate-spin" size={18} /> Loading papers…
          </div>
        ) : visible.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-white py-16 text-center text-slate-500">
            No exam papers yet. Build one, save draft, then send for review.
          </div>
        ) : (
          <ul className="space-y-3">
            {visible.map((p) => {
              const busy = busyId === p.id;
              const mine = p.createdBy === session.userId;
              return (
                <li
                  key={p.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {statusBadge(p.status)}
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium uppercase text-slate-600">
                          {p.kind}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900">
                        {p.subject} · {p.className}
                      </h3>
                      <p className="text-sm text-slate-600">
                        {[p.session, p.term].filter(Boolean).join(' · ') || 'Session/term not set'}
                        {p.duration ? ` · ${p.duration}` : ''}
                      </p>
                      <p className="text-xs text-slate-500">
                        By {p.createdByName || p.createdBy}
                        {p.reviewedByName ? ` · Reviewed by ${p.reviewedByName}` : ''}
                        {p.sourcePaperId ? ' · Cloned from earlier paper' : ''}
                      </p>
                      {p.reviewNote ? (
                        <p className="text-xs text-rose-700">Note: {p.reviewNote}</p>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {(p.status === 'draft' || p.status === 'rejected') && mine && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => post('submit', { id: p.id })}
                          className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                        >
                          <Send size={14} /> Send for review
                        </button>
                      )}
                      {p.status === 'pending_review' && mine && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => post('withdraw', { id: p.id })}
                          className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 disabled:opacity-50"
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
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                          >
                            <Check size={14} /> Approve
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setReviewId(p.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                          >
                            <X size={14} /> Return
                          </button>
                        </>
                      )}
                      {(p.status === 'approved' || mine) && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            post('clone', {
                              id: p.id,
                              session: p.session,
                              term: p.term,
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-school-navy px-3 py-1.5 text-xs font-semibold text-school-navy hover:bg-school-navy/5 disabled:opacity-50"
                        >
                          <Copy size={14} /> Clone for this term
                        </button>
                      )}
                      <Link
                        href={
                          p.kind === 'nursery'
                            ? '/portal/academic/exams/nursery'
                            : '/portal/academic/exams'
                        }
                        className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold hover:bg-slate-50"
                      >
                        <Eye size={14} /> Open builder
                      </Link>
                    </div>
                  </div>

                  {reviewId === p.id && (
                    <div className="mt-3 flex flex-wrap gap-2 border-t pt-3">
                      <input
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Reason / note for teacher (optional)"
                        className="min-w-[200px] flex-1 rounded-lg border px-3 py-1.5 text-sm"
                      />
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          post('review', { id: p.id, decision: 'rejected', note })
                        }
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
