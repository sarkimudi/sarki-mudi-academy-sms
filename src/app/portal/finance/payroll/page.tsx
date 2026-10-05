'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import { SalaryVoucher } from '@/components/print/SalaryVoucher';
import { formatCurrency } from '@/lib/utils';
import type { UserRole, PayrollEntry } from '@/types';
import { Printer, RefreshCw, Pencil, X } from 'lucide-react';

export default function PayrollPage() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string } | null>(null);
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [entries, setEntries] = useState<PayrollEntry[]>([]);
  const [totals, setTotals] = useState({ basic: 0, late: 0, absent: 0, deductions: 0, net: 0 });
  const [rates, setRates] = useState({ late: 500, absent: 1000 });
  const [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState(false);
  const [officialLayout, setOfficialLayout] = useState(true);
  const [editRow, setEditRow] = useState<PayrollEntry | null>(null);
  const [editBasic, setEditBasic] = useState('');
  const [saveMsg, setSaveMsg] = useState('');

  const canEdit = session?.role === 'super_admin';

  useEffect(() => {
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then((data) => {
        if (!data.authenticated) {
          router.replace('/login');
          return;
        }
        // Salary / payroll is finance-only: Super Admin + Proprietor (not Admin or HM)
        if (!['super_admin', 'proprietor'].includes(data.role)) {
          router.replace('/portal/dashboard');
          return;
        }
        setSession(data);
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  useEffect(() => {
    if (session) load(month, officialLayout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, month, officialLayout]);

  function load(m: string, basicOnly: boolean) {
    setLoading(true);
    const mode = basicOnly ? 'basic' : 'attendance';
    fetch(`/api/payroll?month=${m}&mode=${mode}`)
      .then((r) => r.json())
      .then((data) => {
        setEntries(data.entries || []);
        setTotals(data.totals || { basic: 0, late: 0, absent: 0, deductions: 0, net: 0 });
        setRates(data.rates || { late: 500, absent: 1000 });
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }

  function monthLabel(m: string) {
    const [y, mo] = m.split('-');
    const names = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December',
    ];
    return `${names[Number(mo) - 1]} ${y}`;
  }

  function openEdit(e: PayrollEntry) {
    if (!canEdit) return;
    setEditRow(e);
    setEditBasic(String(e.basicSalary));
  }

  async function saveBasic() {
    if (!editRow || !canEdit) return;
    const basic = Number(editBasic) || 0;
    try {
      const staffRes = await fetch('/api/school-data?resource=staff');
      const staffData = await staffRes.json();
      const staffItems = Array.isArray(staffData.items) ? staffData.items : [];
      const inStaff = staffItems.some((t: any) => (t.staffId || t.id) === editRow.staffId);

      if (inStaff) {
        const next = staffItems.map((t: any) => {
          const id = t.staffId || t.id;
          if (id === editRow.staffId) return { ...t, id, staffId: id, basicSalary: basic };
          return { ...t, id: t.staffId || t.id };
        });
        await fetch('/api/school-data', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resource: 'staff', items: next }),
        });
      } else {
        const res = await fetch('/api/school-data?resource=teachers');
        const data = await res.json();
        const items = Array.isArray(data.items) ? data.items : [];
        const next = items.map((t: any) => {
          const id = t.staffId || t.id;
          if (id === editRow.staffId) return { ...t, id, staffId: id, salary: basic };
          return { ...t, id: t.staffId || t.id };
        });
        await fetch('/api/school-data', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resource: 'teachers', items: next }),
        });
      }

      load(month, officialLayout);
      setSaveMsg('Saved');
      setTimeout(() => setSaveMsg(''), 2500);
      setEditRow(null);
    } catch {
      setSaveMsg('Could not save');
    }
  }

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-400">Loading...</div>
    );
  }

  return (
    <>
      <div className="no-print">
        <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Payroll / Staff Salary">
          <div className="space-y-4">
            {saveMsg && <p className="text-sm text-green-700 font-medium">{saveMsg}</p>}
            <div className="bg-white rounded-xl border p-4 flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
                <div className="flex items-center gap-3">
                  <div>
                    <label className="text-xs text-slate-500 block mb-1">Payroll month</label>
                    <input
                      type="month"
                      value={month}
                      onChange={(e) => setMonth(e.target.value)}
                      className="border rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => load(month, officialLayout)}
                    className="mt-5 p-2 border rounded-lg hover:bg-slate-50"
                    title="Recalculate"
                  >
                    <RefreshCw size={18} />
                  </button>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPreview(true)}
                    className="inline-flex items-center gap-2 border border-school-navy text-school-navy font-semibold px-4 py-2 rounded-lg text-sm"
                  >
                    Preview Voucher
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPreview(true);
                      setTimeout(() => window.print(), 300);
                    }}
                    className="inline-flex items-center gap-2 bg-school-navy text-white font-semibold px-4 py-2 rounded-lg text-sm"
                  >
                    <Printer size={18} /> Print / Save PDF
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-4 text-sm text-slate-700 border-t pt-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={officialLayout}
                    onChange={(e) => setOfficialLayout(e.target.checked)}
                    className="w-4 h-4"
                  />
                  Official layout (Basic Salary only)
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!officialLayout}
                    onChange={(e) => setOfficialLayout(!e.target.checked)}
                    className="w-4 h-4"
                  />
                  Use attendance (late / absent deductions)
                </label>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-white rounded-xl border p-4">
                <p className="text-xs text-slate-500">Total Basic</p>
                <p className="text-lg font-bold text-school-navy">{formatCurrency(totals.basic)}</p>
              </div>
              <div className="bg-white rounded-xl border p-4">
                <p className="text-xs text-slate-500">Late Deductions</p>
                <p className="text-lg font-bold text-yellow-700">{formatCurrency(totals.late)}</p>
              </div>
              <div className="bg-white rounded-xl border p-4">
                <p className="text-xs text-slate-500">Absence Deductions</p>
                <p className="text-lg font-bold text-red-700">{formatCurrency(totals.absent)}</p>
              </div>
              <div className="bg-white rounded-xl border p-4">
                <p className="text-xs text-slate-500">Net Payable</p>
                <p className="text-lg font-bold text-green-700">{formatCurrency(totals.net)}</p>
              </div>
            </div>

            <div className="bg-white rounded-xl border overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b text-left text-slate-500">
                      <th className="px-3 py-3">Staff</th>
                      <th className="px-3 py-3">Role</th>
                      <th className="px-3 py-3">Section</th>
                      <th className="px-3 py-3">Bank / Account</th>
                      <th className="px-3 py-3 text-right">Basic</th>
                      <th className="px-3 py-3 text-right">Late</th>
                      <th className="px-3 py-3 text-right">Absent</th>
                      <th className="px-3 py-3 text-right">Deductions</th>
                      <th className="px-3 py-3 text-right">Net Salary</th>
                      {canEdit && <th className="px-3 py-3">Actions</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr>
                        <td colSpan={canEdit ? 10 : 9} className="px-4 py-8 text-center text-slate-400">
                          Calculating...
                        </td>
                      </tr>
                    ) : entries.length === 0 ? (
                      <tr>
                        <td colSpan={canEdit ? 10 : 9} className="px-4 py-8 text-center text-slate-400">
                          —
                        </td>
                      </tr>
                    ) : (
                      entries.map((e) => (
                        <tr key={e.staffId} className="border-b border-slate-100 hover:bg-slate-50">
                          <td className="px-3 py-3">
                            <p className="font-medium">{e.staffName}</p>
                            <p className="text-xs font-mono text-slate-400">{e.staffId}</p>
                          </td>
                          <td className="px-3 py-3 text-xs">
                            {(e as any).jobLabel || e.jobRole || '—'}
                          </td>
                          <td className="px-3 py-3 capitalize">{e.section}</td>
                          <td className="px-3 py-3 text-xs">
                            <p>{e.bankName || '–'}</p>
                            <p className="font-mono text-slate-400">{e.accountNumber || ''}</p>
                          </td>
                          <td className="px-3 py-3 text-right">{formatCurrency(e.basicSalary)}</td>
                          <td className="px-3 py-3 text-right">
                            {e.lateCount > 0 ? (
                              <span className="text-yellow-700">
                                {formatCurrency(e.lateDeduction)}{' '}
                                <span className="text-xs">({e.lateCount}×)</span>
                              </span>
                            ) : (
                              '–'
                            )}
                          </td>
                          <td className="px-3 py-3 text-right">
                            {e.absentCount > 0 ? (
                              <span className="text-red-700">
                                {formatCurrency(e.absenceDeduction)}{' '}
                                <span className="text-xs">({e.absentCount}×)</span>
                              </span>
                            ) : (
                              '–'
                            )}
                          </td>
                          <td className="px-3 py-3 text-right font-medium">{formatCurrency(e.totalDeductions)}</td>
                          <td className="px-3 py-3 text-right font-bold text-green-700">
                            {formatCurrency(e.netSalary)}
                          </td>
                          {canEdit && (
                            <td className="px-3 py-3">
                              <button
                                type="button"
                                onClick={() => openEdit(e)}
                                className="inline-flex items-center gap-1 text-xs px-2 py-1 border rounded-md hover:bg-slate-50"
                              >
                                <Pencil size={12} /> Edit
                              </button>
                            </td>
                          )}
                        </tr>
                      ))
                    )}
                  </tbody>
                  {!loading && entries.length > 0 && (
                    <tfoot>
                      <tr className="bg-slate-50 font-bold border-t-2">
                        <td className="px-3 py-3" colSpan={4}>
                          TOTALS
                        </td>
                        <td className="px-3 py-3 text-right">{formatCurrency(totals.basic)}</td>
                        <td className="px-3 py-3 text-right">{formatCurrency(totals.late)}</td>
                        <td className="px-3 py-3 text-right">{formatCurrency(totals.absent)}</td>
                        <td className="px-3 py-3 text-right">{formatCurrency(totals.deductions)}</td>
                        <td className="px-3 py-3 text-right text-green-700">{formatCurrency(totals.net)}</td>
                        {canEdit && <td />}
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </div>
          </div>
        </PortalShell>
      </div>

      {editRow && canEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print">
          <div className="absolute inset-0 bg-black/40" onClick={() => setEditRow(null)} />
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-4">
            <div className="flex justify-between">
              <h2 className="font-bold text-school-navy">Edit basic salary</h2>
              <button type="button" onClick={() => setEditRow(null)}>
                <X size={20} />
              </button>
            </div>
            <p className="text-sm text-slate-600">{editRow.staffName}</p>
            <div>
              <label className="block text-sm font-medium mb-1">Basic salary (₦)</label>
              <input
                type="number"
                min={0}
                value={editBasic}
                onChange={(e) => setEditBasic(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div className="flex gap-3">
              <button type="button" onClick={() => setEditRow(null)} className="flex-1 border rounded-lg py-2 text-sm">
                Cancel
              </button>
              <button
                type="button"
                onClick={saveBasic}
                className="flex-1 bg-school-navy text-white rounded-lg py-2 text-sm font-semibold"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {preview && (
        <div>
          <div className="no-print sticky top-0 bg-white border-b px-4 py-3 flex gap-3 z-50 shadow">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 bg-school-navy text-white font-semibold px-4 py-2 rounded-lg text-sm"
            >
              <Printer size={18} /> Print / Save PDF
            </button>
            <button type="button" onClick={() => setPreview(false)} className="px-4 py-2 border rounded-lg text-sm">
              Close
            </button>
          </div>
          <div className="bg-slate-200 py-6 overflow-x-auto print:bg-white print:py-0">
            <SalaryVoucher
              month={month}
              label={monthLabel(month)}
              entries={entries}
              totals={totals}
              rates={rates}
              officialLayout={officialLayout}
            />
          </div>
        </div>
      )}
    </>
  );
}
