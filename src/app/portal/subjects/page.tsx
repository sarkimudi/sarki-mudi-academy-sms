'use client';
import { useEffect, useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import type { UserRole, Section } from '@/types';
import { sectionLabel } from '@/lib/sections';
import { Plus, Pencil, Trash2, X } from 'lucide-react';

type Subj = { id: string; name: string; section: Section; classes: string };

const SEED: Subj[] = [
  { id: '1', name: 'Mathematics', section: 'conventional', classes: 'Primary 1–5' },
  { id: '2', name: 'English', section: 'conventional', classes: 'Nursery 2 – Primary 5' },
  { id: '3', name: 'Basic Science', section: 'conventional', classes: 'Primary 1–5' },
  { id: '4', name: 'Social Studies', section: 'conventional', classes: 'Primary 1–5' },
  { id: '5', name: 'Hausa', section: 'conventional', classes: 'Primary 1–5' },
  { id: '6', name: 'Islamic Studies', section: 'conventional', classes: 'Nursery – Primary 5' },
  { id: '7', name: 'Computer', section: 'conventional', classes: 'Primary 3–5' },
  { id: '8', name: "Qur'an", section: 'islamiyya', classes: 'Junior & Senior' },
  { id: '9', name: 'Arabic', section: 'islamiyya', classes: 'Junior & Senior' },
  { id: '10', name: 'Fiqh', section: 'islamiyya', classes: 'Junior & Senior' },
  { id: '11', name: 'Hadith', section: 'islamiyya', classes: 'Senior' },
  { id: '12', name: 'Tawheed', section: 'islamiyya', classes: 'Junior & Senior' },
];

export default function SubjectsPage() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string; section?: Section } | null>(null);
  const [subjects, setSubjects] = useState(SEED);
  const [section, setSection] = useState<Section | 'all'>('all');
  const [show, setShow] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [subjSection, setSubjSection] = useState<Section>('conventional');
  const [classes, setClasses] = useState('');

  const canManage = session && ['super_admin', 'school_admin'].includes(session.role);

  useEffect(() => {
    fetch('/api/auth/session').then((r) => r.json()).then((d) => {
      if (!d.authenticated) router.replace('/login');
      else {
        setSession(d);
        if (d.section) setSection(d.section);
      }
    }).catch(() => router.replace('/login'));
  }, [router]);

  if (!session) return <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-400">Loading...</div>;
  const list = section === 'all' ? subjects : subjects.filter((s) => s.section === section);

  function openAdd() {
    setEditId(null);
    setName('');
    setSubjSection('conventional');
    setClasses('');
    setShow(true);
  }

  function openEdit(s: Subj) {
    setEditId(s.id);
    setName(s.name);
    setSubjSection(s.section);
    setClasses(s.classes);
    setShow(true);
  }

  function save(e: FormEvent) {
    e.preventDefault();
    if (editId) {
      setSubjects((p) => p.map((s) => (s.id === editId ? { ...s, name: name.trim(), section: subjSection, classes } : s)));
    } else {
      setSubjects((p) => [...p, { id: String(Date.now()), name: name.trim(), section: subjSection, classes }]);
    }
    setShow(false);
  }

  function remove(id: string) {
    if (!confirm('Remove this subject?')) return;
    setSubjects((p) => p.filter((s) => s.id !== id));
  }

  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Subjects">
      <div className="space-y-4">
        <div className="flex flex-wrap gap-3 justify-between">
          <select value={section} onChange={(e) => setSection(e.target.value as any)} className="border rounded-lg px-3 py-2 text-sm">
            <option value="all">Both sections</option>
            <option value="conventional">Conventional</option>
            <option value="islamiyya">Islamiyya</option>
          </select>
          {canManage && (
            <button type="button" onClick={openAdd} className="inline-flex items-center gap-2 bg-school-navy text-white font-semibold px-4 py-2 rounded-lg text-sm">
              <Plus size={18} /> Add subject
            </button>
          )}
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {list.map((s) => (
            <div key={s.id} className="bg-white rounded-xl border p-4 flex justify-between items-start gap-2">
              <div>
                <p className="font-semibold text-school-navy">{s.name}</p>
                <p className="text-xs text-slate-500 mt-1">{s.classes}</p>
              </div>
              <div className="flex flex-col items-end gap-2">
                <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${
                  s.section === 'islamiyya' ? 'bg-indigo-100 text-indigo-700' : 'bg-sky-100 text-sky-700'
                }`}>{sectionLabel(s.section)}</span>
                {canManage && (
                  <div className="flex gap-1">
                    <button type="button" onClick={() => openEdit(s)} className="p-1 border rounded hover:bg-slate-50" title="Edit">
                      <Pencil size={14} />
                    </button>
                    <button type="button" onClick={() => remove(s.id)} className="p-1 border rounded hover:bg-red-50 text-red-600" title="Remove">
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShow(false)} />
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4">
            <div className="flex justify-between">
              <h2 className="font-bold text-school-navy">{editId ? 'Edit subject' : 'Add subject'}</h2>
              <button type="button" onClick={() => setShow(false)}><X size={20} /></button>
            </div>
            <form onSubmit={save} className="space-y-3">
              <input required placeholder="Subject name" value={name} onChange={(e) => setName(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" />
              <select value={subjSection} onChange={(e) => setSubjSection(e.target.value as Section)} className="w-full border rounded-lg px-3 py-2 text-sm">
                <option value="conventional">Conventional</option>
                <option value="islamiyya">Islamiyya</option>
              </select>
              <input placeholder="Classes e.g. Primary 1–5" value={classes} onChange={(e) => setClasses(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" />
              <button type="submit" className="w-full bg-school-navy text-white rounded-lg py-2.5 text-sm font-semibold">Save</button>
            </form>
          </div>
        </div>
      )}
    </PortalShell>
  );
}
