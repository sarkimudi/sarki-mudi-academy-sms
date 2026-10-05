import { NextRequest, NextResponse } from 'next/server';
import { recoveryEmailAddress } from '@/lib/email';
import { setSuperAdminPassword, verifyRecoveryCode } from '@/lib/recovery';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const email = String(body.email || '')
    .trim()
    .toLowerCase();
  const code = String(body.code || '').trim();
  const newPassword = String(body.newPassword || '');

  if (!email || !code || !newPassword) {
    return NextResponse.json({ error: 'All fields are required' }, { status: 400 });
  }

  if (email !== recoveryEmailAddress()) {
    return NextResponse.json({ error: 'Unable to complete this request' }, { status: 400 });
  }

  if (newPassword.length < 6) {
    return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 });
  }

  const verified = await verifyRecoveryCode(code);
  if (!verified.ok) {
    return NextResponse.json({ error: verified.error || 'Invalid or expired code' }, { status: 400 });
  }

  const result = await setSuperAdminPassword(newPassword);
  if (!result.ok) {
    return NextResponse.json({ error: result.error || 'Could not update password' }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    message: 'Password updated. You can sign in with your new password.',
  });
}
