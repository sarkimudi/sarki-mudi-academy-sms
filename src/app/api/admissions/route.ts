import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { admissionsStore, type AdmissionStatus } from '@/lib/admissions-store';
import { auditStore } from '@/lib/audit-store';
import type { Gender, Section, StudentCategory } from '@/types';

const WRITE = ['super_admin', 'school_admin', 'staff_admin'];

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return NextResponse.json({ applications: admissionsStore.list() });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!WRITE.includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  const body = await req.json();
  if (!body.fullName || !body.parentName || !body.parentPhone || !body.classApplied) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
  }
  const row = admissionsStore.create({
    fullName: body.fullName,
    gender: (body.gender || 'male') as Gender,
    parentName: body.parentName,
    parentPhone: body.parentPhone,
    sectionPreference: (body.sectionPreference || 'conventional') as Section | 'both',
    classApplied: body.classApplied,
    admissionType: (body.admissionType || 'fresh_intake') as StudentCategory | 'transfer',
    dateOfBirth: body.dateOfBirth,
    by: session.userId,
  });
  auditStore.write({
    actorId: session.userId,
    actorName: session.fullName,
    action: 'admission_status',
    target: row.trackingNumber,
    detail: 'application created',
  });
  return NextResponse.json({ application: row }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!WRITE.includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  const body = await req.json();
  if (!body.id) return NextResponse.json({ error: 'id required' }, { status: 400 });

  if (body.action === 'enroll') {
    const result = admissionsStore.enroll(body.id, session.userId);
    if ('error' in result) return NextResponse.json(result, { status: 400 });
    auditStore.write({
      actorId: session.userId,
      actorName: session.fullName,
      action: 'admission_status',
      target: result.application.trackingNumber,
      detail: `enrolled ${result.studentId}`,
    });
    return NextResponse.json(result);
  }

  if (!body.status) return NextResponse.json({ error: 'status required' }, { status: 400 });
  const result = admissionsStore.advance(
    body.id,
    body.status as AdmissionStatus,
    session.userId,
    body.note
  );
  if ('error' in result) return NextResponse.json(result, { status: 404 });
  auditStore.write({
    actorId: session.userId,
    actorName: session.fullName,
    action: 'admission_status',
    target: result.application.trackingNumber,
    detail: body.status,
  });
  return NextResponse.json(result);
}
