'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import type { UserRole } from '@/types';

const CHILDREN = [
  { name: 'Aisha Yusuf', id: 'SMA/STU/0001', mode: 'both', conv: 'Primary 3', isl: 'Islamiyya Junior', balance: 15000 },
  { name: 'Ibrahim Musa', id: 'SMA/STU/0002', mode: 'conventional_only', conv: 'Primary 1', isl: null, balance: 0 },
];

export default function ParentChildrenPage() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string } | null>(null);
  useEffect(() => {
    fetch('/api/auth/session').then(r => r.json()).then(d => {
      if (!d.authenticated) router.replace('/login'); else setSession(d);
    }).catch(() => router.replace('/login'));
  }, [router]);
  if (!session) return <div className="min-h-screen flex items-center justify-center text-slate-400">Loading...</div>;
  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="My Children">
      <div className="space-y-3 max-w-2xl">
        {CHILDREN.map(c => (
          <div key={c.id} className="bg-white rounded-xl border p-5">
            <p className="font-bold text-school-navy text-lg">{c.name}</p>
            <p className="text-xs font-mono text-slate-400">{c.id}</p>
            <p className="text-sm mt-2 capitalize text-slate-600">Enrolment: {c.mode.replace(/_/g, ' ')}</p>
            {c.conv && <p className="text-sm text-slate-600">Conventional: <strong>{c.conv}</strong></p>}
            {c.isl && <p className="text-sm text-slate-600">Islamiyya: <strong>{c.isl}</strong></p>}
            <p className={`text-sm mt-2 font-semibold ${c.balance > 0 ? 'text-orange-600' : 'text-green-700'}`}>
              Fee balance: ₦{c.balance.toLocaleString()}
            </p>
          </div>
        ))}
      </div>
    </PortalShell>
  );
}
