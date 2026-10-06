import { NextRequest, NextResponse } from 'next/server';
import { getSession, createSessionToken, setSessionCookie } from '@/lib/auth';
import { changePassword, findAccount } from '@/lib/account-store';
import { dataBackend } from '@/lib/firebase-admin';

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const { currentPassword, newPassword, confirmPassword } = body;

  if (!currentPassword || !newPassword) {
    return NextResponse.json({ error: 'Current and new password required' }, { status: 400 });
  }
  if (newPassword !== confirmPassword) {
    return NextResponse.json({ error: 'New password and confirmation do not match' }, { status: 400 });
  }

  const result = await changePassword(session.userId, currentPassword, newPassword);
  if (!result.ok) {
    return NextResponse.json(
      {
        error: result.error || 'Could not change password',
        backend: result.backend || dataBackend(),
      },
      { status: 400 }
    );
  }

  // Refresh session so mustChangePassword is cleared and portal unlocks
  try {
    const acc = await findAccount(session.userId);
    const token = await createSessionToken(
      {
        userId: session.userId,
        role: session.role,
        fullName: (acc?.fullName || session.fullName) as string,
        section: session.section,
        mustChangePassword: false,
        grantedPowers: session.grantedPowers || [],
      },
      true
    );
    await setSessionCookie(token, true);
  } catch (e) {
    console.error('[change-password] session refresh failed', e);
  }

  return NextResponse.json({
    success: true,
    backend: result.backend || dataBackend(),
    warning: result.warning,
    message:
      result.backend === 'firestore'
        ? 'Password saved permanently. Use the new password next time you sign in.'
        : result.warning ||
          'Password updated. Use the new password on this server; connect Firebase for permanent storage.',
  });
}
