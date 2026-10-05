'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import { formatCurrency } from '@/lib/utils';
import type { UserRole } from '@/types';
import { Users, FileText, CreditCard, Clock } from 'lucide-react';

export default function ParentDashboard() {
  const router = useRouter();
  const [session, setSession] = useState<{userId:string;role:UserRole;fullName:string}|null>(null);
  useEffect(()=>{
    fetch('/api/auth/session').then(r=>r.json()).then(d=>{
      if(!d.authenticated) router.replace('/login'); else setSession(d);
    }).catch(()=>router.replace('/login'));
  },[router]);
  if(!session) return <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-400">Loading...</div>;
  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Parent Portal">
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-school-navy to-school-navy-600 rounded-xl p-6 text-white">
          <h2 className="text-xl font-bold">Welcome, {session.fullName}</h2>
          <p className="text-white/70 text-sm mt-1">Your children&apos;s academic and fee information</p>
        </div>
        <div className="bg-white rounded-xl border p-5">
          <p className="font-bold text-lg text-school-navy">Aisha Yusuf</p>
          <p className="text-sm text-slate-500">Primary 3 · SMA/STU/0001</p>
          <div className="mt-3 flex gap-4 text-sm">
            <span className="flex items-center gap-1"><CreditCard size={14}/> Balance: <strong className="text-orange-600">{formatCurrency(15000)}</strong></span>
            <span className="flex items-center gap-1"><Clock size={14}/> Attendance: <strong>96%</strong></span>
          </div>
          <div className="mt-4 flex gap-2">
            <a href="/portal/parent/results" className="px-3 py-1.5 bg-slate-50 border rounded-lg text-sm hover:bg-school-navy hover:text-white flex items-center gap-1"><FileText size={14}/> Results</a>
            <a href="/portal/parent/fees" className="px-3 py-1.5 bg-slate-50 border rounded-lg text-sm hover:bg-school-navy hover:text-white">Fees</a>
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
