'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { PortalShell } from '@/components/layout/PortalShell';
import { NurseryExamPaper } from '@/components/print/NurseryExamPaper';
import {
  EMPTY_NURSERY_PAPER,
  NURSERY_Q_TYPE_META,
  newNurseryQuestion,
  type NurseryExamPaperData,
  type NurseryQType,
  type NurseryQuestion,
  type NurseryShape,
} from '@/lib/nursery-exam-types';
import type { UserRole } from '@/types';
import { Plus, Printer, Eye, X, Trash2, ChevronUp, ChevronDown, ArrowLeft } from 'lucide-react';

const STORAGE_KEY = 'sma_nursery_exam_draft';

export default function NurseryExamsPage() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string } | null>(null);
  const [paper, setPaper] = useState<NurseryExamPaperData>(EMPTY_NURSERY_PAPER);
  const [preview, setPreview] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then((d) => {
        if (!d.authenticated) return router.replace('/login');
        if (!['super_admin', 'school_admin', 'staff_admin', 'teacher'].includes(d.role)) {
          return router.replace('/portal/dashboard');
        }
        setSession(d);
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (raw) {
            const saved = JSON.parse(raw) as NurseryExamPaperData;
            if (saved && Array.isArray(saved.questions)) setPaper({ ...EMPTY_NURSERY_PAPER, ...saved });
          }
        } catch { /* ignore */ }
        setPaper((p) => {
          if (p.date) return p;
          const today = new Date();
          return {
            ...p,
            date: today.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }),
          };
        });
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  function persist(next: NurseryExamPaperData) {
    setPaper(next);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  }

  function addQuestion(type: NurseryQType) {
    const q = newNurseryQuestion(type);
    persist({ ...paper, questions: [...paper.questions, q] });
    setEditId(q.id);
    setMsg('Question added — edit details below');
    setTimeout(() => setMsg(''), 2500);
  }

  function updateQuestion(id: string, patch: Partial<NurseryQuestion>) {
    persist({
      ...paper,
      questions: paper.questions.map((q) => (q.id === id ? { ...q, ...patch } : q)),
    });
  }

  function removeQuestion(id: string) {
    persist({ ...paper, questions: paper.questions.filter((q) => q.id !== id) });
    if (editId === id) setEditId(null);
  }

  function moveQuestion(id: string, dir: -1 | 1) {
    const i = paper.questions.findIndex((q) => q.id === id);
    if (i < 0) return;
    const j = i + dir;
    if (j < 0 || j >= paper.questions.length) return;
    const next = [...paper.questions];
    [next[i], next[j]] = [next[j], next[i]];
    persist({ ...paper, questions: next });
  }

  function clearAll() {
    if (!confirm('Clear this paper and start fresh?')) return;
    persist({ ...EMPTY_NURSERY_PAPER, date: paper.date });
    setEditId(null);
  }

  const editing = paper.questions.find((q) => q.id === editId) || null;

  if (!session) {
    return <div className="min-h-screen flex items-center justify-center text-slate-400">Loading...</div>;
  }

  if (preview) {
    return (
      <div className="min-h-screen bg-slate-100">
        <div className="no-print sticky top-0 z-10 bg-white border-b px-4 py-2 flex flex-wrap gap-2 items-center justify-between">
          <p className="text-sm font-medium text-slate-700">Nursery exam preview</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 bg-school-navy text-white font-semibold px-4 py-2 rounded-lg text-sm">
              <Printer size={16} /> Print / Save PDF
            </button>
            <button type="button" onClick={() => setPreview(false)} className="inline-flex items-center gap-1 border px-4 py-2 rounded-lg text-sm">
              <X size={16} /> Close
            </button>
          </div>
        </div>
        <div className="py-4">
          <NurseryExamPaper data={paper} />
        </div>
      </div>
    );
  }

  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Nursery Exam Builder">
      <div className="space-y-4 max-w-4xl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link href="/portal/academic/exams" className="text-sm text-slate-500 inline-flex items-center gap-1 hover:text-school-navy">
            <ArrowLeft size={16} /> Primary exam papers
          </Link>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setPreview(true)} disabled={paper.questions.length === 0} className="inline-flex items-center gap-2 border border-school-navy text-school-navy font-semibold px-3 py-2 rounded-lg text-sm disabled:opacity-40">
              <Eye size={16} /> Preview
            </button>
            <button type="button" onClick={() => { setPreview(true); setTimeout(() => window.print(), 400); }} disabled={paper.questions.length === 0} className="inline-flex items-center gap-2 bg-school-navy text-white font-semibold px-3 py-2 rounded-lg text-sm disabled:opacity-40">
              <Printer size={16} /> Print
            </button>
          </div>
        </div>

        {msg && <p className="text-sm text-green-700 font-medium">{msg}</p>}

        <div className="bg-white border rounded-xl p-4 space-y-3">
          <h2 className="font-semibold text-school-navy text-sm">Paper header</h2>
          <div className="grid sm:grid-cols-2 gap-3 text-sm">
            <label className="space-y-1"><span className="text-slate-500 text-xs">Subject</span><input value={paper.subject} onChange={(e) => persist({ ...paper, subject: e.target.value })} className="w-full border rounded-lg px-3 py-2" placeholder="e.g. Mathematics" /></label>
            <label className="space-y-1"><span className="text-slate-500 text-xs">Class</span><input value={paper.className} onChange={(e) => persist({ ...paper, className: e.target.value })} className="w-full border rounded-lg px-3 py-2" placeholder="Nursery 1" /></label>
            <label className="space-y-1"><span className="text-slate-500 text-xs">Session</span><input value={paper.session} onChange={(e) => persist({ ...paper, session: e.target.value })} className="w-full border rounded-lg px-3 py-2" /></label>
            <label className="space-y-1"><span className="text-slate-500 text-xs">Term</span><input value={paper.term} onChange={(e) => persist({ ...paper, term: e.target.value })} className="w-full border rounded-lg px-3 py-2" /></label>
            <label className="space-y-1"><span className="text-slate-500 text-xs">Date</span><input value={paper.date} onChange={(e) => persist({ ...paper, date: e.target.value })} className="w-full border rounded-lg px-3 py-2" /></label>
            <label className="space-y-1"><span className="text-slate-500 text-xs">Duration</span><input value={paper.duration} onChange={(e) => persist({ ...paper, duration: e.target.value })} className="w-full border rounded-lg px-3 py-2" /></label>
            <label className="space-y-1 sm:col-span-2"><span className="text-slate-500 text-xs">Instruction</span><input value={paper.instructions} onChange={(e) => persist({ ...paper, instructions: e.target.value })} className="w-full border rounded-lg px-3 py-2" /></label>
          </div>
        </div>

        <div className="bg-white border rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-semibold text-school-navy text-sm">Add question type</h2>
            {paper.questions.length > 0 && (
              <button type="button" onClick={clearAll} className="text-xs text-red-600 hover:underline">Clear all</button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {NURSERY_Q_TYPE_META.map((t) => (
              <button key={t.type} type="button" onClick={() => addQuestion(t.type)} className="text-left border rounded-lg p-2.5 hover:border-school-navy hover:bg-slate-50 transition">
                <p className="text-sm font-semibold text-school-navy">{t.label}</p>
                <p className="text-[11px] text-slate-500 leading-snug mt-0.5">{t.hint}</p>
              </button>
            ))}
          </div>
        </div>

        {paper.questions.length > 0 && (
          <div className="bg-white border rounded-xl p-4 space-y-2">
            <h2 className="font-semibold text-school-navy text-sm">Questions on this paper ({paper.questions.length})</h2>
            <ul className="divide-y">
              {paper.questions.map((q, i) => {
                const meta = NURSERY_Q_TYPE_META.find((m) => m.type === q.type);
                return (
                  <li key={q.id} className="py-2 flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-mono text-xs text-slate-400 w-6">Q{i + 1}</span>
                    <span className="text-xs bg-slate-100 rounded px-1.5 py-0.5">{meta?.label}</span>
                    <span className="flex-1 min-w-0 truncate text-slate-700">{q.prompt || q.modelText || q.traceText || '(no prompt yet)'}</span>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => moveQuestion(q.id, -1)} className="p-1 text-slate-400 hover:text-school-navy" title="Move up"><ChevronUp size={16} /></button>
                      <button type="button" onClick={() => moveQuestion(q.id, 1)} className="p-1 text-slate-400 hover:text-school-navy" title="Move down"><ChevronDown size={16} /></button>
                      <button type="button" onClick={() => setEditId(editId === q.id ? null : q.id)} className="text-xs font-semibold text-school-navy px-2 py-1 border rounded">{editId === q.id ? 'Close' : 'Edit'}</button>
                      <button type="button" onClick={() => removeQuestion(q.id)} className="p-1 text-red-500" title="Remove"><Trash2 size={16} /></button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {editing && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-3">
            <h3 className="font-semibold text-sm text-amber-900">
              Edit Q{paper.questions.findIndex((q) => q.id === editing.id) + 1} — {NURSERY_Q_TYPE_META.find((m) => m.type === editing.type)?.label}
            </h3>
            <label className="block space-y-1 text-sm">
              <span className="text-xs text-slate-600">Prompt / instruction</span>
              <textarea value={editing.prompt} onChange={(e) => updateQuestion(editing.id, { prompt: e.target.value })} rows={2} className="w-full border rounded-lg px-3 py-2 bg-white" />
            </label>

            {(editing.type === 'list' || editing.type === 'short_answer' || editing.type === 'copy_sentence' || editing.type === 'oral' || editing.type === 'writing_lines') && (
              <label className="block space-y-1 text-sm max-w-[8rem]">
                <span className="text-xs text-slate-600">{editing.type === 'list' ? 'How many blanks' : 'Answer lines'}</span>
                <input type="number" min={1} max={20} value={editing.type === 'list' ? editing.count || 3 : editing.answerLines || 4} onChange={(e) => {
                  const n = Math.min(20, Math.max(1, Number(e.target.value) || 1));
                  if (editing.type === 'list') updateQuestion(editing.id, { count: n });
                  else updateQuestion(editing.id, { answerLines: n });
                }} className="w-full border rounded-lg px-3 py-2 bg-white" />
              </label>
            )}

            {editing.type === 'copy_sentence' && (
              <label className="block space-y-1 text-sm">
                <span className="text-xs text-slate-600">Model sentence to copy</span>
                <input value={editing.modelText || ''} onChange={(e) => updateQuestion(editing.id, { modelText: e.target.value })} className="w-full border rounded-lg px-3 py-2 bg-white" />
              </label>
            )}

            {editing.type === 'tracing' && (
              <label className="block space-y-1 text-sm">
                <span className="text-xs text-slate-600">Letters to trace</span>
                <input value={editing.traceText || ''} onChange={(e) => updateQuestion(editing.id, { traceText: e.target.value })} className="w-full border rounded-lg px-3 py-2 bg-white" placeholder="Aa  Bb  Cc  Dd" />
              </label>
            )}

            {(editing.type === 'letter_grid' || editing.type === 'number_grid') && (
              <div className="flex flex-wrap gap-3 text-sm">
                <label className="space-y-1"><span className="text-xs text-slate-600">Rows</span><input type="number" min={2} max={8} value={editing.gridRows || 5} onChange={(e) => updateQuestion(editing.id, { gridRows: Number(e.target.value) || 5 })} className="w-20 border rounded-lg px-2 py-1.5 bg-white" /></label>
                <label className="space-y-1"><span className="text-xs text-slate-600">Columns</span><input type="number" min={3} max={12} value={editing.gridCols || 5} onChange={(e) => updateQuestion(editing.id, { gridCols: Number(e.target.value) || 5 })} className="w-20 border rounded-lg px-2 py-1.5 bg-white" /></label>
              </div>
            )}

            {editing.type === 'fill_missing' && (
              <label className="block space-y-1 text-sm">
                <span className="text-xs text-slate-600">Sequence (use _ for a blank). Example: 10 _ 13 _ 16 _ 19 _</span>
                <input value={(editing.sequence || []).map((t) => (t === '' ? '_' : t)).join(' ')} onChange={(e) => {
                  const sequence = e.target.value.trim().split(/\s+/).map((t) => (t === '_' || t === '…' || t === '...' ? '' : t));
                  updateQuestion(editing.id, { sequence });
                }} className="w-full border rounded-lg px-3 py-2 bg-white font-mono" />
              </label>
            )}

            {editing.type === 'match' && (
              <div className="grid sm:grid-cols-2 gap-3 text-sm">
                <label className="space-y-1"><span className="text-xs text-slate-600">Left column (one per line)</span><textarea rows={5} value={(editing.leftItems || []).join('\n')} onChange={(e) => updateQuestion(editing.id, { leftItems: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean) })} className="w-full border rounded-lg px-3 py-2 bg-white" /></label>
                <label className="space-y-1"><span className="text-xs text-slate-600">Right column (one per line)</span><textarea rows={5} value={(editing.rightItems || []).join('\n')} onChange={(e) => updateQuestion(editing.id, { rightItems: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean) })} className="w-full border rounded-lg px-3 py-2 bg-white" /></label>
              </div>
            )}

            {editing.type === 'count_objects' && (
              <div className="space-y-2 text-sm">
                <p className="text-xs text-slate-600">Object rows (shape + how many to show)</p>
                {(editing.objectRows || []).map((row, idx) => (
                  <div key={idx} className="flex flex-wrap gap-2 items-center">
                    <select value={row.shape} onChange={(e) => {
                      const objectRows = [...(editing.objectRows || [])];
                      objectRows[idx] = { ...row, shape: e.target.value as NurseryShape };
                      updateQuestion(editing.id, { objectRows });
                    }} className="border rounded-lg px-2 py-1.5 bg-white">
                      <option value="triangle">Triangle</option>
                      <option value="circle">Circle</option>
                      <option value="ball">Ball</option>
                      <option value="square">Square</option>
                      <option value="rectangle">Rectangle</option>
                    </select>
                    <input type="number" min={1} max={10} value={row.count} onChange={(e) => {
                      const objectRows = [...(editing.objectRows || [])];
                      objectRows[idx] = { ...row, count: Number(e.target.value) || 1 };
                      updateQuestion(editing.id, { objectRows });
                    }} className="w-16 border rounded-lg px-2 py-1.5 bg-white" />
                    <button type="button" className="text-xs text-red-600" onClick={() => updateQuestion(editing.id, { objectRows: (editing.objectRows || []).filter((_, i) => i !== idx) })}>Remove</button>
                  </div>
                ))}
                <button type="button" className="text-xs font-semibold text-school-navy inline-flex items-center gap-1" onClick={() => updateQuestion(editing.id, { objectRows: [...(editing.objectRows || []), { shape: 'triangle' as NurseryShape, count: 3 }] })}>
                  <Plus size={14} /> Add row
                </button>
              </div>
            )}

            {editing.type === 'multipart' && (
              <div className="space-y-3 text-sm">
                {(editing.parts || []).map((p, idx) => (
                  <div key={p.label} className="border rounded-lg p-2 bg-white space-y-1">
                    <p className="text-xs font-semibold text-slate-500">Part ({p.label})</p>
                    <input value={p.text} onChange={(e) => {
                      const parts = [...(editing.parts || [])];
                      parts[idx] = { ...p, text: e.target.value };
                      updateQuestion(editing.id, { parts });
                    }} className="w-full border rounded-lg px-2 py-1.5" placeholder="Question text" />
                    <label className="flex items-center gap-2 text-xs">
                      Numbered blanks:
                      <input type="number" min={0} max={10} value={p.count || 0} onChange={(e) => {
                        const parts = [...(editing.parts || [])];
                        parts[idx] = { ...p, count: Number(e.target.value) || 0 };
                        updateQuestion(editing.id, { parts });
                      }} className="w-16 border rounded px-2 py-1" />
                      <span className="text-slate-400">(0 = writing lines)</span>
                    </label>
                  </div>
                ))}
              </div>
            )}

            {editing.type === 'drawing' && (
              <label className="block space-y-1 text-sm max-w-[12rem]">
                <span className="text-xs text-slate-600">Drawing space size</span>
                <select value={editing.drawSpace || 'md'} onChange={(e) => updateQuestion(editing.id, { drawSpace: e.target.value as 'sm' | 'md' | 'lg' })} className="w-full border rounded-lg px-3 py-2 bg-white">
                  <option value="sm">Small</option>
                  <option value="md">Medium</option>
                  <option value="lg">Large</option>
                </select>
              </label>
            )}
          </div>
        )}

        <p className="text-xs text-slate-500 leading-relaxed">
          Draft is saved in this browser. Use <strong>Preview</strong> then <strong>Print / Save PDF</strong> for classroom copies. Header uses Sarki Mudi Academy letterhead.
        </p>
      </div>
    </PortalShell>
  );
}
