import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { demoStore } from '@/lib/demo-store';

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const result = demoStore.getResult(params.id);
  if (!result) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json({ result });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const { action, reason } = body;

  let result = null;

  if (action === 'submit') {
    if (!['teacher', 'super_admin', 'school_admin'].includes(session.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    result = demoStore.submitResult(params.id);
  } else if (action === 'approve') {
    if (!['super_admin', 'school_admin', 'proprietor'].includes(session.role)) {
      return NextResponse.json({ error: 'Only Headmaster/Admin can approve' }, { status: 403 });
    }
    result = demoStore.approveResult(params.id, session.userId);
  } else if (action === 'reject') {
    if (!['super_admin', 'school_admin', 'proprietor'].includes(session.role)) {
      return NextResponse.json({ error: 'Only Headmaster/Admin can reject' }, { status: 403 });
    }
    if (!reason) return NextResponse.json({ error: 'Rejection reason required' }, { status: 400 });
    result = demoStore.rejectResult(params.id, reason);
  } else if (action === 'publish') {
    if (!['super_admin', 'school_admin'].includes(session.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    result = demoStore.publishResult(params.id);
  } else {
    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  }

  if (!result) return NextResponse.json({ error: 'Cannot perform action on this result' }, { status: 400 });
  return NextResponse.json({ result });
}
