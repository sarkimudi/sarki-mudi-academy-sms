import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { listDocuments, addDocument, updateDocument, upsertList } from '@/lib/school-data';
import { computeGrade, computeTotal } from '@/types';

function teacherClasses(teacher: Record<string, unknown> | undefined): string[] {
  if (!teacher) return [];
  const names: string[] = [];
  if (teacher.conventionalClass) names.push(String(teacher.conventionalClass));
  if (teacher.islamiyyaClass) names.push(String(teacher.islamiyyaClass));
  if (Array.isArray(teacher.classNames)) names.push(...teacher.classNames.map(String));
  if (teacher.classes) {
    String(teacher.classes)
      .split(/[,;|/]+/)
      .map((s) => s.replace(/^(Con|Isl):\s*/i, '').trim())
      .filter(Boolean)
      .forEach((n) => names.push(n));
  }
  return Array.from(new Set(names.filter(Boolean)));
}

function inClass(s: Record<string, unknown>, className: string): boolean {
  return (
    s.className === className ||
    s.conventionalClass === className ||
    s.islamiyyaClass === className
  );
}

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status');
  const className = searchParams.get('className') || undefined;
  const subject = searchParams.get('subject') || undefined;
  const sheet = searchParams.get('sheet') === '1';

  try {
    const [resultsRaw, students, teachers, classes] = await Promise.all([
      listDocuments('results'),
      listDocuments('students'),
      listDocuments('teachers'),
      listDocuments('classes'),
    ]);

    let results = resultsRaw;
    const me = teachers.find(
      (t) => String(t.staffId || t.id).toUpperCase() === session.userId.toUpperCase()
    );
    const myClasses = teacherClasses(me);

    if (session.role === 'teacher') {
      results = results.filter(
        (r) =>
          r.teacherId === session.userId ||
          (className && myClasses.includes(String(r.className)) && r.className === className)
      );
    }
    if (status && status !== 'all') results = results.filter((r) => r.status === status);
    if (className) results = results.filter((r) => r.className === className);
    if (subject) results = results.filter((r) => r.subject === subject);

    if (sheet && className) {
      const classStudents = students
        .filter((s) => s.status !== 'inactive' && s.status !== 'withdrawn' && inClass(s, className))
        .map((s) => ({
          id: String(s.id || s.admissionNumber),
          admissionNumber: String(s.admissionNumber || s.id),
          fullName: String(s.fullName || ''),
          gender: s.gender || '',
        }))
        .sort((a, b) => a.fullName.localeCompare(b.fullName));

      return NextResponse.json({
        results,
        students: classStudents,
        classes: classes
          .filter((c) => c.status !== 'inactive')
          .map((c) => ({ name: String(c.name), section: c.section })),
        myClasses,
      });
    }

    return NextResponse.json({
      results,
      classes: classes
        .filter((c) => c.status !== 'inactive')
        .map((c) => ({ name: String(c.name), section: c.section })),
      myClasses,
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ results: [], students: [], classes: [], myClasses: [] });
  }
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!['teacher', 'super_admin', 'school_admin', 'staff_admin'].includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await req.json();

  if (body.action === 'bulk' && Array.isArray(body.rows)) {
    const now = new Date().toISOString();
    const items = body.rows
      .filter((row: Record<string, unknown>) => row.admissionNumber && row.studentName && row.className && row.subject)
      .map((row: Record<string, unknown>) => {
        const scores = (row.scores as Record<string, number>) || {};
        const total = computeTotal(scores as any);
        const percentage = Math.round(total);
        const { grade, remark } = computeGrade(percentage);
        const admissionNumber = String(row.admissionNumber);
        const subject = String(row.subject);
        const className = String(row.className);
        const id =
          String(row.id || '') ||
          `res-${admissionNumber}-${className}-${subject}`.replace(/\s+/g, '_');
        return {
          id,
          studentId: String(row.studentId || admissionNumber),
          studentName: String(row.studentName),
          admissionNumber,
          className,
          subject,
          session: String(row.session || ''),
          term: String(row.term || ''),
          scores,
          total,
          percentage,
          grade,
          remark,
          status: String(row.status || 'draft'),
          teacherId: session.userId,
          teacherName: session.fullName,
          createdAt: now,
          updatedAt: now,
        };
      });

    try {
      const result = await upsertList('results', items);
      return NextResponse.json({ ok: true, count: result.count, backend: result.backend });
    } catch (e) {
      console.error(e);
      return NextResponse.json({ error: 'Could not save' }, { status: 500 });
    }
  }

  const {
    id,
    studentId,
    studentName,
    admissionNumber,
    className,
    subject,
    session: academicSession,
    term,
    scores,
    status,
  } = body;

  if (!studentName || !admissionNumber || !className || !subject || !scores) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
  }

  const total = computeTotal(scores);
  const percentage = Math.round(total);
  const { grade, remark } = computeGrade(percentage);
  const now = new Date().toISOString();

  const item = {
    id: id || `res-${admissionNumber}-${className}-${subject}`.replace(/\s+/g, '_'),
    studentId: studentId || admissionNumber,
    studentName,
    admissionNumber,
    className,
    subject,
    session: academicSession || '',
    term: term || '',
    scores,
    total,
    percentage,
    grade,
    remark,
    status: status || 'draft',
    teacherId: session.userId,
    teacherName: session.fullName,
    createdAt: now,
    updatedAt: now,
  };

  try {
    if (id) {
      const { item: updated } = await updateDocument('results', id, { ...item, updatedAt: now });
      return NextResponse.json({ result: updated });
    }
    const { item: created } = await addDocument('results', item);
    return NextResponse.json({ result: created });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Could not save' }, { status: 500 });
  }
}
