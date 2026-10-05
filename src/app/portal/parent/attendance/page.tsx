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
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Attendance">
      <div className="bg-white rounded-xl border p-5 max-w-lg space-y-4">
        <div>
          <p className="font-bold text-school-navy">Aisha Yusuf · Primary 3</p>
          <p className="text-sm text-slate-600 mt-2">Present: <strong>58</strong> · Absent: <strong>2</strong> · Late: <strong>1</strong> (of 60 days)</p>
        </div>
        <div>
          <p className="font-bold text-school-navy">Ibrahim Musa · Primary 1</p>
          <p className="text-sm text-slate-600 mt-2">Present: <strong>55</strong> · Absent: <strong>5</strong> · Late: <strong>2</strong> (of 60 days)</p>
        </div>
        <p className="text-xs text-slate-400">Summary from school register. Contact class teacher for details.</p>
      </div>
    </PortalShell>
  );
}
