import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { resetPassword, findAccount } from '@/lib/account-store';
import { canResetPasswords, type ElevatedPower } from '@/lib/permissions';

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const actor = await findAccount(session.userId);
  const granted = (actor?.grantedPowers || session.grantedPowers || []) as ElevatedPower[];
  if (!canResetPasswords(session.role, granted)) {
    return NextResponse.json(
      { error: 'Only Super Admin can reset passwords, unless Super Admin has granted you this power.' },
      { status: 403 }
    );
  }

  const { userId } = await req.json();
  if (!userId) return NextResponse.json({ error: 'userId required' }, { status: 400 });
  if (userId === 'SMA' && session.role !== 'super_admin') {
    return NextResponse.json({ error: 'Cannot reset Super Admin password' }, { status: 403 });
  }

  const result = await resetPassword(String(userId).toUpperCase());
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 404 });
  return NextResponse.json({
    success: true,
    message: `Password reset. Temporary password is ${result.tempPassword}. User must change it on next login.`,
    tempPassword: result.tempPassword,
  });
}
