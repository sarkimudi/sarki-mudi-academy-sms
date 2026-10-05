'use client';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import type { UserRole } from '@/types';
import { formatCurrency } from '@/lib/utils';
import {
  computeFeeSummary,
  defaultPackages,
  type FeePkg,
  type StudentLike,
  type PaymentLike,
} from '@/lib/fee-collection';

function Bar({ expected, collected }: { expected: number; collected: number }) {
  const pct = expected > 0 ? Math.min(100, Math.round((collected / expected) * 100)) : 0;
  return (
    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
      <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
    </div>
  );
}

export default function FeeCollectionPage() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string } | null>(null);
  const [students, setStudents] = useState<StudentLike[]>([]);
  const [payments, setPayments] = useState<PaymentLike[]>([]);
  const [packages, setPackages] = useState<FeePkg[]>(defaultPackages());
  const [islFee, setIslFee] = useState(5000);
  const [sectionFilter, setSectionFilter] = useState<'all' | 'conventional' | 'islamiyya'>('all');

  useEffect(() => {
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then(async (d) => {
        if (!d.authenticated) {
          router.replace('/login');
          return;
        }
        setSession(d);
        try {
          const [sRes, pRes, fRes] = await Promise.all([
            fetch('/api/school-data?resource=students'),
            fetch('/api/school-data?resource=payments'),
            fetch('/api/school-data?resource=fees'),
          ]);
          const sData = await sRes.json();
          const pData = await pRes.json();
          const fData = await fRes.json();
          if (Array.isArray(sData.items)) setStudents(sData.items);
          if (Array.isArray(pData.items)) setPayments(pData.items);
          if (fData.data?.packages?.length) setPackages(fData.data.packages);
          if (fData.data?.islamiyyaFee != null) setIslFee(Number(fData.data.islamiyyaFee) || 5000);
        } catch {}
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  const summary = useMemo(
    () => computeFeeSummary(students, payments, packages, islFee),
    [students, payments, packages, islFee]
  );

  const rows = useMemo(() => {
    if (sectionFilter === 'all') return summary.byClass;
    return summary.byClass.filter((r) => r.section === sectionFilter);
  }, [summary, sectionFilter]);

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-400">Loading...</div>
    );
  }

  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Fee Collection">
      <div className="space-y-6">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border p-5">
            <p className="text-base font-semibold text-slate-700">Fees Expected</p>
            <p className="text-2xl font-bold text-school-navy mt-2">{formatCurrency(summary.school.expected)}</p>
          </div>
          <div className="bg-white rounded-xl border p-5">
            <p className="text-base font-semibold text-slate-700">Form Fees</p>
            <p className="text-2xl font-bold text-cyan-800 mt-2">{formatCurrency(summary.school.formFees)}</p>
          </div>
          <div className="bg-white rounded-xl border p-5">
            <p className="text-base font-semibold text-slate-700">Collected</p>
            <p className="text-2xl font-bold text-emerald-700 mt-2">{formatCurrency(summary.school.collected)}</p>
            <div className="mt-2">
              <Bar expected={summary.school.expected} collected={summary.school.collected} />
            </div>
          </div>
          <div className="bg-white rounded-xl border p-5">
            <p className="text-base font-semibold text-slate-700">Outstanding</p>
            <p className="text-2xl font-bold text-orange-600 mt-2">{formatCurrency(summary.school.outstanding)}</p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="bg-white rounded-xl border p-5 space-y-2">
            <p className="text-base font-semibold text-school-navy">Conventional</p>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Expected</span>
              <span className="font-medium">{formatCurrency(summary.conventional.expected)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Form fees</span>
              <span className="font-medium">{formatCurrency(summary.conventional.formFees)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Collected</span>
              <span className="font-medium text-emerald-700">{formatCurrency(summary.conventional.collected)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Outstanding</span>
              <span className="font-medium text-orange-600">{formatCurrency(summary.conventional.outstanding)}</span>
            </div>
            <Bar expected={summary.conventional.expected} collected={summary.conventional.collected} />
          </div>
          <div className="bg-white rounded-xl border p-5 space-y-2">
            <p className="text-base font-semibold text-school-navy">Islamiyya</p>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Expected</span>
              <span className="font-medium">{formatCurrency(summary.islamiyya.expected)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Collected</span>
              <span className="font-medium text-emerald-700">{formatCurrency(summary.islamiyya.collected)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Outstanding</span>
              <span className="font-medium text-orange-600">{formatCurrency(summary.islamiyya.outstanding)}</span>
            </div>
            <Bar expected={summary.islamiyya.expected} collected={summary.islamiyya.collected} />
          </div>
        </div>

        <div className="flex gap-2">
          {(['all', 'conventional', 'islamiyya'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSectionFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-sm border capitalize ${
                sectionFilter === s
                  ? 'bg-school-navy text-white border-school-navy'
                  : 'bg-white hover:border-school-navy'
              }`}
            >
              {s === 'all' ? 'All classes' : s}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-xl border overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b text-left text-slate-500">
                <th className="px-4 py-3">Class</th>
                <th className="px-4 py-3">Section</th>
                <th className="px-4 py-3 text-right">Students</th>
                <th className="px-4 py-3 text-right">Expected</th>
                <th className="px-4 py-3 text-right">Form fees</th>
                <th className="px-4 py-3 text-right">Collected</th>
                <th className="px-4 py-3 text-right">Outstanding</th>
                <th className="px-4 py-3 w-28">Progress</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                    —
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={`${r.section}-${r.className}`} className="border-b border-slate-100">
                    <td className="px-4 py-2.5 font-medium">{r.className}</td>
                    <td className="px-4 py-2.5 capitalize text-slate-500">{r.section}</td>
                    <td className="px-4 py-2.5 text-right">{r.students}</td>
                    <td className="px-4 py-2.5 text-right">{formatCurrency(r.expected)}</td>
                    <td className="px-4 py-2.5 text-right">{formatCurrency(r.formFees)}</td>
                    <td className="px-4 py-2.5 text-right text-emerald-700">{formatCurrency(r.collected)}</td>
                    <td className="px-4 py-2.5 text-right text-orange-600">{formatCurrency(r.outstanding)}</td>
                    <td className="px-4 py-2.5">
                      <Bar expected={r.expected} collected={r.collected} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </PortalShell>
  );
}
