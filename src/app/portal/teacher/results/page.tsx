'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import type { UserRole, StudentResult } from '@/types';

const SUBJECTS = [
  'Mathematics',
  'English',
  'Basic Science',
  'Social Studies',
  'Islamic Studies',
  'Hausa',
  'Computer',
  "Qur'an",
  'Arabic',
  'Fiqh',
  'Hadith',
  'Tawheed',
];

type Row = {
  admissionNumber: string;
  studentName: string;
  ca1: string;
  ca2: string;
  assignment: string;
  test: string;
  exam: string;
};

export default function TeacherResultsPage() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string } | null>(null);
  const [msg, setMsg] = useState('');
  const [classOptions, setClassOptions] = useState<string[]>([]);
  const [className, setClassName] = useState('');
  const [subject, setSubject] = useState('Mathematics');
  const [rows, setRows] = useState<Row[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then((data) => {
        if (!data.authenticated) {
          router.replace('/login');
          return;
        }
        setSession(data);
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  useEffect(() => {
    if (!session) return;
    fetch('/api/results')
      .then((r) => r.json())
      .then((data) => {
        const mine: string[] = Array.isArray(data.myClasses) ? data.myClasses : [];
        const all: string[] = Array.isArray(data.classes) ? data.classes.map((c: { name: string }) => c.name) : [];
        const opts = mine.length > 0 ? mine : all;
        setClassOptions(opts);
        if (!className && opts[0]) setClassName(opts[0]);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  useEffect(() => {
    if (!session || !className) {
      setRows([]);
      return;
    }
    fetch(`/api/results?sheet=1&className=${encodeURIComponent(className)}&subject=${encodeURIComponent(subject)}`)
      .then((r) => r.json())
      .then((data) => {
        const students = Array.isArray(data.students) ? data.students : [];
        const existing: StudentResult[] = Array.isArray(data.results) ? data.results : [];
        setRows(
          students.map((s: { admissionNumber: string; fullName: string }) => {
            const found = existing.find(
              (r) => r.admissionNumber === s.admissionNumber && r.subject === subject && r.className === className
            );
            return {
              admissionNumber: s.admissionNumber,
              studentName: s.fullName,
              ca1: found ? String(found.scores.ca1 ?? '') : '',
              ca2: found ? String(found.scores.ca2 ?? '') : '',
              assignment: found ? String(found.scores.assignment ?? '') : '',
              test: found ? String(found.scores.test ?? '') : '',
              exam: found ? String(found.scores.exam ?? '') : '',
            };
          })
        );
      });
  }, [session, className, subject]);

  function updateRow(i: number, field: keyof Row, value: string) {
    setRows((prev) => prev.map((r, idx) => (idx === i ? { ...r, [field]: value } : r)));
  }

  async function saveSheet() {
    if (!className || !subject) return;
    setSaving(true);
    setMsg('');
    try {
      const payload = rows.map((r) => ({
        admissionNumber: r.admissionNumber,
        studentName: r.studentName,
        className,
        subject,
        scores: {
          ca1: Number(r.ca1) || 0,
          ca2: Number(r.ca2) || 0,
          assignment: Number(r.assignment) || 0,
          test: Number(r.test) || 0,
          exam: Number(r.exam) || 0,
        },
        status: 'draft',
      }));
      const res = await fetch('/api/results', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'bulk', rows: payload }),
      });
      const data = await res.json();
      if (!res.ok) setMsg(data.error || 'Could not save');
      else setMsg('Saved');
    } catch {
      setMsg('Could not save');
    }
    setSaving(false);
  }

  if (!session) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-400">Loading...</div>;
  }

  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Enter Results">
      <div className="space-y-4">
        {msg && <div className="text-sm text-green-700 font-medium">{msg}</div>}

        <div className="bg-white rounded-xl border p-4 flex flex-wrap gap-3 items-end">
          <div>
            <label className="block text-xs text-slate-500 mb-1">Class</label>
            <select
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              className="border rounded-lg px-3 py-2 text-sm min-w-[180px]"
            >
              {classOptions.length === 0 && <option value="">—</option>}
              {classOptions.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Subject</label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="border rounded-lg px-3 py-2 text-sm min-w-[180px]"
            >
              {SUBJECTS.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <button
            type="button"
            disabled={!className || saving || rows.length === 0}
            onClick={saveSheet}
            className="bg-school-navy text-white font-semibold px-4 py-2 rounded-lg text-sm disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save class results'}
          </button>
        </div>

        {rows.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-10">No students in this class</p>
        ) : (
          <div className="bg-white rounded-xl border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b text-left text-slate-500">
                    <th className="px-3 py-2">Student</th>
                    <th className="px-2 py-2 text-center">CA1 /10</th>
                    <th className="px-2 py-2 text-center">CA2 /10</th>
                    <th className="px-2 py-2 text-center">Ass. /10</th>
                    <th className="px-2 py-2 text-center">Test /15</th>
                    <th className="px-2 py-2 text-center">Exam /55</th>
                    <th className="px-2 py-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => {
                    const total =
                      (Number(r.ca1) || 0) +
                      (Number(r.ca2) || 0) +
                      (Number(r.assignment) || 0) +
                      (Number(r.test) || 0) +
                      (Number(r.exam) || 0);
                    return (
                      <tr key={r.admissionNumber} className="border-b border-slate-100">
                        <td className="px-3 py-2">
                          <p className="font-medium">{r.studentName}</p>
                          <p className="text-xs font-mono text-slate-400">{r.admissionNumber}</p>
                        </td>
                        {(['ca1', 'ca2', 'assignment', 'test', 'exam'] as const).map((f) => (
                          <td key={f} className="px-2 py-1">
                            <input
                              type="number"
                              min={0}
                              value={r[f]}
                              onChange={(e) => updateRow(i, f, e.target.value)}
                              className="w-16 border rounded px-1 py-1 text-center text-sm"
                            />
                          </td>
                        ))}
                        <td className="px-3 py-2 text-right font-semibold">{total}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </PortalShell>
  );
}
