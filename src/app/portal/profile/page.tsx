'use client';
import { useEffect, useState, FormEvent, ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { PortalShell } from '@/components/layout/PortalShell';
import type { UserRole } from '@/types';
import { Camera, User } from 'lucide-react';

function profileKey(userId: string) {
  return 'uba_profile_' + userId;
}

export default function ProfilePage() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string } | null>(null);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [qualification, setQualification] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountName, setAccountName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then(async (d) => {
        if (!d.authenticated) {
          router.replace('/login');
          return;
        }
        setSession(d);
        setFullName(d.fullName || '');

        try {
          const raw = localStorage.getItem(profileKey(d.userId));
          if (raw) {
            const p = JSON.parse(raw);
            if (p.fullName) setFullName(p.fullName);
            if (p.phone) setPhone(p.phone);
            if (p.email) setEmail(p.email);
            if (p.qualification) setQualification(p.qualification);
            if (p.bankName) setBankName(p.bankName);
            if (p.accountName) setAccountName(p.accountName);
            if (p.accountNumber) setAccountNumber(p.accountNumber);
            if (p.photoUrl) setPhotoUrl(p.photoUrl);
          }
        } catch {}

        try {
          const res = await fetch('/api/auth/profile');
          if (res.ok) {
            const data = await res.json();
            if (data.email) setEmail(data.email);
            if (data.fullName) setFullName(data.fullName);
          }
        } catch {}

        try {
          const res = await fetch('/api/photos?key=' + encodeURIComponent(d.userId));
          const data = await res.json();
          if (data.url) setPhotoUrl(data.url);
        } catch {}
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  function onPhoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setMsg('Image must be under 2 MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setPhotoUrl(String(reader.result));
      setMsg('');
      setSaved(false);
    };
    reader.readAsDataURL(file);
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!session) return;
    setSaving(true);
    setMsg('');
    const data = {
      fullName: fullName.trim(),
      phone,
      email: email.trim(),
      qualification: qualification.trim(),
      bankName: bankName.trim(),
      accountName: accountName.trim(),
      accountNumber: accountNumber.trim(),
      photoUrl,
    };

    try {
      localStorage.setItem(profileKey(session.userId), JSON.stringify(data));
    } catch {
      setMsg('Could not save in this browser (storage full). Try a smaller image.');
    }

    // Persist email on account so it can be used at login
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: data.email }),
      });
      const json = await res.json();
      if (!res.ok) {
        setMsg(json.error || 'Could not save email for login');
        setSaving(false);
        return;
      }
    } catch {
      setMsg('Could not save email for login');
      setSaving(false);
      return;
    }

    if (photoUrl) {
      try {
        const res = await fetch('/api/photos', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ personKey: session.userId, photoUrl }),
        });
        const json = await res.json();
        if (!res.ok) {
          setMsg(json.error || 'Photo could not be stored on server');
        } else if (json.url) {
          setPhotoUrl(json.url);
          try {
            localStorage.setItem(
              profileKey(session.userId),
              JSON.stringify({ ...data, photoUrl: json.url })
            );
          } catch {}
        }
      } catch {
        // local still has data
      }
    }

    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-400">Loading...</div>
    );
  }

  const isStaff = ['super_admin', 'school_admin', 'staff_admin', 'teacher', 'proprietor'].includes(
    session.role
  );

  return (
    <PortalShell role={session.role} fullName={fullName || session.fullName} userId={session.userId} title="My Profile">
      <div className="max-w-lg space-y-6">
        <form onSubmit={save} className="bg-white rounded-xl border p-6 space-y-5">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="w-20 h-20 rounded-full bg-school-navy/10 overflow-hidden flex items-center justify-center border-2 border-school-gold/40">
                {photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photoUrl} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <User className="text-school-navy" size={36} />
                )}
              </div>
              <label className="absolute -bottom-1 -right-1 bg-school-navy text-white p-1.5 rounded-full cursor-pointer shadow hover:bg-school-navy/90">
                <Camera size={14} />
                <input type="file" accept="image/*" className="hidden" onChange={onPhoto} />
              </label>
            </div>
            <div>
              <p className="font-mono text-xs text-slate-400">{session.userId}</p>
              <p className="text-sm text-slate-500 capitalize">{session.role.replace(/_/g, ' ')}</p>
            </div>
          </div>

          {msg && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{msg}</p>}
          {saved && !msg && (
            <p className="text-sm text-green-700 bg-green-50 rounded-lg px-3 py-2">Profile saved successfully.</p>
          )}

          <div>
            <label className="block text-sm font-medium mb-1">Full name</label>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Phone</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 text-sm"
              placeholder="Used for portal login"
              autoComplete="email"
            />
          </div>

          {isStaff && (
            <>
              <div>
                <label className="block text-sm font-medium mb-1">Qualification</label>
                <input
                  value={qualification}
                  onChange={(e) => setQualification(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div className="border-t pt-4 space-y-3">
                <p className="text-sm font-semibold text-school-navy">Bank details</p>
                <div>
                  <label className="block text-sm font-medium mb-1">Bank name</label>
                  <input
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Account name</label>
                  <input
                    value={accountName}
                    onChange={(e) => setAccountName(e.target.value)}
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Account number</label>
                  <input
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    className="w-full border rounded-lg px-3 py-2 text-sm font-mono"
                    inputMode="numeric"
                  />
                </div>
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-school-navy text-white font-semibold rounded-lg py-2.5 text-sm disabled:opacity-60"
          >
            {saving ? 'Saving…' : 'Save profile'}
          </button>
        </form>

        <div className="bg-white rounded-xl border p-5">
          <p className="font-medium text-school-navy mb-2">Security</p>
          <Link href="/change-password" className="text-sm text-school-navy font-medium underline">
            Change password
          </Link>
        </div>
      </div>
    </PortalShell>
  );
}
