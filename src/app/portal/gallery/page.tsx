'use client';

import { useEffect, useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import type { UserRole } from '@/types';
import { ImagePlus, Trash2, Save, Upload, X, RotateCcw } from 'lucide-react';

type Item = {
  id: string;
  title: string;
  caption?: string;
  url: string;
  order: number;
};

export default function GalleryManagePage() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string } | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const canManage = session && ['super_admin', 'school_admin'].includes(session.role);

  function load() {
    fetch('/api/gallery')
      .then((r) => r.json())
      .then((d) => setItems(Array.isArray(d.items) ? d.items : []))
      .catch(() => setItems([]));
  }

  useEffect(() => {
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then((d) => {
        if (!d.authenticated) router.replace('/login');
        else if (!['super_admin', 'school_admin'].includes(d.role)) router.replace('/portal/dashboard');
        else {
          setSession(d);
          load();
        }
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  async function upload(e: FormEvent) {
    e.preventDefault();
    if (!file || !canManage) return;
    setBusy(true);
    setMsg('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('title', title.trim() || 'School life');
      fd.append('caption', caption.trim());
      const res = await fetch('/api/gallery', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) {
        setMsg(data.error || 'Upload failed');
        return;
      }
      setMsg('Photo added to homepage gallery');
      setShowAdd(false);
      setTitle('');
      setCaption('');
      setFile(null);
      setPreview(null);
      load();
    } finally {
      setBusy(false);
    }
  }

  async function replacePhoto(id: string, f: File) {
    if (!canManage) return;
    setBusy(true);
    setMsg('');
    try {
      const fd = new FormData();
      fd.append('file', f);
      fd.append('id', id);
      fd.append('title', items.find((x) => x.id === id)?.title || 'School life');
      const res = await fetch('/api/gallery', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) {
        setMsg(data.error || 'Replace failed');
        return;
      }
      setMsg('Photo updated');
      load();
    } finally {
      setBusy(false);
    }
  }

  async function saveMeta(item: Item) {
    if (!canManage) return;
    setBusy(true);
    try {
      const res = await fetch('/api/gallery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'meta',
          id: item.id,
          title: item.title,
          caption: item.caption,
          order: item.order,
        }),
      });
      const data = await res.json();
      if (!res.ok) setMsg(data.error || 'Save failed');
      else setMsg('Saved');
      load();
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!canManage || !confirm('Remove this photo from the homepage gallery?')) return;
    setBusy(true);
    try {
      const res = await fetch('/api/gallery?id=' + encodeURIComponent(id), { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json();
        setMsg(data.error || 'Delete failed');
        return;
      }
      setMsg('Removed');
      load();
    } finally {
      setBusy(false);
    }
  }

  async function resetToIcons() {
    if (!canManage) return;
    if (!confirm('Remove all uploaded photos and show the default icon tiles on the homepage again?')) return;
    setBusy(true);
    setMsg('');
    try {
      const res = await fetch('/api/gallery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'clear' }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg(data.error || 'Reset failed');
        return;
      }
      setMsg('Homepage gallery reset to default icons');
      load();
    } finally {
      setBusy(false);
    }
  }

  function onPick(f: File | null) {
    setFile(f);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(f ? URL.createObjectURL(f) : null);
  }

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-400">Loading...</div>
    );
  }

  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Homepage Gallery">
      <div className="space-y-4 max-w-4xl">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm text-slate-600">
              Photos here appear on the public homepage under <strong>Life at the Academy</strong>.
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Up to 12 photos · prefer clear, compressed images under 200–500 KB
            </p>
          </div>
          {canManage && (
            <div className="flex flex-wrap gap-2">
              {items.length > 0 && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={resetToIcons}
                  className="inline-flex items-center gap-2 border border-slate-300 bg-white text-slate-700 font-medium px-4 py-2 rounded-lg text-sm hover:bg-slate-50 disabled:opacity-50"
                >
                  <RotateCcw size={16} /> Reset to icons
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowAdd(true)}
                className="inline-flex items-center gap-2 bg-school-navy text-white font-semibold px-4 py-2 rounded-lg text-sm"
              >
                <ImagePlus size={16} /> Add photo
              </button>
            </div>
          )}
        </div>

        {msg && (
          <p className={`text-sm font-medium ${/fail|error|large/i.test(msg) ? 'text-red-700' : 'text-green-700'}`}>{msg}</p>
        )}

        {items.length === 0 ? (
          <div className="bg-white border rounded-xl p-10 text-center space-y-2">
            <p className="text-slate-500 text-sm">
              Homepage is using the <strong>default icon tiles</strong> (Classroom, Assembly, Islamiyya, etc.).
            </p>
            <p className="text-xs text-slate-400">Add photos anytime to replace them on the public site.</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {items.map((item) => (
              <div key={item.id} className="bg-white border rounded-xl overflow-hidden shadow-sm">
                <div className="aspect-[4/3] bg-slate-100 relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.url} alt={item.title} className="absolute inset-0 w-full h-full object-cover" />
                </div>
                <div className="p-3 space-y-2">
                  <input
                    value={item.title}
                    onChange={(e) =>
                      setItems((list) => list.map((x) => (x.id === item.id ? { ...x, title: e.target.value } : x)))
                    }
                    className="w-full border rounded-lg px-2.5 py-1.5 text-sm font-medium"
                    placeholder="Title"
                  />
                  <input
                    value={item.caption || ''}
                    onChange={(e) =>
                      setItems((list) => list.map((x) => (x.id === item.id ? { ...x, caption: e.target.value } : x)))
                    }
                    className="w-full border rounded-lg px-2.5 py-1.5 text-xs"
                    placeholder="Caption (optional)"
                  />
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => saveMeta(item)}
                      className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 border rounded-md hover:bg-slate-50"
                    >
                      <Save size={12} /> Save text
                    </button>
                    <label className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 border rounded-md hover:bg-slate-50 cursor-pointer">
                      <Upload size={12} /> Replace
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={busy}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) replacePhoto(item.id, f);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => remove(item.id)}
                      className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 border border-red-200 text-red-700 rounded-md hover:bg-red-50"
                    >
                      <Trash2 size={12} /> Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showAdd && canManage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowAdd(false)} />
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-3">
            <div className="flex justify-between items-center">
              <h2 className="font-bold text-school-navy">Add gallery photo</h2>
              <button type="button" onClick={() => setShowAdd(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={upload} className="space-y-3">
              <input
                required
                placeholder="Title (e.g. Assembly)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-sm"
              />
              <input
                placeholder="Caption (optional)"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-sm"
              />
              <label className="block border-2 border-dashed rounded-xl p-4 text-center cursor-pointer hover:bg-slate-50">
                {preview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={preview} alt="" className="mx-auto max-h-40 rounded-lg object-cover" />
                ) : (
                  <span className="text-sm text-slate-500">Choose image file</span>
                )}
                <input
                  type="file"
                  accept="image/*"
                  required
                  className="hidden"
                  onChange={(e) => onPick(e.target.files?.[0] || null)}
                />
              </label>
              <button
                type="submit"
                disabled={busy || !file}
                className="w-full bg-school-navy text-white rounded-lg py-2.5 text-sm font-semibold disabled:opacity-50"
              >
                {busy ? 'Uploading…' : 'Upload to homepage'}
              </button>
            </form>
          </div>
        </div>
      )}
    </PortalShell>
  );
}
