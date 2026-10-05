'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import type { UserRole, Section } from '@/types';
import { lockedSectionFor, type ElevatedPower } from '@/lib/permissions';
import { isDemoStudentName } from '@/lib/fee-collection';

type Student = {
  id: string;
  admissionNumber?: string;
  fullName?: string;
  className?: string;
  conventionalClass?: string;
  islamiyyaClass?: string;
  section?: string;
  status?: string;
  category?: string;
  graduatedAt?: string;
  lastClass?: string;
};

type ClassRec = { name: string; section?: string; status?: string };

function studentClass(s: Student) {
  return s.className || s.conventionalClass || s.islamiyyaClass || '';
}

/** Final / exit classes — promote means graduate & archive */
function isTerminalClass(name: string): boolean {
  const n = name.toLowerCase();
  // Islamiyya last: Ibtidaiyyah / Ibtidai Hamisa (5th)
  if (/hamisa|khamisa|ibtidai\w*\s*5|ibtidai\w*\s*v\b/.test(n)) return true;
  if (/ibtidai/.test(n) && /\b5\b|hamisa|khamisa/.test(n)) return true;
  // Highest Basic often Basic 5 or 6 depending on school setup — treat 5+ as terminal if no higher exists is handled in UI
  return false;
}

function isHighestBasic(name: string, allClasses: string[]): boolean {
  const n = name.toLowerCase();
  const m = n.match(/(?:basic|primary)\s*(\d+)/i);
  if (!m) return false;
  const num = parseInt(m[1], 10);
  let maxBasic = num;
  for (const c of allClasses) {
    const mm = c.toLowerCase().match(/(?:basic|primary)\s*(\d+)/i);
    if (mm) maxBasic = Math.max(maxBasic, parseInt(mm[1], 10));
  }
  return num === maxBasic && num >= 4;
}

function suggestPromote(from: string, allClasses: string[]): string | null {
  if (isTerminalClass(from) || isHighestBasic(from, allClasses)) return null;
  const n = from.toLowerCase();
  const digit = n.match(/(?:basic|primary|p|class)\s*(\d+)/i);
  if (digit) {
    const nextNum = parseInt(digit[1], 10) + 1;
    const candidates = allClasses.filter((c) => {
      const m = c.toLowerCase().match(/(?:basic|primary|p|class)\s*(\d+)/i);
      return m && parseInt(m[1], 10) === nextNum;
    });
    return candidates[0] || null;
  }
  if (/hanan|pre-?nur/.test(n)) {
    return allClasses.find((c) => /rauda|nursery/i.test(c) && !/pre/i.test(c)) || null;
  }
  if (/rauda|nursery/.test(n) && !/pre/i.test(n)) {
    return allClasses.find((c) => /basic\s*1|primary\s*1/i.test(c)) || null;
  }
  // Ibtidai progression by number if present
  const ibt = n.match(/ibtidai\w*\s*(\d+)/i);
  if (ibt) {
    const next = parseInt(ibt[1], 10) + 1;
    return (
      allClasses.find((c) => {
        const m = c.toLowerCase().match(/ibtidai\w*\s*(\d+)/i);
        return m && parseInt(m[1], 10) === next;
      }) || null
    );
  }
  return null;
}

export default function PromotionPage() {
  const router = useRouter();
  const [session, setSession] = useState<{
    userId: string;
    role: UserRole;
    fullName: string;
    section?: Section | null;
    grantedPowers?: ElevatedPower[];
  } | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<ClassRec[]>([]);
  const [fromClass, setFromClass] = useState('');
  const [toClass, setToClass] = useState('');
  const [mode, setMode] = useState<'promote' | 'demote' | 'graduate'>('promote');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then(async (d) => {
        if (!d.authenticated) {
          router.replace('/login');
          return;
        }
        if (!['super_admin', 'school_admin', 'staff_admin'].includes(d.role)) {
          router.replace('/portal/dashboard');
          return;
        }
        setSession(d);
        const lock = lockedSectionFor(d.role, d.section, d.grantedPowers);
        const [sRes, cRes] = await Promise.all([
          fetch('/api/school-data?resource=students'),
          fetch('/api/school-data?resource=classes'),
        ]);
        const sData = await sRes.json();
        const cData = await cRes.json();
        let stu: Student[] = Array.isArray(sData.items) ? sData.items : [];
        stu = stu.filter((s) => {
          const cls = [s.className, s.conventionalClass, s.islamiyyaClass].filter(Boolean).join(' ');
          return !isDemoStudentName(s.fullName, s.admissionNumber, cls);
        });
        if (lock) {
          stu = stu.filter(
            (s) =>
              s.section === lock ||
              s.section === 'both' ||
              (!s.section && lock === 'conventional')
          );
        }
        setStudents(stu);
        let cls: ClassRec[] = Array.isArray(cData.items) ? cData.items : [];
        cls = cls.filter((c) => c.status !== 'inactive');
        if (lock) cls = cls.filter((c) => c.section === lock);
        setClasses(cls);
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  const classNames = useMemo(
    () => classes.map((c) => c.name).filter(Boolean).sort(),
    [classes]
  );

  const fromIsTerminal =
    !!fromClass &&
    (isTerminalClass(fromClass) || isHighestBasic(fromClass, classNames));

  const inFrom = useMemo(() => {
    if (!fromClass) return [];
    return students.filter(
      (s) =>
        studentClass(s) === fromClass &&
        s.status !== 'inactive' &&
        s.status !== 'withdrawn' &&
        s.status !== 'graduated' &&
        s.status !== 'archived'
    );
  }, [students, fromClass]);

  useEffect(() => {
    if (!fromClass || !classNames.length) return;
    if (mode === 'promote') {
      if (isTerminalClass(fromClass) || isHighestBasic(fromClass, classNames)) {
        setMode('graduate');
        setToClass('');
      } else {
        const sug = suggestPromote(fromClass, classNames);
        if (sug) setToClass(sug);
      }
    }
  }, [fromClass, mode, classNames]);

  function toggle(id: string) {
    setSelected((p) => {
      const n = new Set(p);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  function selectAll() {
    setSelected(new Set(inFrom.map((s) => s.id)));
  }

  async function apply() {
    if (!fromClass || selected.size === 0) return;
    if (mode !== 'graduate' && !toClass) return;
    setBusy(true);
    setMsg('');
    const now = new Date().toISOString().slice(0, 10);

    const next = students.map((s) => {
      if (!selected.has(s.id)) return s;

      if (mode === 'graduate') {
        return {
          ...s,
          status: 'graduated',
          lastClass: studentClass(s) || fromClass,
          graduatedAt: now,
          category: 'returning',
        };
      }

      const target = classes.find((c) => c.name === toClass);
      const section =
        target?.section === 'islamiyya'
          ? 'islamiyya'
          : target?.section === 'conventional'
            ? 'conventional'
            : undefined;
      const patched: Student = {
        ...s,
        className: toClass,
        category: 'returning',
        status: 'active',
      };
      if (section === 'islamiyya') {
        patched.islamiyyaClass = toClass;
        patched.section = s.section === 'both' ? 'both' : 'islamiyya';
      } else if (section === 'conventional') {
        patched.conventionalClass = toClass;
        patched.section = s.section === 'both' ? 'both' : 'conventional';
      } else {
        if (s.section === 'islamiyya') patched.islamiyyaClass = toClass;
        else patched.conventionalClass = toClass;
      }
      return patched;
    });

    try {
      await fetch('/api/school-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resource: 'students', items: next }),
      });
      setStudents(next);
      setSelected(new Set());
      if (mode === 'graduate') {
        setMsg(`Graduated & archived ${selected.size} student(s) from ${fromClass}`);
      } else {
        setMsg(
          `${mode === 'promote' ? 'Promoted' : 'Moved'} ${selected.size} student(s) → ${toClass}`
        );
      }
    } catch {
      setMsg('Could not save');
    }
    setBusy(false);
  }

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-400">Loading...</div>
    );
  }

  return (
    <PortalShell
      role={session.role}
      fullName={session.fullName}
      userId={session.userId}
      title="Promote / demote"
    >
      <div className="space-y-4 max-w-3xl">
        {msg && <p className="text-sm text-green-700 font-medium">{msg}</p>}

        <div className="bg-white border rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setMode('promote')}
              className={`px-3 py-1.5 rounded-lg text-sm border ${
                mode === 'promote' ? 'bg-school-navy text-white border-school-navy' : 'bg-white'
              }`}
            >
              Promote
            </button>
            <button
              type="button"
              onClick={() => setMode('demote')}
              className={`px-3 py-1.5 rounded-lg text-sm border ${
                mode === 'demote' ? 'bg-school-navy text-white border-school-navy' : 'bg-white'
              }`}
            >
              Demote / repeat
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('graduate');
                setToClass('');
              }}
              className={`px-3 py-1.5 rounded-lg text-sm border ${
                mode === 'graduate' ? 'bg-school-navy text-white border-school-navy' : 'bg-white'
              }`}
            >
              Graduate & archive
            </button>
          </div>

          {fromIsTerminal && mode === 'promote' && (
            <p className="text-sm text-amber-800 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
              {fromClass} is a final class. Use <strong>Graduate & archive</strong> — students leave the
              active roll but stay on record.
            </p>
          )}

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-500">From class</label>
              <select
                value={fromClass}
                onChange={(e) => {
                  setFromClass(e.target.value);
                  setSelected(new Set());
                }}
                className="w-full border rounded-lg px-3 py-2 text-sm"
              >
                <option value="">Select…</option>
                {classNames.map((c) => (
                  <option key={c} value={c}>
                    {c}
                    {isTerminalClass(c) || isHighestBasic(c, classNames) ? ' (final)' : ''}
                  </option>
                ))}
              </select>
            </div>
            {mode !== 'graduate' && (
              <div>
                <label className="text-xs text-slate-500">To class</label>
                <select
                  value={toClass}
                  onChange={(e) => setToClass(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                >
                  <option value="">Select…</option>
                  {classNames.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {mode === 'graduate' && (
            <p className="text-xs text-slate-500">
              Graduated students keep admission number and history; status becomes graduated and they
              no longer count in active totals or class lists.
            </p>
          )}

          {fromClass && (
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <p className="text-sm font-medium">
                  {inFrom.length} student(s) in {fromClass}
                </p>
                <button type="button" onClick={selectAll} className="text-xs text-school-navy underline">
                  Select all
                </button>
              </div>
              <ul className="border rounded-lg divide-y max-h-64 overflow-y-auto">
                {inFrom.map((s) => (
                  <li key={s.id} className="flex items-center gap-2 px-3 py-2 text-sm">
                    <input
                      type="checkbox"
                      checked={selected.has(s.id)}
                      onChange={() => toggle(s.id)}
                    />
                    <span className="font-mono text-xs text-slate-500">{s.admissionNumber}</span>
                    <span className="font-medium">{s.fullName}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <button
            type="button"
            disabled={
              busy ||
              !fromClass ||
              selected.size === 0 ||
              (mode !== 'graduate' && !toClass)
            }
            onClick={apply}
            className="w-full bg-school-navy text-white rounded-lg py-2.5 text-sm font-semibold disabled:opacity-50"
          >
            {busy
              ? 'Saving…'
              : mode === 'graduate'
                ? `Graduate & archive ${selected.size || ''} selected`
                : `${mode === 'promote' ? 'Promote' : 'Move'} ${selected.size || ''} selected`}
          </button>
        </div>
      </div>
    </PortalShell>
  );
}
