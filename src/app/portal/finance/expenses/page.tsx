'use client';
import { useEffect, useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import { formatCurrency, formatDate } from '@/lib/utils';
import { SCHOOL } from '@/lib/school';
import type { UserRole, ExpenseRecord, PaymentMethod } from '@/types';
import { Plus, X, Wallet, Pencil, Trash2, Printer, ListPlus } from 'lucide-react';

const CATEGORIES = ['Teaching Materials', 'Utilities', 'Maintenance', 'Salaries', 'Transport', 'Food', 'Admin', 'Other'];

type Row = {
  key: string;
  description: string;
  category: string;
  amount: string;
  method: PaymentMethod;
  vendor: string;
  date: string;
  notes: string;
};

function emptyRow(): Row {
  return {
    key: `r-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    description: '',
    category: 'Teaching Materials',
    amount: '',
    method: 'cash',
    vendor: '',
    date: new Date().toISOString().split('T')[0],
    notes: '',
  };
}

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
  const [rows, setRows] = useState<Row[]>([emptyRow()]);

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
    setRows([emptyRow()]);
    setShow(true);
  }

  function openEdit(e: ExpenseRecord) {
    if (!canEdit) return;
    setEditId(e.id);
    setRows([
      {
        key: e.id,
        description: e.description || '',
        category: e.category || 'Other',
        amount: String(e.amount ?? ''),
        method: (e.paymentMethod as PaymentMethod) || 'cash',
        vendor: e.vendor || '',
        date: e.date || new Date().toISOString().split('T')[0],
        notes: (e as { notes?: string }).notes || '',
      },
    ]);
    setShow(true);
  }

  function updateRow(key: string, patch: Partial<Row>) {
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (editId && !canEdit) return;
    if (!editId && !canAdd) return;
    setSaving(true);
    setSaveMsg('');
    try {
      if (editId) {
        const r = rows[0];
        const res = await fetch('/api/expenses', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: editId,
            description: r.description,
            category: r.category,
            amount: r.amount,
            paymentMethod: r.method,
            vendor: r.vendor,
            date: r.date,
            notes: r.notes,
          }),
        });
        const data = await res.json();
        if (res.ok) {
          setShow(false);
          setEditId(null);
          setSaveMsg('Saved');
          setTimeout(() => setSaveMsg(''), 2500);
          load();
        } else setSaveMsg(data.error || 'Could not save');
      } else {
        const items = rows
          .filter((r) => r.description.trim() && r.amount !== '')
          .map((r) => ({
            description: r.description.trim(),
            category: r.category,
            amount: r.amount,
            paymentMethod: r.method,
            vendor: r.vendor,
            date: r.date,
            notes: r.notes,
          }));
        if (!items.length) {
          setSaveMsg('Enter at least one expense with description and amount');
          setSaving(false);
          return;
        }
        const res = await fetch('/api/expenses', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ items }),
        });
        const data = await res.json();
        if (res.ok) {
          setShow(false);
          setSaveMsg(data.count > 1 ? `Saved ${data.count} expenses` : 'Saved');
          setTimeout(() => setSaveMsg(''), 3500);
          load();
        } else setSaveMsg(data.error || 'Could not save');
      }
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string, label: string) {
    if (!canEdit) return;
    if (!confirm(`Delete expense "${label}"?`)) return;
    const res = await fetch(`/api/expenses?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.ok) {
      setSaveMsg('Deleted');
      setTimeout(() => setSaveMsg(''), 2500);
      load();
    }
  }

  if (!session) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-400">Loading...</div>;
  }

  const printedAt = new Date().toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' });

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
            <button type="button" onClick={() => window.print()} disabled={expenses.length === 0} className="inline-flex items-center gap-2 border bg-white text-school-navy font-semibold px-4 py-2 rounded-lg text-sm disabled:opacity-50">
              <Printer size={18} /> Print
            </button>
            {canAdd && (
              <button type="button" onClick={openAdd} className="inline-flex items-center gap-2 bg-school-navy text-white font-semibold px-4 py-2 rounded-lg text-sm">
                <ListPlus size={18} /> Add expense(s)
              </button>
            )}
          </div>
        </div>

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
                  {canEdit && <th className="px-4 py-3">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {expenses.length === 0 ? (
                  <tr>
                    <td colSpan={canEdit ? 7 : 6} className="px-4 py-8 text-center text-slate-400">No expenses recorded</td>
                  </tr>
                ) : (
                  expenses.map((e) => (
                    <tr key={e.id} className="border-b border-slate-100">
                      <td className="px-4 py-3 text-slate-500">{formatDate(e.date)}</td>
                      <td className="px-4 py-3 font-medium">{e.description}</td>
                      <td className="px-4 py-3">{e.category}</td>
                      <td className="px-4 py-3 text-slate-500">{e.vendor || '–'}</td>
                      <td className="px-4 py-3 text-right font-semibold text-rose-700">{formatCurrency(e.amount)}</td>
                      <td className="px-4 py-3 capitalize">{e.paymentMethod?.replace('_', ' ')}</td>
                      {canEdit && (
                        <td className="px-4 py-3">
                          <div className="flex gap-1">
                            <button type="button" onClick={() => openEdit(e)} className="text-xs px-2 py-1 border rounded-md"><Pencil size={12} /></button>
                            <button type="button" onClick={() => remove(e.id, e.description)} className="text-xs px-2 py-1 border border-rose-200 text-rose-700 rounded-md"><Trash2 size={12} /></button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="print-only hidden">
          <div className="text-center border-b pb-3 mb-4">
            <p className="text-lg font-bold">{SCHOOL.name}</p>
            <p className="text-xs">{SCHOOL.address}</p>
            <p className="text-sm font-semibold mt-2">School Expenses · {printedAt}</p>
          </div>
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr>
                <th className="border px-2 py-1 text-left">Date</th>
                <th className="border px-2 py-1 text-left">Description</th>
                <th className="border px-2 py-1 text-left">Category</th>
                <th className="border px-2 py-1 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {expenses.map((e) => (
                <tr key={e.id}>
                  <td className="border px-2 py-1">{formatDate(e.date)}</td>
                  <td className="border px-2 py-1">{e.description}</td>
                  <td className="border px-2 py-1">{e.category}</td>
                  <td className="border px-2 py-1 text-right">{Number(e.amount || 0).toLocaleString('en-NG')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {show && (canAdd || canEdit) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShow(false)} />
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b sticky top-0 bg-white">
              <h2 className="text-lg font-bold text-school-navy">{editId ? 'Edit expense' : 'Add expense(s)'}</h2>
              <button type="button" onClick={() => setShow(false)}><X size={20} /></button>
            </div>
            <form onSubmit={save} className="p-6 space-y-4">
              {!editId && <p className="text-sm text-slate-500">Add one or more rows, then save all at once.</p>}
              {rows.map((r, idx) => (
                <div key={r.key} className="border rounded-xl p-4 space-y-3 bg-slate-50/50">
                  <div className="flex justify-between">
                    <span className="text-xs font-semibold text-slate-500">Row {idx + 1}</span>
                    {!editId && rows.length > 1 && (
                      <button type="button" onClick={() => setRows((p) => p.filter((x) => x.key !== r.key))} className="text-xs text-rose-600">Remove</button>
                    )}
                  </div>
                  <input required placeholder="Description *" value={r.description} onChange={(e) => updateRow(r.key, { description: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm bg-white" />
                  <div className="grid grid-cols-2 gap-3">
                    <select value={r.category} onChange={(e) => updateRow(r.key, { category: e.target.value })} className="border rounded-lg px-3 py-2 text-sm bg-white">
                      {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                    </select>
                    <input required type="number" min="0" placeholder="Amount ₦" value={r.amount} onChange={(e) => updateRow(r.key, { amount: e.target.value })} className="border rounded-lg px-3 py-2 text-sm bg-white" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <input type="date" value={r.date} onChange={(e) => updateRow(r.key, { date: e.target.value })} className="border rounded-lg px-3 py-2 text-sm bg-white" />
                    <select value={r.method} onChange={(e) => updateRow(r.key, { method: e.target.value as PaymentMethod })} className="border rounded-lg px-3 py-2 text-sm bg-white">
                      <option value="cash">Cash</option>
                      <option value="bank_transfer">Bank Transfer</option>
                      <option value="pos">POS</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <input placeholder="Vendor" value={r.vendor} onChange={(e) => updateRow(r.key, { vendor: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm bg-white" />
                </div>
              ))}
              {!editId && (
                <button type="button" onClick={() => setRows((p) => [...p, emptyRow()])} className="inline-flex items-center gap-1 text-sm font-semibold text-school-navy">
                  <Plus size={16} /> Add another row
                </button>
              )}
              <div className="flex gap-3">
                <button type="button" onClick={() => setShow(false)} className="flex-1 border rounded-lg py-2.5 text-sm">Cancel</button>
                <button type="submit" disabled={saving} className="flex-1 bg-school-navy text-white rounded-lg py-2.5 text-sm font-semibold disabled:opacity-60">
                  {saving ? 'Saving...' : editId ? 'Update' : rows.length > 1 ? `Save ${rows.length} expenses` : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PortalShell>
  );
}
