'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import type { UserRole } from '@/types';
import { Lock, FileText } from 'lucide-react';

export default function Page() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string } | null>(null);
  const [results, setResults] = useState<any[]>([]);
  useEffect(() => {
    fetch('/api/auth/session').then(r => r.json()).then(d => {
      if (!d.authenticated) router.replace('/login');
      else {
        setSession(d);
        fetch('/api/parent/results').then(r => r.json()).then(x => setResults(x.results || []));
      }
    }).catch(() => router.replace('/login'));
  }, [router]);
  if (!session) return <div className="min-h-screen flex items-center justify-center text-slate-400">Loading...</div>;
  const restricted = results.filter(r => r.restricted);
  const visible = results.filter(r => !r.restricted);
  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="My Results">
      <div className="space-y-4 max-w-2xl">
        {restricted.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 flex gap-3">
            <Lock className="text-amber-600 shrink-0" size={22} />
            <p className="text-sm text-amber-900">Some results are unavailable. Please contact the school regarding outstanding fees.</p>
          </div>
        )}
        {visible.map(r => (
          <div key={r.id} className="bg-white rounded-xl border p-5 flex gap-3">
            <FileText className="text-school-navy shrink-0" size={20} />
            <div className="flex-1">
              <p className="font-bold text-school-navy">{r.subject}</p>
              <p className="text-sm text-slate-500">{r.term} · {r.className}</p>
            </div>
            <div className="text-right">
              <p className="text-xl font-bold text-school-navy">{r.grade}</p>
              <p className="text-xs text-slate-500">{r.total}/100</p>
            </div>
          </div>
        ))}
        {visible.length === 0 && restricted.length === 0 && (
          <p className="text-center text-slate-400 py-8">No published results yet.</p>
        )}
      </div>
    </PortalShell>
  );
}
