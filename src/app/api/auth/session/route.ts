import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { findAccount } from '@/lib/account-store';
import { dataBackend } from '@/lib/firebase-admin';

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ authenticated: false });
  }

  let acc = null;
  try {
    acc = await findAccount(session.userId);
  } catch (e) {
    console.error('[session] findAccount', e);
  }

  /**
   * Without a real Firestore DB, account-store memory is per serverless instance.
   * Seed always has mustChangePassword: true for SMA/PPT — that used to override a
   * successful password-change JWT and bounce the user back to /change-password.
   *
   * Rule:
   * - If the JWT already says mustChangePassword === false, keep false (password was set this session).
   * - If JWT says true, allow live account to clear it when Firestore/memory has the update.
   */
  let mustChangePassword = !!session.mustChangePassword;
  if (mustChangePassword && acc && acc.mustChangePassword === false) {
    mustChangePassword = false;
  }
  // Never re-force must-change from a fresh seed when JWT cleared it
  if (!session.mustChangePassword) {
    mustChangePassword = false;
  }

  return NextResponse.json({
    authenticated: true,
    userId: session.userId,
    role: session.role,
    fullName: (acc?.fullName || session.fullName) as string,
    section: session.section || null,
    sections: session.sections || null,
    mustChangePassword,
    grantedPowers: acc?.grantedPowers || session.grantedPowers || [],
    backend: dataBackend(),
  });
}
