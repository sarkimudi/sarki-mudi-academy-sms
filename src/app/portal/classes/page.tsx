'use client';
import { useEffect, useState, FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import type { UserRole, ClassRecord, Section } from '@/types';
import { School, Plus, Pencil, Trash2, X } from 'lucide-react';

/** Optional starter list — only applied when user clicks "Load default classes". Never auto-written. */
const DEFAULT_CLASSES: ClassRecord[] = [
  { id: 'c1', name: 'Nursery 1', section: 'conventional', level: 'nursery', classTeacher: '\u2014', studentCount: 0, status: 'active' },
  { id: 'c2', name: 'Nursery 2', section: 'conventional', level: 'nursery', classTeacher: '\u2014', studentCount: 0, status: 'active' },
  { id: 'c3', name: 'Nursery 3', section: 'conventional', level: 'nursery', classTeacher: '\u2014', studentCount: 0, status: 'active' },
  { id: 'c4', name: 'Primary 1', section: 'conventional', level: 'primary', classTeacher: '\u2014', studentCount: 0, status: 'active' },
  { id: 'c5', name: 'Primary 2', section: 'conventional', level: 'primary', classTeacher: '\u2014', studentCount: 0, status: 'active' },
  { id: 'c6', name: 'Primary 3', section: 'conventional', level: 'primary', classTeacher: '\u2014', studentCount: 0, status: 'active' },
  { id: 'c7', name: 'Primary 4', section: 'conventional', level: 'primary', classTeacher: '\u2014', studentCount: 0, status: 'active' },
  { id: 'c8', name: 'Primary 5', section: 'conventional', level: 'primary', classTeacher: '\u2014', studentCount: 0, status: 'active' },
  { id: 'i1', name: 'Islamiyya Junior', section: 'islamiyya', level: 'junior', classTeacher: '\u2014', studentCount: 0, status: 'active' },
  { id: 'i2', name: 'Islamiyya Senior', section: 'islamiyya', level: 'senior', classTeacher: '\u2014', studentCount: 0, status: 'active' },
];

type TeacherOpt = { staffId: string; fullName: string; section?: string };

function readUrlSection(): Section | null {
  if (typeof window === 'undefined') return null;
  const s = new URLSearchParams(window.location.search).get('section');
  if (s === 'conventional' || s === 'islamiyya') return s;
  return null;
}

export default function ClassesPage() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string; section?: Section } | null>(null);
  const [classes, setClasses] = useState<ClassRecord[]>([]);
  const [teachers, setTeachers] = useState<TeacherOpt[]>([]);
  const [backend, setBackend] = useState('');
  const [loading, setLoading] = useState(true);
  const [urlSection, setUrlSection] = useState<Section | null>(null);
  const [show, setShow] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [level, setLevel] = useState('primary');
  const [classSection, setClassSection] = useState<Section>('conventional');
  const [classTeacher, setClassTeacher] = useState('');
  const [status, setStatus] = useState<'active' | 'inactive'>('active');
  const [msg, setMsg] = useState('');
  const [mounted, setMounted] = useState(false);
  const [busy, setBusy] = useState(false);

  const canManage = session && ['super_admin', 'school_admin'].includes(session.role);
  const lockedSection = session?.section;
  const viewSection: Section | 'all' = lockedSection || urlSection || 'all';

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setUrlSection(readUrlSection());
    const id = setInterval(() => {
      const s = readUrlSection();
      setUrlSection((prev) => (prev !== s ? s : prev));
    }, 400);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then(async (d) => {
        if (!d.authenticated) {
          router.replace('/login');
          return;
        }
        setSession(d);
        if (d.section) setClassSection(d.section);
        try {
          const [cres, tres] = await Promise.all([
            fetch('/api/school-data?resource=classes'),
            fetch('/api/school-data?resource=teachers'),
          ]);
          const cdata = await cres.json();
          const tdata = await tres.json();
          setBackend(cdata.backend || '');
          // Never re-seed. Empty list means empty — deleted classes stay gone.
          setClasses(Array.isArray(cdata.items) ? (cdata.items as ClassRecord[]) : []);
          if (Array.isArray(tdata.items)) {
            setTeachers(
              tdata.items.map((t: { staffId?: string; id?: string; fullName?: string; section?: string }) => ({
                staffId: t.staffId || t.id || '',
                fullName: t.fullName || '',
                section: t.section,
              }))
            );
          }
        } catch {
          setClasses([]);
        }
        setLoading(false);
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  if (!session) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-400">Loading...</div>;
  }

  if (!urlSection && !lockedSection) {
    return (
      <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Classes">
        <div className="max-w-lg mx-auto space-y-4 py-10">
          <p className="text-center text-slate-600">Choose a section</p>
          <div className="grid sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => {
                router.push('/portal/classes?section=conventional');
                setUrlSection('conventional');
              }}
              className="bg-white border rounded-xl p-6 text-left hover:border-school-navy"
            >
              <p className="font-bold text-school-navy text-lg">Conventional</p>
            </button>
            <button
              type="button"
              onClick={() => {
                router.push('/portal/classes?section=islamiyya');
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

  let filtered = classes;
  if (viewSection !== 'all') filtered = filtered.filter((c) => c.section === viewSection);

  const teacherOptions = teachers.filter(
    (t) => !viewSection || viewSection === 'all' || !t.section || t.section === viewSection || t.section === 'both'
  );

  const totalStudents = filtered.reduce((s, c) => s + (c.studentCount || 0), 0);

  function openAdd() {
    setEditId(null);
    setName('');
    setLevel(viewSection === 'islamiyya' ? 'junior' : 'primary');
    setClassSection((viewSection === 'islamiyya' ? 'islamiyya' : 'conventional') as Section);
    setClassTeacher('');
    setStatus('active');
    setShow(true);
  }

  function openEdit(c: ClassRecord) {
    setEditId(c.id);
    setName(c.name);
    setLevel(c.level);
    setClassSection(c.section);
    setClassTeacher(c.classTeacher === '\u2014' ? '' : c.classTeacher || '');
    setStatus(c.status);
    setShow(true);
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!canManage || busy) return;
    const trimmed = name.trim();
    if (!trimmed) return;
    setBusy(true);
    setMsg('');
    try {
      if (editId) {
        const prev = classes.find((c) => c.id === editId);
        const item: ClassRecord = {
          ...(prev || { id: editId, studentCount: 0 }),
          id: editId,
          name: trimmed,
          level,
          section: classSection,
          classTeacher: classTeacher.trim() || '\u2014',
          status,
        };
        const res = await fetch('/api/school-data', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resource: 'classes', action: 'update', id: editId, item }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not update');
        setClasses((list) => list.map((c) => (c.id === editId ? item : c)));
        setBackend(data.backend || backend);
        setMsg('Updated');
      } else {
        const id = 'c' + Date.now();
        const item: ClassRecord = {
          id,
          name: trimmed,
          level,
          section: classSection,
          classTeacher: classTeacher.trim() || '\u2014',
          studentCount: 0,
          status: 'active',
        };
        const res = await fetch('/api/school-data', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resource: 'classes', action: 'add', item }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not save');
        const saved = (data.item as ClassRecord) || item;
        setClasses((list) => [saved, ...list]);
        setBackend(data.backend || backend);
        setMsg('Saved');
      }
      setShow(false);
      setTimeout(() => setMsg(''), 2500);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Could not save');
    }
    setBusy(false);
  }

  async function remove(id: string, label: string) {
    if (!canManage || busy) return;
    if (!confirm(`Delete class "${label}"? This cannot be undone.`)) return;
    setBusy(true);
    setMsg('');
    try {
      // Real Firestore delete — not upsert of remaining rows
      const res = await fetch('/api/school-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resource: 'classes', action: 'delete', id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not delete');
      setClasses((list) => list.filter((c) => c.id !== id));
      setBackend(data.backend || backend);
      setMsg('Deleted');
      setTimeout(() => setMsg(''), 2500);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Could not delete');
    }
    setBusy(false);
  }

  async function loadDefaults() {
    if (!canManage || busy) return;
    if (!confirm('Add the standard Nursery / Primary / Islamiyya classes? Existing classes are kept.')) return;
    setBusy(true);
    setMsg('');
    try {
      const existingNames = new Set(classes.map((c) => c.name.toLowerCase()));
      const toAdd = DEFAULT_CLASSES.filter((c) => !existingNames.has(c.name.toLowerCase()));
      if (toAdd.length === 0) {
        setMsg('Default classes already present');
        setBusy(false);
        setTimeout(() => setMsg(''), 2500);
        return;
      }
      const added: ClassRecord[] = [];
      for (const item of toAdd) {
        const res = await fetch('/api/school-data', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resource: 'classes', action: 'add', item }),
        });
        const data = await res.json();
        if (res.ok) added.push((data.item as ClassRecord) || item);
      }
      setClasses((list) => [...added, ...list]);
      setMsg(`Added ${added.length} class(es)`);
      setTimeout(() => setMsg(''), 3000);
    } catch {
      setMsg('Could not add defaults');
    }
    setBusy(false);
  }

  const modal =
    show && canManage && mounted
      ? createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4"
            style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
          >
            <div className="absolute inset-0 bg-black/45" onClick={() => setShow(false)} aria-hidden />
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="class-form-title"
              className="relative bg-white w-full sm:max-w-md sm:rounded-2xl rounded-t-2xl shadow-xl flex flex-col max-h-[min(92dvh,100%)] sm:max-h-[min(90dvh,640px)]"
            >
              <div className="flex justify-between items-center gap-2 px-5 pt-4 pb-3 shrink-0 border-b border-slate-100">
                <h2 id="class-form-title" className="font-bold text-school-navy text-lg">
                  {editId ? 'Edit class' : 'Add class'}
                </h2>
                <button
                  type="button"
                  onClick={() => setShow(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-100"
                  aria-label="Close"
                >
                  <X size={20} />
                </button>
              </div>
              <form onSubmit={save} className="px-5 py-4 space-y-3 overflow-y-auto flex-1 min-h-0 overscroll-contain">
                <div>
                  <label className="block text-sm font-medium mb-1">Class name *</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full border rounded-lg px-3 py-2.5 text-sm"
                    placeholder="e.g. Primary 1"
                    autoFocus
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium mb-1">Level</label>
                    <select
                      value={level}
                      onChange={(e) => setLevel(e.target.value)}
                      className="w-full border rounded-lg px-3 py-2.5 text-sm"
                    >
                      <option value="nursery">Nursery</option>
                      <option value="primary">Primary</option>
                      <option value="junior">Junior</option>
                      <option value="senior">Senior</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Section</label>
                    <select
                      value={classSection}
                      onChange={(e) => setClassSection(e.target.value as Section)}
                      disabled={!!lockedSection}
                      className="w-full border rounded-lg px-3 py-2.5 text-sm disabled:bg-slate-100"
                    >
                      <option value="conventional">Conventional</option>
                      <option value="islamiyya">Islamiyya</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Class teacher</label>
                  <select
                    value={classTeacher}
                    onChange={(e) => setClassTeacher(e.target.value)}
                    className="w-full border rounded-lg px-3 py-2.5 text-sm"
                  >
                    <option value="">\u2014 Select teacher \u2014</option>
                    {teacherOptions.map((t) => (
                      <option key={t.staffId} value={t.fullName}>
                        {t.fullName} ({t.staffId})
                      </option>
                    ))}
                  </select>
                  {teacherOptions.length === 0 && (
                    <p className="text-xs text-slate-400 mt-1">No teachers loaded yet \u2014 add teachers first.</p>
                  )}
                </div>
                {editId && (
                  <div>
                    <label className="block text-sm font-medium mb-1">Status</label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as 'active' | 'inactive')}
                      className="w-full border rounded-lg px-3 py-2.5 text-sm"
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>
                )}
                <div className="pt-1 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full bg-school-navy text-white rounded-lg py-3 text-sm font-semibold disabled:opacity-60"
                  >
                    {busy ? 'Saving\u2026' : 'Save'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <PortalShell
      role={session.role}
      fullName={session.fullName}
      userId={session.userId}
      title={viewSection === 'islamiyya' ? 'Islamiyya classes' : 'Conventional classes'}
    >
      <div className="space-y-4">
        {msg && (
          <p
            className={`text-sm rounded-lg px-3 py-2 border ${
              /could not|fail|error/i.test(msg)
                ? 'text-red-700 bg-red-50 border-red-100'
                : 'text-green-700 bg-green-50 border-green-100'
            }`}
          >
            {msg}
          </p>
        )}
        {backend && (
          <p className="text-xs text-slate-400">
            Storage: {backend === 'firestore' ? 'Permanent (Firestore)' : 'Temporary \u2014 check Firebase'}
          </p>
        )}
        {!canManage && (
          <p className="text-xs text-slate-500">View only \u2014 contact management to change classes.</p>
        )}
        <div className="flex flex-wrap gap-3 items-center justify-between">
          <div className="bg-white rounded-xl border px-5 py-3 flex items-center gap-3">
            <School className="text-school-navy" size={22} />
            <div>
              <p className="text-xs text-slate-500">Classes \u00b7 Students</p>
              <p className="text-xl font-bold text-school-navy">
                {loading ? '\u2026' : (
                  <>
                    {filtered.length} \u00b7 {totalStudents}
                  </>
                )}
              </p>
            </div>
          </div>
          {canManage && (
            <div className="flex flex-wrap gap-2">
              {classes.length === 0 && !loading && (
                <button
                  type="button"
                  onClick={loadDefaults}
                  disabled={busy}
                  className="inline-flex items-center gap-2 border border-school-navy text-school-navy font-semibold px-4 py-2 rounded-lg text-sm disabled:opacity-60"
                >
                  Load default classes
                </button>
              )}
              <button
                type="button"
                onClick={openAdd}
                className="inline-flex items-center gap-2 bg-school-navy text-white font-semibold px-4 py-2 rounded-lg text-sm"
              >
                <Plus size={18} /> Add class
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <p className="text-sm text-slate-400 py-8 text-center">Loading classes\u2026</p>
        ) : filtered.length === 0 ? (
          <div className="bg-white border rounded-xl p-8 text-center text-slate-500 text-sm">
            No classes in this section yet.
            {canManage && (
              <p className="mt-2">Use <strong>Add class</strong> or <strong>Load default classes</strong>.</p>
            )}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((c) => (
              <div key={c.id} className="bg-white rounded-xl border p-5">
                <div className="flex justify-between items-start gap-2">
                  <h3 className="font-bold text-school-navy text-lg">{c.name}</h3>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full capitalize ${
                      c.section === 'islamiyya' ? 'bg-indigo-100 text-indigo-700' : 'bg-sky-100 text-sky-700'
                    }`}
                  >
                    {c.section}
                  </span>
                </div>
                <p className="text-sm text-slate-500 mt-1 capitalize">{c.level}</p>
                <div className="mt-3 text-sm space-y-1">
                  <p>
                    <span className="text-slate-400">Class teacher:</span> {c.classTeacher || '\u2014'}
                  </p>
                  <p>
                    <span className="text-slate-400">Status:</span>{' '}
                    <span className={c.status === 'active' ? 'text-green-700' : 'text-slate-500'}>{c.status}</span>
                  </p>
                </div>
                {canManage && (
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(c)}
                      className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 border rounded-md hover:bg-slate-50"
                    >
                      <Pencil size={12} /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(c.id, c.name)}
                      disabled={busy}
                      className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 border rounded-md hover:bg-red-50 text-red-600 disabled:opacity-50"
                    >
                      <Trash2 size={12} /> Delete
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
      {modal}
    </PortalShell>
  );
}
