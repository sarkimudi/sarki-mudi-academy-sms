import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { demoStore } from '@/lib/demo-store';

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status') || undefined;
  const filter: any = { status };
  if (session.role === 'teacher') filter.teacherId = session.userId;
  const papers = (demoStore as any).getExamPapers(filter);
  return NextResponse.json({ papers });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await req.json();
  const { id, action, reason } = body;
  let paper = null;
  if (action === 'submit') {
    paper = (demoStore as any).submitExamPaper(id);
  } else if (action === 'approve') {
    if (!['super_admin', 'school_admin', 'proprietor'].includes(session.role)) {
      return NextResponse.json({ error: 'Only Headmaster can approve' }, { status: 403 });
    }
    paper = (demoStore as any).approveExamPaper(id, session.userId);
  } else if (action === 'return') {
    if (!['super_admin', 'school_admin', 'proprietor'].includes(session.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    if (!reason) return NextResponse.json({ error: 'Reason required' }, { status: 400 });
    paper = (demoStore as any).returnExamPaper(id, reason);
  }
  if (!paper) return NextResponse.json({ error: 'Cannot perform action' }, { status: 400 });
  return NextResponse.json({ paper });
}
