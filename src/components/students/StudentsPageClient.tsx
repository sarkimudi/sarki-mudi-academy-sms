'use client';
import { useEffect, useState, FormEvent, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import type { UserRole, Section } from '@/types';
import { Plus, Search, X, Pencil, ChevronLeft, Users, School, Trash2, Printer } from 'lucide-react';
import { StudentImportButton } from '@/components/students/StudentImportButton';
import { StudentIdCards } from '@/components/students/StudentIdCards';

interface S {
  id: string; admissionNumber: string; fullName: string; gender: string; className: string;
  conventionalClass?: string; islamiyyaClass?: string; category: string; status: string;
  admissionDate: string; section?: string; parentName?: string; parentPhone?: string; phone?: string;
  dateOfBirth?: string; address?: string; photoUrl?: string;
}

function inClass(s: S, cn: string, view: Section | 'all') {
  if (!cn) return false;
  if (view === 'conventional') return s.conventionalClass === cn || ((s.section === 'conventional' || s.section === 'both' || !s.section) && s.className === cn);
  if (view === 'islamiyya') return s.islamiyyaClass === cn || ((s.section === 'islamiyya' || s.section === 'both') && s.className === cn);
  return s.className === cn || s.conventionalClass === cn || s.islamiyyaClass === cn;
}

function withTimeout<T>(p: Promise<T>, ms = 10000): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), ms);
    p.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
  });
}

export function StudentsPageClient() {
  const router = useRouter();
  const [urlSection, setUrlSection] = useState<Section | null>(null);
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string; section?: Section } | null>(null);
  const [students, setStudents] = useState<S[]>([]);
  const [classNames, setClassNames] = useState<{ conventional: string[]; islamiyya: string[] }>({ conventional: [], islamiyya: [] });
  const [selectedClass, setSelectedClass] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [idCards, setIdCards] = useState<S[] | null>(null);
  const [msg, setMsg] = useState('');
  const [show, setShow] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [fullName, setFullName] = useState('');
  const [gender, setGender] = useState('male');
  const [category, setCategory] = useState('fresh_intake');
  const [section, setSection] = useState('conventional');
  const [convClass, setConvClass] = useState('');
  const [islClass, setIslClass] = useState('');
  const [status, setStatus] = useState('active');
  const [parentName, setParentName] = useState('');
  const [phone, setPhone] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [address, setAddress] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoPreview, setPhotoPreview] = useState('');
  const [saving, setSaving] = useState(false);
  const [showBulk, setShowBulk] = useState(false);
  const [bSec, setBSec] = useState('');
  const [bConv, setBConv] = useState('');
  const [bIsl, setBIsl] = useState('');
  const [bStatus, setBStatus] = useState('');
  const [bGender, setBGender] = useState('');
  const [bulkSaving, setBulkSaving] = useState(false);
  const [showMultiAdd, setShowMultiAdd] = useState(false);
  const [multiNames, setMultiNames] = useState('');
  const [multiGender, setMultiGender] = useState('male');
  const [multiSec, setMultiSec] = useState('conventional');
  const [multiConv, setMultiConv] = useState('');
  const [multiIsl, setMultiIsl] = useState('');
  const [multiSaving, setMultiSaving] = useState(false);

  const canManage = session && ['super_admin', 'school_admin', 'staff_admin', 'teacher'].includes(session.role);
  const canImport = session && ['super_admin', 'school_admin'].includes(session.role);
  const isTeacher = session?.role === 'teacher';
  const locked = session?.section;
  const view: Section | 'all' = locked || urlSection || 'all';

  const saveOne = useCallback(async (item: S, isNew: boolean) => {
    const body = isNew ? { resource: 'students', action: 'add', item } : { resource: 'students', action: 'update', id: item.id, item };
    const res = await withTimeout(fetch('/api/school-data', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }));
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Save failed');
  }, []);

  function openAdd() {
    setEditId(null);
    setFullName('');
    setGender('male');
    setCategory('fresh_intake');
    setStatus('active');
    setParentName('');
    setPhone('');
    setDateOfBirth('');
    setAddress('');
    setPhotoUrl('');
    setPhotoPreview('');
    const sec = locked || (view === 'islamiyya' ? 'islamiyya' : view === 'conventional' ? 'conventional' : section) || 'conventional';
    setSection(sec);
    if (selectedClass) {
      if (sec === 'islamiyya' || view === 'islamiyya') {
        setIslClass(selectedClass);
        setConvClass('');
      } else if (sec === 'both') {
        setConvClass(selectedClass);
        setIslClass(selectedClass);
      } else {
        setConvClass(selectedClass);
        setIslClass('');
      }
    } else {
      setConvClass('');
      setIslClass('');
    }
    setShow(true);
  }

  function openMultiAdd() {
    const sec = locked || (view === 'islamiyya' ? 'islamiyya' : 'conventional');
    setMultiSec(sec);
    setMultiGender('male');
    setMultiNames('');
    if (selectedClass) {
      if (sec === 'islamiyya') { setMultiIsl(selectedClass); setMultiConv(''); }
      else { setMultiConv(selectedClass); setMultiIsl(''); }
    } else { setMultiConv(''); setMultiIsl(''); }
    setShowMultiAdd(true);
  }

  async function saveMultiAdd() {
    const names = multiNames.split(/\n/).map((n) => n.trim()).filter(Boolean);
    if (!names.length) { setMsg('Enter at least one name (one per line)'); return; }
    let sec = locked || multiSec;
    let cc = multiConv.trim();
    let ic = multiIsl.trim();
    if (sec === 'conventional') ic = '';
    if (sec === 'islamiyya') cc = '';
    const primary = sec === 'islamiyya' ? ic : sec === 'both' ? (cc || ic) : cc;
    if (!primary) { setMsg('Select a class for the batch'); return; }
    setMultiSaving(true);
    const used = new Set<number>();
    for (const s of students) {
      const m = String(s.admissionNumber || '').match(/\/(\d+)$/);
      if (m) used.add(+m[1]);
    }
    let n = 1;
    const createdList: S[] = [];
    let ok = 0;
    for (const name of names) {
      while (used.has(n)) n++;
      used.add(n);
      const adm = `SMA/STU/${String(n).padStart(4, '0')}`;
      n++;
      const created: S = {
        id: adm, admissionNumber: adm, admissionDate: new Date().toISOString().slice(0, 10),
        status: 'active', fullName: name, gender: multiGender, category: 'fresh_intake', section: sec,
        className: primary,
        conventionalClass: sec === 'conventional' || sec === 'both' ? cc || undefined : undefined,
        islamiyyaClass: sec === 'islamiyya' || sec === 'both' ? ic || undefined : undefined,
      };
      try { await saveOne(created, true); createdList.push(created); ok++; } catch (err) {
        setMsg(err instanceof Error ? err.message : 'Save failed');
      }
    }
    if (createdList.length) setStudents((p) => [...createdList, ...p]);
    setMultiSaving(false); setShowMultiAdd(false);
    setMsg(ok ? `Added ${ok} student(s)` : 'No students added');
    setTimeout(() => setMsg(''), 3000);
  }

  function openEdit(s: S) {
    setEditId(s.id);
    setFullName(s.fullName);
    setGender(s.gender);
    setCategory(s.category || 'fresh_intake');
    const sec = s.section || 'conventional';
    setSection(sec);
    let cc = s.conventionalClass || '';
    let ic = s.islamiyyaClass || '';
    if (!cc && !ic && s.className && s.className !== '\u2014') {
      if (sec === 'islamiyya') ic = s.className;
      else if (sec === 'both') { cc = s.className; ic = s.className; }
      else cc = s.className;
    }
    setConvClass(cc);
    setIslClass(ic);
    setStatus(s.status || 'active');
    setParentName(s.parentName || '');
    setPhone(s.phone || s.parentPhone || '');
    setDateOfBirth(s.dateOfBirth || '');
    setAddress(s.address || '');
    setPhotoUrl(s.photoUrl || '');
    setPhotoPreview(s.photoUrl || '');
    setShow(true);
  }

  useEffect(() => {
    const s = new URLSearchParams(window.location.search).get('section');
    if (s === 'conventional' || s === 'islamiyya') setUrlSection(s);
  }, []);
  useEffect(() => { setSelectedIds(new Set()); }, [selectedClass, search]);

  useEffect(() => {
    withTimeout(fetch('/api/auth/session')).then(r => r.json()).then(async d => {
      if (!d.authenticated) return router.replace('/login');
      setSession(d);
      const [sRes, cRes] = await Promise.all([
        withTimeout(fetch('/api/school-data?resource=students')),
        withTimeout(fetch('/api/school-data?resource=classes')),
      ]);
      const sData = await sRes.json(); const cData = await cRes.json();
      const conv: string[] = []; const isl: string[] = [];
      for (const c of cData.items || []) {
        if (c.status === 'inactive') continue;
        const n = String(c.name || '').trim(); if (!n) continue;
        if (c.section === 'islamiyya') { if (!isl.includes(n)) isl.push(n); } else if (!conv.includes(n)) conv.push(n);
      }
      setClassNames({ conventional: conv, islamiyya: isl });
      setStudents(Array.isArray(sData.items) ? sData.items : []);
    }).catch(() => router.replace('/login'));
  }, [router]);

  const classList = useMemo(() => view === 'islamiyya' ? classNames.islamiyya : view === 'conventional' ? classNames.conventional : [...classNames.conventional, ...classNames.islamiyya], [view, classNames]);
  const scoped = useMemo(() => {
    if (view === 'conventional') return students.filter(s => s.section === 'conventional' || s.section === 'both' || !s.section);
    if (view === 'islamiyya') return students.filter(s => s.section === 'islamiyya' || s.section === 'both');
    return students;
  }, [students, view]);
  const counts = useMemo(() => {
    const m: Record<string, number> = {};
    for (const c of classList) m[c] = 0;
    for (const s of scoped) for (const c of classList) if (inClass(s, c, view === 'all' ? 'all' : view)) m[c] = (m[c] || 0) + 1;
    return m;
  }, [scoped, classList, view]);
  const list = useMemo(() => {
    if (!selectedClass) return [];
    let L = scoped.filter(s => inClass(s, selectedClass, view === 'all' ? 'all' : view));
    if (search.trim()) { const q = search.toLowerCase(); L = L.filter(s => s.fullName.toLowerCase().includes(q) || s.admissionNumber.toLowerCase().includes(q)); }
    return L;
  }, [selectedClass, scoped, search, view]);

  async function applyBulk() {
    if (!selectedIds.size || (!bSec && !bConv && !bIsl && !bStatus && !bGender)) { setMsg('Choose a field to update'); return; }
    setBulkSaving(true); let ok = 0; const next = [...students];
    for (const id of Array.from(selectedIds)) {
      const i = next.findIndex(s => s.id === id); if (i < 0) continue;
      const p = next[i]; let sec = bSec || p.section || 'conventional'; if (locked) sec = locked;
      let cc = bConv !== '' ? bConv : (p.conventionalClass || ''); let ic = bIsl !== '' ? bIsl : (p.islamiyyaClass || '');
      if (sec === 'conventional') ic = ''; if (sec === 'islamiyya') cc = '';
      const primary = sec === 'islamiyya' ? ic || '\u2014' : sec === 'both' ? cc || ic || '\u2014' : cc || '\u2014';
      const u: S = { ...p, section: sec, className: primary, conventionalClass: sec === 'conventional' || sec === 'both' ? cc || undefined : undefined, islamiyyaClass: sec === 'islamiyya' || sec === 'both' ? ic || undefined : undefined, status: bStatus || p.status, gender: bGender || p.gender };
      try { await saveOne(u, false); next[i] = u; ok++; } catch {}
    }
    setStudents(next); setBulkSaving(false); setShowBulk(false); setSelectedIds(new Set()); setMsg(`Updated ${ok}`); setTimeout(() => setMsg(''), 3000);
  }

  async function save(e: FormEvent) {
    e.preventDefault(); if (!fullName.trim()) return;
    let sec = locked || section; let cc = convClass.trim(); let ic = islClass.trim();
    if (sec === 'conventional') ic = ''; if (sec === 'islamiyya') cc = '';
    const primary = sec === 'islamiyya' ? ic : sec === 'both' ? (cc || ic) : cc;
    if (!primary) {
      setMsg('Select a class before saving');
      return;
    }
    setSaving(true);
    try {
      if (editId) {
        const prev = students.find(s => s.id === editId)!;
        const u: S = { ...prev, fullName: fullName.trim(), gender, category, section: sec, status, className: primary, conventionalClass: sec === 'conventional' || sec === 'both' ? cc || undefined : undefined, islamiyyaClass: sec === 'islamiyya' || sec === 'both' ? ic || undefined : undefined, parentName: parentName || undefined, phone: phone || undefined, parentPhone: phone || undefined, dateOfBirth: dateOfBirth || undefined, address: address || undefined, photoUrl: photoUrl || undefined };
        await saveOne(u, false); setStudents(p => p.map(s => s.id === editId ? u : s));
      } else {
        const used = new Set<number>(); for (const s of students) { const m = String(s.admissionNumber || '').match(/\/(\d+)$/); if (m) used.add(+m[1]); }
        let n = 1; while (used.has(n)) n++; const adm = `SMA/STU/${String(n).padStart(4, '0')}`;
        const created: S = { id: adm, admissionNumber: adm, admissionDate: new Date().toISOString().slice(0, 10), status: 'active', fullName: fullName.trim(), gender, category, section: sec, className: primary, conventionalClass: sec === 'conventional' || sec === 'both' ? cc || undefined : undefined, islamiyyaClass: sec === 'islamiyya' || sec === 'both' ? ic || undefined : undefined, parentName: parentName || undefined, phone: phone || undefined, dateOfBirth: dateOfBirth || undefined, address: address || undefined, photoUrl: photoUrl || undefined };
        await saveOne(created, true); setStudents(p => [created, ...p]);
      }
      setMsg('Saved'); setShow(false);
    } catch (err) { setMsg(err instanceof Error ? err.message : 'Save failed'); }
    setSaving(false);
  }

  if (!session) return <div className="min-h-screen flex items-center justify-center text-slate-400">Loading...</div>;
  if (!urlSection && !locked) {
    return (
      <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Students">
        <div className="max-w-lg mx-auto grid sm:grid-cols-2 gap-4 py-10">
          <button type="button" onClick={() => { router.push('/portal/students?section=conventional'); setUrlSection('conventional'); }} className="bg-white border rounded-xl p-6 text-left"><School className="text-school-navy mb-2" /><p className="font-semibold">Conventional</p></button>
          <button type="button" onClick={() => { router.push('/portal/students?section=islamiyya'); setUrlSection('islamiyya'); }} className="bg-white border rounded-xl p-6 text-left"><Users className="text-school-navy mb-2" /><p className="font-semibold">Islamiyya</p></button>
        </div>
      </PortalShell>
    );
  }

  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Students">
      <div className="space-y-4">
        {msg && <p className="text-sm text-green-700 font-medium">{msg}</p>}
        {!selectedClass ? (
          <>
            <div className="flex flex-wrap gap-2 justify-between">
              {!locked && <button type="button" onClick={() => { router.push('/portal/students'); setUrlSection(null); }} className="text-sm text-slate-500 flex items-center gap-1"><ChevronLeft size={16} /> Sections</button>}
              <div className="flex gap-2 ml-auto">{canImport && <StudentImportButton />}{canManage && <button type="button" onClick={openAdd} className="bg-school-navy text-white px-4 py-2 rounded-lg text-sm font-semibold inline-flex items-center gap-2"><Plus size={16} /> Add</button>}{canManage && <button type="button" onClick={openMultiAdd} className="border border-school-navy text-school-navy px-4 py-2 rounded-lg text-sm font-semibold">Add several</button>}</div>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {classList.map(c => <button key={c} type="button" onClick={() => setSelectedClass(c)} className="bg-white border rounded-xl p-4 text-left"><p className="font-semibold text-school-navy">{c}</p><p className="text-sm text-slate-500">{counts[c] || 0} students</p></button>)}
            </div>
          </>
        ) : (
          <>
            <div className="flex flex-wrap gap-2 items-center justify-between">
              <button type="button" onClick={() => setSelectedClass(null)} className="text-sm text-slate-500 flex items-center gap-1"><ChevronLeft size={16} /> Classes</button>
              <div className="flex gap-2">{canImport && <StudentImportButton />}{canManage && <button type="button" onClick={openAdd} className="bg-school-navy text-white px-4 py-2 rounded-lg text-sm font-semibold inline-flex items-center gap-2"><Plus size={16} /> Add</button>}{canManage && <button type="button" onClick={openMultiAdd} className="border border-school-navy text-school-navy px-4 py-2 rounded-lg text-sm font-semibold">Add several</button>}</div>
            </div>
            <h2 className="text-lg font-semibold">{selectedClass}</h2>
            <div className="flex flex-wrap gap-2 items-center justify-between">
              <div className="relative max-w-sm flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search" className="w-full pl-9 pr-3 py-2 border rounded-lg text-sm" /></div>
              {canManage && selectedIds.size > 0 && (
                <div className="flex flex-wrap gap-2 items-center">
                  <span className="text-sm">{selectedIds.size} selected</span>
                  <button type="button" onClick={() => setShowBulk(true)} className="bg-school-navy text-white px-3 py-1.5 rounded-lg text-sm font-semibold">Edit selected</button>
                  <button type="button" onClick={() => setIdCards(list.filter(s => selectedIds.has(s.id)))} className="border border-school-navy text-school-navy px-3 py-1.5 rounded-lg text-sm font-semibold inline-flex items-center gap-1"><Printer size={14} /> ID cards</button>
                  {!isTeacher && <button type="button" onClick={async () => { if (!confirm(`Remove ${selectedIds.size}?`)) return; for (const id of Array.from(selectedIds)) await fetch('/api/school-data', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ resource: 'students', action: 'delete', id }) }); setStudents(p => p.filter(s => !selectedIds.has(s.id))); setSelectedIds(new Set()); }} className="border border-red-300 text-red-700 px-3 py-1.5 rounded-lg text-sm font-semibold">Delete</button>}
                </div>
              )}
            </div>
            <div className="overflow-x-auto bg-white border rounded-xl">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left"><tr>
                  {canManage && <th className="px-3 py-2"><input type="checkbox" checked={list.length > 0 && list.every(s => selectedIds.has(s.id))} onChange={() => setSelectedIds(list.every(s => selectedIds.has(s.id)) ? new Set() : new Set(list.map(s => s.id)))} /></th>}
                  <th className="px-3 py-2">Adm No</th><th className="px-3 py-2">Name</th><th className="px-3 py-2">Gender</th><th className="px-3 py-2">Section</th>
                  {canManage && <th className="px-3 py-2">Actions</th>}
                </tr></thead>
                <tbody>
                  {list.map(s => (
                    <tr key={s.id} className={`border-t ${selectedIds.has(s.id) ? 'bg-emerald-50/60' : ''}`}>
                      {canManage && <td className="px-3 py-2"><input type="checkbox" checked={selectedIds.has(s.id)} onChange={() => setSelectedIds(prev => { const n = new Set(prev); n.has(s.id) ? n.delete(s.id) : n.add(s.id); return n; })} /></td>}
                      <td className="px-3 py-2 font-mono text-xs">{s.admissionNumber}</td>
                      <td className="px-3 py-2">{s.fullName}</td>
                      <td className="px-3 py-2 capitalize">{s.gender}</td>
                      <td className="px-3 py-2 capitalize">{s.section || '\u2014'}</td>
                      {canManage && <td className="px-3 py-2"><div className="flex gap-1">
                        <button type="button" onClick={() => openEdit(s)} className="p-1 text-slate-500"><Pencil size={14} /></button>
                        <button type="button" onClick={() => setIdCards([s])} className="p-1 text-slate-500" title="ID card"><Printer size={14} /></button>
                        {!isTeacher && <button type="button" onClick={async () => { if (!confirm(`Remove ${s.fullName}?`)) return; await fetch('/api/school-data', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ resource: 'students', action: 'delete', id: s.id }) }); setStudents(p => p.filter(x => x.id !== s.id)); }} className="p-1 text-slate-500"><Trash2 size={14} /></button>}
                      </div></td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {idCards && idCards.length > 0 && <StudentIdCards students={idCards} onClose={() => setIdCards(null)} />}

        {showMultiAdd && canManage && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="text-lg font-bold text-school-navy">Add several students</h2>
                <button type="button" onClick={() => setShowMultiAdd(false)}><X size={20} /></button>
              </div>
              <p className="text-sm text-slate-500">One full name per line. Same class and section for the batch.</p>
              <textarea value={multiNames} onChange={(e) => setMultiNames(e.target.value)} rows={8} placeholder={"Aisha Bello\nYusuf Ibrahim"} className="w-full border rounded-lg px-3 py-2 text-sm font-mono" />
              <div className="grid grid-cols-2 gap-3">
                <select value={multiGender} onChange={(e) => setMultiGender(e.target.value)} className="border rounded-lg px-3 py-2 text-sm">
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
                {!locked && (
                  <select value={multiSec} onChange={(e) => setMultiSec(e.target.value)} className="border rounded-lg px-3 py-2 text-sm">
                    <option value="conventional">Conventional</option>
                    <option value="islamiyya">Islamiyya</option>
                    <option value="both">Both</option>
                  </select>
                )}
              </div>
              {(multiSec === 'conventional' || multiSec === 'both') && (
                <select value={multiConv} onChange={(e) => setMultiConv(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm">
                  <option value="">Conventional class</option>
                  {classNames.conventional.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              )}
              {(multiSec === 'islamiyya' || multiSec === 'both') && (
                <select value={multiIsl} onChange={(e) => setMultiIsl(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm">
                  <option value="">Islamiyya class</option>
                  {classNames.islamiyya.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              )}
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowMultiAdd(false)} className="flex-1 border rounded-lg py-2.5 text-sm">Cancel</button>
                <button type="button" disabled={multiSaving} onClick={saveMultiAdd} className="flex-1 bg-school-navy text-white rounded-lg py-2.5 text-sm font-semibold disabled:opacity-60">{multiSaving ? 'Saving…' : 'Save all'}</button>
              </div>
            </div>
          </div>
        )}

        {show && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6">
              <div className="flex justify-between mb-4">
                <h2 className="text-lg font-bold text-school-navy">{editId ? 'Edit student' : 'Add student'}</h2>
                <button type="button" onClick={() => setShow(false)}><X size={20} /></button>
              </div>
              <form onSubmit={save} className="space-y-3">
                <input required value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Full name" className="w-full border rounded-lg px-3 py-2 text-sm" />
                <div className="grid grid-cols-2 gap-2">
                  <select value={gender} onChange={e => setGender(e.target.value)} className="border rounded-lg px-3 py-2 text-sm"><option value="male">Male</option><option value="female">Female</option></select>
                  <select value={status} onChange={e => setStatus(e.target.value)} className="border rounded-lg px-3 py-2 text-sm"><option value="active">Active</option><option value="inactive">Inactive</option></select>
                </div>
                {!locked && (
                  <select value={section} onChange={e => setSection(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm">
                    <option value="conventional">Conventional</option><option value="islamiyya">Islamiyya</option><option value="both">Both</option>
                  </select>
                )}
                {(section === 'conventional' || section === 'both') && (
                  <select value={convClass} onChange={e => setConvClass(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm">
                    <option value="">Class</option>
                    {classNames.conventional.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                )}
                {(section === 'islamiyya' || section === 'both') && (
                  <select value={islClass} onChange={e => setIslClass(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm">
                    <option value="">Islamiyya class</option>
                    {classNames.islamiyya.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                )}
                <input value={parentName} onChange={e => setParentName(e.target.value)} placeholder="Parent name" className="w-full border rounded-lg px-3 py-2 text-sm" />
                <input value={phone} onChange={e => setPhone(e.target.value)} placeholder="Phone" className="w-full border rounded-lg px-3 py-2 text-sm" />
                <button type="submit" disabled={saving} className="w-full bg-school-navy text-white py-2 rounded-lg text-sm font-semibold">{saving ? 'Saving…' : 'Save'}</button>
              </form>
            </div>
          </div>
        )}

        {showBulk && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl p-6 w-full max-w-md space-y-3">
              <h3 className="font-semibold">Edit selected ({selectedIds.size})</h3>
              <select value={bSec} onChange={e => setBSec(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm"><option value="">Section (no change)</option><option value="conventional">Conventional</option><option value="islamiyya">Islamiyya</option><option value="both">Both</option></select>
              <select value={bStatus} onChange={e => setBStatus(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm"><option value="">Status (no change)</option><option value="active">Active</option><option value="inactive">Inactive</option></select>
              <div className="flex gap-2">
                <button type="button" onClick={() => setShowBulk(false)} className="flex-1 border rounded-lg py-2 text-sm">Cancel</button>
                <button type="button" disabled={bulkSaving} onClick={applyBulk} className="flex-1 bg-school-navy text-white rounded-lg py-2 text-sm">{bulkSaving ? '…' : 'Apply'}</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </PortalShell>
  );
}
