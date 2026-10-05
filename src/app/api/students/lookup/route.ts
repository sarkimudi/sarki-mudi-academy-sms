import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { demoStore } from '@/lib/demo-store';

const ALLOWED = ['super_admin', 'school_admin', 'staff_admin', 'proprietor'];

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!ALLOWED.includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const q = (new URL(req.url).searchParams.get('q') || '').trim().toLowerCase();
  if (!q || q.length < 2) {
    return NextResponse.json({ students: [] });
  }

  const enrollments = (demoStore as any).getStudentEnrollments?.() || [];
  const matches = enrollments.filter((e: any) => {
    const name = (e.fullName || '').toLowerCase();
    const adm = (e.admissionNumber || '').toLowerCase();
    return name.includes(q) || adm.includes(q);
  });

  const students = matches.map((e: any) => {
    const balance = (demoStore as any).getFeeBalance?.(e.admissionNumber) ?? 0;
    const paid = balance <= 0;
    return {
      admissionNumber: e.admissionNumber,
      fullName: e.fullName,
      mode: e.mode,
      sections: e.sections || [],
      conventionalClass: e.conventionalClass || null,
      islamiyyaClass: e.islamiyyaClass || null,
      parentId: e.parentId || null,
      feeBalance: balance,
      feeStatus: paid ? 'cleared' : 'owing',
      feeStatusLabel: paid ? 'Fees cleared' : `Outstanding ₦${Number(balance).toLocaleString()}`,
    };
  });

  return NextResponse.json({ students });
}
