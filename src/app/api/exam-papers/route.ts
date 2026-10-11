import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getAdminDb, isFirestoreReady, dataBackend } from '@/lib/firebase-admin';
import { newExamPaperId, type ExamPaperRecord, type ExamPaperStatus } from '@/lib/exam-paper-types';

const COL = 'school_exam_papers';

/** In-memory fallback when Firestore is offline */
const memory: ExamPaperRecord[] = [];

function encodeId(id: string) {
  return String(id).replace(/\//g, '__');
}

function canReview(role: string) {
  return ['super_admin', 'school_admin', 'proprietor'].includes(role);
}

function canWrite(role: string) {
  return (
    canReview(role) ||
    role === 'teacher' ||
    role === 'staff_admin'
  );
}

async function listAll(): Promise<ExamPaperRecord[]> {
  if (isFirestoreReady()) {
    try {
      const db = getAdminDb()!;
      const snap = await db.collection(COL).limit(1000).get();
      const items = snap.docs.map((d) => {
        const data = d.data() as ExamPaperRecord;
        return { ...data, id: data.id || d.id };
      });
      items.sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
      return items;
    } catch (e) {
      console.error('[exam-papers list]', e);
    }
  }
  return [...memory].sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
}

async function getOne(id: string): Promise<ExamPaperRecord | null> {
  if (isFirestoreReady()) {
    try {
      const db = getAdminDb()!;
      const snap = await db.collection(COL).doc(encodeId(id)).get();
      if (!snap.exists) return null;
      const data = snap.data() as ExamPaperRecord;
      return { ...data, id: data.id || id };
    } catch (e) {
      console.error('[exam-papers get]', e);
    }
  }
  return memory.find((x) => x.id === id) || null;
}

async function saveOne(item: ExamPaperRecord): Promise<ExamPaperRecord> {
  if (isFirestoreReady()) {
    const db = getAdminDb()!;
    await db.collection(COL).doc(encodeId(item.id)).set(item, { merge: true });
  }
  const i = memory.findIndex((x) => x.id === item.id);
  if (i >= 0) memory[i] = item;
  else memory.unshift(item);
  return item;
}

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const id = req.nextUrl.searchParams.get('id');
  if (id) {
    const item = await getOne(id);
    if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json({ item, backend: dataBackend() });
  }

  let items = await listAll();
  const status = req.nextUrl.searchParams.get('status') as ExamPaperStatus | null;
  const sessionName = req.nextUrl.searchParams.get('session');
  const term = req.nextUrl.searchParams.get('term');
  const kind = req.nextUrl.searchParams.get('kind');
  const mine = req.nextUrl.searchParams.get('mine') === '1';

  if (status) items = items.filter((x) => x.status === status);
  if (sessionName) items = items.filter((x) => x.session === sessionName);
  if (term) items = items.filter((x) => x.term === term);
  if (kind) items = items.filter((x) => x.kind === kind);
  if (mine) items = items.filter((x) => x.createdBy === session.userId);

  if (session.role === 'teacher') {
    items = items.filter(
      (x) =>
        x.status === 'approved' ||
        x.createdBy === session.userId
    );
  }

  // Examiners only list approved papers (for class print)
  if (session.role === 'examiner') {
    items = items.filter((x) => x.status === 'approved');
  }

  return NextResponse.json({
    items,
    backend: dataBackend(),
    canReview: canReview(session.role),
    canPrint:
      session.role === 'examiner' ||
      canReview(session.role) ||
      session.role === 'staff_admin' ||
      session.role === 'teacher',
  });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canWrite(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await req.json();
  const action = String(body.action || 'save');
  const now = new Date().toISOString();

  try {
    if (action === 'save') {
      const incoming = body.item as Partial<ExamPaperRecord>;
      if (!incoming?.subject || !incoming?.className) {
        return NextResponse.json({ error: 'subject and className required' }, { status: 400 });
      }
      const existing = incoming.id ? await getOne(String(incoming.id)) : null;
      if (existing && existing.createdBy !== session.userId && !canReview(session.role)) {
        return NextResponse.json({ error: 'Not your paper' }, { status: 403 });
      }
      if (existing && existing.status === 'approved' && !canReview(session.role)) {
        return NextResponse.json(
          { error: 'Approved papers are locked. Clone for a new term instead.' },
          { status: 403 }
        );
      }
      if (existing && existing.status === 'pending_review' && !canReview(session.role)) {
        return NextResponse.json(
          { error: 'Paper is under review — wait for HM or withdraw first' },
          { status: 403 }
        );
      }

      const id = String(incoming.id || newExamPaperId());
      const item: ExamPaperRecord = {
        id,
        kind: (incoming.kind as ExamPaperRecord['kind']) || 'primary',
        status: existing?.status === 'rejected' ? 'draft' : existing?.status || 'draft',
        session: String(incoming.session || existing?.session || ''),
        term: String(incoming.term || existing?.term || ''),
        subject: String(incoming.subject),
        className: String(incoming.className),
        sectionLabel: incoming.sectionLabel || existing?.sectionLabel,
        stream: incoming.stream || existing?.stream,
        duration: incoming.duration || existing?.duration,
        instructions: incoming.instructions || existing?.instructions,
        totalMarks: incoming.totalMarks ?? existing?.totalMarks,
        payload: (incoming.payload as Record<string, unknown>) || existing?.payload || {},
        createdBy: existing?.createdBy || session.userId,
        createdByName: existing?.createdByName || session.fullName,
        createdAt: existing?.createdAt || now,
        updatedAt: now,
        submittedAt: existing?.submittedAt,
        reviewedBy: existing?.reviewedBy,
        reviewedByName: existing?.reviewedByName,
        reviewedAt: existing?.reviewedAt,
        reviewNote: existing?.reviewNote,
        sourcePaperId: incoming.sourcePaperId || existing?.sourcePaperId,
      };
      if (existing?.status === 'rejected') {
        item.status = 'draft';
        item.reviewNote = undefined;
      }
      await saveOne(item);
      return NextResponse.json({ ok: true, item, backend: dataBackend() });
    }

    if (action === 'submit') {
      const id = String(body.id || '');
      const item = await getOne(id);
      if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 });
      if (item.createdBy !== session.userId && !canReview(session.role)) {
        return NextResponse.json({ error: 'Not your paper' }, { status: 403 });
      }
      if (item.status === 'approved') {
        return NextResponse.json({ error: 'Already approved' }, { status: 400 });
      }
      item.status = 'pending_review';
      item.submittedAt = now;
      item.updatedAt = now;
      await saveOne(item);
      return NextResponse.json({ ok: true, item, backend: dataBackend() });
    }

    if (action === 'withdraw') {
      const id = String(body.id || '');
      const item = await getOne(id);
      if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 });
      if (item.createdBy !== session.userId && !canReview(session.role)) {
        return NextResponse.json({ error: 'Not your paper' }, { status: 403 });
      }
      if (item.status !== 'pending_review') {
        return NextResponse.json({ error: 'Not pending review' }, { status: 400 });
      }
      item.status = 'draft';
      item.updatedAt = now;
      await saveOne(item);
      return NextResponse.json({ ok: true, item, backend: dataBackend() });
    }

    if (action === 'review') {
      if (!canReview(session.role)) {
        return NextResponse.json({ error: 'Only HM / admin can review' }, { status: 403 });
      }
      const id = String(body.id || '');
      const decision = body.decision === 'approved' ? 'approved' : 'rejected';
      const item = await getOne(id);
      if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 });
      item.status = decision;
      item.reviewedBy = session.userId;
      item.reviewedByName = session.fullName;
      item.reviewedAt = now;
      item.reviewNote = body.note ? String(body.note) : item.reviewNote;
      item.updatedAt = now;
      await saveOne(item);
      return NextResponse.json({ ok: true, item, backend: dataBackend() });
    }

    if (action === 'clone') {
      const id = String(body.id || '');
      const source = await getOne(id);
      if (!source) return NextResponse.json({ error: 'Not found' }, { status: 404 });
      if (source.status !== 'approved' && source.createdBy !== session.userId && !canReview(session.role)) {
        return NextResponse.json({ error: 'Can only clone approved papers (or your own)' }, { status: 403 });
      }
      const item: ExamPaperRecord = {
        ...source,
        id: newExamPaperId(),
        status: 'draft',
        session: String(body.session || source.session || ''),
        term: String(body.term || source.term || ''),
        createdBy: session.userId,
        createdByName: session.fullName,
        createdAt: now,
        updatedAt: now,
        submittedAt: undefined,
        reviewedBy: undefined,
        reviewedByName: undefined,
        reviewedAt: undefined,
        reviewNote: undefined,
        sourcePaperId: source.id,
      };
      await saveOne(item);
      return NextResponse.json({ ok: true, item, backend: dataBackend() });
    }

    if (action === 'delete') {
      const id = String(body.id || '');
      const item = await getOne(id);
      if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 });
      if (item.createdBy !== session.userId && !canReview(session.role)) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
      if (item.status === 'approved' && !canReview(session.role)) {
        return NextResponse.json({ error: 'Cannot delete approved paper' }, { status: 403 });
      }
      if (isFirestoreReady()) {
        await getAdminDb()!.collection(COL).doc(encodeId(id)).delete();
      }
      const idx = memory.findIndex((x) => x.id === id);
      if (idx >= 0) memory.splice(idx, 1);
      return NextResponse.json({ ok: true, backend: dataBackend() });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (e) {
    console.error('[exam-papers]', e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Failed' },
      { status: 500 }
    );
  }
}
