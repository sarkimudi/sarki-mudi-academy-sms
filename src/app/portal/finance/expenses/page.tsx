'use client';
import { useEffect, useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import { formatCurrency, formatDate } from '@/lib/utils';
import { SCHOOL } from '@/lib/school';
import type { UserRole, ExpenseRecord, PaymentMethod } from '@/types';
import { Plus, X, Wallet, Pencil, Trash2, Printer } from 'lucide-react';

const CATEGORIES = ['Teaching Materials', 'Utilities', 'Maintenance', 'Salaries', 'Transport', 'Food', 'Admin', 'Other'];

export default function ExpensesPage() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string } | null>(null);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [canAdd, setCanAdd] = useState(false);
  const [canEdit, setCanEdit] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');
  const [show, setShow] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Teaching Materials');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [vendor, setVendor] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then((data) => {
        if (!data.authenticated) {
          router.replace('/login');
          return;
        }
        setSession(data);
        load();
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  function load() {
    fetch('/api/expenses')
      .then((r) => r.json())
      .then((data) => {
        setExpenses(data.expenses || []);
        setTotal(data.total || 0);
        setCanAdd(!!data.canAdd);
        setCanEdit(!!data.canEdit);
      });
  }

  function openAdd() {
    if (!canAdd) return;
    setEditId(null);
    setDescription('');
    setCategory('Teaching Materials');
    setAmount('');
    setMethod('cash');
    setVendor('');
    setDate(new Date().toISOString().split('T')[0]);
    setNotes('');
    setShow(true);
  }

  function openEdit(e: ExpenseRecord) {
    if (!canEdit) return;
    setEditId(e.id);
    setDescription(e.description || '');
    setCategory(e.category || 'Other');
    setAmount(String(e.amount ?? ''));
    setMethod((e.paymentMethod as PaymentMethod) || 'cash');
    setVendor(e.vendor || '');
    setDate(e.date || new Date().toISOString().split('T')[0]);
    setNotes((e as { notes?: string }).notes || '');
    setShow(true);
  }

  function handlePrint() {
    window.print();
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (editId && !canEdit) return;
    if (!editId && !canAdd) return;
    setSaving(true);
    setSaveMsg('');
    try {
      const payload = { description, category, amount, paymentMethod: method, vendor, date, notes };
      const res = await fetch('/api/expenses', {
        method: editId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editId ? { id: editId, ...payload } : payload),
      });
      const data = await res.json();
      if (res.ok) {
        setShow(false);
        setEditId(null);
        setSaveMsg('Saved');
        setTimeout(() => setSaveMsg(''), 2500);
        load();
      } else {
        setSaveMsg(data.error || 'Could not save');
      }
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string, label: string) {
    if (!canEdit) return;
    if (!confirm(`Delete expense “${label}”?`)) return;
    setSaveMsg('');
    try {
      const res = await fetch(`/api/expenses?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok) {
        setSaveMsg('Deleted');
        setTimeout(() => setSaveMsg(''), 2500);
        load();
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

  const printedAt = new Date().toLocaleString('en-NG', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="School Expenses">
      <div className="space-y-4">
        {saveMsg && <p className="text-sm text-green-700 font-medium no-print">{saveMsg}</p>}

        <div className="flex flex-col sm:flex-row gap-3 justify-between items-start sm:items-center no-print">
          <div className="bg-white rounded-xl border px-5 py-3 flex items-center gap-3">
            <Wallet className="text-rose-600" size={22} />
            <div>
              <p className="text-xs text-slate-500">Total expenses</p>
              <p className="text-xl font-bold text-school-navy">{formatCurrency(total)}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handlePrint}
              disabled={expenses.length === 0}
              className="inline-flex items-center gap-2 border border-slate-200 bg-white text-school-navy font-semibold px-4 py-2 rounded-lg text-sm hover:bg-slate-50 disabled:opacity-50"
            >
              <Printer size={18} /> Print
            </button>
            {canAdd && (
              <button
                type="button"
                onClick={openAdd}
                className="inline-flex items-center gap-2 bg-school-navy text-white font-semibold px-4 py-2 rounded-lg text-sm"
              >
                <Plus size={18} /> Add Expense
              </button>
            )}
          </div>
        </div>

        {/* Screen table */}
        <div className="bg-white rounded-xl border overflow-hidden no-print">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b text-left text-slate-500">
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Vendor</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">By</th>
                  {canEdit && <th className="px-4 py-3">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {expenses.length === 0 ? (
                  <tr>
                    <td colSpan={canEdit ? 8 : 7} className="px-4 py-8 text-center text-slate-400">
                      No expenses recorded
                    </td>
                  </tr>
                ) : (
                  expenses.map((e) => (
                    <tr key={e.id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="px-4 py-3 text-slate-500">{formatDate(e.date)}</td>
                      <td className="px-4 py-3 font-medium">{e.description}</td>
                      <td className="px-4 py-3">{e.category}</td>
                      <td className="px-4 py-3 text-slate-500">{e.vendor || '–'}</td>
                      <td className="px-4 py-3 text-right font-semibold text-rose-700">
                        {formatCurrency(e.amount)}
                      </td>
                      <td className="px-4 py-3 capitalize">{e.paymentMethod?.replace('_', ' ')}</td>
                      <td className="px-4 py-3 text-xs font-mono text-slate-400">{e.recordedBy}</td>
                      {canEdit && (
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            <button
                              type="button"
                              onClick={() => openEdit(e)}
                              className="inline-flex items-center gap-1 text-xs px-2 py-1 border rounded-md hover:bg-slate-50"
                            >
                              <Pencil size={12} /> Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => remove(e.id, e.description)}
                              className="inline-flex items-center gap-1 text-xs px-2 py-1 border border-rose-200 text-rose-700 rounded-md hover:bg-rose-50"
                            >
                              <Trash2 size={12} /> Delete
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-2 text-xs text-slate-400 border-t">
            {expenses.length} expense(s) · Total: {formatCurrency(total)}
          </div>
        </div>

        {/* Print-only layout */}
        <div className="print-only hidden">
          <div className="text-center border-b border-slate-800 pb-3 mb-4">
            <p className="text-lg font-bold tracking-wide">{SCHOOL.name}</p>
            <p className="text-xs mt-0.5">{SCHOOL.address}</p>
            <p className="text-xs">
              {SCHOOL.phones.join(' · ')} · {SCHOOL.email}
            </p>
            <p className="text-sm font-semibold mt-3 uppercase tracking-wider">School Expenses</p>
            <p className="text-xs text-slate-600 mt-1">Printed: {printedAt}</p>
          </div>

          <table className="w-full text-xs border-collapse">
            <thead>
              <tr>
                <th className="border border-slate-400 bg-slate-100 px-2 py-1.5 text-left">SN</th>
                <th className="border border-slate-400 bg-slate-100 px-2 py-1.5 text-left">Date</th>
                <th className="border border-slate-400 bg-slate-100 px-2 py-1.5 text-left">Description</th>
                <th className="border border-slate-400 bg-slate-100 px-2 py-1.5 text-left">Category</th>
                <th className="border border-slate-400 bg-slate-100 px-2 py-1.5 text-left">Vendor</th>
                <th className="border border-slate-400 bg-slate-100 px-2 py-1.5 text-left">Method</th>
                <th className="border border-slate-400 bg-slate-100 px-2 py-1.5 text-right">Amount (₦)</th>
              </tr>
            </thead>
            <tbody>
              {expenses.map((e, i) => (
                <tr key={e.id}>
                  <td className="border border-slate-400 px-2 py-1">{i + 1}</td>
                  <td className="border border-slate-400 px-2 py-1 whitespace-nowrap">{formatDate(e.date)}</td>
                  <td className="border border-slate-400 px-2 py-1">{e.description}</td>
                  <td className="border border-slate-400 px-2 py-1">{e.category}</td>
                  <td className="border border-slate-400 px-2 py-1">{e.vendor || '–'}</td>
                  <td className="border border-slate-400 px-2 py-1 capitalize">
                    {e.paymentMethod?.replace('_', ' ') || '–'}
                  </td>
                  <td className="border border-slate-400 px-2 py-1 text-right font-medium">
                    {Number(e.amount || 0).toLocaleString('en-NG')}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={6} className="border border-slate-400 px-2 py-2 text-right font-bold">
                  Total
                </td>
                <td className="border border-slate-400 px-2 py-2 text-right font-bold">
                  {Number(total || 0).toLocaleString('en-NG')}
                </td>
              </tr>
            </tfoot>
          </table>

          <p className="text-[10px] text-slate-500 mt-6">
            {expenses.length} expense(s) · {SCHOOL.motto}
          </p>
        </div>
      </div>

      {show && (canAdd || canEdit) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShow(false)} />
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <h2 className="text-lg font-bold text-school-navy">{editId ? 'Edit expense' : 'Add Expense'}</h2>
              <button type="button" onClick={() => setShow(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={save} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Description *</label>
                <input
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Category *</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </div>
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
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Date</label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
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
              <div>
                <label className="block text-sm font-medium mb-1">Vendor / Paid to</label>
                <input
                  value={vendor}
                  onChange={(e) => setVendor(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Notes</label>
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShow(false)} className="flex-1 border rounded-lg py-2.5 text-sm">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 bg-school-navy text-white rounded-lg py-2.5 text-sm font-semibold disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editId ? 'Update' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PortalShell>
  );
}
