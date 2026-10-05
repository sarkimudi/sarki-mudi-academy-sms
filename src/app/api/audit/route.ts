import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { auditStore } from '@/lib/audit-store';
import { hasPower, type ElevatedPower } from '@/lib/permissions';
import { findAccount } from '@/lib/account-store';

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const acc = await findAccount(session.userId);
  const granted = (acc?.grantedPowers || session.grantedPowers || []) as ElevatedPower[];
  if (session.role !== 'super_admin' && !hasPower(session.role, granted, 'view_audit')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  const limit = Number(new URL(req.url).searchParams.get('limit') || 150);
  return NextResponse.json({ entries: auditStore.list(limit) });
}
