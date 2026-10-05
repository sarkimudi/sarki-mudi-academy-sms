'use client';
import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import { ExamPaper, type ExamPaperData, type ObjectiveQ, type TrueFalseQ, type EssayQ } from '@/components/print/ExamPaper';
import type { UserRole } from '@/types';
import { Plus, Printer, Trash2, Eye, X, Save } from 'lucide-react';

const EMPTY_PAPER: ExamPaperData = {
  subject: '',
  className: '',
  sectionLabel: 'Primary',
  stream: 'conventional',
  session: '',
  term: '',
  date: '',
  duration: '',
  instructions: '',
  sectionA: [],
  sectionB: [],
  sectionC: [],
  totalMarks: 0,
};

type PaperDefaults = {
  sectionLabel?: string;
  stream?: 'conventional' | 'islamiyya';
  session?: string;
  term?: string;
  duration?: string;
  instructions?: string;
  className?: string;
  totalMarks?: number;
};

function defaultsKey(userId: string) {
  return 'uba_exam_defaults_' + userId;
}

function loadDefaults(userId: string): PaperDefaults | null {
  try {
    const raw = localStorage.getItem(defaultsKey(userId));
    if (!raw) return null;
    return JSON.parse(raw) as PaperDefaults;
  } catch {
    return null;
  }
}

function saveDefaults(userId: string, paper: ExamPaperData) {
  const payload: PaperDefaults = {
    sectionLabel: paper.sectionLabel || 'Primary',
    stream: paper.stream || 'conventional',
    session: paper.session,
    term: paper.term,
    duration: paper.duration,
    instructions: paper.instructions,
    className: paper.className,
    totalMarks: paper.totalMarks,
  };
  localStorage.setItem(defaultsKey(userId), JSON.stringify(payload));
}

export default function ExamsPage() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string } | null>(null);
  const [paper, setPaper] = useState<ExamPaperData>(EMPTY_PAPER);
  const [preview, setPreview] = useState(false);
  const [tab, setTab] = useState<'meta' | 'a' | 'b' | 'c'>('meta');
  const [classNames, setClassNames] = useState<string[]>([]);
  const [teacherClasses, setTeacherClasses] = useState<string[] | null>(null);
  const [savedMsg, setSavedMsg] = useState('');
  const [objText, setObjText] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [tfText, setTfText] = useState('');
  const [essayText, setEssayText] = useState('');
  const [essayMarks, setEssayMarks] = useState('10');
  const [essayLines, setEssayLines] = useState('6');
  const [cKind, setCKind] = useState<'essay' | 'fill_blank'>('essay');
  const [blankCount, setBlankCount] = useState(1);

  useEffect(() => {
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then(async (data) => {
        if (!data.authenticated) {
          router.replace('/login');
          return;
        }
        setSession(data);
        try {
          const [cRes, tRes, sRes] = await Promise.all([
            fetch('/api/school-data?resource=classes'),
            fetch('/api/school-data?resource=teachers'),
            fetch('/api/sessions'),
          ]);
          const cData = await cRes.json();
          const tData = await tRes.json();
          const sData = await sRes.json();
          const names = Array.isArray(cData.items)
            ? cData.items.filter((c: any) => c.status !== 'inactive').map((c: any) => c.name).filter(Boolean)
            : [];
          setClassNames(names);
          if (data.role === 'teacher' && Array.isArray(tData.items)) {
            const me = tData.items.find((t: any) => (t.staffId || t.id) === data.userId);
            if (me) {
              const mine: string[] = [];
              if (me.conventionalClass) mine.push(me.conventionalClass);
              if (me.islamiyyaClass) mine.push(me.islamiyyaClass);
              if (Array.isArray(me.classNames)) mine.push(...me.classNames);
              if (me.classes) {
                String(me.classes).split(/[,;|·]+/).forEach((p: string) => {
                  const cleaned = p.replace(/^(Con|Isl):\s*/i, '').trim();
                  if (cleaned) mine.push(cleaned);
                });
              }
              setTeacherClasses([...new Set(mine.filter(Boolean))]);
            } else setTeacherClasses([]);
          }
          const saved = loadDefaults(data.userId);
          setPaper((p) => ({
            ...p,
            session: saved?.session || sData.currentSessionName || p.session,
            term: saved?.term || sData.currentTermName || p.term,
            duration: saved?.duration || p.duration,
            instructions: saved?.instructions || p.instructions,
            className: saved?.className || p.className,
            sectionLabel: saved?.sectionLabel || p.sectionLabel || 'Primary',
            stream: saved?.stream || p.stream || 'conventional',
            totalMarks: saved?.totalMarks ?? p.totalMarks,
          }));
        } catch { /* ignore */ }
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  const allowedClasses = useMemo(() => {
    if (session?.role === 'teacher' && teacherClasses) return teacherClasses;
    return classNames;
  }, [session, teacherClasses, classNames]);

  function handleSaveDefaults() {
    if (!session) return;
    saveDefaults(session.userId, paper);
    setSavedMsg('Saved for your account');
    setTimeout(() => setSavedMsg(''), 2500);
  }

  function addObjective() {
    if (!objText.trim()) return;
    const q: ObjectiveQ = {
      number: paper.sectionA.length + 1,
      text: objText.trim(),
      options: { A: optA || '…', B: optB || '…', C: optC || '…', D: optD || '…' },
    };
    setPaper((p) => ({ ...p, sectionA: [...p.sectionA, q] }));
    setObjText(''); setOptA(''); setOptB(''); setOptC(''); setOptD('');
  }

  function addTF() {
    if (!tfText.trim()) return;
    const q: TrueFalseQ = { number: paper.sectionB.length + 1, statement: tfText.trim() };
    setPaper((p) => ({ ...p, sectionB: [...p.sectionB, q] }));
    setTfText('');
  }

  function addEssay() {
    if (!essayText.trim()) return;
    const q: EssayQ = {
      number: paper.sectionC.length + 1,
      text: essayText.trim(),
      marks: Number(essayMarks) || (cKind === 'fill_blank' ? 2 : 10),
      answerLines: cKind === 'fill_blank' ? 0 : Number(essayLines) || 6,
      kind: cKind,
      blankCount: cKind === 'fill_blank' ? blankCount : undefined,
    };
    setPaper((p) => ({ ...p, sectionC: [...p.sectionC, q] }));
    setEssayText('');
  }

  function removeA(n: number) {
    setPaper((p) => ({ ...p, sectionA: p.sectionA.filter((q) => q.number !== n).map((q, i) => ({ ...q, number: i + 1 })) }));
  }
  function removeB(n: number) {
    setPaper((p) => ({ ...p, sectionB: p.sectionB.filter((q) => q.number !== n).map((q, i) => ({ ...q, number: i + 1 })) }));
  }
  function removeC(n: number) {
    setPaper((p) => ({ ...p, sectionC: p.sectionC.filter((q) => q.number !== n).map((q, i) => ({ ...q, number: i + 1 })) }));
  }

  if (!session) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-400">Loading...</div>;
  }

  return (
    <>
      <div className="no-print">
        <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Examination Papers">
          <div className="space-y-4 max-w-4xl">
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => { setPreview(true); setTimeout(() => window.print(), 300); }} className="inline-flex items-center gap-2 bg-school-navy text-white font-semibold px-4 py-2 rounded-lg text-sm">
                <Printer size={18} /> Print / Save PDF
              </button>
              <button type="button" onClick={() => setPreview(true)} className="inline-flex items-center gap-2 border border-school-navy text-school-navy font-semibold px-4 py-2 rounded-lg text-sm">
                <Eye size={18} /> Preview
              </button>
            </div>

            <div className="flex gap-1 bg-white rounded-lg border p-1 overflow-x-auto">
              {([
                { id: 'meta' as const, label: 'Paper Info' },
                { id: 'a' as const, label: `Section A · Objective (${paper.sectionA.length})` },
                { id: 'b' as const, label: `Section B · True/False (${paper.sectionB.length})` },
                { id: 'c' as const, label: `Section C (${paper.sectionC.length})` },
              ]).map((t) => (
                <button key={t.id} type="button" onClick={() => setTab(t.id)} className={`px-4 py-2 rounded-md text-sm font-medium whitespace-nowrap ${tab === t.id ? 'bg-school-navy text-white' : 'text-slate-600 hover:bg-slate-50'}`}>
                  {t.label}
                </button>
              ))}
            </div>

            {tab === 'meta' && (
              <div className="bg-white rounded-xl border p-5 space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Subject</label>
                    <input value={paper.subject} onChange={(e) => setPaper({ ...paper, subject: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Class</label>
                    <select value={paper.className} onChange={(e) => setPaper({ ...paper, className: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm">
                      <option value="">—</option>
                      {allowedClasses.map((c) => (<option key={c} value={c}>{c}</option>))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Session</label>
                    <input value={paper.session} onChange={(e) => setPaper({ ...paper, session: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Term</label>
                    <input value={paper.term} onChange={(e) => setPaper({ ...paper, term: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Date</label>
                    <input type="date" value={paper.date} onChange={(e) => setPaper({ ...paper, date: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Duration</label>
                    <input value={paper.duration} onChange={(e) => setPaper({ ...paper, duration: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="e.g. 1 Hour 30 Minutes" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Stream</label>
                    <select
                      value={paper.stream || 'conventional'}
                      onChange={(e) => {
                        const stream = e.target.value as 'conventional' | 'islamiyya';
                        setPaper({
                          ...paper,
                          stream,
                          sectionLabel: stream === 'islamiyya' ? (paper.sectionLabel === 'Primary' ? 'Islamiyya' : paper.sectionLabel || 'Islamiyya') : (paper.sectionLabel === 'Islamiyya' ? 'Primary' : paper.sectionLabel || 'Primary'),
                        });
                      }}
                      className="w-full border rounded-lg px-3 py-2 text-sm"
                    >
                      <option value="conventional">Conventional</option>
                      <option value="islamiyya">Islamiyya (header later)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Section label on paper</label>
                    <input value={paper.sectionLabel || ''} onChange={(e) => setPaper({ ...paper, sectionLabel: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Primary / Islamiyya" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Instructions</label>
                  <textarea value={paper.instructions} onChange={(e) => setPaper({ ...paper, instructions: e.target.value })} rows={2} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Answer All Questions" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Total Marks</label>
                  <input type="number" value={paper.totalMarks || ''} onChange={(e) => setPaper({ ...paper, totalMarks: Number(e.target.value) || 0 })} className="w-32 border rounded-lg px-3 py-2 text-sm" />
                </div>
                <div className="flex flex-wrap items-center gap-3 pt-1 border-t">
                  <button type="button" onClick={handleSaveDefaults} className="inline-flex items-center gap-2 border border-school-navy text-school-navy font-medium px-3 py-2 rounded-lg text-sm hover:bg-school-navy/5">
                    <Save size={16} /> Save as my defaults
                  </button>
                  {savedMsg ? <span className="text-sm text-green-700">{savedMsg}</span> : null}
                </div>
              </div>
            )}

            {tab === 'a' && (
              <div className="bg-white rounded-xl border p-5 space-y-4">
                <div className="space-y-2">
                  {paper.sectionA.map((q) => (
                    <div key={q.number} className="flex gap-2 items-start border rounded-lg p-3 text-sm">
                      <span className="font-bold shrink-0">{q.number}.</span>
                      <div className="flex-1">
                        <p>{q.text}</p>
                        <p className="text-xs text-slate-500 mt-1">A. {q.options.A} · B. {q.options.B} · C. {q.options.C} · D. {q.options.D}</p>
                      </div>
                      <button type="button" onClick={() => removeA(q.number)} className="text-red-500 p-1"><Trash2 size={16} /></button>
                    </div>
                  ))}
                </div>
                <div className="border-t pt-4 space-y-2">
                  <input placeholder="Question" value={objText} onChange={(e) => setObjText(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" />
                  <div className="grid grid-cols-2 gap-2">
                    <input placeholder="A" value={optA} onChange={(e) => setOptA(e.target.value)} className="border rounded-lg px-3 py-2 text-sm" />
                    <input placeholder="B" value={optB} onChange={(e) => setOptB(e.target.value)} className="border rounded-lg px-3 py-2 text-sm" />
                    <input placeholder="C" value={optC} onChange={(e) => setOptC(e.target.value)} className="border rounded-lg px-3 py-2 text-sm" />
                    <input placeholder="D" value={optD} onChange={(e) => setOptD(e.target.value)} className="border rounded-lg px-3 py-2 text-sm" />
                  </div>
                  <button type="button" onClick={addObjective} className="inline-flex items-center gap-1 bg-school-navy text-white px-3 py-2 rounded-lg text-sm font-medium"><Plus size={16} /> Add</button>
                </div>
              </div>
            )}

            {tab === 'b' && (
              <div className="bg-white rounded-xl border p-5 space-y-4">
                <div className="space-y-2">
                  {paper.sectionB.map((q) => (
                    <div key={q.number} className="flex gap-2 items-start border rounded-lg p-3 text-sm">
                      <span className="font-bold shrink-0">{q.number}.</span>
                      <p className="flex-1">{q.statement}</p>
                      <span className="shrink-0 text-xs text-slate-500 whitespace-nowrap pt-0.5">□ True  □ False</span>
                      <button type="button" onClick={() => removeB(q.number)} className="text-red-500 p-1"><Trash2 size={16} /></button>
                    </div>
                  ))}
                </div>
                <div className="border-t pt-4 space-y-2">
                  <input placeholder="Statement (e.g. Human beings have five senses)" value={tfText} onChange={(e) => setTfText(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTF(); } }} />
                  <button type="button" onClick={addTF} className="inline-flex items-center gap-1 bg-school-navy text-white px-3 py-2 rounded-lg text-sm font-medium"><Plus size={16} /> Add True/False</button>
                </div>
              </div>
            )}

            {tab === 'c' && (
              <div className="bg-white rounded-xl border p-5 space-y-4">
                <div className="space-y-2">
                  {paper.sectionC.map((q) => (
                    <div key={q.number} className="flex gap-2 items-start border rounded-lg p-3 text-sm">
                      <span className="font-bold">{q.number}.</span>
                      <div className="flex-1">
                        <p>{q.text}</p>
                        <p className="text-xs text-slate-500">
                          {q.kind === 'fill_blank' ? `Fill blank · ${q.blankCount || 1} blank(s) · ${q.marks} marks` : `${q.marks} marks · ${q.answerLines} lines`}
                        </p>
                      </div>
                      <button type="button" onClick={() => removeC(q.number)} className="text-red-500 p-1"><Trash2 size={16} /></button>
                    </div>
                  ))}
                </div>
                <div className="border-t pt-4 space-y-3">
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => setCKind('essay')} className={`px-3 py-1.5 rounded-lg text-sm border ${cKind === 'essay' ? 'bg-school-navy text-white border-school-navy' : 'text-slate-600'}`}>Essay / long answer</button>
                    <button type="button" onClick={() => setCKind('fill_blank')} className={`px-3 py-1.5 rounded-lg text-sm border ${cKind === 'fill_blank' ? 'bg-school-navy text-white border-school-navy' : 'text-slate-600'}`}>Fill in the blank</button>
                  </div>
                  <textarea
                    placeholder={cKind === 'fill_blank' ? 'e.g. The capital of Nigeria is ___ .  (use ___ for each blank)' : 'Essay question'}
                    value={essayText}
                    onChange={(e) => setEssayText(e.target.value)}
                    rows={2}
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                  />
                  <div className="flex flex-wrap gap-3 items-center">
                    <label className="text-xs text-slate-500">Marks</label>
                    <input type="number" value={essayMarks} onChange={(e) => setEssayMarks(e.target.value)} className="w-20 border rounded-lg px-2 py-1.5 text-sm" />
                    {cKind === 'essay' ? (
                      <>
                        <label className="text-xs text-slate-500">Answer lines</label>
                        <input type="number" value={essayLines} onChange={(e) => setEssayLines(e.target.value)} className="w-20 border rounded-lg px-2 py-1.5 text-sm" />
                      </>
                    ) : (
                      <>
                        <label className="text-xs text-slate-500">Blanks if no ___ in text</label>
                        <select value={blankCount} onChange={(e) => setBlankCount(Number(e.target.value))} className="border rounded-lg px-2 py-1.5 text-sm">
                          <option value={1}>1 blank</option>
                          <option value={2}>2 blanks</option>
                        </select>
                      </>
                    )}
                  </div>
                  <button type="button" onClick={addEssay} className="inline-flex items-center gap-1 bg-school-navy text-white px-3 py-2 rounded-lg text-sm font-medium"><Plus size={16} /> Add</button>
                </div>
              </div>
            )}
          </div>
        </PortalShell>
      </div>

      {preview && (
        <div>
          <div className="no-print sticky top-0 bg-white border-b px-4 py-3 flex gap-3 z-50 shadow">
            <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 bg-school-navy text-white font-semibold px-4 py-2 rounded-lg text-sm">
              <Printer size={18} /> Print / Save PDF
            </button>
            <button type="button" onClick={() => setPreview(false)} className="px-4 py-2 border rounded-lg text-sm flex items-center gap-1">
              <X size={16} /> Close
            </button>
          </div>
          <div className="bg-slate-200 py-6 print:bg-white print:py-0">
            <ExamPaper data={paper} />
          </div>
        </div>
      )}
    </>
  );
}
