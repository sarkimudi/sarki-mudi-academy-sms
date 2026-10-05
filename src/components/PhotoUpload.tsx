'use client';

import { useState } from 'react';
import { ProfileAvatar } from './ProfileAvatar';
import { Camera } from 'lucide-react';

interface Props {
  personKey: string;
  name: string;
  photoUrl?: string | null;
  onUploaded?: (url: string) => void;
}

export function PhotoUpload({ personKey, name, photoUrl, onUploaded }: Props) {
  const [url, setUrl] = useState(photoUrl || null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr('');
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('personKey', personKey);
      const res = await fetch('/api/photos', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || 'Upload failed');
        return;
      }
      setUrl(data.url);
      onUploaded?.(data.url);
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  }

  return (
    <div className="flex items-center gap-3">
      <ProfileAvatar name={name} photoUrl={url} size={56} />
      <div>
        <label className="inline-flex items-center gap-1.5 text-sm font-medium text-school-navy cursor-pointer border rounded-lg px-3 py-1.5 hover:bg-slate-50">
          <Camera size={14} />
          {busy ? 'Uploading…' : 'Upload photo'}
          <input type="file" accept="image/*" className="hidden" disabled={busy} onChange={onFile} />
        </label>
        <p className="text-[10px] text-slate-400 mt-1">Max 5 MB · Production target ≤100 KB via Cloudinary</p>
        {err && <p className="text-xs text-red-600 mt-1">{err}</p>}
      </div>
    </div>
  );
}
