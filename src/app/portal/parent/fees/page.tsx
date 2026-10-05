'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import { formatCurrency, formatDate } from '@/lib/utils';
import type { UserRole } from '@/types';
import { CreditCard } from 'lucide-react';

/** Dual-enrolled child has a bill per section */
const CHILDREN_FEES = [
  {
    studentName: 'Aisha Yusuf',
    admissionNumber: 'SMA/STU/0001',
    mode: 'both',
    bills: [
      {
        section: 'conventional',
        className: 'Primary 3',
        total: 30000,
        paid: 15000,
        balance: 15000,
        components: ['School Fees', 'Textbooks & Exercise Books'],
        payments: [{ date: '2025-09-10', amount: 15000, method: 'Cash', ref: 'RCP-001' }],
      },
      {
        section: 'islamiyya',
        className: 'Islamiyya Junior',
        total: 18000,
        paid: 18000,
        balance: 0,
        components: ['Islamiyya Fees', 'Materials'],
        payments: [{ date: '2025-09-12', amount: 18000, method: 'Transfer', ref: 'RCP-014' }],
      },
    ],
  },
  {
    studentName: 'Ibrahim Musa',
    admissionNumber: 'SMA/STU/0002',
    mode: 'conventional_only',
    bills: [
      {
        section: 'conventional',
        className: 'Primary 1',
        total: 30000,
        paid: 30000,
        balance: 0,
        components: ['School Fees', 'Textbooks & Exercise Books'],
        payments: [{ date: '2025-09-08', amount: 30000, method: 'Cash', ref: 'RCP-002' }],
      },
    ],
  },
];

export default function ParentFeesPage() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string } | null>(null);

  useEffect(() => {
    fetch('/api/auth/session').then((r) => r.json()).then((d) => {
      if (!d.authenticated) router.replace('/login');
      else setSession(d);
    }).catch(() => router.replace('/login'));
  }, [router]);

  if (!session) return <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-400">Loading...</div>;

  const totalBalance = CHILDREN_FEES.reduce(
    (sum, c) => sum + c.bills.reduce((s, b) => s + b.balance, 0),
    0
  );

  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Fees">
      <div className="space-y-4 max-w-2xl">
        <div className="bg-white rounded-xl border p-4 flex justify-between items-center">
          <div>
            <p className="text-xs text-slate-500">Outstanding across all children & sections</p>
            <p className={`text-xl font-bold ${totalBalance > 0 ? 'text-orange-600' : 'text-green-700'}`}>
              {formatCurrency(totalBalance)}
            </p>
          </div>
          {totalBalance > 0 && (
            <p className="text-xs text-amber-700 max-w-[200px] text-right">
              Outstanding fees may restrict portal results until cleared.
            </p>
          )}
        </div>

        {CHILDREN_FEES.map((child) => (
          <div key={child.admissionNumber} className="space-y-3">
            <div className="flex items-center gap-2">
              <h2 className="font-bold text-school-navy">{child.studentName}</h2>
              <span className="text-xs font-mono text-slate-400">{child.admissionNumber}</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 capitalize">{child.mode.replace('_', ' ')}</span>
            </div>
            {child.bills.map((fee) => (
              <div key={fee.section} className="bg-white rounded-xl border p-5">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-school-navy/10 text-school-navy flex items-center justify-center">
                    <CreditCard size={20} />
                  </div>
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-school-navy">{fee.className}</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${
                        fee.section === 'islamiyya' ? 'bg-indigo-100 text-indigo-700' : 'bg-sky-100 text-sky-700'
                      }`}>{fee.section}</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">{fee.components.join(' + ')}</p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3 mt-4">
                  <div className="bg-slate-50 rounded-lg p-3 text-center">
                    <p className="text-xs text-slate-500">Total</p>
                    <p className="font-bold text-school-navy text-sm">{formatCurrency(fee.total)}</p>
                  </div>
                  <div className="bg-green-50 rounded-lg p-3 text-center">
                    <p className="text-xs text-slate-500">Paid</p>
                    <p className="font-bold text-green-700 text-sm">{formatCurrency(fee.paid)}</p>
                  </div>
                  <div className={`rounded-lg p-3 text-center ${fee.balance > 0 ? 'bg-orange-50' : 'bg-green-50'}`}>
                    <p className="text-xs text-slate-500">Balance</p>
                    <p className={`font-bold text-sm ${fee.balance > 0 ? 'text-orange-600' : 'text-green-700'}`}>
                      {formatCurrency(fee.balance)}
                    </p>
                  </div>
                </div>
                {fee.payments.length > 0 && (
                  <div className="mt-3 border-t pt-2">
                    {fee.payments.map((p, i) => (
                      <div key={i} className="flex justify-between text-xs py-1 text-slate-500">
                        <span>{formatDate(p.date)} · {p.method} · {p.ref}</span>
                        <span className="font-medium text-slate-700">{formatCurrency(p.amount)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>
    </PortalShell>
  );
}
