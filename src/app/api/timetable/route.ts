import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { listDocuments, addDocument, deleteDocument, getDataBackend } from '@/lib/school-data';

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const className = searchParams.get('className') || undefined;
  const type = searchParams.get('type') || undefined;
  let section = searchParams.get('section') || undefined;
  if (!section && session.section && !['super_admin', 'proprietor'].includes(session.role)) {
    section = session.section;
  }
  try {
    let entries = await listDocuments('timetable');
    if (className) entries = entries.filter((e) => String(e.className) === className);
    if (type) entries = entries.filter((e) => String(e.type) === type);
    if (section) entries = entries.filter((e) => String(e.section) === section);
    return NextResponse.json({ entries, schedules: [], backend: getDataBackend() });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ entries: [], schedules: [] });
  }
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!['super_admin', 'school_admin'].includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  const body = await req.json();
  if (body.action === 'delete' && body.id) {
    try {
      await deleteDocument('timetable', String(body.id));
      return NextResponse.json({ ok: true });
    } catch (e) {
      console.error(e);
      return NextResponse.json({ error: 'Could not delete' }, { status: 500 });
    }
  }
  const section = body.section || session.section || 'conventional';
  const item = {
    ...body,
    id: body.id || `tt-${Date.now()}`,
    section,
    session: body.session || '2025/2026',
    term: body.term || 'First Term',
    type: body.type || 'regular',
  };
  try {
    const result = await addDocument('timetable', item);
    return NextResponse.json({ entry: result.item, backend: result.backend });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Could not save' }, { status: 500 });
  }
}
