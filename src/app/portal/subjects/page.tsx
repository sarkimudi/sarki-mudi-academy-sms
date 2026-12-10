'use client';
import { useEffect, useState, FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import type { UserRole, Section } from '@/types';
import { sectionLabel } from '@/lib/sections';
import { BookOpen, Plus, Pencil, Trash2, X } from 'lucide-react';

type Subj = {
  id: string;
  name: string;
  section: Section;
  classes: string;
  status?: 'active' | 'inactive';
};

/** Optional starter list — only applied when user clicks "Load default subjects". Never auto-written. */
const DEFAULT_SUBJECTS: Subj[] = [
  { id: 's-math', name: 'Mathematics', section: 'conventional', classes: 'Primary 1–5', status: 'active' },
  { id: 's-eng', name: 'English', section: 'conventional', classes: 'Nursery 2 – Primary 5', status: 'active' },
  { id: 's-sci', name: 'Basic Science', section: 'conventional', classes: 'Primary 1–5', status: 'active' },
  { id: 's-ss', name: 'Social Studies', section: 'conventional', classes: 'Primary 1–5', status: 'active' },
  { id: 's-hau', name: 'Hausa', section: 'conventional', classes: 'Primary 1–5', status: 'active' },
  { id: 's-is', name: 'Islamic Studies', section: 'conventional', classes: 'Nursery – Primary 5', status: 'active' },
  { id: 's-comp', name: 'Computer', section: 'conventional', classes: 'Primary 3–5', status: 'active' },
  { id: 's-quran', name: "Qur'an", section: 'islamiyya', classes: 'Junior & Senior', status: 'active' },
  { id: 's-ar', name: 'Arabic', section: 'islamiyya', classes: 'Junior & Senior', status: 'active' },
  { id: 's-fiqh', name: 'Fiqh', section: 'islamiyya', classes: 'Junior & Senior', status: 'active' },
  { id: 's-hadith', name: 'Hadith', section: 'islamiyya', classes: 'Senior', status: 'active' },
  { id: 's-tawheed', name: 'Tawheed', section: 'islamiyya', classes: 'Junior & Senior', status: 'active' },
];

function readUrlSection(): Section | null {
  if (typeof window === 'undefined') return null;
  const s = new URLSearchParams(window.location.search).get('section');
  if (s === 'conventional' || s === 'islamiyya') return s;
  return null;
}

export default function SubjectsPage() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string; section?: Section } | null>(null);
  const [subjects, setSubjects] = useState<Subj[]>([]);
  const [backend, setBackend] = useState('');
  const [loading, setLoading] = useState(true);
  const [urlSection, setUrlSection] = useState<Section | null>(null);
  const [show, setShow] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [subjSection, setSubjSection] = useState<Section>('conventional');
  const [classes, setClasses] = useState('');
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
        if (d.section) setSubjSection(d.section);
        try {
          const res = await fetch('/api/school-data?resource=subjects');
          const data = await res.json();
          setBackend(data.backend || '');
          setSubjects(Array.isArray(data.items) ? (data.items as Subj[]) : []);
        } catch {
          setSubjects([]);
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
      <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Subjects">
        <div className="max-w-lg mx-auto space-y-4 py-10">
          <p className="text-center text-slate-600">Choose a section</p>
          <div className="grid sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => {
                router.push('/portal/subjects?section=conventional');
                setUrlSection('conventional');
              }}
              className="bg-white border rounded-xl p-6 text-left hover:border-school-navy"
            >
              <p className="font-bold text-school-navy text-lg">Conventional</p>
              <p className="text-sm text-slate-500 mt-1">Mathematics, English, Science…</p>
            </button>
            <button
              type="button"
              onClick={() => {
                router.push('/portal/subjects?section=islamiyya');
                setUrlSection('islamiyya');
              }}
              className="bg-white border rounded-xl p-6 text-left hover:border-school-navy"
            >
              <p className="font-bold text-school-navy text-lg">Islamiyya</p>
              <p className="text-sm text-slate-500 mt-1">Qur'an, Arabic, Fiqh…</p>
            </button>
          </div>
        </div>
      </PortalShell>
    );
  }

  const filtered =
    viewSection === 'all' ? subjects : subjects.filter((s) => s.section === viewSection);

  function openAdd() {
    setEditId(null);
    setName('');
    setSubjSection((viewSection === 'islamiyya' ? 'islamiyya' : 'conventional') as Section);
    setClasses('');
    setStatus('active');
    setShow(true);
  }

  function openEdit(s: Subj) {
    setEditId(s.id);
    setName(s.name);
    setSubjSection(s.section);
    setClasses(s.classes || '');
    setStatus(s.status === 'inactive' ? 'inactive' : 'active');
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
        const prev = subjects.find((s) => s.id === editId);
        const item: Subj = {
          ...(prev || { id: editId }),
          id: editId,
          name: trimmed,
          section: subjSection,
          classes: classes.trim(),
          status,
        };
        const res = await fetch('/api/school-data', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resource: 'subjects', action: 'update', id: editId, item }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not update');
        setSubjects((list) => list.map((s) => (s.id === editId ? item : s)));
        setBackend(data.backend || backend);
        setMsg('Updated');
      } else {
        const id = 'sub-' + Date.now();
        const item: Subj = {
          id,
          name: trimmed,
          section: subjSection,
          classes: classes.trim(),
          status: 'active',
        };
        const res = await fetch('/api/school-data', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resource: 'subjects', action: 'add', item }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not save');
        const saved = (data.item as Subj) || item;
        setSubjects((list) => [saved, ...list]);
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
    if (!confirm(`Delete subject "${label}"? This cannot be undone.`)) return;
    setBusy(true);
    setMsg('');
    try {
      const res = await fetch('/api/school-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resource: 'subjects', action: 'delete', id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not delete');
      setSubjects((list) => list.filter((s) => s.id !== id));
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
    if (!confirm('Add standard Conventional and Islamiyya subjects? Existing subjects are kept.')) return;
    setBusy(true);
    setMsg('');
    try {
      const existingNames = new Set(subjects.map((s) => s.name.toLowerCase()));
      const toAdd = DEFAULT_SUBJECTS.filter((s) => !existingNames.has(s.name.toLowerCase()));
      if (toAdd.length === 0) {
        setMsg('Default subjects already present');
        setBusy(false);
        setTimeout(() => setMsg(''), 2500);
        return;
      }
      const added: Subj[] = [];
      for (const item of toAdd) {
        const res = await fetch('/api/school-data', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resource: 'subjects', action: 'add', item }),
        });
        const data = await res.json();
        if (res.ok) added.push((data.item as Subj) || item);
      }
      setSubjects((list) => [...added, ...list]);
      setMsg(`Added ${added.length} subject(s)`);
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
              aria-labelledby="subject-form-title"
              className="relative bg-white w-full sm:max-w-md sm:rounded-2xl rounded-t-2xl shadow-xl flex flex-col max-h-[min(92dvh,100%)] sm:max-h-[min(90dvh,640px)]"
            >
              <div className="flex justify-between items-center gap-2 px-5 pt-4 pb-3 shrink-0 border-b border-slate-100">
                <h2 id="subject-form-title" className="font-bold text-school-navy text-lg">
                  {editId ? 'Edit subject' : 'Add subject'}
                </h2>
                <button type="button" onClick={() => setShow(false)} className="p-1.5 rounded-lg hover:bg-slate-100" aria-label="Close">
                  <X size={20} />
                </button>
              </div>
              <form onSubmit={save} className="px-5 py-4 space-y-3 overflow-y-auto flex-1 min-h-0 overscroll-contain">
                <div>
                  <label className="block text-sm font-medium mb-1">Subject name *</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full border rounded-lg px-3 py-2.5 text-sm"
                    placeholder="e.g. Mathematics or قرآن"
                    dir="auto"
                    autoFocus
                  />
                  <p className="text-xs text-slate-400 mt-1">Arabic and other languages are supported</p>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Section</label>
                  <select
                    value={subjSection}
                    onChange={(e) => setSubjSection(e.target.value as Section)}
                    disabled={!!lockedSection}
                    className="w-full border rounded-lg px-3 py-2.5 text-sm disabled:bg-slate-100"
                  >
                    <option value="conventional">Conventional</option>
                    <option value="islamiyya">Islamiyya</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Classes / levels</label>
                  <input
                    value={classes}
                    onChange={(e) => setClasses(e.target.value)}
                    className="w-full border rounded-lg px-3 py-2.5 text-sm"
                    placeholder="e.g. Primary 1–5 or Junior & Senior"
                    dir="auto"
                  />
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
                  <button type="submit" disabled={busy} className="w-full bg-school-navy text-white rounded-lg py-3 text-sm font-semibold disabled:opacity-60">
                    {busy ? 'Saving…' : 'Save'}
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
      title={viewSection === 'islamiyya' ? 'Islamiyya subjects' : viewSection === 'conventional' ? 'Conventional subjects' : 'Subjects'}
    >
      <div className="space-y-4">
        {msg && (
          <p
            className={`text-sm rounded-lg px-3 py-2 border ${
              /could not|fail|error/i.test(msg) ? 'text-red-700 bg-red-50 border-red-100' : 'text-green-700 bg-green-50 border-green-100'
            }`}
          >
            {msg}
          </p>
        )}
        {backend && (
          <p className="text-xs text-slate-400">
            Storage: {backend === 'firestore' ? 'Permanent (Firestore)' : 'Temporary — check Firebase'}
          </p>
        )}
        {!canManage && <p className="text-xs text-slate-500">View only — contact management to change subjects.</p>}

        <div className="flex flex-wrap gap-3 items-center justify-between">
          <div className="bg-white rounded-xl border px-5 py-3 flex items-center gap-3">
            <BookOpen className="text-school-navy" size={22} />
            <div>
              <p className="text-xs text-slate-500">Subjects in this section</p>
              <p className="text-xl font-bold text-school-navy">{loading ? '…' : filtered.length}</p>
            </div>
          </div>
          {canManage && (
            <div className="flex flex-wrap gap-2">
              {subjects.length === 0 && !loading && (
                <button
                  type="button"
                  onClick={loadDefaults}
                  disabled={busy}
                  className="inline-flex items-center gap-2 border border-school-navy text-school-navy font-semibold px-4 py-2 rounded-lg text-sm disabled:opacity-60"
                >
                  Load default subjects
                </button>
              )}
              <button type="button" onClick={openAdd} className="inline-flex items-center gap-2 bg-school-navy text-white font-semibold px-4 py-2 rounded-lg text-sm">
                <Plus size={18} /> Add subject
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <p className="text-sm text-slate-400 py-8 text-center">Loading subjects…</p>
        ) : filtered.length === 0 ? (
          <div className="bg-white border rounded-xl p-8 text-center text-slate-500 text-sm">
            No subjects in this section yet.
            {canManage && (
              <p className="mt-2">
                Use <strong>Add subject</strong> or <strong>Load default subjects</strong>.
              </p>
            )}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((s) => (
              <div key={s.id} className="bg-white rounded-xl border p-5">
                <div className="flex justify-between items-start gap-2">
                  <h3 className="font-bold text-school-navy text-lg" dir="auto">
                    {s.name}
                  </h3>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full capitalize shrink-0 ${
                      s.section === 'islamiyya' ? 'bg-indigo-100 text-indigo-700' : 'bg-sky-100 text-sky-700'
                    }`}
                  >
                    {sectionLabel(s.section)}
                  </span>
                </div>
                {s.classes ? (
                  <p className="text-sm text-slate-500 mt-1" dir="auto">
                    {s.classes}
                  </p>
                ) : null}
                {s.status === 'inactive' && <p className="text-xs text-amber-600 mt-2">Inactive</p>}
                {canManage && (
                  <div className="flex gap-1 mt-3">
                    <button type="button" onClick={() => openEdit(s)} className="p-1.5 border rounded-lg hover:bg-slate-50" title="Edit">
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(s.id, s.name)}
                      className="p-1.5 border rounded-lg hover:bg-red-50 text-red-600"
                      title="Remove"
                    >
                      <Trash2 size={14} />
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
