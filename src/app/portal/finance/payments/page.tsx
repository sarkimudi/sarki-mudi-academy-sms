'use client';
import { useEffect, useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import { formatCurrency, formatDate } from '@/lib/utils';
import type { UserRole, PaymentMethod } from '@/types';
import { Plus, X, Receipt, Pencil, Trash2 } from 'lucide-react';

interface P {
  id: string;
  studentName: string;
  admissionNumber: string;
  className: string;
  amount: number;
  previousBalance: number;
  newBalance: number;
  method: string;
  paymentDate: string;
  reference?: string;
}

export default function PaymentsPage() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string } | null>(null);
  const [payments, setPayments] = useState<P[]>([]);
  const [canEdit, setCanEdit] = useState(false);
  const [canRecord, setCanRecord] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');
  const [show, setShow] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [studentName, setStudentName] = useState('');
  const [admissionNumber, setAdmissionNumber] = useState('');
  const [className, setClassName] = useState('');
  const [amount, setAmount] = useState('');
  const [prevBalance, setPrevBalance] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then(async (d) => {
        if (!d.authenticated) router.replace('/login');
        else {
          setSession(d);
          const record =
            d.role === 'super_admin' ||
            d.role === 'school_admin' ||
            d.role === 'staff_admin';
          setCanRecord(record);
          setCanEdit(d.role === 'super_admin');
          try {
            const res = await fetch('/api/school-data?resource=payments');
            const data = await res.json();
            if (Array.isArray(data.items)) setPayments(data.items as P[]);
            if (typeof data.canEdit === 'boolean') setCanEdit(!!data.canEdit);
          } catch {}
        }
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  function openAdd() {
    setEditId(null);
    setStudentName('');
    setAdmissionNumber('');
    setClassName('');
    setAmount('');
    setPrevBalance('');
    setMethod('cash');
    setPaymentDate(new Date().toISOString().split('T')[0]);
    setShow(true);
  }

  function openEdit(p: P) {
    if (!canEdit) return;
    setEditId(p.id);
    setStudentName(p.studentName);
    setAdmissionNumber(p.admissionNumber);
    setClassName(p.className || '');
    setAmount(String(p.amount));
    setPrevBalance(String(p.previousBalance ?? ''));
    setMethod((p.method as PaymentMethod) || 'cash');
    setPaymentDate(p.paymentDate || new Date().toISOString().split('T')[0]);
    setShow(true);
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (editId && !canEdit) return;
    if (!editId && !canRecord) return;
    setSaving(true);
    setSaveMsg('');
    const amt = Number(amount);
    const prev = Number(prevBalance) || 0;
    const item: P = {
      id: editId || String(Date.now()),
      studentName: studentName.trim(),
      admissionNumber: admissionNumber.trim(),
      className,
      amount: amt,
      previousBalance: prev,
      newBalance: Math.max(0, prev - amt),
      method,
      paymentDate,
      reference: editId
        ? payments.find((x) => x.id === editId)?.reference
        : `RCP-${String(payments.length + 1).padStart(3, '0')}`,
    };
    try {
      const res = await fetch('/api/school-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          editId
            ? { resource: 'payments', action: 'update', id: editId, item }
            : { resource: 'payments', action: 'add', item }
        ),
      });
      const data = await res.json();
      if (res.ok) {
        const saved = (data.item as P) || item;
        if (editId) {
          setPayments((list) => list.map((x) => (x.id === editId ? saved : x)));
        } else {
          setPayments((list) => [saved, ...list]);
        }
        setSaveMsg(editId ? 'Payment updated.' : 'Payment recorded.');
        setShow(false);
        setEditId(null);
        setTimeout(() => setSaveMsg(''), 3000);
      } else {
        setSaveMsg(data.error || 'Could not save');
      }
    } catch {
      setSaveMsg('Could not save');
    }
    setSaving(false);
  }

  async function remove(id: string, name: string) {
    if (!canEdit) return;
    if (!confirm(`Delete payment for ${name}?`)) return;
    try {
      const res = await fetch('/api/school-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resource: 'payments', action: 'delete', id }),
      });
      const data = await res.json();
      if (res.ok) {
        setPayments((list) => list.filter((x) => x.id !== id));
        setSaveMsg('Payment deleted.');
        setTimeout(() => setSaveMsg(''), 2500);
      } else {
        setSaveMsg(data.error || 'Could not delete');
      }
    } catch {
      setSaveMsg('Could not delete');
    }
  }

  if (!session) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-400">Loading...</div>;
  }

  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Fee Payments">
      <div className="space-y-4">
        {saveMsg && <p className="text-sm text-green-700 font-medium">{saveMsg}</p>}
        <div className="flex flex-col sm:flex-row gap-3 justify-between items-start sm:items-center">
          <p className="text-sm text-slate-500">
            {canEdit ? 'You can correct or delete payment entries.' : 'Record new payments only.'}
          </p>
          {canRecord && (
            <button
              type="button"
              onClick={openAdd}
              className="inline-flex items-center gap-2 bg-school-navy text-white font-semibold px-4 py-2 rounded-lg text-sm"
            >
              <Plus size={18} /> Record Payment
            </button>
          )}
        </div>
        <div className="bg-white rounded-xl border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b text-left text-slate-500">
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Adm. No</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3 text-right">Prev</th>
                  <th className="px-4 py-3 text-right">New Bal</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Ref</th>
                  {canEdit && <th className="px-4 py-3">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {payments.length === 0 && (
                  <tr>
                    <td colSpan={canEdit ? 9 : 8} className="px-4 py-8 text-center text-slate-400">
                      No payments yet
                    </td>
                  </tr>
                )}
                {payments.map((p) => (
                  <tr key={p.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="px-4 py-3 text-slate-500">{formatDate(p.paymentDate)}</td>
                    <td className="px-4 py-3 font-medium">{p.studentName}</td>
                    <td className="px-4 py-3 font-mono text-xs">{p.admissionNumber}</td>
                    <td className="px-4 py-3 text-right font-semibold text-green-700">{formatCurrency(p.amount)}</td>
                    <td className="px-4 py-3 text-right text-slate-500">{formatCurrency(p.previousBalance)}</td>
                    <td className="px-4 py-3 text-right font-medium">{formatCurrency(p.newBalance)}</td>
                    <td className="px-4 py-3 capitalize">{p.method.replace('_', ' ')}</td>
                    <td className="px-4 py-3 font-mono text-xs">{p.reference}</td>
                    {canEdit && (
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(p)}
                            className="inline-flex items-center gap-1 text-xs px-2 py-1 border rounded-md hover:bg-slate-50"
                          >
                            <Pencil size={12} /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => remove(p.id, p.studentName)}
                            className="inline-flex items-center gap-1 text-xs px-2 py-1 border border-rose-200 text-rose-700 rounded-md hover:bg-rose-50"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-2 text-xs text-slate-400 border-t">{payments.length} payment(s)</div>
        </div>
      </div>
      {show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShow(false)} />
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <h2 className="text-lg font-bold text-school-navy flex items-center gap-2">
                <Receipt size={20} /> {editId ? 'Edit payment' : 'Record Payment'}
              </h2>
              <button type="button" onClick={() => setShow(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={save} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Student Name *</label>
                <input
                  required
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Adm. No *</label>
                  <input
                    required
                    value={admissionNumber}
                    onChange={(e) => setAdmissionNumber(e.target.value)}
                    className="w-full border rounded-lg px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Class</label>
                  <input
                    value={className}
                    onChange={(e) => setClassName(e.target.value)}
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Amount (₦) *</label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="1"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Prev Balance (₦)</label>
                  <input
                    type="number"
                    min="0"
                    value={prevBalance}
                    onChange={(e) => setPrevBalance(e.target.value)}
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Date</label>
                  <input
                    type="date"
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Method</label>
                  <select
                    value={method}
                    onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                  >
                    <option value="cash">Cash</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="pos">POS</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
              {amount !== '' && (
                <p className="text-sm bg-slate-50 rounded px-3 py-2">
                  New balance:{' '}
                  <strong>{formatCurrency(Math.max(0, Number(prevBalance || 0) - Number(amount || 0)))}</strong>
                </p>
              )}
              <div className="flex gap-3">
                <button type="button" onClick={() => setShow(false)} className="flex-1 border rounded-lg py-2.5 text-sm">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 bg-school-navy text-white rounded-lg py-2.5 text-sm font-semibold disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editId ? 'Update payment' : 'Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PortalShell>
  );
}
