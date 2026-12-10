import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { listDocuments, addDocument, deleteDocument, getDataBackend } from '@/lib/school-data';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    let list = await listDocuments('announcements');
    if (session.role === 'teacher') {
      list = list.filter((a) => {
        const t = String(a.target || 'all');
        return t === 'all' || t === 'teachers' || t === 'staff';
      });
    } else if (session.role === 'parent' || session.role === 'student') {
      list = list.filter((a) => {
        const t = String(a.target || 'all');
        return t === 'all' || t === 'parents' || t === 'students';
      });
    }
    return NextResponse.json({ announcements: list, backend: getDataBackend() });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ announcements: [] });
  }
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!['super_admin', 'school_admin', 'teacher'].includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  const body = await req.json();
  if (body.action === 'delete' && body.id) {
    if (!['super_admin', 'school_admin'].includes(session.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    try {
      await deleteDocument('announcements', String(body.id));
      return NextResponse.json({ ok: true });
    } catch (e) {
      console.error(e);
      return NextResponse.json({ error: 'Could not delete' }, { status: 500 });
    }
  }
  if (!body.title || !body.message) {
    return NextResponse.json({ error: 'Title and message required' }, { status: 400 });
  }
  const item = {
    id: `ann-${Date.now()}`,
    title: String(body.title).trim(),
    message: String(body.message).trim(),
    target: body.target || 'all',
    targetClass: body.targetClass || '',
    publishedBy: session.userId,
    publishedByName: session.fullName,
    createdAt: new Date().toISOString(),
  };
  try {
    const result = await addDocument('announcements', item);
    return NextResponse.json({ announcement: result.item, backend: result.backend });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Could not save' }, { status: 500 });
  }
}
