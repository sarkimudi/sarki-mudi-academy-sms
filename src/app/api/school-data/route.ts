import { NextRequest, NextResponse } from 'next/server';
import { getSession, normalizeUserId, userIdVariants } from '@/lib/auth';
import {
  listDocuments,
  saveList,
  upsertList,
  addDocument,
  updateDocument,
  deleteDocument,
  getSingleton,
  saveSingleton,
  getDataBackend,
  isListResource,
  isSingletonResource,
  type SchoolResource,
} from '@/lib/school-data';
import { ensureAccount } from '@/lib/account-store';
import { isDemoStudentName, isDemoResultRow } from '@/lib/fee-collection';
import { isDemoExpense } from '@/lib/demo-expense';
import type { Section, UserRole } from '@/types';

const WRITE_ROLES = ['super_admin', 'school_admin', 'staff_admin'];
const EDIT_ROLES = ['super_admin', 'school_admin', 'staff_admin'];
/** All resources the school-data API may read/write. Keep in sync with school-data.ts */
const ALL = [
  'students',
  'classes',
  'fees',
  'settings',
  'expenses',
  'payments',
  'teachers',
  'staff',
  'results',
  'staff_attendance',
  'duty',
  'duty_settings',
  'subjects',
];

function canEditResource(role: string, resource: string): boolean {
  if (resource === 'payments') return role === 'super_admin';
  if (resource === 'fees' || resource === 'settings') return role === 'super_admin' || role === 'school_admin';
  return EDIT_ROLES.includes(role);
}

function idsOverlap(a: string, b: string): boolean {
  const va = new Set(userIdVariants(a));
  return userIdVariants(b).some((x) => va.has(x));
}

async function ensureTeacherLogins(items: Record<string, unknown>[]) {
  for (const t of items) {
    const id = String(t.staffId || t.id || '').trim();
    const fullName = String(t.fullName || '').trim();
    if (!id || !fullName) continue;
    if (t.status === 'inactive') continue;
    const section =
      t.section === 'islamiyya' || t.section === 'conventional'
        ? (t.section as Section)
        : undefined;
    try {
      await ensureAccount({
        id: normalizeUserId(id),
        role: 'teacher' as UserRole,
        fullName,
        section,
        syncProfile: true,
      });
    } catch (e) {
      console.error('[school-data] ensure teacher login', id, e);
    }
  }
}

async function assertTeacherIdFree(staffId: string, excludeId?: string) {
  const id = normalizeUserId(staffId);
  const staff = await listDocuments('staff');
  const clash = staff.find((s) => {
    const sid = String(s.staffId || s.id || '');
    if (excludeId && idsOverlap(sid, excludeId)) return false;
    return idsOverlap(sid, id);
  });
  if (clash) {
    throw new Error(
      `ID ${id} is already used by management (${clash.fullName}). Use a different staff ID.`
    );
  }
}

function studentLooksDemo(s: Record<string, unknown>): boolean {
  const cls = [s.className, s.conventionalClass, s.islamiyyaClass].filter(Boolean).join(' ');
  return isDemoStudentName(
    String(s.fullName || ''),
    String(s.admissionNumber || ''),
    cls
  );
}

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const resource = req.nextUrl.searchParams.get('resource') as SchoolResource | null;
  if (!resource || !ALL.includes(resource)) {
    return NextResponse.json({ error: 'resource required' }, { status: 400 });
  }

  try {
    if (isSingletonResource(resource)) {
      const data = await getSingleton(resource);
      return NextResponse.json({
        resource,
        data,
        backend: getDataBackend(),
        canEdit: canEditResource(session.role, resource),
      });
    }
    if (isListResource(resource)) {
      let items = await listDocuments(resource);
      // Display-only filters — NEVER write back on GET (caused data loss)
      if (resource === 'students') {
        items = items.filter((s) => !studentLooksDemo(s));
      }
      if (resource === 'expenses') {
        items = items.filter((e) => !isDemoExpense(e));
      }
      // GET is read-only — never ensureTeacherLogins / write here
      return NextResponse.json({
        resource,
        items,
        purged: 0,
        backend: getDataBackend(),
        canEdit: canEditResource(session.role, resource),
      });
    }
    return NextResponse.json({ error: 'Unknown resource' }, { status: 400 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Failed to load data' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!WRITE_ROLES.includes(session.role) && session.role !== 'teacher' && session.role !== 'proprietor') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await req.json();
  const resource = body.resource as SchoolResource;

  // Super Admin only: explicit demo purge (never automatic full wipe)
  if (body.action === 'purge_demo' && session.role === 'super_admin') {
    const students = await listDocuments('students');
    const cleanedStudents = students.filter((s) => !studentLooksDemo(s));
    const demoIds = students.filter((s) => studentLooksDemo(s)).map((s) => String(s.id));
    for (const id of demoIds) {
      try {
        await deleteDocument('students', id);
      } catch {
        /* continue */
      }
    }

    let resultsPurged = 0;
    try {
      const results = await listDocuments('results');
      for (const r of results) {
        if (
          isDemoResultRow({
            studentName: String(r.studentName || ''),
            admissionNumber: String(r.admissionNumber || ''),
            teacherName: String(r.teacherName || ''),
          })
        ) {
          await deleteDocument('results', String(r.id));
          resultsPurged += 1;
        }
      }
    } catch {
      /* empty */
    }

    let expensesPurged = 0;
    try {
      const expenses = await listDocuments('expenses');
      for (const e of expenses) {
        if (isDemoExpense(e)) {
          await deleteDocument('expenses', String(e.id));
          expensesPurged += 1;
        }
      }
    } catch {
      /* empty */
    }

    return NextResponse.json({
      ok: true,
      studentsBefore: students.length,
      studentsAfter: cleanedStudents.length,
      studentsRemoved: students.length - cleanedStudents.length,
      resultsRemoved: resultsPurged,
      expensesRemoved: expensesPurged,
    });
  }

  if (!resource || !ALL.includes(resource)) {
    return NextResponse.json({ error: 'resource required' }, { status: 400 });
  }

  if ((resource === 'fees' || resource === 'settings') && !['super_admin', 'school_admin'].includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    if (body.action === 'add' && isListResource(resource) && body.item && typeof body.item === 'object') {
      if (resource === 'payments' && !WRITE_ROLES.includes(session.role)) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
      if (resource === 'teachers') {
        const sid = String(body.item.staffId || body.item.id || '');
        if (sid) await assertTeacherIdFree(sid);
      }
      if (resource === 'students' && studentLooksDemo(body.item)) {
        return NextResponse.json({ error: 'Demo / placeholder student not allowed' }, { status: 400 });
      }
      if (resource === 'expenses' && isDemoExpense(body.item)) {
        return NextResponse.json({ error: 'Demo expense not allowed' }, { status: 400 });
      }
      const result = await addDocument(resource, body.item);
      if (resource === 'teachers') await ensureTeacherLogins([result.item]);
      return NextResponse.json(result);
    }

    if (body.action === 'update' && isListResource(resource) && body.id) {
      // Teachers may update students (add-to-class / edit name); other resources stay admin-only
      const teacherMayEditStudent =
        session.role === 'teacher' && resource === 'students';
      if (!canEditResource(session.role, resource) && !teacherMayEditStudent) {
        return NextResponse.json(
          {
            error:
              resource === 'payments'
                ? 'Only Super Admin can edit payments'
                : 'Not allowed to edit this record',
          },
          { status: 403 }
        );
      }
      const patch = { ...(body.item || body.patch || {}), lastEditedBy: session.userId };
      const result = await updateDocument(resource, String(body.id), patch);
      if (resource === 'teachers') await ensureTeacherLogins([result.item]);
      return NextResponse.json(result);
    }

    if (body.action === 'delete' && isListResource(resource) && body.id) {
      if (!canEditResource(session.role, resource)) {
        return NextResponse.json(
          {
            error:
              resource === 'payments'
                ? 'Only Super Admin can delete payments'
                : 'Not allowed to delete this record',
          },
          { status: 403 }
        );
      }
      const result = await deleteDocument(resource, String(body.id));
      return NextResponse.json(result);
    }

    if ((body.action === 'merge' || body.action === 'upsert' || body.action === 'import') && isListResource(resource)) {
      if (!Array.isArray(body.items)) {
        return NextResponse.json({ error: 'items array required' }, { status: 400 });
      }
      if (!canEditResource(session.role, resource) && resource === 'payments') {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
      if (!EDIT_ROLES.includes(session.role)) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
      let items = body.items as Record<string, unknown>[];
      if (resource === 'students') items = items.filter((s) => !studentLooksDemo(s));
      if (resource === 'expenses') items = items.filter((e) => !isDemoExpense(e));
      const result = await upsertList(resource, items);
      if (resource === 'teachers') await ensureTeacherLogins(items);
      return NextResponse.json(result);
    }

    // Full replace — Super Admin only, and must be explicit
    if (body.action === 'replace' && isListResource(resource)) {
      if (session.role !== 'super_admin') {
        return NextResponse.json({ error: 'Only Super Admin can replace entire lists' }, { status: 403 });
      }
      if (!Array.isArray(body.items)) {
        return NextResponse.json({ error: 'items array required' }, { status: 400 });
      }
      if (body.items.length === 0) {
        return NextResponse.json({ error: 'Refused empty replace — would wipe all data' }, { status: 400 });
      }
      let items = body.items as Record<string, unknown>[];
      if (resource === 'students') items = items.filter((s) => !studentLooksDemo(s));
      if (resource === 'expenses') items = items.filter((e) => !isDemoExpense(e));
      const result = await saveList(resource, items);
      if (resource === 'teachers') await ensureTeacherLogins(items);
      return NextResponse.json(result);
    }

    // Default when items[] sent: UPSERT only (never delete missing rows)
    if (isListResource(resource) && Array.isArray(body.items)) {
      if (resource === 'payments' && session.role !== 'super_admin') {
        return NextResponse.json({ error: 'Only Super Admin can bulk-save payments' }, { status: 403 });
      }
      if (!EDIT_ROLES.includes(session.role) && session.role !== 'teacher') {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
      let items = body.items as Record<string, unknown>[];
      if (resource === 'students') items = items.filter((s) => !studentLooksDemo(s));
      if (resource === 'expenses') items = items.filter((e) => !isDemoExpense(e));
      if (items.length === 0) {
        return NextResponse.json({ error: 'No items to save' }, { status: 400 });
      }
      const result = await upsertList(resource, items);
      if (resource === 'teachers') await ensureTeacherLogins(items);
      return NextResponse.json({ ...result, mode: 'upsert' });
    }

    if (isSingletonResource(resource)) {
      if (!body.data || typeof body.data !== 'object') {
        return NextResponse.json({ error: 'data object required' }, { status: 400 });
      }
      const result = await saveSingleton(resource, body.data);
      return NextResponse.json(result);
    }

    return NextResponse.json({ error: 'Unknown resource or missing items' }, { status: 400 });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Failed to save' },
      { status: 500 }
    );
  }
}
