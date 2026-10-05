import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { findAccount, setAccountEmail, normalizeEmail } from '@/lib/account-store';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const acc = await findAccount(session.userId);
  return NextResponse.json({
    userId: session.userId,
    fullName: acc?.fullName || session.fullName,
    email: acc?.email || null,
    role: acc?.role || session.role,
  });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    if (body.email !== undefined) {
      const email = String(body.email || '').trim();
      const result = await setAccountEmail(session.userId, email);
      if (!result.ok) {
        return NextResponse.json({ error: result.error || 'Could not save email' }, { status: 400 });
      }
    }
    const acc = await findAccount(session.userId);
    return NextResponse.json({
      ok: true,
      email: acc?.email || null,
      userId: session.userId,
    });
  } catch (e) {
    console.error('[profile PATCH]', e);
    return NextResponse.json({ error: 'Could not save profile' }, { status: 500 });
  }
}
