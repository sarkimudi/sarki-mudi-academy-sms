'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import type { UserRole } from '@/types';

type Entry = {
  id: string;
  at: string;
  actorId: string;
  actorName?: string;
  action: string;
  target?: string;
  detail?: string;
  ip?: string;
};

export default function AuditPage() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string } | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then((d) => {
        if (!d.authenticated) router.replace('/login');
        else {
          setSession(d);
          fetch('/api/audit')
            .then((r) => r.json())
            .then((x) => {
              if (x.error) setError(x.error);
              else setEntries(x.entries || []);
            });
        }
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  if (!session) {
    return <div className="min-h-screen flex items-center justify-center text-slate-400">Loading...</div>;
  }

  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Audit Log">
      <div className="space-y-3">
        {error && <div className="bg-red-50 text-red-700 text-sm rounded-lg px-4 py-2">{error}</div>}
        <p className="text-xs text-slate-500">
          Security and administrative events (login, password reset, admissions, permissions). Super Admin or users
          granted <code>view_audit</code>.
        </p>
        <div className="bg-white rounded-xl border overflow-x-auto">
          <table className="w-full text-sm min-w-[700px]">
            <thead>
              <tr className="bg-slate-50 border-b text-left text-slate-500">
                <th className="px-3 py-3">Time</th>
                <th className="px-3 py-3">Actor</th>
                <th className="px-3 py-3">Action</th>
                <th className="px-3 py-3">Target</th>
                <th className="px-3 py-3">Detail</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e) => (
                <tr key={e.id} className="border-b border-slate-100">
                  <td className="px-3 py-2 text-xs whitespace-nowrap">
                    {new Date(e.at).toLocaleString('en-GB', { timeZone: 'Africa/Lagos' })}
                  </td>
                  <td className="px-3 py-2 text-xs">
                    <span className="font-mono">{e.actorId}</span>
                    {e.actorName && <span className="block text-slate-500">{e.actorName}</span>}
                  </td>
                  <td className="px-3 py-2 text-xs font-medium">{e.action}</td>
                  <td className="px-3 py-2 text-xs font-mono">{e.target || '—'}</td>
                  <td className="px-3 py-2 text-xs text-slate-600">{e.detail || e.ip || '—'}</td>
                </tr>
              ))}
              {entries.length === 0 && !error && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                    No audit entries yet. Log in or change admissions to generate events.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </PortalShell>
  );
}
