'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import type { UserRole } from '@/types';
import type { ExamPaperRecord } from '@/lib/exam-paper-types';
import { ExamPaper, type ExamPaperData } from '@/components/print/ExamPaper';
import { NurseryExamPaper } from '@/components/print/NurseryExamPaper';
import type { NurseryExamPaperData } from '@/lib/nursery-exam-types';
import { EMPTY_NURSERY_PAPER } from '@/lib/nursery-exam-types';
import { Eye, FileText, Loader2, Printer, RefreshCw, X } from 'lucide-react';

type SessionUser = { userId: string; role: UserRole; fullName: string };

export default function ExaminerExamsPage() {
  const router = useRouter();
  const [session, setSession] = useState<SessionUser | null>(null);
  const [items, setItems] = useState<ExamPaperRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [classFilter, setClassFilter] = useState('');
  const [kindFilter, setKindFilter] = useState<'' | 'primary' | 'nursery' | 'islamiyya'>('');
  const [q, setQ] = useState('');
  const [preview, setPreview] = useState<ExamPaperRecord | null>(null);
  const [msg, setMsg] = useState('');

  async function load() {
    setLoading(true);
    setMsg('');
    try {
      const res = await fetch('/api/exam-papers?status=approved');
      const data = await res.json();
      if (!res.ok) {
        setMsg(data.error || 'Could not load papers');
        setItems([]);
      } else {
        setItems(Array.isArray(data.items) ? data.items : []);
      }
    } catch {
      setMsg('Network error');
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
        const allowed = ['examiner', 'super_admin', 'school_admin', 'staff_admin', 'proprietor'];
        if (!allowed.includes(d.role)) {
          router.replace('/portal/dashboard');
          return;
        }
        setSession({ userId: d.userId, role: d.role, fullName: d.fullName });
        load();
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  const classes = useMemo(() => {
    const set = new Set<string>();
    items.forEach((p) => {
      if (p.className?.trim()) set.add(p.className.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [items]);

  const visible = useMemo(() => {
    let list = items;
    if (classFilter) list = list.filter((x) => x.className === classFilter);
    if (kindFilter) list = list.filter((x) => x.kind === kindFilter);
    const term = q.trim().toLowerCase();
    if (term) {
      list = list.filter((x) =>
        [x.subject, x.className, x.session, x.term, x.kind, x.createdByName]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(term)
      );
    }
    return list;
  }, [items, classFilter, kindFilter, q]);

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-400">
        Loading…
      </div>
    );
  }

  if (preview) {
    const isNursery = preview.kind === 'nursery';
    const payload = (preview.payload || {}) as Record<string, unknown>;
    return (
      <div className="min-h-screen bg-slate-100">
        <div className="no-print sticky top-0 z-10 bg-white border-b px-4 py-2 flex flex-wrap gap-2 items-center justify-between">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-800 truncate">
              {preview.subject} · {preview.className}
            </p>
            <p className="text-xs text-slate-500">
              {[preview.session, preview.term].filter(Boolean).join(' · ')} · Approved for print
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 bg-school-navy text-white font-semibold px-4 py-2 rounded-lg text-sm"
            >
              <Printer size={16} /> Print / Save PDF
            </button>
            <button
              type="button"
              onClick={() => setPreview(null)}
              className="inline-flex items-center gap-1 border px-4 py-2 rounded-lg text-sm"
            >
              <X size={16} /> Close
            </button>
          </div>
        </div>
        <div className="py-4">
          {isNursery ? (
            <NurseryExamPaper data={{ ...EMPTY_NURSERY_PAPER, ...payload } as NurseryExamPaperData} />
          ) : (
            <ExamPaper
              data={
                {
                  subject: preview.subject,
                  className: preview.className,
                  sectionLabel:
                    preview.sectionLabel ||
                    (preview.kind === 'islamiyya' ? 'Islamiyya' : 'Primary'),
                  stream:
                    preview.stream ||
                    (preview.kind === 'islamiyya' ? 'islamiyya' : 'conventional'),
                  session: preview.session,
                  term: preview.term,
                  date: String(payload.date || ''),
                  duration: preview.duration || String(payload.duration || ''),
                  instructions:
                    preview.instructions ||
                    String(payload.instructions || 'Answer All Questions'),
                  sectionA: Array.isArray(payload.sectionA)
                    ? (payload.sectionA as ExamPaperData['sectionA'])
                    : [],
                  sectionB: Array.isArray(payload.sectionB)
                    ? (payload.sectionB as ExamPaperData['sectionB'])
                    : [],
                  sectionC: Array.isArray(payload.sectionC)
                    ? (payload.sectionC as ExamPaperData['sectionC'])
                    : [],
                  totalMarks: preview.totalMarks || Number(payload.totalMarks) || 0,
                } as ExamPaperData
              }
            />
          )}
        </div>
      </div>
    );
  }

  return (
    <PortalShell
      role={session.role}
      fullName={session.fullName}
      userId={session.userId}
      title="Approved exams for print"
    >
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="rounded-xl border border-school-navy/15 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold text-school-navy">
                <FileText size={20} /> Approved examination papers
              </h2>
              <p className="mt-1 text-sm text-slate-600 max-w-2xl">
                Only papers the Head Master has <strong>approved</strong> appear here.
                Filter by class, then open and print classroom copies.
              </p>
            </div>
            <button
              type="button"
              onClick={() => load()}
              className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-slate-50"
            >
              <RefreshCw size={16} /> Refresh
            </button>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <label className="block text-sm">
              <span className="text-xs font-medium text-slate-500">Class</span>
              <select
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="">All classes</option>
                {classes.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              <span className="text-xs font-medium text-slate-500">Paper type</span>
              <select
                value={kindFilter}
                onChange={(e) => setKindFilter(e.target.value as typeof kindFilter)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="">All types</option>
                <option value="primary">Primary</option>
                <option value="nursery">Nursery</option>
                <option value="islamiyya">Islamiyya</option>
              </select>
            </label>
            <label className="block text-sm">
              <span className="text-xs font-medium text-slate-500">Search</span>
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Subject, session, term…"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </label>
          </div>

          {msg ? (
            <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">{msg}</p>
          ) : null}
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-slate-400">
            <Loader2 className="animate-spin" size={18} /> Loading approved papers…
          </div>
        ) : visible.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-white py-16 text-center text-slate-500">
            No approved papers{classFilter ? ` for ${classFilter}` : ''}.
            Ask teachers to send papers for review, then HM to approve.
          </div>
        ) : (
          <ul className="space-y-3">
            {visible.map((p) => (
              <li
                key={p.id}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm flex flex-wrap items-start justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                      Approved
                    </span>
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
                    Prepared by {p.createdByName || p.createdBy}
                    {p.reviewedByName ? ` · Approved by ${p.reviewedByName}` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setPreview(p)}
                    className="inline-flex items-center gap-1 rounded-lg border border-school-navy px-3 py-1.5 text-xs font-semibold text-school-navy hover:bg-school-navy/5"
                  >
                    <Eye size={14} /> Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPreview(p);
                      setTimeout(() => window.print(), 400);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-school-navy px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <Printer size={14} /> Print
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </PortalShell>
  );
}
