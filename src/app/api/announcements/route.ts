import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { demoStore } from '@/lib/demo-store';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const list = (demoStore as any).getAnnouncements(session.role);
  return NextResponse.json({ announcements: list });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!['super_admin', 'school_admin', 'teacher'].includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  const body = await req.json();
  if (!body.title || !body.message) return NextResponse.json({ error: 'Title and message required' }, { status: 400 });
  const a = (demoStore as any).addAnnouncement({
    title: body.title,
    message: body.message,
    target: body.target || 'all',
    targetClass: body.targetClass,
    publishedBy: session.userId,
    publishedByName: session.fullName,
  });
  return NextResponse.json({ announcement: a });
}
