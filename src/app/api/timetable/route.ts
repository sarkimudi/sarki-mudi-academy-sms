import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { demoStore } from '@/lib/demo-store';

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const className = searchParams.get('className') || undefined;
  const type = searchParams.get('type') || undefined;
  let section = searchParams.get('section') || undefined;
  // Auto-scope for section-bound roles if no explicit filter
  if (!section && session.section && !['super_admin', 'proprietor'].includes(session.role)) {
    section = session.section;
  }
  const entries = (demoStore as any).getTimetable({ className, type, section });
  const schedules = (demoStore as any).getAllSchedules();
  return NextResponse.json({ entries, schedules });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!['super_admin', 'school_admin'].includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  const body = await req.json();
  const section = body.section || session.section || 'conventional';
  const entry = (demoStore as any).addTimetableEntry({
    ...body,
    section,
    session: body.session || '2025/2026',
    term: body.term || 'First Term',
    type: body.type || 'regular',
  });
  return NextResponse.json({ entry });
}
