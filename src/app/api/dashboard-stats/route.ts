import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { countDocuments, getSingleton } from '@/lib/school-data';
import { admissionsStore } from '@/lib/admissions-store';

/**
 * Lightweight dashboard stats.
 * Uses Firestore count aggregations (about 1 read each) instead of loading
 * every student / payment / expense document on every dashboard open.
 */
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const adminRoles = ['super_admin', 'school_admin', 'staff_admin', 'proprietor'];
  if (!adminRoles.includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const [totalStudents, activeTeachers, currentClasses, settings] = await Promise.all([
      countDocuments('students'),
      countDocuments('teachers'),
      countDocuments('classes'),
      getSingleton('settings'),
    ]);

    let pendingAdmissions = 0;
    try {
      const apps = admissionsStore.list();
      pendingAdmissions = apps.filter(
        (a) => a.status !== 'enrolled' && a.status !== 'rejected'
      ).length;
    } catch {
      pendingAdmissions = 0;
    }

    return NextResponse.json({
      totalStudents,
      activeTeachers,
      currentClasses,
      pendingAdmissions,
      sessionLabel: (settings?.currentSessionName as string) || '',
      termLabel: (settings?.currentTermName as string) || '',
      financeLive: false,
      attendanceLive: false,
    });
  } catch (e) {
    console.error('[dashboard-stats]', e);
    return NextResponse.json({ error: 'Failed to load stats' }, { status: 500 });
  }
}
