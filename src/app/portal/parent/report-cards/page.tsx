'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import type { UserRole } from '@/types';
import { Lock } from 'lucide-react';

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
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Report Cards">
      <div className="space-y-4 max-w-lg">
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 flex gap-3">
          <Lock className="text-amber-600 shrink-0" size={22} />
          <div>
            <h3 className="font-semibold text-amber-900">Report card restricted</h3>
            <p className="text-sm text-amber-800 mt-1">
              Aisha Yusuf — outstanding Conventional fees. Please complete payment to view or download the termly report card.
            </p>
          </div>
        </div>
        <div className="bg-white rounded-xl border p-5">
          <p className="font-bold text-school-navy">Ibrahim Musa · Primary 1</p>
          <p className="text-sm text-green-700 mt-1">Fees cleared — report card available from school office / when published by Headmaster.</p>
        </div>
      </div>
    </PortalShell>
  );
}
