'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import type { UserRole } from '@/types';
import Link from 'next/link';

export default function Page() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string } | null>(null);
  useEffect(() => {
    fetch('/api/auth/session').then(r => r.json()).then(d => {
      if (!d.authenticated) router.replace('/login'); else setSession(d);
    }).catch(() => router.replace('/login'));
  }, [router]);
  if (!session) return <div className="min-h-screen flex items-center justify-center text-slate-400">Loading...</div>;
  const links = [
    { href: '/portal/academic/report-cards', label: 'Report Cards', desc: 'Bulk A4 print / PDF' },
    { href: '/portal/academic/results', label: 'Results', desc: 'Approval workflow' },
    { href: '/portal/finance/payroll', label: 'Staff Voucher', desc: 'General Staff Voucher' },
    { href: '/portal/finance/payments', label: 'Fee Payments', desc: 'Payment history' },
    { href: '/portal/finance/expenses', label: 'Expenses', desc: 'Expense register' },
    { href: '/portal/staff-attendance', label: 'Staff Attendance', desc: 'Register by section' },
  ];
  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Reports">
      <div className="grid sm:grid-cols-2 gap-4 max-w-3xl">
        {links.map(l => (
          <Link key={l.href} href={l.href} className="bg-white rounded-xl border p-5 hover:shadow-md transition">
            <p className="font-bold text-school-navy">{l.label}</p>
            <p className="text-xs text-slate-500 mt-1">{l.desc}</p>
          </Link>
        ))}
      </div>
    </PortalShell>
  );
}
