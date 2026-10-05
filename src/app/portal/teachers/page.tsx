'use client';
import { useEffect, useState, FormEvent, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import type { UserRole, Section, ClassRecord } from '@/types';
import { Pencil, Printer, Plus, X, IdCard } from 'lucide-react';
import { StaffIdCards, type IdCardStaff } from '@/components/staff/StaffIdCards';

export type TeacherKind = 'class_teacher' | 'floating' | 'assistant';
export type TeacherSectionScope = Section | 'both';

type Teacher = {
  staffId: string;
  fullName: string;
  section: TeacherSectionScope;
  role: string;
  kind: TeacherKind;
  subjects: string;
  classes: string;
  classNames: string[];
  conventionalClass?: string;
  islamiyyaClass?: string;
  phone: string;
  salary: number;
  status: string;
  qualification?: string;
};

const QUALIFICATIONS = ['SSCE', 'NCE', 'OND', 'HND', 'B.Sc', 'B.Ed', 'B.A', 'M.Sc', 'M.Ed', 'Ph.D', 'Other'];

function kindLabel(kind: TeacherKind): string {
  if (kind === 'floating') return 'Floating teacher';
  if (kind === 'assistant') return 'Assistant teacher';
  return 'Class teacher';
}

function worksIn(t: Teacher, view: Section | 'all'): boolean {
  if (view === 'all') return true;
  if (t.section === 'both') return true;
  return t.section === view;
}

function displayClasses(t: Teacher): string {
  if (t.section === 'both' && t.kind === 'class_teacher') {
    const parts: string[] = [];
    if (t.conventionalClass) parts.push(`Con: ${t.conventionalClass}`);
    if (t.islamiyyaClass) parts.push(`Isl: ${t.islamiyyaClass}`);
    return parts.join(' · ') || t.classes;
  }
  if (t.conventionalClass && t.section === 'conventional') return t.conventionalClass;
  if (t.islamiyyaClass && t.section === 'islamiyya') return t.islamiyyaClass;
  return t.classes || t.classNames.join(', ');
}

function normalizeTeacher(t: Partial<Teacher> & { staffId?: string; id?: string; role?: string }): Teacher {
  let section: TeacherSectionScope =
    t.section === 'both' || t.section === 'islamiyya' || t.section === 'conventional'
      ? t.section
      : 'conventional';

  let kind: TeacherKind = t.kind || 'class_teacher';
  const roleLower = (t.role || '').toLowerCase();
  if (!t.kind) {
    if (roleLower.includes('float')) kind = 'floating';
    else if (roleLower.includes('assist')) kind = 'assistant';
    else kind = 'class_teacher';
  }
  if (section === 'islamiyya' && kind === 'floating') kind = 'assistant';
  if (section === 'conventional' && kind === 'assistant') kind = 'floating';
  if (section === 'both' && (kind === 'floating' || kind === 'assistant')) kind = 'class_teacher';

  let classNames: string[] = Array.isArray(t.classNames) ? t.classNames.filter(Boolean) : [];
  if (classNames.length === 0 && t.classes) {
    classNames = String(t.classes)
      .split(/[,;|/]+/)
      .map((s) => s.replace(/^(Con|Isl):\s*/i, '').trim())
      .filter(Boolean);
  }

  let conventionalClass = t.conventionalClass || '';
  let islamiyyaClass = t.islamiyyaClass || '';

  if (kind === 'class_teacher' && !conventionalClass && !islamiyyaClass && classNames.length) {
    if (section === 'islamiyya') islamiyyaClass = classNames[0];
    else if (section === 'conventional') conventionalClass = classNames[0];
    else {
      conventionalClass = classNames[0] || '';
      islamiyyaClass = classNames[1] || '';
    }
  }

  const subjects = t.subjects || (kind === 'floating' ? 'Hausa, Islamic Studies' : '');
  const classesDisplay =
    section === 'both' && kind === 'class_teacher'
      ? [conventionalClass && `Con: ${conventionalClass}`, islamiyyaClass && `Isl: ${islamiyyaClass}`]
          .filter(Boolean)
          .join(' · ')
      : conventionalClass || islamiyyaClass || classNames.join(', ');

  return {
    staffId: t.staffId || t.id || '',
    fullName: t.fullName || '',
    section,
    kind,
    role: kindLabel(kind),
    subjects,
    classNames,
    conventionalClass: conventionalClass || undefined,
    islamiyyaClass: islamiyyaClass || undefined,
    classes: classesDisplay,
    phone: t.phone || '',
    salary: Number(t.salary) || 0,
    status: t.status || 'active',
    qualification: t.qualification || '',
  };
}

function readUrlSection(): Section | null {
  if (typeof window === 'undefined') return null;
  const s = new URLSearchParams(window.location.search).get('section');
  if (s === 'conventional' || s === 'islamiyya') return s;
  return null;
}

export default function TeachersPage() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string; section?: Section } | null>(null);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [classCatalog, setClassCatalog] = useState<ClassRecord[]>([]);
  const [saveMsg, setSaveMsg] = useState('');
  const [urlSection, setUrlSection] = useState<Section | null>(null);
  const [search, setSearch] = useState('');
  const [show, setShow] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({
    fullName: '',
    kind: 'class_teacher' as TeacherKind,
    subjects: '',
    classNames: [] as string[],
    conventionalClass: '',
    islamiyyaClass: '',
    phone: '',
    salary: 0,
    status: 'active',
    section: 'conventional' as TeacherSectionScope,
    qualification: 'NCE',
  });
  const [idCardStaff, setIdCardStaff] = useState<IdCardStaff[] | null>(null);

  const canManage = session && ['super_admin', 'school_admin'].includes(session.role);
  const lockedSection = session?.section;
  const viewSection: Section | 'all' = lockedSection || urlSection || 'all';

  const conventionalClassNames = useMemo(
    () =>
      classCatalog
        .filter((c) => c.section === 'conventional' && c.status !== 'inactive')
        .map((c) => c.name)
        .sort((a, b) => a.localeCompare(b)),
    [classCatalog]
  );

  const islamiyyaClassNames = useMemo(
    () =>
      classCatalog
        .filter((c) => c.section === 'islamiyya' && c.status !== 'inactive')
        .map((c) => c.name)
        .sort((a, b) => a.localeCompare(b)),
    [classCatalog]
  );

  const multiClassNames = useMemo(() => {
    if (form.section === 'islamiyya') return islamiyyaClassNames;
    return conventionalClassNames;
  }, [form.section, conventionalClassNames, islamiyyaClassNames]);

  const kindOptions = useMemo((): { value: TeacherKind; label: string }[] => {
    if (form.section === 'both') return [{ value: 'class_teacher', label: 'Class teacher' }];
    if (form.section === 'islamiyya') {
      return [
        { value: 'class_teacher', label: 'Class teacher' },
        { value: 'assistant', label: 'Assistant teacher' },
      ];
    }
    return [
      { value: 'class_teacher', label: 'Class teacher' },
      { value: 'floating', label: 'Floating teacher' },
    ];
  }, [form.section]);

  useEffect(() => {
    setUrlSection(readUrlSection());
    const id = setInterval(() => {
      const s = readUrlSection();
      setUrlSection((prev) => (prev !== s ? s : prev));
    }, 400);
    return () => clearInterval(id);
  }, []);

  const persist = useCallback(async (list: Teacher[]) => {
    setTeachers(list);
    try {
      await fetch('/api/school-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resource: 'teachers',
          items: list.map((t) => ({
            ...t,
            id: t.staffId,
            role: kindLabel(t.kind),
            classes: displayClasses(t),
          })),
        }),
      });
      setSaveMsg('Saved');
      setTimeout(() => setSaveMsg(''), 2500);
    } catch {
      setSaveMsg('Could not save');
    }
  }, []);

  useEffect(() => {
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then(async (d) => {
        if (!d.authenticated) router.replace('/login');
        else {
          setSession(d);
          try {
            const [tres, cres] = await Promise.all([
              fetch('/api/school-data?resource=teachers'),
              fetch('/api/school-data?resource=classes'),
            ]);
            const tdata = await tres.json();
            const cdata = await cres.json();
            if (Array.isArray(cdata.items)) setClassCatalog(cdata.items as ClassRecord[]);
            if (Array.isArray(tdata.items) && tdata.items.length > 0) {
              setTeachers(tdata.items.map((t: any) => normalizeTeacher(t)));
            } else {
              setTeachers([]);
            }
          } catch {
            setTeachers([]);
          }
        }
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  if (!session) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-400">Loading...</div>;
  }

  if (!urlSection && !lockedSection) {
    return (
      <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Teachers">
        <div className="max-w-lg mx-auto space-y-4 py-10">
          <p className="text-center text-slate-600">Choose a section</p>
          <div className="grid sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => {
                router.push('/portal/teachers?section=conventional');
                setUrlSection('conventional');
              }}
              className="bg-white border rounded-xl p-6 text-left hover:border-school-navy"
            >
              <p className="font-bold text-school-navy text-lg">Conventional</p>
            </button>
            <button
              type="button"
              onClick={() => {
                router.push('/portal/teachers?section=islamiyya');
                setUrlSection('islamiyya');
              }}
              className="bg-white border rounded-xl p-6 text-left hover:border-school-navy"
            >
              <p className="font-bold text-school-navy text-lg">Islamiyya</p>
            </button>
          </div>
        </div>
      </PortalShell>
    );
  }

  let filtered = teachers.filter(
    (t) =>
      worksIn(t, viewSection) &&
      (t.fullName.toLowerCase().includes(search.toLowerCase()) ||
        t.staffId.toLowerCase().includes(search.toLowerCase()) ||
        displayClasses(t).toLowerCase().includes(search.toLowerCase()))
  );

  // Salary is only visible in Payroll (Super Admin / Proprietor) — not on staff profile

  function openEdit(t: Teacher) {
    if (!canManage) return;
    setEditId(t.staffId);
    setForm({
      fullName: t.fullName,
      kind: t.kind,
      subjects: t.subjects,
      classNames: [...t.classNames],
      conventionalClass: t.conventionalClass || '',
      islamiyyaClass: t.islamiyyaClass || '',
      phone: t.phone,
      salary: t.salary,
      status: t.status,
      section: t.section,
      qualification: t.qualification || 'NCE',
    });
    setShow(true);
  }

  function openAdd() {
    if (!canManage) return;
    setEditId(null);
    const section = (viewSection === 'islamiyya' ? 'islamiyya' : 'conventional') as TeacherSectionScope;
    setForm({
      fullName: '',
      kind: 'class_teacher',
      subjects: '',
      classNames: [],
      conventionalClass: '',
      islamiyyaClass: '',
      phone: '',
      salary: 0,
      status: 'active',
      section,
      qualification: 'NCE',
    });
    setShow(true);
  }

  function toggleMultiClass(name: string) {
    setForm((f) => {
      const has = f.classNames.includes(name);
      return {
        ...f,
        classNames: has ? f.classNames.filter((c) => c !== name) : [...f.classNames, name],
      };
    });
  }

  function onKindChange(kind: TeacherKind) {
    setForm((f) => {
      let subjects = f.subjects;
      if (kind === 'floating' && !subjects) subjects = 'Hausa, Islamic Studies';
      return { ...f, kind, subjects };
    });
  }

  function onSectionChange(section: TeacherSectionScope) {
    setForm((f) => {
      let kind = f.kind;
      if (section === 'both') kind = 'class_teacher';
      if (section === 'islamiyya' && kind === 'floating') kind = 'class_teacher';
      if (section === 'conventional' && kind === 'assistant') kind = 'class_teacher';
      return { ...f, section, kind };
    });
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!canManage) return;

    if (form.kind === 'class_teacher') {
      if (form.section === 'conventional' && !form.conventionalClass) {
        setSaveMsg('Select conventional class');
        return;
      }
      if (form.section === 'islamiyya' && !form.islamiyyaClass) {
        setSaveMsg('Select Islamiyya class');
        return;
      }
      if (form.section === 'both' && (!form.conventionalClass || !form.islamiyyaClass)) {
        setSaveMsg('Select class for both Conventional and Islamiyya');
        return;
      }
    }

    const base = {
      fullName: form.fullName.trim(),
      kind: form.kind,
      subjects:
        form.kind === 'floating' && !form.subjects.trim()
          ? 'Hausa, Islamic Studies'
          : form.subjects.trim(),
      classNames: form.kind === 'class_teacher' ? [] : form.classNames,
      conventionalClass:
        form.kind === 'class_teacher' && (form.section === 'conventional' || form.section === 'both')
          ? form.conventionalClass
          : undefined,
      islamiyyaClass:
        form.kind === 'class_teacher' && (form.section === 'islamiyya' || form.section === 'both')
          ? form.islamiyyaClass
          : undefined,
      phone: form.phone,
      status: form.status,
      section: form.section,
      qualification: form.qualification,
    };

    let next: Teacher[];
    if (editId) {
      next = teachers.map((t) =>
        t.staffId === editId
          ? normalizeTeacher({ ...t, ...base, staffId: editId, salary: t.salary }) // keep salary — edit only in Payroll
          : t
      );
    } else {
      const nums = teachers.map((t) => parseInt(t.staffId.split('/').pop() || '0', 10));
      const staffId = `SMA/STF/${String(Math.max(0, ...nums) + 1).padStart(4, '0')}`;
      next = [...teachers, normalizeTeacher({ ...base, staffId, salary: 0 })]; // set salary later in Payroll
    }
    setShow(false);
    await persist(next);
  }

  function printList() {
    const rows = filtered
      .map(
        (t, i) =>
          `<tr><td>${i + 1}</td><td>${t.staffId}</td><td>${t.fullName}</td><td>${t.qualification || ''}</td><td>${t.role}</td><td>${t.section}</td><td>${displayClasses(t)}</td><td>${t.subjects}</td><td>${t.phone}</td></tr>`
      )
      .join('');
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(`<!DOCTYPE html><html><head><title>Teachers</title>
      <style>body{font-family:system-ui;padding:24px}table{width:100%;border-collapse:collapse;font-size:12px}
      th,td{border:1px solid #ccc;padding:6px 8px;text-align:left}th{background:#f1f5f9}</style></head>
      <body><h1>Sarki Mudi Academy — Teachers</h1>
      <table><thead><tr><th>#</th><th>ID</th><th>Name</th><th>Qualification</th><th>Type</th><th>Section</th><th>Class(es)</th><th>Subjects</th><th>Phone</th></tr></thead>
      <tbody>${rows}</tbody></table><script>window.print()</script></body></html>`);
    w.document.close();
  }

  const showConClass =
    form.kind === 'class_teacher' && (form.section === 'conventional' || form.section === 'both');
  const showIslClass =
    form.kind === 'class_teacher' && (form.section === 'islamiyya' || form.section === 'both');
  const showMultiClass = form.kind === 'floating' || form.kind === 'assistant';

  function ClassSelect({
    label,
    value,
    onChange,
    options,
  }: {
    label: string;
    value: string;
    onChange: (v: string) => void;
    options: string[];
  }) {
    return (
      <div>
        <label className="block text-xs text-slate-500 mb-1">{label}</label>
        {options.length === 0 ? (
          <p className="text-xs text-amber-700 border border-amber-200 bg-amber-50 rounded-lg px-3 py-2">
            No classes yet — add them under Classes first.
          </p>
        ) : (
          <select
            required
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-full border rounded-lg px-3 py-2 text-sm"
          >
            <option value="">Select class…</option>
            {options.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        )}
      </div>
    );
  }

  return (
    <PortalShell
      role={session.role}
      fullName={session.fullName}
      userId={session.userId}
      title={viewSection === 'islamiyya' ? 'Islamiyya teachers' : 'Conventional teachers'}
    >
      <div className="space-y-4">
        {saveMsg && (
          <p className={`text-sm font-medium ${/could not|select/i.test(saveMsg) ? 'text-red-700' : 'text-green-700'}`}>{saveMsg}</p>
        )}

        <div className="flex flex-col sm:flex-row gap-3 justify-between">
          <input
            type="search"
            placeholder="Search name, ID, class..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-72 border rounded-lg px-3 py-2 text-sm"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={printList}
              className="inline-flex items-center gap-2 border px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-50"
            >
              <Printer size={16} /> Print list
            </button>
            <button
              type="button"
              disabled={filtered.length === 0}
              onClick={() =>
                setIdCardStaff(
                  filtered.map((t) => ({
                    staffId: t.staffId,
                    fullName: t.fullName,
                    role: t.role,
                    kind: t.kind,
                    section: t.section,
                    classes: displayClasses(t),
                    subjects: t.subjects,
                    phone: t.phone,
                    qualification: t.qualification,
                  }))
                )
              }
              className="inline-flex items-center gap-2 border border-school-navy/30 text-school-navy px-4 py-2 rounded-lg text-sm font-medium hover:bg-school-navy/5 disabled:opacity-40"
            >
              <IdCard size={16} /> ID cards
            </button>
            {canManage && (
              <button
                type="button"
                onClick={openAdd}
                className="inline-flex items-center gap-2 bg-school-navy text-white font-semibold px-4 py-2 rounded-lg text-sm"
              >
                <Plus size={16} /> Add teacher
              </button>
            )}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((t) => (
            <div key={t.staffId} className="bg-white rounded-xl border p-5">
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 rounded-full bg-school-navy text-school-gold flex items-center justify-center font-bold text-sm shrink-0">
                  {t.fullName
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-school-navy truncate">{t.fullName}</p>
                  <p className="text-xs font-mono text-slate-400">{t.staffId}</p>
                  <p className="text-sm text-slate-500 mt-1">
                    {t.role}
                    {t.section === 'both' ? ' · Both sections' : ''}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">{displayClasses(t)}</p>
                </div>
              </div>
              <div className="mt-3 text-xs text-slate-600 space-y-1">
                {t.qualification && (
                  <p>
                    <span className="text-slate-400">Qualification:</span> {t.qualification}
                  </p>
                )}
                {t.subjects && (
                  <p>
                    <span className="text-slate-400">Subjects:</span> {t.subjects}
                  </p>
                )}
                {t.phone && (
                  <p>
                    <span className="text-slate-400">Phone:</span> {t.phone}
                  </p>
                )}
              </div>
              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="px-2 py-0.5 rounded-full text-xs bg-green-100 text-green-700 capitalize">{t.status}</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setIdCardStaff([
                        {
                          staffId: t.staffId,
                          fullName: t.fullName,
                          role: t.role,
                          kind: t.kind,
                          section: t.section,
                          classes: displayClasses(t),
                          subjects: t.subjects,
                          phone: t.phone,
                          qualification: t.qualification,
                        },
                      ])
                    }
                    className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 border rounded-md hover:bg-slate-50 text-school-navy"
                    title="Print ID card (front & back)"
                  >
                    <IdCard size={12} /> ID
                  </button>
                  {canManage && (
                    <button
                      type="button"
                      onClick={() => openEdit(t)}
                      className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 border rounded-md hover:bg-slate-50"
                    >
                      <Pencil size={12} /> Edit
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {show && canManage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShow(false)} />
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-3 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between">
              <h2 className="font-bold text-school-navy">{editId ? 'Edit teacher' : 'Add teacher'}</h2>
              <button type="button" onClick={() => setShow(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={save} className="space-y-3">
              <input
                required
                placeholder="Full name"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full border rounded-lg px-3 py-2 text-sm"
              />

              <div>
                <label className="block text-xs text-slate-500 mb-1">Section</label>
                <select
                  value={form.section}
                  disabled={!!lockedSection}
                  onChange={(e) => onSectionChange(e.target.value as TeacherSectionScope)}
                  className="w-full border rounded-lg px-3 py-2 text-sm disabled:bg-slate-100"
                >
                  <option value="conventional">Conventional only</option>
                  <option value="islamiyya">Islamiyya only</option>
                  <option value="both">Both sections</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-500 mb-1">Type</label>
                <select
                  value={form.kind}
                  onChange={(e) => onKindChange(e.target.value as TeacherKind)}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                >
                  {kindOptions.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-500 mb-1">Qualification</label>
                <select
                  value={form.qualification}
                  onChange={(e) => setForm({ ...form, qualification: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                >
                  {QUALIFICATIONS.map((q) => (
                    <option key={q} value={q}>
                      {q}
                    </option>
                  ))}
                </select>
              </div>

              {showConClass && (
                <ClassSelect
                  label="Conventional class"
                  value={form.conventionalClass}
                  onChange={(v) => setForm({ ...form, conventionalClass: v })}
                  options={conventionalClassNames}
                />
              )}
              {showIslClass && (
                <ClassSelect
                  label="Islamiyya class"
                  value={form.islamiyyaClass}
                  onChange={(v) => setForm({ ...form, islamiyyaClass: v })}
                  options={islamiyyaClassNames}
                />
              )}
              {showMultiClass && (
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Classes (multi)</label>
                  <div className="max-h-32 overflow-y-auto border rounded-lg p-2 space-y-1">
                    {multiClassNames.length === 0 ? (
                      <p className="text-xs text-slate-400">No classes</p>
                    ) : (
                      multiClassNames.map((c) => (
                        <label key={c} className="flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            checked={form.classNames.includes(c)}
                            onChange={() => toggleMultiClass(c)}
                          />
                          {c}
                        </label>
                      ))
                    )}
                  </div>
                </div>
              )}

              <input
                placeholder="Subjects"
                value={form.subjects}
                onChange={(e) => setForm({ ...form, subjects: e.target.value })}
                className="w-full border rounded-lg px-3 py-2 text-sm"
              />
              <input
                placeholder="Phone"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full border rounded-lg px-3 py-2 text-sm"
              />
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full border rounded-lg px-3 py-2 text-sm"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
              <button type="submit" className="w-full bg-school-navy text-white rounded-lg py-2.5 text-sm font-semibold">
                Save
              </button>
            </form>
          </div>
        </div>
      )}

      {idCardStaff && (
        <StaffIdCards staff={idCardStaff} onClose={() => setIdCardStaff(null)} />
      )}
    </PortalShell>
  );
}
