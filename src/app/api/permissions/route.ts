import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import {
  listAccounts,
  setGrantedPowers,
  findAccount,
  purgeDemoAccounts,
  isDemoAccountName,
} from '@/lib/account-store';
import {
  canManagePermissions,
  ELEVATED_POWER_LABELS,
  type ElevatedPower,
} from '@/lib/permissions';

function isHiddenAccount(id: string, fullName: string, role: string): boolean {
  if (isDemoAccountName(fullName)) return true;
  if (role === 'student' || role === 'parent') return true;
  if (/^SMA\/STU\//i.test(id)) return true;
  if (/^SMA\/PRT\//i.test(id)) return true;
  if (/^SMA\/MGT/i.test(id)) return true;
  if (/^SMA\/MGMT/i.test(id)) return true;
  return false;
}

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canManagePermissions(session.role)) {
    return NextResponse.json({ error: 'Only Super Admin can manage permissions' }, { status: 403 });
  }

  let purged: string[] = [];
  try {
    const r = await purgeDemoAccounts();
    purged = r.removed;
  } catch (e) {
    console.error('[permissions] purge demo', e);
  }

  const accounts = await listAccounts();
  const cleaned = accounts.filter((a) => !isHiddenAccount(a.id, a.fullName, a.role));

  return NextResponse.json({
    powers: ELEVATED_POWER_LABELS,
    purged,
    accounts: cleaned.map((a) => ({
      id: a.id,
      fullName: a.fullName,
      role: a.role,
      grantedPowers: a.grantedPowers,
      mustChangePassword: a.mustChangePassword,
      status: a.status,
    })),
  });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canManagePermissions(session.role)) {
    return NextResponse.json({ error: 'Only Super Admin can grant or revoke powers' }, { status: 403 });
  }
  const body = await req.json();
  const { userId, grantedPowers } = body;
  if (!userId || !Array.isArray(grantedPowers)) {
    return NextResponse.json({ error: 'userId and grantedPowers[] required' }, { status: 400 });
  }
  const validKeys = Object.keys(ELEVATED_POWER_LABELS) as ElevatedPower[];
  const cleaned = grantedPowers.filter((p: string) => validKeys.includes(p as ElevatedPower)) as ElevatedPower[];
  const result = await setGrantedPowers(String(userId).toUpperCase(), cleaned);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  const acc = await findAccount(String(userId).toUpperCase());
  return NextResponse.json({ success: true, account: acc });
}

/** Bulk grant a power to every teacher account (keeps their other powers). */
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canManagePermissions(session.role)) {
    return NextResponse.json({ error: 'Only Super Admin can grant powers' }, { status: 403 });
  }

  const body = await req.json();
  const action = String(body.action || '');
  const power = String(body.power || '') as ElevatedPower;

  if (action !== 'grant_all_teachers') {
    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  }

  const validKeys = Object.keys(ELEVATED_POWER_LABELS) as ElevatedPower[];
  if (!validKeys.includes(power)) {
    return NextResponse.json({ error: 'Invalid power' }, { status: 400 });
  }

  const accounts = await listAccounts();
  const teachers = accounts.filter((a) => a.role === 'teacher' && a.status !== 'inactive');
  let updated = 0;

  for (const t of teachers) {
    const current = Array.isArray(t.grantedPowers) ? [...t.grantedPowers] : [];
    if (current.includes(power)) continue;
    current.push(power);
    const result = await setGrantedPowers(t.id, current as ElevatedPower[]);
    if (result.ok) updated += 1;
  }

  return NextResponse.json({
    success: true,
    power,
    teachersTotal: teachers.length,
    updated,
  });
}
