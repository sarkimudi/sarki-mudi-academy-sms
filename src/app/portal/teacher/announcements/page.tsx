'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import { formatDate } from '@/lib/utils';
import type { UserRole, Announcement } from '@/types';

export default function Page() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string } | null>(null);
  const [list, setList] = useState<Announcement[]>([]);
  useEffect(() => {
    fetch('/api/auth/session').then(r => r.json()).then(d => {
      if (!d.authenticated) router.replace('/login');
      else {
        setSession(d);
        fetch('/api/announcements').then(r => r.json()).then(x => setList(x.announcements || []));
      }
    }).catch(() => router.replace('/login'));
  }, [router]);
  if (!session) return <div className="min-h-screen flex items-center justify-center text-slate-400">Loading...</div>;
  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Announcements">
      <div className="space-y-3 max-w-2xl">
        {list.length === 0 && <p className="text-slate-400 text-center py-8">No announcements</p>}
        {list.map(a => (
          <div key={a.id} className="bg-white rounded-xl border p-5">
            <h3 className="font-bold text-school-navy">{a.title}</h3>
            <p className="text-sm text-slate-600 mt-1 whitespace-pre-wrap">{a.message}</p>
            <p className="text-xs text-slate-400 mt-2">{a.publishedByName} · {formatDate(a.createdAt)}</p>
          </div>
        ))}
      </div>
    </PortalShell>
  );
}
