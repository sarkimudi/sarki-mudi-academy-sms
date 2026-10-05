import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { listDocuments, addDocument, updateDocument } from '@/lib/school-data';
import { lockedSectionFor, type ElevatedPower } from '@/lib/permissions';

const VIEW_ROLES = ['super_admin', 'school_admin', 'staff_admin', 'proprietor', 'teacher'];
const MARK_ROLES = ['super_admin', 'school_admin', 'staff_admin', 'proprietor'];

/** Mon–Fri */
const CONVENTIONAL_DAYS = new Set([1, 2, 3, 4, 5]);
/** Sat, Sun, Mon, Tue, Wed — off Thu & Fri */
const ISLAMIYYA_DAYS = new Set([6, 0, 1, 2, 3]);

function dayOfWeek(isoDate: string): number | null {
  // Parse as local calendar date (YYYY-MM-DD) without UTC shift
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (Number.isNaN(d.getTime())) return null;
  return d.getDay(); // 0=Sun … 6=Sat
}

function worksOnDay(section: string, dow: number): boolean {
  const s = (section || 'conventional').toLowerCase();
  if (s === 'both') return true;
  if (s === 'islamiyya') return ISLAMIYYA_DAYS.has(dow);
  // conventional (default)
  return CONVENTIONAL_DAYS.has(dow);
}

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!VIEW_ROLES.includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const staffId = searchParams.get('staffId') || undefined;
  let section = searchParams.get('section') || undefined;
  const from = searchParams.get('from') || undefined;
  const to = searchParams.get('to') || undefined;
  const date = searchParams.get('date') || undefined;

  const granted = (session as { grantedPowers?: ElevatedPower[] }).grantedPowers;
  const lock = lockedSectionFor(session.role, session.section, granted);
  if (lock) {
    section = lock;
  }

  try {
    let teachers = await listDocuments('teachers');
    teachers = teachers.filter((t) => t.status !== 'inactive');
    if (section && section !== 'all') {
      teachers = teachers.filter((t) => t.section === section || t.section === 'both');
    }

    let staff = teachers.map((t) => ({
      staffId: String(t.staffId || t.id),
      fullName: String(t.fullName || ''),
      section: String(t.section || 'conventional'),
      role: t.kind || t.role || 'teacher',
      jobRole: t.jobRole || 'teacher',
    }));

    // Hide names that do not work on the selected date
    // Conventional: not Sat/Sun · Islamiyya: not Thu/Fri · both: always
    if (date) {
      const dow = dayOfWeek(date);
      if (dow != null) {
        staff = staff.filter((s) => worksOnDay(s.section, dow));
      }
    }

    let records = await listDocuments('staff_attendance');
    if (staffId) records = records.filter((r) => r.staffId === staffId);
    if (section && section !== 'all') {
      const ids = new Set(staff.map((s) => s.staffId));
      records = records.filter((r) => r.section === section || ids.has(String(r.staffId)));
    }
    if (from) records = records.filter((r) => String(r.date) >= from);
    if (to) records = records.filter((r) => String(r.date) <= to);
    if (date) records = records.filter((r) => String(r.date) === date);

    return NextResponse.json({
      records,
      staff,
      sectionLock: lock,
      canEditSubmitted: session.role === 'super_admin',
      workingDays: {
        conventional: [1, 2, 3, 4, 5],
        islamiyya: [6, 0, 1, 2, 3],
      },
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ records: [], staff: [] });
  }
}

async function upsertOne(
  sessionUserId: string,
  body: {
    staffId: string;
    staffName?: string;
    section?: string;
    date: string;
    status: string;
  },
  existing: Record<string, unknown>[],
  allowEditExisting: boolean
) {
  const { staffId, staffName, section, date, status } = body;
  const found = existing.find((r) => r.staffId === staffId && r.date === date);
  if (found && !allowEditExisting) {
    return { error: 'Already submitted — only Super Admin can change' as const, item: null };
  }
  const item = {
    id: found ? String(found.id) : `att-${staffId}-${date}`,
    staffId,
    staffName: staffName || staffId,
    section: section || 'conventional',
    date,
    status,
    markedBy: sessionUserId,
    createdAt: found?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  if (found) {
    await updateDocument('staff_attendance', String(found.id), item);
  } else {
    await addDocument('staff_attendance', item);
  }
  return { error: null, item };
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!MARK_ROLES.includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const allowEditExisting = session.role === 'super_admin';
  const body = await req.json();

  if (Array.isArray(body.marks)) {
    if (body.marks.length === 0) {
      return NextResponse.json({ error: 'No marks' }, { status: 400 });
    }
    try {
      const existing = await listDocuments('staff_attendance');
      const saved = [];
      const skipped = [];
      for (const m of body.marks) {
        if (!m.staffId || !m.date || !m.status) continue;
        // Skip marks for staff not working that day (section-only)
        const dow = dayOfWeek(String(m.date));
        if (dow != null && m.section && !worksOnDay(String(m.section), dow)) {
          skipped.push(m.staffId);
          continue;
        }
        const result = await upsertOne(session.userId, m, existing, allowEditExisting);
        if (result.error) {
          skipped.push(m.staffId);
          continue;
        }
        if (result.item) {
          existing.push(result.item);
          saved.push(result.item);
        }
      }
      if (saved.length === 0 && skipped.length > 0) {
        return NextResponse.json(
          { error: 'Already submitted — only Super Admin can change' },
          { status: 403 }
        );
      }
      return NextResponse.json({
        ok: true,
        count: saved.length,
        skipped: skipped.length,
        records: saved,
      });
    } catch (e) {
      console.error(e);
      return NextResponse.json({ error: 'Could not save attendance' }, { status: 500 });
    }
  }

  const { staffId, staffName, section, date, status } = body;
  if (!staffId || !date || !status) {
    return NextResponse.json({ error: 'staffId, date, status required' }, { status: 400 });
  }

  try {
    const existing = await listDocuments('staff_attendance');
    const result = await upsertOne(
      session.userId,
      { staffId, staffName, section, date, status },
      existing,
      allowEditExisting
    );
    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: 403 });
    }
    return NextResponse.json({ ok: true, record: result.item });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Could not mark attendance' }, { status: 500 });
  }
}
