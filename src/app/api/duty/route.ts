import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { dutyStore } from '@/lib/duty-store';
import { listDocuments } from '@/lib/school-data';
import type { Section, DutyKind, DutyStatus } from '@/types';

const WRITE_ROLES = ['super_admin', 'school_admin', 'staff_admin'];
const VIEW_ROLES = [
  'super_admin',
  'school_admin',
  'staff_admin',
  'proprietor',
  'teacher',
];

function worksInSection(t: Record<string, unknown>, section: Section): boolean {
  const sec = String(t.section || '');
  if (sec === 'both' || !sec) return true;
  return sec === section;
}

function isTeachingRole(job: string): boolean {
  const j = job.toLowerCase();
  return (
    j.includes('teacher') ||
    j === 'class_teacher' ||
    j === 'senior_teacher' ||
    j === 'islamiyya_teacher' ||
    j === 'floating' ||
    j === 'assistant'
  );
}

async function pools(section: Section) {
  const [teachers, staffRows, students] = await Promise.all([
    listDocuments('teachers'),
    listDocuments('staff'),
    listDocuments('students'),
  ]);

  const byId = new Map<string, { id: string; name: string }>();

  for (const t of teachers) {
    if (t.status === 'inactive') continue;
    if (!worksInSection(t, section)) continue;
    const id = String(t.staffId || t.id || '').trim();
    const name = String(t.fullName || '').trim();
    if (id && name) byId.set(id.toUpperCase(), { id, name });
  }

  for (const t of staffRows) {
    if (t.status === 'inactive') continue;
    if (!worksInSection(t, section)) continue;
    const job = String(t.jobRole || t.role || '');
    if (teachers.length > 0 && !isTeachingRole(job)) continue;
    if (teachers.length === 0) {
      const skip = ['headmaster', 'admin', 'accountant', 'nanny', 'security', 'mosque_care', 'cleaner'];
      if (skip.includes(job.toLowerCase())) continue;
    }
    const id = String(t.staffId || t.id || '').trim();
    const name = String(t.fullName || '').trim();
    if (id && name && !byId.has(id.toUpperCase())) {
      byId.set(id.toUpperCase(), { id, name });
    }
  }

  const staffPool = Array.from(byId.values()).sort((a, b) => a.name.localeCompare(b.name));

  const inSection = (s: Record<string, unknown>) => {
    const sec = String(s.section || '');
    if (sec === 'both') return true;
    if (sec === section) return true;
    if (section === 'conventional' && (s.conventionalClass || s.className))
      return !sec || sec === 'conventional';
    if (section === 'islamiyya' && (s.islamiyyaClass || s.className))
      return !sec || sec === 'islamiyya';
    return false;
  };

  const activeStudents = students.filter(
    (s) => s.status !== 'inactive' && s.status !== 'withdrawn' && inSection(s)
  );
  const prefects = activeStudents.filter((s) => !!s.isPrefect);
  const studentSource = prefects.length > 0 ? prefects : activeStudents;

  const studentPool = studentSource
    .map((s) => ({
      id: String(s.admissionNumber || s.id),
      name: String(s.fullName || ''),
    }))
    .filter((s) => s.id && s.name);

  return { staffPool, studentPool };
}

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!VIEW_ROLES.includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const date = searchParams.get('date') || undefined;
  const section = (searchParams.get('section') as Section) || undefined;
  const kind = (searchParams.get('kind') as DutyKind) || undefined;
  const from = searchParams.get('from') || undefined;
  const to = searchParams.get('to') || undefined;
  const mine = searchParams.get('mine') === '1';
  const settings = searchParams.get('settings') === '1';
  const upcoming = searchParams.get('upcoming') === '1';
  const pool = searchParams.get('pool') === '1';

  if (settings) {
    return NextResponse.json({ settings: await dutyStore.getSettings() });
  }

  if (pool && section) {
    const p = await pools(section);
    return NextResponse.json(p);
  }

  if (mine) {
    const today = new Date();
    const fmt = (d: Date) => d.toISOString().slice(0, 10);
    const fromD = fmt(today);
    const toD = new Date(today);
    toD.setDate(toD.getDate() + 14);
    const list = await dutyStore.forParticipant(session.userId, fromD, fmt(toD));
    return NextResponse.json({ assignments: list });
  }

  if (upcoming) {
    const today = new Date();
    const fmt = (d: Date) => d.toISOString().slice(0, 10);
    const fromD = from || fmt(today);
    const end = new Date(today);
    end.setDate(end.getDate() + 14);
    const toD = to || fmt(end);
    const list = await dutyStore.list({
      from: fromD,
      to: toD,
      section: section && section !== ('all' as Section) ? section : undefined,
    });
    return NextResponse.json({ assignments: list, from: fromD, to: toD });
  }

  const assignments = await dutyStore.list({ date, section, kind, from, to });
  let assemblyTopic = '';
  if (date && section && section !== ('all' as Section)) {
    assemblyTopic = await dutyStore.getAssemblyTopic(date, section);
  }

  return NextResponse.json({
    assignments,
    settings: await dutyStore.getSettings(),
    assemblyTopic,
  });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!WRITE_ROLES.includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await req.json();

  if (body.action === 'clear') {
    if (session.role !== 'super_admin') {
      return NextResponse.json({ error: 'Only Super Admin can clear all duties' }, { status: 403 });
    }
    return NextResponse.json(await dutyStore.clearAll());
  }

  if (body.action === 'assembly') {
    if (!body.date || !body.section) {
      return NextResponse.json({ error: 'date and section required' }, { status: 400 });
    }
    const topic = await dutyStore.setAssemblyTopic(
      String(body.date),
      body.section as Section,
      String(body.topic || '')
    );
    return NextResponse.json({ ok: true, assemblyTopic: topic });
  }

  if (body.action === 'pair') {
    const section = body.section as Section;
    const date = String(body.date || '');
    if (!section || !date) {
      return NextResponse.json({ error: 'date and section required' }, { status: 400 });
    }
    const teachers = Array.isArray(body.teachers) ? body.teachers : [];
    if (teachers.length < 1) {
      return NextResponse.json({ error: 'Select a teacher' }, { status: 400 });
    }
    const result = await dutyStore.setTeam(
      date,
      section,
      session.userId,
      teachers.slice(0, 1).map((t: { id: string; name: string }) => ({
        id: String(t.id),
        name: String(t.name || t.id),
      })),
      String(body.topic || ''),
      body.prefect
        ? { id: String(body.prefect.id), name: String(body.prefect.name || body.prefect.id) }
        : null
    );
    return NextResponse.json(result, { status: 201 });
  }

  if (body.action === 'generate') {
    const section = body.section as Section;
    if (!section || section === ('all' as Section)) {
      return NextResponse.json({ error: 'section required' }, { status: 400 });
    }
    const from = String(body.from || body.date || '');
    const to = String(body.to || body.date || from);
    if (!from) {
      return NextResponse.json({ error: 'date or from required' }, { status: 400 });
    }

    const { staffPool, studentPool } = await pools(section);
    if (staffPool.length === 0) {
      return NextResponse.json(
        { error: 'No teachers found for this section. Add teachers under Teachers first.' },
        { status: 400 }
      );
    }

    if (from === to) {
      const result = await dutyStore.generateDay(
        from,
        section,
        session.userId,
        staffPool,
        studentPool,
        { topic: body.assemblyTopic != null ? String(body.assemblyTopic) : undefined }
      );
      if (body.assemblyTopic != null) {
        await dutyStore.setAssemblyTopic(from, section, String(body.assemblyTopic));
      }
      return NextResponse.json(result, { status: 201 });
    }

    const result = await dutyStore.generateRange(
      from,
      to,
      section,
      session.userId,
      staffPool,
      studentPool
    );
    return NextResponse.json(result, { status: 201 });
  }

  if (body.action === 'settings') {
    if (session.role !== 'super_admin' && session.role !== 'school_admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    const settings = await dutyStore.updateSettings(body.settings || {});
    return NextResponse.json({ settings });
  }

  if (!body.date || !body.section || !body.kind || !body.participantId || !body.participantName) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
  }
  const row = await dutyStore.add({
    date: body.date,
    section: body.section,
    kind: body.kind,
    participantId: body.participantId,
    participantName: body.participantName,
    roleLabel: body.roleLabel,
    status: (body.status as DutyStatus) || 'scheduled',
    notes: body.notes,
    createdBy: session.userId,
  });
  return NextResponse.json({ assignment: row }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!WRITE_ROLES.includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await req.json();
  if (!body.id) return NextResponse.json({ error: 'id required' }, { status: 400 });

  if (body.action === 'status' && body.status) {
    const result = await dutyStore.setStatus(body.id, body.status as DutyStatus, body.notes);
    if ('error' in result) return NextResponse.json(result, { status: 404 });
    return NextResponse.json(result);
  }

  if (body.action === 'replace') {
    const result = await dutyStore.replace(
      body.id,
      body.newParticipantId,
      body.newParticipantName,
      session.userId
    );
    if ('error' in result) return NextResponse.json(result, { status: 404 });
    const prev = await dutyStore.getById(body.id);
    if (prev) {
      await dutyStore.add({
        date: prev.date,
        section: prev.section,
        kind: prev.kind,
        participantId: body.newParticipantId,
        participantName: body.newParticipantName,
        roleLabel: prev.roleLabel,
        status: 'scheduled',
        notes: `Replacement for ${prev.participantName}`,
        createdBy: session.userId,
      });
    }
    return NextResponse.json(result);
  }

  const result = await dutyStore.update(body.id, {
    roleLabel: body.roleLabel,
    notes: body.notes,
    status: body.status,
  });
  if ('error' in result) return NextResponse.json(result, { status: 404 });
  return NextResponse.json(result);
}
