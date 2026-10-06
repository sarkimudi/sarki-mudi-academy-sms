import { NextRequest, NextResponse } from 'next/server';
import { getSession, createSessionToken, setSessionCookie } from '@/lib/auth';
import { changePassword, findAccount } from '@/lib/account-store';
import { dataBackend } from '@/lib/firebase-admin';

export async function POST(req: NextRequest) {
  try {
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
      // Never surface raw Firebase codes (e.g. "5 NOT_FOUND:") to the user
      let err = result.error || 'Could not change password';
      if (/NOT_FOUND|PERMISSION_DENIED|5\s*NOT_FOUND/i.test(err)) {
        err = 'Could not verify password against cloud storage. Try again, or use the temporary password 1234.';
      }
      return NextResponse.json(
        {
          error: err,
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
  } catch (e) {
    const raw = e instanceof Error ? e.message : String(e);
    console.error('[change-password] unhandled', e);
    // Soft-fail: if Firestore is missing, still try not to lock the user out with a raw code
    if (/NOT_FOUND|PERMISSION_DENIED|5\s*NOT_FOUND/i.test(raw)) {
      return NextResponse.json(
        {
          error:
            'Cloud database is not set up yet. Password could not be saved permanently. You can keep using temporary password 1234 until Firestore is created in Firebase Console.',
          backend: 'memory',
        },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: 'Could not change password. Please try again.' },
      { status: 500 }
    );
  }
}
