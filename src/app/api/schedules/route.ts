import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { demoStore } from '@/lib/demo-store';
import type { Section } from '@/types';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const schedules = (demoStore as any).getAllSchedules();
  return NextResponse.json({ schedules });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  // Super admin, proprietor, or section HM for their section
  const body = await req.json();
  const section = body.section as Section;
  if (!section || !['conventional', 'islamiyya'].includes(section)) {
    return NextResponse.json({ error: 'Invalid section' }, { status: 400 });
  }
  const isGlobal = ['super_admin', 'proprietor'].includes(session.role);
  const isSectionHm =
    session.role === 'school_admin' &&
    (session.section === section || session.userId === (section === 'conventional' ? 'SMA/HM/C' : 'SMA/HM/I'));
  if (!isGlobal && !isSectionHm) {
    return NextResponse.json({ error: 'Only section Headmaster or Super Admin can adjust schedule' }, { status: 403 });
  }
  const { section: _s, ...patch } = body;
  const updated = (demoStore as any).updateSectionSchedule(section, patch, session.userId);
  return NextResponse.json({ schedule: updated });
}
