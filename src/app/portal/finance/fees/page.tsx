'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import { totalWithIslamiyya } from '@/types';
import type { UserRole, Section } from '@/types';
import { formatCurrency } from '@/lib/utils';
import { sectionLabel } from '@/lib/sections';
import {
  loadPackages,
  savePackages,
  loadIslamiyyaFee,
  saveIslamiyyaFee,
  seedPackages,
  type FeePkg,
} from '@/lib/fee-settings';
import { Pencil, X } from 'lucide-react';

export default function FeesPage() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string; section?: Section } | null>(null);
  const [packages, setPackages] = useState<FeePkg[]>([]);
  const [islamiyyaFee, setIslamiyyaFee] = useState(5000);
  const [section, setSection] = useState<Section | 'all'>('all');
  const [category, setCategory] = useState<'all' | 'returning' | 'fresh_intake'>('all');
  const [editId, setEditId] = useState<string | null>(null);
  const [editComponents, setEditComponents] = useState<{ name: string; amount: number }[]>([]);
  const [editClassRange, setEditClassRange] = useState('');
  const [editIslamiyya, setEditIslamiyya] = useState(false);
  const [savedNote, setSavedNote] = useState('');

  const canEdit = session?.role === 'super_admin';

  useEffect(() => {
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then(async (d) => {
        if (!d.authenticated) router.replace('/login');
        else {
          setSession(d);
          if (d.section) setSection(d.section);
          try {
            const res = await fetch('/api/school-data?resource=fees');
            const data = await res.json();
            if (data.data?.packages?.length) {
              setPackages(data.data.packages);
              setIslamiyyaFee(Number(data.data.islamiyyaFee) || 5000);
              savePackages(data.data.packages);
              saveIslamiyyaFee(Number(data.data.islamiyyaFee) || 5000);
              return;
            }
          } catch {}
          const local = loadPackages();
          setPackages(local.length ? local : seedPackages());
          setIslamiyyaFee(loadIslamiyyaFee());
        }
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  async function persist(next: FeePkg[], nextIsl: number) {
    setPackages(next);
    setIslamiyyaFee(nextIsl);
    savePackages(next);
    saveIslamiyyaFee(nextIsl);
    try {
      await fetch('/api/school-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resource: 'fees',
          data: { packages: next, islamiyyaFee: nextIsl },
        }),
      });
      setSavedNote('Saved');
    } catch {
      setSavedNote('Could not save');
    }
    setTimeout(() => setSavedNote(''), 2500);
  }

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-400">Loading...</div>
    );
  }

  let filtered = packages;
  if (section !== 'all') filtered = filtered.filter((p) => p.section === section);
  if (category !== 'all') filtered = filtered.filter((p) => p.category === category);

  function openEdit(p: FeePkg) {
    if (!canEdit) return;
    setEditId(p.id);
    setEditClassRange(p.classRange);
    setEditComponents(p.components.map((c) => ({ ...c })));
    setEditIslamiyya(p.section === 'islamiyya');
  }

  async function saveEdit() {
    if (!editId || !canEdit) return;
    const total = editComponents.reduce((s, c) => s + (Number(c.amount) || 0), 0);
    let next = packages.map((p) =>
      p.id === editId
        ? { ...p, classRange: editClassRange, components: editComponents, totalAmount: total }
        : p
    );
    let nextIsl = islamiyyaFee;
    if (editIslamiyya && editComponents[0]) {
      nextIsl = Number(editComponents[0].amount) || 0;
      next = next.map((p) =>
        p.section === 'islamiyya'
          ? { ...p, components: [{ name: 'Islamiyya Fees', amount: nextIsl }], totalAmount: nextIsl }
          : p
      );
    }
    setEditId(null);
    await persist(next, nextIsl);
  }

  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="School Fees">
      <div className="space-y-4">
        {savedNote && <p className="text-sm text-green-700 font-medium">{savedNote}</p>}

        <div className="flex flex-wrap gap-2">
          <select value={section} onChange={(e) => setSection(e.target.value as any)} className="border rounded-lg px-3 py-2 text-sm">
            <option value="all">Both sections</option>
            <option value="conventional">Conventional</option>
            <option value="islamiyya">Islamiyya</option>
          </select>
          <select value={category} onChange={(e) => setCategory(e.target.value as any)} className="border rounded-lg px-3 py-2 text-sm">
            <option value="all">All categories</option>
            <option value="returning">Returning</option>
            <option value="fresh_intake">Fresh intake</option>
          </select>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((p) => (
            <div key={p.id} className="bg-white rounded-xl border p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold text-school-navy">{p.classRange}</h3>
                  <p className="text-xs text-slate-500 capitalize mt-0.5">{p.category.replace('_', ' ')}</p>
                </div>
                <span
                  className={`text-xs px-2 py-0.5 rounded-full capitalize shrink-0 ${
                    p.section === 'islamiyya' ? 'bg-indigo-100 text-indigo-700' : 'bg-sky-100 text-sky-700'
                  }`}
                >
                  {sectionLabel(p.section)}
                </span>
              </div>
              <ul className="mt-3 space-y-1 text-sm">
                {p.components.map((c) => (
                  <li key={c.name} className="flex justify-between text-slate-600">
                    <span>{c.name}</span>
                    <span className="font-medium">{formatCurrency(c.amount)}</span>
                  </li>
                ))}
              </ul>
              {p.section === 'conventional' ? (
                <div className="mt-3 pt-3 border-t space-y-1.5">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-500">Without Islamiyya</span>
                    <span className="font-bold text-school-navy">{formatCurrency(p.totalAmount)}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-500">With Islamiyya (+{formatCurrency(islamiyyaFee)})</span>
                    <span className="font-bold text-indigo-700">
                      {formatCurrency(totalWithIslamiyya(p.totalAmount, islamiyyaFee))}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="mt-3 pt-3 border-t flex justify-between items-center">
                  <span className="text-xs text-slate-400">Total</span>
                  <span className="text-lg font-bold text-school-navy">{formatCurrency(p.totalAmount)}</span>
                </div>
              )}
              {canEdit && (
                <button
                  type="button"
                  onClick={() => openEdit(p)}
                  className="mt-3 w-full inline-flex items-center justify-center gap-2 border border-school-navy text-school-navy font-semibold rounded-lg py-2 text-sm hover:bg-school-navy hover:text-white transition"
                >
                  <Pencil size={14} /> Edit pricing
                </button>
              )}
            </div>
          ))}
        </div>
        {filtered.length === 0 && <p className="text-center text-slate-400 py-8">No packages for this filter</p>}
      </div>

      {editId && canEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setEditId(null)} />
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="font-bold text-school-navy text-lg">Edit pricing</h2>
              <button type="button" onClick={() => setEditId(null)}>
                <X size={20} />
              </button>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Class range</label>
              <input value={editClassRange} onChange={(e) => setEditClassRange(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" />
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">Components</p>
              {editComponents.map((c, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    value={c.name}
                    onChange={(e) => {
                      const next = [...editComponents];
                      next[i] = { ...next[i], name: e.target.value };
                      setEditComponents(next);
                    }}
                    className="flex-1 border rounded-lg px-3 py-2 text-sm"
                  />
                  <input
                    type="number"
                    min={0}
                    value={c.amount}
                    onChange={(e) => {
                      const next = [...editComponents];
                      next[i] = { ...next[i], amount: Number(e.target.value) || 0 };
                      setEditComponents(next);
                    }}
                    className="w-28 border rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              ))}
            </div>
            <div className="flex gap-3">
              <button type="button" onClick={() => setEditId(null)} className="flex-1 border rounded-lg py-2.5 text-sm">
                Cancel
              </button>
              <button type="button" onClick={saveEdit} className="flex-1 bg-school-navy text-white rounded-lg py-2.5 text-sm font-semibold">
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </PortalShell>
  );
}
