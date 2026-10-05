import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { demoStore } from '@/lib/demo-store';

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const className = searchParams.get('className') || undefined;
  const date = searchParams.get('date') || undefined;
  const admissionNumber = searchParams.get('admissionNumber') || undefined;
  const records = (demoStore as any).getStudentAttendance({ className, date, admissionNumber });
  return NextResponse.json({ records });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!['teacher', 'super_admin', 'school_admin'].includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  const body = await req.json();
  const record = (demoStore as any).markStudentAttendance({ ...body, markedBy: session.userId });
  return NextResponse.json({ record });
}
