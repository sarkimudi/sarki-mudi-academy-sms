'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import type { UserRole } from '@/types';

export default function Page() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string } | null>(null);
  useEffect(() => {
    fetch('/api/auth/session').then(r => r.json()).then(d => {
      if (!d.authenticated) router.replace('/login'); else setSession(d);
    }).catch(() => router.replace('/login'));
  }, [router]);
  if (!session) return <div className="min-h-screen flex items-center justify-center text-slate-400">Loading...</div>;
  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="My Attendance">
      <div className="bg-white rounded-xl border p-5 max-w-md">
        <p className="font-bold text-school-navy">{session.fullName}</p>
        <div className="grid grid-cols-3 gap-3 mt-4 text-center">
          <div className="bg-green-50 rounded-lg p-3"><p className="text-xs text-slate-500">Present</p><p className="text-xl font-bold text-green-700">58</p></div>
          <div className="bg-red-50 rounded-lg p-3"><p className="text-xs text-slate-500">Absent</p><p className="text-xl font-bold text-red-700">2</p></div>
          <div className="bg-yellow-50 rounded-lg p-3"><p className="text-xs text-slate-500">Late</p><p className="text-xl font-bold text-yellow-700">1</p></div>
        </div>
        <p className="text-xs text-slate-400 mt-4">Out of 60 school days this term (demo).</p>
      </div>
    </PortalShell>
  );
}
