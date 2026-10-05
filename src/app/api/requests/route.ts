import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getRequests, addRequest, respondToRequest } from '@/lib/requests-store';
import { dataBackend } from '@/lib/firebase-admin';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const isInboxRole = ['super_admin', 'proprietor', 'school_admin'].includes(session.role);
  const list = isInboxRole
    ? await getRequests()
    : await getRequests({ senderId: session.userId });

  return NextResponse.json({
    requests: list,
    count: list.length,
    backend: dataBackend(),
  });
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    const body = await req.json();
    const publicSubmit = !!body.publicSubmit;
    const isAnonymous = publicSubmit ? true : !!body.isAnonymous;

    if (!body.title || !body.message) {
      return NextResponse.json({ error: 'Title and message required' }, { status: 400 });
    }

    if (!session && !publicSubmit) {
      return NextResponse.json({ error: 'Please use the public feedback form' }, { status: 401 });
    }

    const r = await addRequest({
      type: body.type || 'suggestion',
      title: body.title,
      message: body.message,
      isAnonymous: isAnonymous || !session,
      senderId: session?.userId,
      senderName: session?.fullName,
      senderContact: body.senderContact ? String(body.senderContact).slice(0, 120) : undefined,
    });

    return NextResponse.json({ request: r, ok: true, backend: dataBackend() });
  } catch (e) {
    console.error('[api/requests POST]', e);
    return NextResponse.json({ error: 'Failed to save message' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!['super_admin', 'proprietor'].includes(session.role)) {
    return NextResponse.json({ error: 'Only school management can respond' }, { status: 403 });
  }
  const { id, response } = await req.json();
  if (!id || !response) return NextResponse.json({ error: 'id and response required' }, { status: 400 });
  const r = await respondToRequest(id, response, session.userId);
  if (!r) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json({ request: r });
}
