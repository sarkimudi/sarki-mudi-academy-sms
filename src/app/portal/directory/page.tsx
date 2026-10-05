'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { PortalShell } from '@/components/layout/PortalShell';
import type { UserRole, Section } from '@/types';
import { lockedSectionFor, type ElevatedPower } from '@/lib/permissions';
import { isDemoStudentName, freeAdmissionSlots } from '@/lib/fee-collection';
import { Search, Printer, ArrowRightLeft, Pencil, X } from 'lucide-react';

type Student = {
  id: string;
  admissionNumber?: string;
  fullName?: string;
  gender?: string;
  className?: string;
  conventionalClass?: string;
  islamiyyaClass?: string;
  section?: string;
  status?: string;
  category?: string;
};

type Staff = {
  id: string;
  staffId?: string;
  fullName?: string;
  gender?: string;
  section?: string;
  roleTag?: string;
  jobTitle?: string;
  className?: string;
  status?: string;
};

type ClassRec = { name: string; section?: string; status?: string };

function idSortKey(id: string): [string, number, string] {
  const u = id.toUpperCase();
  const m = u.match(/^(.*\/)(\d+)$/);
  if (m) return [m[1], parseInt(m[2], 10) || 0, u];
  return [u, 0, u];
}

function compareIds(a: string, b: string): number {
  const [pa, na, fa] = idSortKey(a);
  const [pb, nb, fb] = idSortKey(b);
  if (pa !== pb) return pa.localeCompare(pb);
  if (na !== nb) return na - nb;
  return fa.localeCompare(fb);
}

function studentClass(s: Student) {
  return s.className || s.conventionalClass || s.islamiyyaClass || '';
}

function isUnassigned(s: Student, classNames: Set<string>): boolean {
  const cn = (s.className || '').trim();
  const conv = (s.conventionalClass || '').trim();
  const isl = (s.islamiyyaClass || '').trim();
  const any = cn && cn !== '—' ? cn : conv || isl;
  if (!any || any === '—') return true;
  if (classNames.size > 0 && !classNames.has(any) && !classNames.has(conv) && !classNames.has(isl)) {
    return true;
  }
  return false;
}

export default function DirectoryPage() {
  const router = useRouter();
  const [session, setSession] = useState<{
    userId: string;
    role: UserRole;
    fullName: string;
    section?: Section | null;
    grantedPowers?: ElevatedPower[];
  } | null>(null);
  const [tab, setTab] = useState<'students' | 'staff'>('students');
  const [students, setStudents] = useState<Student[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [classes, setClasses] = useState<ClassRec[]>([]);
  const [q, setQ] = useState('');
  const [filterSection, setFilterSection] = useState('all');
  const [filterClass, setFilterClass] = useState('all');
  const [filterIntake, setFilterIntake] = useState('all');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [moveTo, setMoveTo] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [editStu, setEditStu] = useState<Student | null>(null);
  const [editSection, setEditSection] = useState('conventional');
  const [editConv, setEditConv] = useState('');
  const [editIsl, setEditIsl] = useState('');
  const [editSaving, setEditSaving] = useState(false);

  const canManage =
    session && ['super_admin', 'school_admin', 'staff_admin'].includes(session.role);

  useEffect(() => {
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then(async (d) => {
        if (!d.authenticated) {
          router.replace('/login');
          return;
        }
        if (!['super_admin', 'school_admin', 'staff_admin', 'proprietor'].includes(d.role)) {
          router.replace('/portal/dashboard');
          return;
        }
        setSession(d);
        const lock = lockedSectionFor(d.role, d.section, d.grantedPowers);
        try {
          const [sRes, tRes, cRes] = await Promise.all([
            fetch('/api/school-data?resource=students'),
            fetch('/api/school-data?resource=teachers'),
            fetch('/api/school-data?resource=classes'),
          ]);
          const sData = await sRes.json();
          const tData = await tRes.json();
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

          let teachers: Staff[] = Array.isArray(tData.items) ? tData.items : [];
          if (lock) {
            teachers = teachers.filter(
              (t) => t.section === lock || t.section === 'both' || !t.section
            );
          }
          setStaff(teachers);

          let cls: ClassRec[] = Array.isArray(cData.items) ? cData.items : [];
          cls = cls.filter((c) => c.status !== 'inactive');
          if (lock) cls = cls.filter((c) => c.section === lock);
          setClasses(cls);
        } catch {
          setStudents([]);
          setStaff([]);
        }
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  const freeIds = useMemo(() => freeAdmissionSlots(students).slice(0, 8), [students]);

  const convClassNames = useMemo(
    () => classes.filter((c) => c.section !== 'islamiyya').map((c) => c.name).filter(Boolean),
    [classes]
  );
  const islClassNames = useMemo(
    () => classes.filter((c) => c.section === 'islamiyya').map((c) => c.name).filter(Boolean),
    [classes]
  );
  const allClassNameSet = useMemo(() => {
    const s = new Set<string>();
    for (const c of classes) if (c.name) s.add(c.name);
    return s;
  }, [classes]);

  const classOptions = useMemo(() => {
    const names = new Set<string>();
    for (const c of classes) if (c.name) names.add(c.name);
    for (const s of students) {
      const n = studentClass(s);
      if (n && n !== '—') names.add(n);
    }
    return Array.from(names).sort();
  }, [classes, students]);

  const unassignedCount = useMemo(
    () => students.filter((s) => isUnassigned(s, allClassNameSet)).length,
    [students, allClassNameSet]
  );

  const studentRows = useMemo(() => {
    const term = q.trim().toLowerCase();
    let list = [...students];
    if (filterSection === 'unassigned') {
      list = list.filter((s) => isUnassigned(s, allClassNameSet));
    } else if (filterSection !== 'all') {
      list = list.filter(
        (s) =>
          s.section === filterSection ||
          (filterSection === 'conventional' && !s.section)
      );
    }
    if (filterClass === 'unassigned') {
      list = list.filter((s) => isUnassigned(s, allClassNameSet));
    } else if (filterClass !== 'all') {
      list = list.filter(
        (s) =>
          s.className === filterClass ||
          s.conventionalClass === filterClass ||
          s.islamiyyaClass === filterClass
      );
    }
    if (filterIntake === 'returning') {
      list = list.filter((s) => s.category === 'returning');
    } else if (filterIntake === 'fresh_intake') {
      list = list.filter((s) => s.category !== 'returning');
    }
    if (term) {
      list = list.filter(
        (s) =>
          (s.fullName || '').toLowerCase().includes(term) ||
          (s.admissionNumber || '').toLowerCase().includes(term)
      );
    }
    list.sort((a, b) =>
      compareIds(String(a.admissionNumber || a.id), String(b.admissionNumber || b.id))
    );
    return list;
  }, [students, q, filterSection, filterClass, filterIntake, allClassNameSet]);

  const staffRows = useMemo(() => {
    const term = q.trim().toLowerCase();
    let list = [...staff];
    if (filterSection !== 'all' && filterSection !== 'unassigned') {
      list = list.filter(
        (t) => t.section === filterSection || (filterSection === 'conventional' && !t.section)
      );
    }
    if (term) {
      list = list.filter(
        (t) =>
          (t.fullName || '').toLowerCase().includes(term) ||
          String(t.staffId || t.id || '')
            .toLowerCase()
            .includes(term)
      );
    }
    list.sort((a, b) => compareIds(String(a.staffId || a.id), String(b.staffId || b.id)));
    return list;
  }, [staff, q, filterSection]);

  function toggleOne(id: string) {
    setSelected((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  function toggleAllVisible() {
    const ids = studentRows.map((s) => s.id);
    const allOn = ids.every((id) => selected.has(id));
    if (allOn) {
      setSelected((prev) => {
        const n = new Set(prev);
        ids.forEach((id) => n.delete(id));
        return n;
      });
    } else {
      setSelected((prev) => {
        const n = new Set(prev);
        ids.forEach((id) => n.add(id));
        return n;
      });
    }
  }

  function openEdit(s: Student) {
    if (!canManage) return;
    setEditStu(s);
    setEditSection(s.section || 'conventional');
    setEditConv(s.conventionalClass || (s.section !== 'islamiyya' ? s.className || '' : '') || '');
    setEditIsl(s.islamiyyaClass || (s.section === 'islamiyya' ? s.className || '' : '') || '');
  }

  async function saveEdit() {
    if (!editStu || !canManage) return;
    setEditSaving(true);
    setMsg('');
    let sec = editSection;
    let cClass = editConv;
    let iClass = editIsl;
    if (sec === 'conventional') {
      iClass = '';
      if (cClass && !convClassNames.includes(cClass)) cClass = '';
    } else if (sec === 'islamiyya') {
      cClass = '';
      if (iClass && !islClassNames.includes(iClass)) iClass = '';
    }
    const primary =
      sec === 'islamiyya' ? iClass || '—' : sec === 'both' ? cClass || iClass || '—' : cClass || '—';
    const updated: Student = {
      ...editStu,
      section: sec,
      className: primary,
      conventionalClass: sec === 'conventional' || sec === 'both' ? cClass || undefined : undefined,
      islamiyyaClass: sec === 'islamiyya' || sec === 'both' ? iClass || undefined : undefined,
    };
    try {
      const res = await fetch('/api/school-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resource: 'students', action: 'update', id: editStu.id, item: updated }),
      });
      if (!res.ok) throw new Error('fail');
      setStudents((prev) => prev.map((x) => (x.id === editStu.id ? updated : x)));
      setEditStu(null);
      setMsg(`Updated ${updated.fullName}`);
    } catch {
      setMsg('Could not update');
    }
    setEditSaving(false);
  }

  async function moveSelected() {
    if (!canManage || !moveTo || selected.size === 0) return;
    setBusy(true);
    setMsg('');
    const target = classes.find((c) => c.name === moveTo);
    const section =
      target?.section === 'islamiyya'
        ? 'islamiyya'
        : target?.section === 'conventional'
          ? 'conventional'
          : undefined;

    const updates: Student[] = [];
    for (const s of students) {
      if (!selected.has(s.id)) continue;
      const patched: Student = { ...s, className: moveTo };
      if (section === 'islamiyya') {
        patched.islamiyyaClass = moveTo;
        patched.conventionalClass = s.section === 'both' ? s.conventionalClass : undefined;
        patched.section = s.section === 'both' ? 'both' : 'islamiyya';
      } else if (section === 'conventional') {
        patched.conventionalClass = moveTo;
        patched.islamiyyaClass = s.section === 'both' ? s.islamiyyaClass : undefined;
        patched.section = s.section === 'both' ? 'both' : 'conventional';
      } else {
        if (s.section === 'islamiyya') {
          patched.islamiyyaClass = moveTo;
          patched.section = 'islamiyya';
        } else {
          patched.conventionalClass = moveTo;
          patched.section = s.section === 'both' ? 'both' : 'conventional';
        }
      }
      updates.push(patched);
    }

    try {
      // Upsert only selected rows — never wipe others
      await fetch('/api/school-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resource: 'students', action: 'upsert', items: updates }),
      });
      setStudents((prev) =>
        prev.map((s) => updates.find((u) => u.id === s.id) || s)
      );
      const n = selected.size;
      setSelected(new Set());
      setMoveTo('');
      setMsg(`Moved ${n} student(s) to ${moveTo}`);
    } catch {
      setMsg('Could not move');
    }
    setBusy(false);
  }

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-400">Loading...</div>
    );
  }

  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Directory">
      <style jsx global>{`
        @media print {
          aside, header, nav, .no-print { display: none !important; }
          main { margin: 0 !important; padding: 0 !important; }
        }
      `}</style>
      <div className="space-y-4">
        {msg && <p className="text-sm text-green-700 font-medium no-print">{msg}</p>}

        <div className="flex flex-wrap gap-2 items-center justify-between no-print">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab('students')}
              className={`px-3 py-1.5 rounded-lg text-sm border ${
                tab === 'students'
                  ? 'bg-school-navy text-white border-school-navy'
                  : 'bg-white'
              }`}
            >
              Students ({students.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('staff')}
              className={`px-3 py-1.5 rounded-lg text-sm border ${
                tab === 'staff' ? 'bg-school-navy text-white border-school-navy' : 'bg-white'
              }`}
            >
              Staff ({staff.length})
            </button>
          </div>
          <div className="flex gap-2 items-center">
            {canManage && (
              <Link
                href="/portal/students/promotion"
                className="text-sm border rounded-lg px-3 py-2 text-school-navy font-medium"
              >
                Promote / demote
              </Link>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1 border px-3 py-2 rounded-lg text-sm"
            >
              <Printer size={14} /> Print
            </button>
          </div>
        </div>

        {tab === 'students' && unassignedCount > 0 && canManage && (
          <button
            type="button"
            onClick={() => {
              setFilterSection('unassigned');
              setFilterClass('unassigned');
            }}
            className="w-full text-left bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-sm text-amber-900 no-print"
          >
            {unassignedCount} student(s) need a section/class — click to show them, then Edit or Move
          </button>
        )}

        {tab === 'students' && freeIds.length > 0 && canManage && (
          <div className="bg-slate-50 border rounded-lg px-3 py-2 text-xs text-slate-600 no-print">
            Free admission numbers:{' '}
            <span className="font-mono">{freeIds.slice(0, 6).join(', ')}</span>
            {freeIds.length > 6 ? '…' : ''}
          </div>
        )}

        <div className="flex flex-wrap gap-2 items-center no-print">
          <div className="relative">
            <Search size={14} className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search name or ID"
              className="border rounded-lg pl-8 pr-3 py-2 text-sm w-44"
            />
          </div>
          <select
            value={filterSection}
            onChange={(e) => setFilterSection(e.target.value)}
            className="border rounded-lg px-2 py-2 text-sm"
          >
            <option value="all">All sections</option>
            <option value="conventional">Conventional</option>
            <option value="islamiyya">Islamiyya</option>
            <option value="both">Both</option>
            <option value="unassigned">Needs class</option>
          </select>
          {tab === 'students' && (
            <>
              <select
                value={filterClass}
                onChange={(e) => setFilterClass(e.target.value)}
                className="border rounded-lg px-2 py-2 text-sm"
              >
                <option value="all">All classes</option>
                <option value="unassigned">No class / —</option>
                {classOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={filterIntake}
                onChange={(e) => setFilterIntake(e.target.value)}
                className="border rounded-lg px-2 py-2 text-sm"
              >
                <option value="all">All intake</option>
                <option value="fresh_intake">New intake</option>
                <option value="returning">Returning</option>
              </select>
            </>
          )}
        </div>

        {tab === 'students' && canManage && selected.size > 0 && (
          <div className="flex flex-wrap gap-2 items-center bg-white border rounded-lg p-3 no-print">
            <span className="text-sm font-medium">{selected.size} selected</span>
            <select
              value={moveTo}
              onChange={(e) => setMoveTo(e.target.value)}
              className="border rounded-lg px-2 py-2 text-sm"
            >
              <option value="">Move to class…</option>
              {convClassNames.length > 0 && (
                <optgroup label="Conventional">
                  {convClassNames.map((c) => (
                    <option key={`c-${c}`} value={c}>
                      {c}
                    </option>
                  ))}
                </optgroup>
              )}
              {islClassNames.length > 0 && (
                <optgroup label="Islamiyya">
                  {islClassNames.map((c) => (
                    <option key={`i-${c}`} value={c}>
                      {c}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
            <button
              type="button"
              disabled={!moveTo || busy}
              onClick={moveSelected}
              className="inline-flex items-center gap-1 bg-school-navy text-white px-3 py-2 rounded-lg text-sm font-semibold disabled:opacity-50"
            >
              <ArrowRightLeft size={14} /> Move
            </button>
          </div>
        )}

        <div className="hidden print:block mb-2">
          <p className="font-bold text-lg">
            Sarki Mudi Academy — {tab === 'students' ? 'Students' : 'Staff'} by ID
          </p>
        </div>

        {tab === 'students' ? (
          <div className="bg-white rounded-xl border overflow-x-auto">
            <table className="w-full text-sm min-w-[720px]">
              <thead>
                <tr className="bg-slate-50 border-b text-left text-slate-500">
                  {canManage && (
                    <th className="px-3 py-2 no-print">
                      <input
                        type="checkbox"
                        checked={
                          studentRows.length > 0 && studentRows.every((s) => selected.has(s.id))
                        }
                        onChange={toggleAllVisible}
                      />
                    </th>
                  )}
                  <th className="px-3 py-2 w-10">#</th>
                  <th className="px-3 py-2">Admission No</th>
                  <th className="px-3 py-2">Name</th>
                  <th className="px-3 py-2">Gender</th>
                  <th className="px-3 py-2">Class</th>
                  <th className="px-3 py-2">Section</th>
                  <th className="px-3 py-2">Intake</th>
                  <th className="px-3 py-2">Status</th>
                  {canManage && <th className="px-3 py-2 no-print"> </th>}
                </tr>
              </thead>
              <tbody>
                {studentRows.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-4 py-8 text-center text-slate-400">
                      —
                    </td>
                  </tr>
                ) : (
                  studentRows.map((s, i) => {
                    const bad = isUnassigned(s, allClassNameSet);
                    return (
                      <tr
                        key={s.id || s.admissionNumber}
                        className={`border-b border-slate-100 ${bad ? 'bg-amber-50/60' : ''}`}
                      >
                        {canManage && (
                          <td className="px-3 py-2 no-print">
                            <input
                              type="checkbox"
                              checked={selected.has(s.id)}
                              onChange={() => toggleOne(s.id)}
                            />
                          </td>
                        )}
                        <td className="px-3 py-2 text-slate-400">{i + 1}</td>
                        <td className="px-3 py-2 font-mono text-xs">{s.admissionNumber}</td>
                        <td className="px-3 py-2 font-medium">{s.fullName}</td>
                        <td className="px-3 py-2 capitalize">{s.gender || '—'}</td>
                        <td className="px-3 py-2">{studentClass(s) || '—'}</td>
                        <td className="px-3 py-2 capitalize">{s.section || '—'}</td>
                        <td className="px-3 py-2">
                          {s.category === 'returning' ? 'Returning' : 'New intake'}
                        </td>
                        <td className="px-3 py-2 capitalize">{s.status || 'active'}</td>
                        {canManage && (
                          <td className="px-3 py-2 no-print">
                            <button
                              type="button"
                              onClick={() => openEdit(s)}
                              className="p-1 text-slate-500 hover:text-school-navy"
                              title="Change section / class"
                            >
                              <Pencil size={14} />
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="bg-white rounded-xl border overflow-x-auto">
            <table className="w-full text-sm min-w-[640px]">
              <thead>
                <tr className="bg-slate-50 border-b text-left text-slate-500">
                  <th className="px-3 py-2 w-10">#</th>
                  <th className="px-3 py-2">Staff ID</th>
                  <th className="px-3 py-2">Name</th>
                  <th className="px-3 py-2">Gender</th>
                  <th className="px-3 py-2">Role</th>
                  <th className="px-3 py-2">Section</th>
                  <th className="px-3 py-2">Class</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {staffRows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                      —
                    </td>
                  </tr>
                ) : (
                  staffRows.map((t, i) => (
                    <tr key={t.id || t.staffId} className="border-b border-slate-100">
                      <td className="px-3 py-2 text-slate-400">{i + 1}</td>
                      <td className="px-3 py-2 font-mono text-xs">{t.staffId || t.id}</td>
                      <td className="px-3 py-2 font-medium">{t.fullName}</td>
                      <td className="px-3 py-2 capitalize">{t.gender || '—'}</td>
                      <td className="px-3 py-2 capitalize">{t.roleTag || t.jobTitle || '—'}</td>
                      <td className="px-3 py-2 capitalize">{t.section || '—'}</td>
                      <td className="px-3 py-2">{t.className || '—'}</td>
                      <td className="px-3 py-2 capitalize">{t.status || 'active'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editStu && canManage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print">
          <div className="absolute inset-0 bg-black/40" onClick={() => setEditStu(null)} />
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-3">
            <div className="flex justify-between">
              <div>
                <h2 className="font-bold text-school-navy">Change section / class</h2>
                <p className="text-sm text-slate-600">{editStu.fullName}</p>
                <p className="text-xs font-mono text-slate-400">{editStu.admissionNumber}</p>
              </div>
              <button type="button" onClick={() => setEditStu(null)}>
                <X size={20} />
              </button>
            </div>
            <div>
              <label className="text-xs text-slate-500">Section</label>
              <select
                value={editSection}
                onChange={(e) => {
                  setEditSection(e.target.value);
                  if (e.target.value === 'conventional') setEditIsl('');
                  if (e.target.value === 'islamiyya') setEditConv('');
                }}
                className="w-full border rounded-lg px-3 py-2 text-sm"
              >
                <option value="conventional">Conventional</option>
                <option value="islamiyya">Islamiyya</option>
                <option value="both">Both</option>
              </select>
            </div>
            {(editSection === 'conventional' || editSection === 'both') && (
              <div>
                <label className="text-xs text-slate-500">Conventional class</label>
                <select
                  value={editConv}
                  onChange={(e) => setEditConv(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                >
                  <option value="">—</option>
                  {convClassNames.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {(editSection === 'islamiyya' || editSection === 'both') && (
              <div>
                <label className="text-xs text-slate-500">Islamiyya class</label>
                <select
                  value={editIsl}
                  onChange={(e) => setEditIsl(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                >
                  <option value="">—</option>
                  {islClassNames.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <button
              type="button"
              disabled={editSaving}
              onClick={saveEdit}
              className="w-full bg-school-navy text-white rounded-lg py-2.5 text-sm font-semibold disabled:opacity-60"
            >
              {editSaving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </div>
      )}
    </PortalShell>
  );
}
