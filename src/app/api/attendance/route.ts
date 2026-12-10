import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { listDocuments, addDocument, updateDocument, getDataBackend } from '@/lib/school-data';

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const className = searchParams.get('className') || undefined;
  const date = searchParams.get('date') || undefined;
  const admissionNumber = searchParams.get('admissionNumber') || undefined;
  try {
    let records = await listDocuments('student_attendance');
    if (className) records = records.filter((r) => String(r.className) === className);
    if (date) records = records.filter((r) => String(r.date) === date);
    if (admissionNumber) records = records.filter((r) => String(r.admissionNumber) === admissionNumber);
    return NextResponse.json({ records, backend: getDataBackend() });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ records: [] });
  }
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!['teacher', 'super_admin', 'school_admin'].includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  const body = await req.json();

  if (Array.isArray(body.marks)) {
    try {
      const existing = await listDocuments('student_attendance');
      const saved = [];
      for (const m of body.marks) {
        if (!m.admissionNumber || !m.date || !m.status) continue;
        const id = `satt-${m.admissionNumber}-${m.date}`.replace(/\s+/g, '_');
        const found = existing.find(
          (r) => String(r.id) === id || (r.admissionNumber === m.admissionNumber && r.date === m.date)
        );
        const item = {
          id: found ? String(found.id) : id,
          admissionNumber: String(m.admissionNumber),
          studentName: String(m.studentName || ''),
          className: String(m.className || ''),
          date: String(m.date),
          status: String(m.status),
          markedBy: session.userId,
          section: m.section || session.section || 'conventional',
          createdAt: found?.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        if (found) {
          await updateDocument('student_attendance', String(found.id), item);
        } else {
          await addDocument('student_attendance', item);
        }
        saved.push(item);
      }
      return NextResponse.json({ ok: true, count: saved.length, records: saved });
    } catch (e) {
      console.error(e);
      return NextResponse.json({ error: 'Could not save' }, { status: 500 });
    }
  }

  if (!body.admissionNumber || !body.date || !body.status) {
    return NextResponse.json({ error: 'admissionNumber, date, status required' }, { status: 400 });
  }
  try {
    const id = `satt-${body.admissionNumber}-${body.date}`.replace(/\s+/g, '_');
    const existing = await listDocuments('student_attendance');
    const found = existing.find(
      (r) => String(r.id) === id || (r.admissionNumber === body.admissionNumber && r.date === body.date)
    );
    const item = {
      id: found ? String(found.id) : id,
      admissionNumber: String(body.admissionNumber),
      studentName: String(body.studentName || ''),
      className: String(body.className || ''),
      date: String(body.date),
      status: String(body.status),
      markedBy: session.userId,
      section: body.section || session.section || 'conventional',
      createdAt: found?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    if (found) {
      await updateDocument('student_attendance', String(found.id), item);
    } else {
      await addDocument('student_attendance', item);
    }
    return NextResponse.json({ record: item, backend: getDataBackend() });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Could not mark attendance' }, { status: 500 });
  }
}
