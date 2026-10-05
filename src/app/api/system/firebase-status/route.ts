import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { dataBackend, getAdminInitError, isAdminConfigured } from '@/lib/firebase-admin';
import { isFirebaseConfigured } from '@/lib/firebase';
import { seedFirestoreUsers } from '@/lib/account-store';

/** Public diagnostic — no secrets returned */
export async function GET() {
  return NextResponse.json({
    clientConfigPresent: isFirebaseConfigured(),
    adminConfigured: isAdminConfigured(),
    backend: dataBackend(),
    adminError: getAdminInitError(),
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || null,
  });
}

/** Super Admin only: seed default users into Firestore if empty */
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== 'super_admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  const body = await req.json().catch(() => ({}));
  if (body.action !== 'seed_users') {
    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  }
  try {
    const result = await seedFirestoreUsers();
    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Seed failed' },
      { status: 500 }
    );
  }
}
