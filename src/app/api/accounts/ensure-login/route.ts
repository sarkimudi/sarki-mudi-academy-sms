import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { ensureAccount, TEMP_PASSWORD } from '@/lib/account-store';
import { listDocuments } from '@/lib/school-data';
import type { UserRole, Section } from '@/types';

function portalRoleForJob(jobRole: string): UserRole {
  if (jobRole === 'headmaster') return 'school_admin';
  if (jobRole === 'admin' || jobRole === 'accountant') return 'staff_admin';
  if (jobRole === 'teacher') return 'teacher';
  return 'staff_admin';
}

/**
 * Super Admin: create or reset login for a staff ID.
 * Body: { staffId, forceReset?: boolean }
 * Or action: "all_management" to ensure every management staff row has a login.
 */
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== 'super_admin') {
    return NextResponse.json({ error: 'Only Super Admin' }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const forceReset = !!body.forceReset;

  try {
    if (body.action === 'all_management') {
      const staff = await listDocuments('staff');
      const results: { staffId: string; created: boolean; tempPassword: string }[] = [];
      for (const s of staff) {
        const staffId = String(s.staffId || s.id || '');
        if (!staffId) continue;
        const jobRole = String(s.jobRole || 'admin');
        const out = await ensureAccount({
          id: staffId,
          role: portalRoleForJob(jobRole),
          fullName: String(s.fullName || staffId),
          section: (s.section as Section) || 'conventional',
          forceReset,
        });
        results.push({
          staffId,
          created: out.created,
          tempPassword: out.tempPassword,
        });
      }
      return NextResponse.json({
        ok: true,
        count: results.length,
        results,
        tempPassword: TEMP_PASSWORD,
      });
    }

    const staffId = String(body.staffId || body.userId || '').trim().toUpperCase().replace(/\s+/g, '').replace(/\/STAF\//g, '/STF/');
    if (!staffId) {
      return NextResponse.json({ error: 'staffId required' }, { status: 400 });
    }

    // Prefer details from school_staff if present
    let fullName = String(body.fullName || staffId);
    let section: Section = (body.section as Section) || 'conventional';
    let role: UserRole = (body.role as UserRole) || 'staff_admin';

    try {
      const staff = await listDocuments('staff');
      const row = staff.find((s) => String(s.staffId || s.id) === staffId);
      if (row) {
        fullName = String(row.fullName || fullName);
        section = (row.section as Section) || section;
        role = portalRoleForJob(String(row.jobRole || 'admin'));
      }
    } catch {
      /* ignore */
    }

    if (body.role) role = body.role as UserRole;

    const out = await ensureAccount({
      id: staffId,
      role,
      fullName,
      section,
      forceReset,
    });

    return NextResponse.json({
      ok: true,
      staffId,
      created: out.created,
      tempPassword: out.tempPassword,
      role: out.account.role,
      fullName: out.account.fullName,
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Failed' },
      { status: 500 }
    );
  }
}
