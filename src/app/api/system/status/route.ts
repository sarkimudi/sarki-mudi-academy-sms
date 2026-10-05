import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { dataBackend, isFirestoreReady, isAdminConfigured, getAdminInitError } from '@/lib/firebase-admin';
import { listDocuments } from '@/lib/school-data';
import { listAccounts } from '@/lib/account-store';

/** Super Admin only — shows whether data is permanent (Firestore) or temporary (memory). */
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (session.role !== 'super_admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const backend = dataBackend();
  const firestoreReady = isFirestoreReady();
  const adminEnvPresent = isAdminConfigured();
  const initError = getAdminInitError();

  let students = 0;
  let teachers = 0;
  let staff = 0;
  let accounts = 0;
  try {
    students = (await listDocuments('students')).length;
    teachers = (await listDocuments('teachers')).length;
    staff = (await listDocuments('staff')).length;
    accounts = (await listAccounts()).length;
  } catch {
    /* ignore */
  }

  return NextResponse.json({
    backend,
    permanent: backend === 'firestore',
    firestoreReady,
    adminEnvPresent,
    initError,
    counts: { students, teachers, staff, accounts },
    warning:
      backend === 'memory'
        ? 'Data is TEMPORARY. Redeploy or server restart will erase students, staff, and logins except SMA and PPT. Set FIREBASE_SERVICE_ACCOUNT_JSON on Vercel.'
        : null,
  });
}
