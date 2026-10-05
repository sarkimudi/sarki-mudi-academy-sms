'use client';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import type { UserRole } from '@/types';
import type { GeneratedQ, TopicDef, QType } from '@/lib/question-generator';
import { Sparkles, Copy, Check, Printer } from 'lucide-react';

export default function QuestionGeneratorPage() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string } | null>(null);
  const [topics, setTopics] = useState<TopicDef[]>([]);
  const [topicId, setTopicId] = useState('');
  const [customTopic, setCustomTopic] = useState('');
  const [count, setCount] = useState(8);
  const [types, setTypes] = useState<Record<QType, boolean>>({
    objective: true,
    true_false: true,
    essay: true,
  });
  const [questions, setQuestions] = useState<GeneratedQ[]>([]);
  const [topicLabel, setTopicLabel] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showAnswers, setShowAnswers] = useState(false);

  useEffect(() => {
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then(async (d) => {
        if (!d.authenticated) {
          router.replace('/login');
          return;
        }
        if (!['super_admin', 'school_admin', 'staff_admin', 'teacher'].includes(d.role)) {
          router.replace('/portal/dashboard');
          return;
        }
        setSession(d);
        const tRes = await fetch('/api/generate-questions');
        const tData = await tRes.json();
        const list: TopicDef[] = tData.topics || [];
        setTopics(list);
        if (list[0]) setTopicId(list[0].id);
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  const subjects = useMemo(() => {
    const s = new Set(topics.map((t) => t.subject));
    return Array.from(s);
  }, [topics]);

  const [subjectFilter, setSubjectFilter] = useState('all');

  const filteredTopics = useMemo(() => {
    if (subjectFilter === 'all') return topics;
    return topics.filter((t) => t.subject === subjectFilter);
  }, [topics, subjectFilter]);

  async function generate() {
    setLoading(true);
    setCopied(false);
    try {
      const selectedTypes = (Object.keys(types) as QType[]).filter((k) => types[k]);
      const res = await fetch('/api/generate-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topicId: topicId || 'gen_health',
          customTopic: customTopic.trim() || undefined,
          count,
          types: selectedTypes,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setQuestions(data.questions || []);
        setTopicLabel(data.topic?.label || customTopic || topicId);
      }
    } catch {
      /* ignore */
    }
    setLoading(false);
  }

  function textExport() {
    const lines: string[] = [];
    lines.push(`Topic: ${topicLabel}`);
    lines.push('');
    questions.forEach((q, i) => {
      const n = i + 1;
      if (q.type === 'objective') {
        lines.push(`${n}. ${q.text}`);
        lines.push(`   A. ${q.options.A}`);
        lines.push(`   B. ${q.options.B}`);
        lines.push(`   C. ${q.options.C}`);
        lines.push(`   D. ${q.options.D}`);
        if (showAnswers && q.answer) lines.push(`   Answer: ${q.answer}`);
      } else if (q.type === 'true_false') {
        lines.push(`${n}. ${q.text} (True / False)`);
        if (showAnswers && q.answer != null) lines.push(`   Answer: ${q.answer ? 'True' : 'False'}`);
      } else {
        lines.push(`${n}. ${q.text} (${q.marks} marks)`);
      }
      lines.push('');
    });
    return lines.join('\n');
  }

  async function copyAll() {
    try {
      await navigator.clipboard.writeText(textExport());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  }

  function printQs() {
    window.print();
  }

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-400">Loading...</div>
    );
  }

  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Question Generator">
      <div className="space-y-4 max-w-3xl">
        <div className="bg-white rounded-xl border p-5 space-y-4 no-print">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">Subject</label>
              <select
                value={subjectFilter}
                onChange={(e) => {
                  setSubjectFilter(e.target.value);
                  const next = topics.filter((t) =>
                    e.target.value === 'all' ? true : t.subject === e.target.value
                  );
                  if (next[0]) setTopicId(next[0].id);
                }}
                className="w-full border rounded-lg px-3 py-2 text-sm"
              >
                <option value="all">All subjects</option>
                {subjects.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Topic</label>
              <select
                value={topicId}
                onChange={(e) => setTopicId(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-sm"
              >
                {filteredTopics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Or type your own topic</label>
            <input
              value={customTopic}
              onChange={(e) => setCustomTopic(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 text-sm"
              placeholder="e.g. Animals of the farm"
            />
          </div>

          <div className="flex flex-wrap gap-4 items-center">
            <div>
              <label className="block text-sm font-medium mb-1">How many</label>
              <input
                type="number"
                min={1}
                max={20}
                value={count}
                onChange={(e) => setCount(Number(e.target.value) || 5)}
                className="w-20 border rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div className="flex flex-wrap gap-3 pt-5">
              {(
                [
                  ['objective', 'Objective'],
                  ['true_false', 'True / False'],
                  ['essay', 'Essay'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="inline-flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={types[key]}
                    onChange={(e) => setTypes((t) => ({ ...t, [key]: e.target.checked }))}
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={generate}
            disabled={loading}
            className="inline-flex items-center gap-2 bg-school-navy text-white font-semibold px-4 py-2.5 rounded-lg text-sm disabled:opacity-50"
          >
            <Sparkles size={18} />
            {loading ? 'Generating…' : 'Generate questions'}
          </button>
        </div>

        {questions.length > 0 && (
          <div className="bg-white rounded-xl border p-5 space-y-4">
            <div className="flex flex-wrap gap-2 items-center justify-between no-print">
              <p className="font-bold text-school-navy text-lg">{topicLabel}</p>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={showAnswers} onChange={(e) => setShowAnswers(e.target.checked)} />
                  Answers
                </label>
                <button
                  type="button"
                  onClick={copyAll}
                  className="inline-flex items-center gap-1 border rounded-lg px-3 py-1.5 text-sm"
                >
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
                <button
                  type="button"
                  onClick={printQs}
                  className="inline-flex items-center gap-1 border rounded-lg px-3 py-1.5 text-sm"
                >
                  <Printer size={16} /> Print
                </button>
              </div>
            </div>

            <ol className="space-y-4 list-decimal list-inside">
              {questions.map((q, i) => (
                <li key={i} className="text-sm">
                  {q.type === 'objective' && (
                    <div>
                      <p className="font-medium inline">{q.text}</p>
                      <ul className="mt-1 ml-6 space-y-0.5 text-slate-700">
                        <li>A. {q.options.A}</li>
                        <li>B. {q.options.B}</li>
                        <li>C. {q.options.C}</li>
                        <li>D. {q.options.D}</li>
                      </ul>
                      {showAnswers && q.answer && (
                        <p className="ml-6 mt-1 text-emerald-700 text-xs font-semibold">Answer: {q.answer}</p>
                      )}
                    </div>
                  )}
                  {q.type === 'true_false' && (
                    <div>
                      <p className="font-medium inline">{q.text}</p>
                      <span className="text-slate-500"> (True / False)</span>
                      {showAnswers && q.answer != null && (
                        <p className="ml-6 mt-1 text-emerald-700 text-xs font-semibold">
                          Answer: {q.answer ? 'True' : 'False'}
                        </p>
                      )}
                    </div>
                  )}
                  {q.type === 'essay' && (
                    <div>
                      <p className="font-medium inline">{q.text}</p>
                      <span className="text-slate-500"> ({q.marks} marks)</span>
                    </div>
                  )}
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </PortalShell>
  );
}
