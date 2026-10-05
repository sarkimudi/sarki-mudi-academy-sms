import { NextRequest, NextResponse } from 'next/server';
import { hashPassword } from '@/lib/auth';
import { isFirestoreReady } from '@/lib/firebase-admin';
import { fsGetUser, fsSaveUser } from '@/lib/firestore-users';
import type { AccountRecord } from '@/lib/account-store';

/**
 * One-time recovery for SMA / PPT when login is broken.
 * Requires header: x-uba-emergency-key matching EMERGENCY_RESET_KEY env
 * (or the built-in project key if env not set — change after use).
 */
const FALLBACK_KEY = 'uba-recover-2026';

export async function POST(req: NextRequest) {
  const key = req.headers.get('x-uba-emergency-key') || '';
  const expected = process.env.EMERGENCY_RESET_KEY || FALLBACK_KEY;
  if (!key || key !== expected) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!isFirestoreReady()) {
    return NextResponse.json({ error: 'Firestore not ready' }, { status: 503 });
  }

  const body = await req.json().catch(() => ({}));
  const ids: string[] = Array.isArray(body.ids) ? body.ids : ['SMA', 'PPT'];
  const tempPassword = String(body.password || '123456');
  if (tempPassword.length < 6) {
    return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 });
  }

  const { hash, salt } = await hashPassword(tempPassword);
  const now = new Date().toISOString();
  const restored: string[] = [];

  for (const id of ids) {
    const upper = String(id).toUpperCase();
    if (upper !== 'SMA' && upper !== 'PPT') continue;

    const existing = await fsGetUser(upper);
    const rec: AccountRecord = {
      id: upper,
      role: upper === 'SMA' ? 'super_admin' : 'proprietor',
      fullName:
        existing?.fullName ||
        (upper === 'SMA' ? 'Super Admin / Central Office' : 'School Proprietor'),
      status: 'active',
      passwordHash: hash,
      salt,
      mustChangePassword: true,
      grantedPowers: existing?.grantedPowers || [],
      passwordChangedAt: undefined,
    };
    await fsSaveUser(rec);
    restored.push(upper);
  }

  return NextResponse.json({
    ok: true,
    restored,
    tempPassword,
    note: 'Sign in with these IDs and the temp password, then change password immediately.',
    at: now,
  });
}
