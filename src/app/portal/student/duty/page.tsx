'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import type { UserRole, DutyAssignment } from '@/types';

export default function Page() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string } | null>(null);
  const [list, setList] = useState<DutyAssignment[]>([]);
  useEffect(() => {
    fetch('/api/auth/session').then(r => r.json()).then(d => {
      if (!d.authenticated) router.replace('/login');
      else {
        setSession(d);
        fetch('/api/duty?mine=1').then(r => r.json()).then(x => setList(x.assignments || []));
      }
    }).catch(() => router.replace('/login'));
  }, [router]);
  if (!session) return <div className="min-h-screen flex items-center justify-center text-slate-400">Loading...</div>;
  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="My Duty">
      <div className="bg-white rounded-xl border divide-y max-w-lg">
        {list.length === 0 && <p className="p-6 text-center text-slate-400 text-sm">No duty assignments in the next 7 days.</p>}
        {list.map(a => (
          <div key={a.id} className="p-4">
            <p className="font-semibold text-school-navy">{a.date}</p>
            <p className="text-sm text-slate-600">{a.roleLabel || 'Duty'} · {a.section} · <span className="capitalize">{a.status}</span></p>
          </div>
        ))}
      </div>
    </PortalShell>
  );
}
