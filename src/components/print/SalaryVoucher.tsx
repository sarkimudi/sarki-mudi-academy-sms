'use client';

import Image from 'next/image';
import type { PayrollEntry } from '@/types';
import { SCHOOL } from '@/lib/school';
import { formatCurrency } from '@/lib/utils';

interface Props {
  month: string;
  label: string;
  entries: PayrollEntry[];
  totals: { basic: number; late: number; absent: number; deductions: number; net: number };
  rates: { late: number; absent: number };
  /** Match official sample: basic only. When false, show deduction columns. */
  officialLayout?: boolean;
}

/**
 * General Staff Voucher — matches official SARKI MUDI ACADEMY sample:
 * SN | Name | Bank Name | Account No. | Basic Salary
 * Extended mode adds Late/Absent deductions and Net Pay from attendance.
 */
export function SalaryVoucher({ month, label, entries, totals, rates, officialLayout = false }: Props) {
  const hasDeductions = totals.deductions > 0 && !officialLayout;

  return (
    <div className="exam-sheet" style={{ width: hasDeductions ? '297mm' : '210mm', maxWidth: '100%' }}>
      {/* Official letterhead */}
      <div className="text-center border-b-2 border-school-navy pb-2 mb-3">
        <div className="flex items-center justify-center gap-3">
          <Image src={SCHOOL.logoSmall} alt="" width={56} height={56} className="object-contain" />
          <div>
            <h1 className="text-base font-black tracking-wide text-school-navy">
              SARKI MUDI ACADEMY, BIRNIN-KEBBI
            </h1>
            <p className="text-[10px] text-slate-700 mt-0.5">
              Nahuta Area, Bayan Filin-Sukuwa, Kamba, Kebbi State
            </p>
            <p className="text-[9px] text-slate-600">
              Tel: {SCHOOL.phones.join(', ')} · {SCHOOL.email}
            </p>
          </div>
        </div>
        <h2 className="text-sm font-bold uppercase tracking-widest mt-3 text-school-navy">
          General Staff Voucher
        </h2>
        <p className="text-[11px] mt-0.5">
          Period: <strong>{label}</strong>
          {month ? ` (${month})` : ''}
        </p>
        {hasDeductions && (
          <p className="text-[9px] text-slate-600 mt-0.5">
            Deductions applied: Late ₦{rates.late}/day · Absent ₦{rates.absent}/day (from staff attendance)
          </p>
        )}
      </div>

      <table className="w-full text-[11px] border-collapse mb-3">
        <thead>
          <tr className="bg-school-navy text-white">
            <th className="border border-school-navy px-2 py-1.5 w-10">SN</th>
            <th className="border border-school-navy px-2 py-1.5 text-left">Name</th>
            <th className="border border-school-navy px-2 py-1.5 text-left">Bank Name</th>
            <th className="border border-school-navy px-2 py-1.5">Account No.</th>
            <th className="border border-school-navy px-2 py-1.5 text-right">Basic Salary</th>
            {hasDeductions && (
              <>
                <th className="border border-school-navy px-2 py-1.5 text-right">Deductions</th>
                <th className="border border-school-navy px-2 py-1.5 text-right">Net Pay</th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {entries.map((e, i) => (
            <tr key={e.staffId} className={i % 2 ? 'bg-slate-50' : ''}>
              <td className="border border-slate-400 px-2 py-1 text-center">{i + 1}</td>
              <td className="border border-slate-400 px-2 py-1 text-left font-medium">{e.staffName}</td>
              <td className="border border-slate-400 px-2 py-1 text-left">{e.bankName || '—'}</td>
              <td className="border border-slate-400 px-2 py-1 text-center font-mono text-[10px]">
                {e.accountNumber || '—'}
              </td>
              <td className="border border-slate-400 px-2 py-1 text-right">
                {e.basicSalary.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </td>
              {hasDeductions && (
                <>
                  <td className="border border-slate-400 px-2 py-1 text-right text-red-700">
                    {e.totalDeductions
                      ? e.totalDeductions.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                      : '—'}
                  </td>
                  <td className="border border-slate-400 px-2 py-1 text-right font-semibold">
                    {e.netSalary.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                </>
              )}
            </tr>
          ))}
          <tr className="font-bold bg-slate-100">
            <td className="border border-slate-400 px-2 py-2" colSpan={4}>
              TOTAL
            </td>
            <td className="border border-slate-400 px-2 py-2 text-right">
              {totals.basic.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </td>
            {hasDeductions && (
              <>
                <td className="border border-slate-400 px-2 py-2 text-right text-red-700">
                  {totals.deductions.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td className="border border-slate-400 px-2 py-2 text-right">
                  {totals.net.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
              </>
            )}
          </tr>
        </tbody>
      </table>

      <div className="grid grid-cols-3 gap-6 text-[10px] text-center mt-10">
        <div>
          <div className="border-b border-black h-10 mb-1" />
          Prepared By
        </div>
        <div>
          <div className="border-b border-black h-10 mb-1" />
          Checked By
        </div>
        <div>
          <div className="border-b border-black h-10 mb-1" />
          Approved By (Proprietor / Headmaster)
        </div>
      </div>

      <p className="text-center text-[8px] text-slate-400 mt-4">
        {SCHOOL.name} · General Staff Voucher · {new Date().toLocaleDateString('en-GB')}
      </p>
    </div>
  );
}
