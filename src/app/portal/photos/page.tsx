'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import { PhotoUpload } from '@/components/PhotoUpload';
import { ProfileAvatar } from '@/components/ProfileAvatar';
import type { UserRole } from '@/types';

const PEOPLE = [
  { key: 'SMA/STU/0001', name: 'Aisha Yusuf', kind: 'Student' },
  { key: 'SMA/STU/0002', name: 'Ibrahim Musa', kind: 'Student' },
  { key: 'SMA/STU/0003', name: 'Fatima Abubakar', kind: 'Student' },
  { key: 'SMA/STU/0004', name: 'Suleiman Bello', kind: 'Student' },
  { key: 'SMA/STF/0001', name: 'Demo Teacher', kind: 'Staff' },
  { key: 'SMA/STF/0002', name: 'Fatima Abdullahi', kind: 'Staff' },
  { key: 'SMA/PRT/0001', name: 'Demo Parent', kind: 'Parent' },
];

export default function PhotosPage() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string } | null>(null);
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const [cloudinary, setCloudinary] = useState(false);

  function load() {
    fetch('/api/photos?all=1')
      .then((r) => r.json())
      .then((d) => {
        setPhotos(d.photos || {});
        setCloudinary(!!d.cloudinary);
      });
  }

  useEffect(() => {
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then((d) => {
        if (!d.authenticated) router.replace('/login');
        else if (!['super_admin', 'school_admin', 'staff_admin', 'teacher'].includes(d.role))
          router.replace('/portal/dashboard');
        else {
          setSession(d);
          load();
        }
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  if (!session) {
    return <div className="min-h-screen flex items-center justify-center text-slate-400">Loading...</div>;
  }

  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Profile Photos">
      <div className="space-y-4 max-w-2xl">
        <div
          className={`text-sm rounded-lg px-4 py-3 border ${
            cloudinary ? 'bg-green-50 border-green-200 text-green-900' : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          {cloudinary ? (
            <>Cloudinary is configured. Uploads use face-crop 400×400 and auto quality (target ≤100 KB).</>
          ) : (
            <>
              Demo mode: photos stored in server memory until restart. For production set{' '}
              <code className="text-xs">CLOUDINARY_CLOUD_NAME</code>, <code className="text-xs">CLOUDINARY_API_KEY</code>,{' '}
              <code className="text-xs">CLOUDINARY_API_SECRET</code> on Vercel. Never put the API secret in the browser.
            </>
          )}
        </div>

        <div className="space-y-3">
          {PEOPLE.map((p) => (
            <div key={p.key} className="bg-white border rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <ProfileAvatar name={p.name} photoUrl={photos[p.key]} size={48} />
                <div>
                  <p className="font-semibold text-school-navy text-sm">{p.name}</p>
                  <p className="text-xs text-slate-500 font-mono">
                    {p.key} · {p.kind}
                  </p>
                </div>
              </div>
              <PhotoUpload
                personKey={p.key}
                name={p.name}
                photoUrl={photos[p.key]}
                onUploaded={(url) => setPhotos((prev) => ({ ...prev, [p.key]: url }))}
              />
            </div>
          ))}
        </div>
      </div>
    </PortalShell>
  );
}
