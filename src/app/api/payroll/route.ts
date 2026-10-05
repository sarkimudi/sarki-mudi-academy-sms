import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { listDocuments } from '@/lib/school-data';
import {
  STAFF_JOB_LABELS,
  isPayrollOnlyJob,
  type PayrollEntry,
  type Section,
  type StaffJobRole,
} from '@/types';

const DEFAULT_LATE = 500;
const DEFAULT_ABSENT = 1000;

function sortKey(e: PayrollEntry): number {
  const job = String(e.jobRole || '');
  if (job === 'nanny') return 3; // last
  if (e.category === 'teaching') return 2;
  if (isPayrollOnlyJob(job)) return 1; // security / mosque after core management
  return 0; // HM, admin, accountant first
}

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!['super_admin', 'school_admin', 'proprietor', 'staff_admin'].includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const month = searchParams.get('month') || new Date().toISOString().slice(0, 7);
  const mode = searchParams.get('mode') === 'attendance' ? 'attendance' : 'basic';

  try {
    const [staffList, teacherList] = await Promise.all([
      listDocuments('staff'),
      listDocuments('teachers'),
    ]);

    const byId = new Map<string, PayrollEntry>();

    // Management + nanny + security + mosque care (school_staff)
    for (const s of staffList) {
      if (s.status === 'inactive') continue;
      const staffId = String(s.staffId || s.id || '').trim();
      if (!staffId) continue;
      const jobRole = String(s.jobRole || s.role || 'admin') as StaffJobRole;
      const basic = Number(s.basicSalary ?? s.salary) || 0;
      const lateCount = 0;
      const absentCount = 0;
      const lateDeduction = mode === 'attendance' ? lateCount * DEFAULT_LATE : 0;
      const absenceDeduction = mode === 'attendance' ? absentCount * DEFAULT_ABSENT : 0;
      const totalDeductions = lateDeduction + absenceDeduction;

      byId.set(staffId, {
        staffId,
        staffName: String(s.fullName || staffId),
        section: (s.section as Section) || 'conventional',
        bankName: String(s.bankName || '') || undefined,
        accountNumber: String(s.accountNumber || '') || undefined,
        basicSalary: basic,
        lateCount,
        absentCount,
        lateDeduction,
        absenceDeduction,
        otherDeductions: 0,
        totalDeductions,
        netSalary: Math.max(0, basic - totalDeductions),
        jobRole,
        jobLabel: STAFF_JOB_LABELS[jobRole] || jobRole,
        category: jobRole === 'nanny' ? 'support' : 'management',
      });
    }

    // Teachers (do not overwrite management IDs)
    for (const t of teacherList) {
      if (t.status === 'inactive') continue;
      const staffId = String(t.staffId || t.id || '').trim();
      if (!staffId) continue;
      if (byId.has(staffId)) continue;

      const basic = Number(t.salary ?? t.basicSalary) || 0;
      const lateCount = 0;
      const absentCount = 0;
      const lateDeduction = mode === 'attendance' ? lateCount * DEFAULT_LATE : 0;
      const absenceDeduction = mode === 'attendance' ? absentCount * DEFAULT_ABSENT : 0;
      const totalDeductions = lateDeduction + absenceDeduction;
      const jobRole = String(t.kind || t.jobRole || t.role || 'teacher') as StaffJobRole;

      byId.set(staffId, {
        staffId,
        staffName: String(t.fullName || staffId),
        section: (t.section as Section) || 'conventional',
        bankName: String(t.bankName || '') || undefined,
        accountNumber: String(t.accountNumber || '') || undefined,
        basicSalary: basic,
        lateCount,
        absentCount,
        lateDeduction,
        absenceDeduction,
        otherDeductions: 0,
        totalDeductions,
        netSalary: Math.max(0, basic - totalDeductions),
        jobRole,
        jobLabel: STAFF_JOB_LABELS[jobRole] || 'Teacher',
        category: 'teaching',
      });
    }

    const entries = Array.from(byId.values()).sort((a, b) => {
      const ka = sortKey(a);
      const kb = sortKey(b);
      if (ka !== kb) return ka - kb;
      return a.staffName.localeCompare(b.staffName);
    });

    const rates = { late: DEFAULT_LATE, absent: DEFAULT_ABSENT };
    const totals = {
      basic: entries.reduce((s, e) => s + e.basicSalary, 0),
      late: entries.reduce((s, e) => s + e.lateDeduction, 0),
      absent: entries.reduce((s, e) => s + e.absenceDeduction, 0),
      deductions: entries.reduce((s, e) => s + e.totalDeductions, 0),
      net: entries.reduce((s, e) => s + e.netSalary, 0),
    };

    return NextResponse.json({
      month,
      mode,
      entries,
      rates,
      totals,
      counts: {
        staff: staffList.length,
        teachers: teacherList.length,
        payroll: entries.length,
      },
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Failed to load payroll' }, { status: 500 });
  }
}
