import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { findAccount } from '@/lib/account-store';

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ authenticated: false });
  }
  // Refresh mustChange / powers from live account store
  const acc = await findAccount(session.userId);
  return NextResponse.json({
    authenticated: true,
    userId: session.userId,
    role: session.role,
    fullName: session.fullName,
    section: session.section || null,
    sections: session.sections || null,
    mustChangePassword: acc ? !!acc.mustChangePassword : !!session.mustChangePassword,
    grantedPowers: acc?.grantedPowers || session.grantedPowers || [],
  });
}
