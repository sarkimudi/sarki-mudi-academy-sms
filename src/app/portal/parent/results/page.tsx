'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import type { UserRole } from '@/types';
import { Lock, FileText } from 'lucide-react';

export default function ParentResultsPage() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string } | null>(null);
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/auth/session').then(r => r.json()).then(d => {
      if (!d.authenticated) { router.replace('/login'); return; }
      setSession(d);
      fetch('/api/parent/results').then(r => r.json()).then(data => {
        setResults(data.results || []);
        setLoading(false);
      });
    }).catch(() => router.replace('/login'));
  }, [router]);

  if (!session) return <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-400">Loading...</div>;

  const restricted = results.filter(r => r.restricted);
  const visible = results.filter(r => !r.restricted);

  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Results">
      <div className="space-y-4 max-w-3xl">
        {loading && <p className="text-slate-400 text-center py-8">Loading...</p>}

        {restricted.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 flex gap-3">
            <Lock className="text-amber-600 shrink-0 mt-0.5" size={22} />
            <div>
              <h3 className="font-semibold text-amber-900">Result restricted</h3>
              <p className="text-sm text-amber-800 mt-1">
                Your academic result is currently unavailable through the portal. Please contact the school administration regarding outstanding fees.
              </p>
              <p className="text-xs text-amber-700 mt-2">Affected: {restricted.map(r => r.studentName).filter((v,i,a)=>a.indexOf(v)===i).join(', ')}</p>
            </div>
          </div>
        )}

        {visible.length === 0 && !loading && restricted.length === 0 && (
          <p className="text-slate-400 text-center py-8">No published results yet.</p>
        )}

        {visible.map(r => (
          <div key={r.id} className="bg-white rounded-xl border p-5">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-school-navy/10 text-school-navy flex items-center justify-center"><FileText size={20}/></div>
              <div className="flex-1">
                <div className="flex flex-wrap justify-between gap-2">
                  <div>
                    <p className="font-bold text-school-navy">{r.subject}</p>
                    <p className="text-sm text-slate-500">{r.studentName} · {r.className} · {r.term}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-school-navy">{r.grade}</p>
                    <p className="text-xs text-slate-500">{r.total}/100 ({r.percentage}%)</p>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-5 gap-2 text-center text-xs">
                  <div className="bg-slate-50 rounded p-2"><p className="text-slate-400">CA1</p><p className="font-semibold">{r.scores.ca1}</p></div>
                  <div className="bg-slate-50 rounded p-2"><p className="text-slate-400">CA2</p><p className="font-semibold">{r.scores.ca2}</p></div>
                  <div className="bg-slate-50 rounded p-2"><p className="text-slate-400">Ass.</p><p className="font-semibold">{r.scores.assignment}</p></div>
                  <div className="bg-slate-50 rounded p-2"><p className="text-slate-400">Test</p><p className="font-semibold">{r.scores.test}</p></div>
                  <div className="bg-slate-50 rounded p-2"><p className="text-slate-400">Exam</p><p className="font-semibold">{r.scores.exam}</p></div>
                </div>
                <p className="text-xs text-slate-400 mt-2 capitalize">{r.remark} · {r.status}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </PortalShell>
  );
}
