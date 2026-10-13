import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import {
  listDocuments,
  addDocument,
  updateDocument,
  deleteDocument,
  getDataBackend,
} from '@/lib/school-data';
import { isDemoExpense } from '@/lib/demo-expense';

const VIEW_ROLES = ['super_admin', 'school_admin', 'staff_admin', 'proprietor'];
const EXPENSE_ADD_ROLES = ['super_admin', 'proprietor'];
const EXPENSE_EDIT_ROLES = ['super_admin'];

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!VIEW_ROLES.includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  try {
    let expenses = await listDocuments('expenses');
    const demoRows = expenses.filter((e) => isDemoExpense(e));
    if (demoRows.length > 0) {
      for (const row of demoRows) {
        try {
          await deleteDocument('expenses', String(row.id));
        } catch (err) {
          console.error('[expenses] demo purge failed', row.id, err);
        }
      }
      expenses = expenses.filter((e) => !isDemoExpense(e));
    }
    const total = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
    expenses.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    return NextResponse.json({
      expenses,
      total,
      backend: getDataBackend(),
      canAdd: EXPENSE_ADD_ROLES.includes(session.role),
      canEdit: EXPENSE_EDIT_ROLES.includes(session.role),
      demoPurged: demoRows.length,
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Failed to load expenses' }, { status: 500 });
  }
}

async function saveOne(
  sessionUserId: string,
  row: {
    date?: string;
    description?: string;
    category?: string;
    amount?: number | string;
    paymentMethod?: string;
    vendor?: string;
    reference?: string;
    notes?: string;
  }
) {
  const { date, description, category, amount, paymentMethod, vendor, reference, notes } = row;
  if (!description || amount === undefined || amount === '' || !category) {
    throw new Error('Missing required fields');
  }
  if (isDemoExpense({ description, amount: Number(amount), vendor })) {
    throw new Error('That description matches old demo data — use a real expense description');
  }
  return addDocument('expenses', {
    date: date || new Date().toISOString().split('T')[0],
    session: '2025/2026',
    term: 'First Term',
    description: String(description).trim(),
    category,
    amount: Number(amount),
    paymentMethod: paymentMethod || 'cash',
    vendor: vendor || '',
    reference: reference || '',
    notes: notes || '',
    recordedBy: sessionUserId,
  });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!EXPENSE_ADD_ROLES.includes(session.role)) {
    return NextResponse.json({ error: 'Not allowed to record expenses' }, { status: 403 });
  }
  const body = await req.json();

  if (Array.isArray(body.items)) {
    if (body.items.length === 0) {
      return NextResponse.json({ error: 'No expenses to save' }, { status: 400 });
    }
    const saved = [];
    const errors: string[] = [];
    for (let i = 0; i < body.items.length; i++) {
      try {
        const result = await saveOne(session.userId, body.items[i]);
        saved.push(result.item);
      } catch (e) {
        errors.push(`Row ${i + 1}: ${e instanceof Error ? e.message : 'failed'}`);
      }
    }
    if (saved.length === 0) {
      return NextResponse.json({ error: errors.join('; ') || 'Failed to save' }, { status: 400 });
    }
    return NextResponse.json({
      ok: true,
      count: saved.length,
      expenses: saved,
      errors: errors.length ? errors : undefined,
    });
  }

  try {
    const result = await saveOne(session.userId, body);
    return NextResponse.json({ expense: result.item, backend: result.backend });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Failed to save expense' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!EXPENSE_EDIT_ROLES.includes(session.role)) {
    return NextResponse.json({ error: 'Only Super Admin can edit expenses' }, { status: 403 });
  }
  const body = await req.json();
  const { id } = body;
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });

  const patch: Record<string, unknown> = { lastEditedBy: session.userId };
  if (body.description !== undefined) patch.description = String(body.description).trim();
  if (body.category !== undefined) patch.category = body.category;
  if (body.amount !== undefined && body.amount !== '') patch.amount = Number(body.amount);
  if (body.date !== undefined) patch.date = body.date;
  if (body.paymentMethod !== undefined) patch.paymentMethod = body.paymentMethod;
  if (body.vendor !== undefined) patch.vendor = body.vendor;
  if (body.reference !== undefined) patch.reference = body.reference;
  if (body.notes !== undefined) patch.notes = body.notes;

  try {
    const result = await updateDocument('expenses', String(id), patch);
    return NextResponse.json({ expense: result.item, backend: result.backend });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Failed to update expense' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!EXPENSE_EDIT_ROLES.includes(session.role)) {
    return NextResponse.json({ error: 'Only Super Admin can delete expenses' }, { status: 403 });
  }
  const id = req.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
  try {
    const result = await deleteDocument('expenses', id);
    return NextResponse.json({ ok: true, backend: result.backend });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Failed to delete' },
      { status: 500 }
    );
  }
}
