import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import {
  listDocuments,
  addDocument,
  updateDocument,
  deleteDocument,
  getDataBackend,
} from '@/lib/school-data';
import { ensureAccount, TEMP_PASSWORD } from '@/lib/account-store';
import {
  MANAGEMENT_JOB_ROLES,
  isPayrollOnlyJob,
  portalRoleFromJob,
  type StaffJobRole,
  type Section,
} from '@/types';

const MANAGERS = ['super_admin', 'school_admin', 'staff_admin'];
const MGMT_SET = new Set(MANAGEMENT_JOB_ROLES as string[]);

/** Fixed single IDs for one-per-section roles */
function fixedId(jobRole: string, section: string): string | null {
  if (jobRole === 'headmaster' && section === 'conventional') return 'HMC';
  if (jobRole === 'headmaster' && section === 'islamiyya') return 'HMI';
  return null;
}

/** Prefix for multi-person management roles */
function rolePrefix(jobRole: string): string {
  if (jobRole === 'admin') return 'ADM';
  if (jobRole === 'accountant') return 'ACC';
  if (jobRole === 'mosque_care') return 'MSQ';
  if (jobRole === 'security') return 'SCT';
  if (jobRole === 'nanny') return 'NAN';
  return 'MGT';
}

function isNewStyleId(id: string): boolean {
  return /^(HMC|HMI|ADM\d{0,4}|ACC\d{0,4}|MSQ\d{0,4}|SCT\d{0,4}|NAN\d{0,4}|MGT\d{0,4})$/i.test(
    id.replace(/\//g, '')
  ) || /^(ADM|ACC|MSQ|SCT|NAN|MGT)\/?\d+$/i.test(id);
}

function nextRoleId(jobRole: string, existing: { staffId?: string; id?: string }[]): string {
  const fixed = null; // multi only here
  const prefix = rolePrefix(jobRole);
  const nums = existing
    .map((s) => String(s.staffId || s.id || '').toUpperCase())
    .filter((id) => id === prefix || id.startsWith(prefix))
    .map((id) => {
      const m = id.match(/(\d+)$/);
      return m ? parseInt(m[1], 10) : id === prefix ? 1 : 0;
    });
  const n = Math.max(0, ...nums, 0) + 1;
  return `${prefix}${String(n).padStart(3, '0')}`;
}

function assignId(
  jobRole: string,
  section: string,
  existing: { staffId?: string; id?: string }[]
): string {
  const fixed = fixedId(jobRole, section);
  if (fixed) {
    const taken = existing.some((s) => String(s.staffId || s.id).toUpperCase() === fixed);
    if (!taken) return fixed;
    // second HM same section → sequential
    return nextRoleId('admin', existing).replace(/^ADM/, jobRole === 'headmaster' ? 'HM' : 'ADM');
  }
  return nextRoleId(jobRole, existing);
}

function toRow(item: Record<string, unknown>) {
  const staffId = String(item.staffId || item.id || '');
  return {
    ...item,
    staffId,
    id: staffId,
    fullName: String(item.fullName || ''),
    gender: item.gender || '',
    section: (item.section as Section) || 'conventional',
    jobRole: (item.jobRole as StaffJobRole) || 'admin',
    role: item.role || item.jobRole || 'admin',
    basicSalary: Number(item.basicSalary) || 0,
    bankName: item.bankName || '',
    accountNumber: item.accountNumber || '',
    phone: item.phone || '',
    status: item.status || 'active',
  };
}

/** Migrate SMA/STF or UBA/MGT management → HMC/HMI/ADM… */
async function migrateManagementIds(
  rows: ReturnType<typeof toRow>[]
): Promise<ReturnType<typeof toRow>[]> {
  const need = rows.filter((r) => {
    const id = String(r.staffId);
    return id.includes('/') || id.startsWith('SMA') || !isNewStyleId(id);
  });
  if (need.length === 0) return rows;

  const kept = rows.filter((r) => !need.includes(r));
  const assigned: ReturnType<typeof toRow>[] = [...kept];

  for (const r of need) {
    const jobRole = String(r.jobRole);
    const section = String(r.section || 'conventional');
    const newId = assignId(jobRole, section, assigned);
    const oldId = String(r.staffId);

    try {
      await addDocument('staff', {
        ...r,
        id: newId,
        staffId: newId,
        previousStaffId: oldId,
      });
      try {
        await deleteDocument('staff', oldId);
      } catch {
        /* ignore */
      }

      const portalRole = portalRoleFromJob(jobRole);
      if (portalRole && !isPayrollOnlyJob(jobRole)) {
        try {
          await ensureAccount({
            id: newId,
            role: portalRole,
            fullName: r.fullName,
            section: r.section as Section,
          });
        } catch (e) {
          console.error('[staff] login after migrate', newId, e);
        }
      }

      assigned.push(toRow({ ...r, id: newId, staffId: newId }));
    } catch (e) {
      console.error('[staff] migrate failed', oldId, e);
      assigned.push(r);
    }
  }
  return assigned;
}

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const section = searchParams.get('section') as Section | null;
  const category = searchParams.get('category');

  try {
    let list = await listDocuments('staff');
    let rows = list.map(toRow);

    if (category === 'management') {
      rows = rows.filter((s) => MGMT_SET.has(String(s.jobRole)));

      if (session.role === 'super_admin') {
        rows = await migrateManagementIds(rows);

        for (const s of rows) {
          if (isPayrollOnlyJob(String(s.jobRole))) continue;
          const portalRole = portalRoleFromJob(String(s.jobRole));
          if (!portalRole) continue;
          try {
            await ensureAccount({
              id: s.staffId,
              role: portalRole,
              fullName: s.fullName,
              section: s.section as Section,
            });
          } catch (e) {
            console.error('[staff] ensure login', s.staffId, e);
          }
        }
      }
    }

    if (section) {
      rows = rows.filter((s) => s.section === section);
    }

    return NextResponse.json({
      staff: rows,
      backend: getDataBackend(),
      tempPassword: TEMP_PASSWORD,
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Failed to load staff' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || !MANAGERS.includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await req.json();
  if (!body.fullName || !String(body.fullName).trim()) {
    return NextResponse.json({ error: 'fullName required' }, { status: 400 });
  }

  try {
    const existing = await listDocuments('staff');
    const jobRole = (body.jobRole as StaffJobRole) || 'admin';
    const section = (body.section as Section) || 'conventional';
    const fullName = String(body.fullName).trim();
    const staffId = body.staffId || assignId(jobRole, section, existing.map(toRow));

    const item = {
      id: staffId,
      staffId,
      fullName,
      gender: body.gender || '',
      section,
      jobRole,
      role: jobRole,
      basicSalary: Number(body.basicSalary) || 0,
      bankName: body.bankName || '',
      accountNumber: body.accountNumber || '',
      phone: body.phone || '',
      email: body.email || '',
      status: 'active',
      createdBy: session.userId,
    };

    const result = await addDocument('staff', item);

    let loginCreated = false;
    const portalRole = portalRoleFromJob(jobRole);
    if (portalRole && !isPayrollOnlyJob(jobRole)) {
      try {
        const out = await ensureAccount({
          id: staffId,
          role: portalRole,
          fullName,
          section,
        });
        loginCreated = out.created;
      } catch (e) {
        console.error('[staff] createAccount failed', e);
      }
    }

    return NextResponse.json(
      {
        ...toRow(result.item),
        backend: result.backend,
        loginCreated,
        tempPassword: loginCreated ? TEMP_PASSWORD : undefined,
      },
      { status: 201 }
    );
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Could not save' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session || !MANAGERS.includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await req.json();
  if (!body.staffId) return NextResponse.json({ error: 'staffId required' }, { status: 400 });

  if (session.role === 'proprietor') {
    return NextResponse.json({ error: 'View only' }, { status: 403 });
  }

  const patch: Record<string, unknown> = {};
  if (body.fullName != null) patch.fullName = body.fullName;
  if (body.gender != null) patch.gender = body.gender;
  if (body.section != null) patch.section = body.section;
  if (body.basicSalary != null) patch.basicSalary = Number(body.basicSalary);
  if (body.bankName != null) patch.bankName = body.bankName;
  if (body.accountNumber != null) patch.accountNumber = body.accountNumber;
  if (body.phone != null) patch.phone = body.phone;
  if (body.email != null) patch.email = body.email;
  if (body.status != null) patch.status = body.status;
  if (body.jobRole != null) {
    if (session.role !== 'super_admin') {
      return NextResponse.json({ error: 'Only Super Admin can change role' }, { status: 403 });
    }
    patch.jobRole = body.jobRole;
    patch.role = body.jobRole;
  }

  try {
    const result = await updateDocument('staff', String(body.staffId), patch);
    const jobRole = String(result.item.jobRole || body.jobRole || 'admin');
    const portalRole = portalRoleFromJob(jobRole);
    const staffId = String(body.staffId);

    if (portalRole && !isPayrollOnlyJob(jobRole)) {
      try {
        await ensureAccount({
          id: staffId,
          role: portalRole,
          fullName: String(result.item.fullName || body.fullName || staffId),
          section: (result.item.section as Section) || 'conventional',
        });
      } catch (e) {
        console.error('[staff] ensure account on edit', e);
      }
    }

    return NextResponse.json({ ...toRow(result.item), backend: result.backend });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Update failed' },
      { status: 404 }
    );
  }
}
