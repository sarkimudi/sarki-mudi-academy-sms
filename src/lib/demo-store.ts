/**
 * In-memory fallback store when Firestore is unavailable.
 * NO pre-seeded students, staff, subjects, results, or expenses.
 * Data is empty until real records are added.
 */

import type {
  StudentResult,
  ExpenseRecord,
  ResultStatus,
  StaffMember,
  StaffAttendanceRecord,
  StaffAttendanceStatus,
  PayrollEntry,
  Section,
  StudentAttendanceRecord,
  Announcement,
  TimetableEntry,
  StaffJobRole,
  StaffQualification,
  UserRole,
} from '@/types';
import { STAFF_JOB_LABELS, portalRoleFromJob } from '@/types';
import { computeGrade, computeTotal } from '@/types';

let results: StudentResult[] = [];
let expenses: ExpenseRecord[] = [];
const STAFF: StaffMember[] = [];
let staffAttendance: StaffAttendanceRecord[] = [];
let studentAttendance: StudentAttendanceRecord[] = [];
let announcements: Announcement[] = [];
let timetable: TimetableEntry[] = [];
let schedules: Record<string, unknown>[] = [];

const WORKING_DAYS: Record<Section, number[]> = {
  conventional: [1, 2, 3, 4, 5],
  islamiyya: [0, 1, 2, 3, 4, 5, 6],
};

const LATE_DED = 500;
const ABSENT_DED = 1000;
const NO_ATTENDANCE_JOBS = new Set(['headmaster', 'admin', 'accountant', 'security']);

function isWorkingDay(section: Section, dateStr: string): boolean {
  const d = new Date(dateStr + 'T12:00:00');
  return WORKING_DAYS[section].includes(d.getDay());
}

export const demoStore = {
  getResults(filter?: { status?: ResultStatus; teacherId?: string; className?: string }) {
    let list = [...results];
    if (filter?.status) list = list.filter((r) => r.status === filter.status);
    if (filter?.teacherId) list = list.filter((r) => r.teacherId === filter.teacherId);
    if (filter?.className) list = list.filter((r) => r.className === filter.className);
    return list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },

  getResult(id: string) {
    return results.find((r) => r.id === id) || null;
  },

  saveResult(
    data: Omit<StudentResult, 'id' | 'total' | 'percentage' | 'grade' | 'remark' | 'createdAt' | 'updatedAt'> & {
      id?: string;
    }
  ) {
    const total = computeTotal(data.scores);
    const percentage = Math.round(total);
    const { grade, remark } = computeGrade(percentage);
    const now = new Date().toISOString();

    if (data.id) {
      const idx = results.findIndex((r) => r.id === data.id);
      if (idx >= 0) {
        results[idx] = { ...results[idx], ...data, total, percentage, grade, remark, updatedAt: now };
        return results[idx];
      }
    }

    const newResult: StudentResult = {
      ...data,
      id: data.id || `r${Date.now()}`,
      total,
      percentage,
      grade,
      remark,
      createdAt: now,
      updatedAt: now,
    };
    results = [newResult, ...results];
    return newResult;
  },

  submitResult(id: string) {
    const r = results.find((x) => x.id === id);
    if (!r || (r.status !== 'draft' && r.status !== 'rejected')) return null;
    r.status = 'submitted';
    r.submittedAt = new Date().toISOString();
    r.updatedAt = r.submittedAt;
    r.rejectionReason = undefined;
    return r;
  },

  approveResult(id: string, approvedBy: string) {
    const r = results.find((x) => x.id === id);
    if (!r || r.status !== 'submitted') return null;
    r.status = 'approved';
    r.approvedAt = new Date().toISOString();
    r.approvedBy = approvedBy;
    r.updatedAt = r.approvedAt;
    return r;
  },

  rejectResult(id: string, reason: string) {
    const r = results.find((x) => x.id === id);
    if (!r || r.status !== 'submitted') return null;
    r.status = 'rejected';
    r.rejectionReason = reason;
    r.updatedAt = new Date().toISOString();
    return r;
  },

  publishResult(id: string) {
    const r = results.find((x) => x.id === id);
    if (!r || r.status !== 'approved') return null;
    r.status = 'published';
    r.updatedAt = new Date().toISOString();
    return r;
  },

  getExpenses() {
    return [...expenses].sort((a, b) => b.date.localeCompare(a.date));
  },

  addExpense(data: Omit<ExpenseRecord, 'id' | 'createdAt'>) {
    const e: ExpenseRecord = { ...data, id: `e${Date.now()}`, createdAt: new Date().toISOString() };
    expenses = [e, ...expenses];
    return e;
  },

  totalExpenses() {
    return expenses.reduce((sum, e) => sum + e.amount, 0);
  },

  getStaff(section?: Section) {
    let list = STAFF.filter((s) => s.status === 'active');
    if (section) list = list.filter((s) => s.section === section);
    return list;
  },

  getAttendanceStaff(section?: Section) {
    let list = STAFF.filter((s) => s.status === 'active' && !NO_ATTENDANCE_JOBS.has(s.jobRole));
    if (section) list = list.filter((s) => s.section === section);
    return list;
  },

  getManagementStaff(section?: Section) {
    let list = STAFF.filter((s) => s.status === 'active' && NO_ATTENDANCE_JOBS.has(s.jobRole));
    if (section) list = list.filter((s) => s.section === section);
    return list;
  },

  listAllStaff(all?: boolean) {
    return all ? [...STAFF] : STAFF.filter((s) => s.status === 'active');
  },

  getStaffAttendance(filter?: { staffId?: string; section?: Section; from?: string; to?: string }) {
    let list = [...staffAttendance];
    if (filter?.staffId) list = list.filter((r) => r.staffId === filter.staffId);
    if (filter?.section) list = list.filter((r) => r.section === filter.section);
    if (filter?.from) list = list.filter((r) => r.date >= filter.from!);
    if (filter?.to) list = list.filter((r) => r.date <= filter.to!);
    return list.sort((a, b) => b.date.localeCompare(a.date));
  },

  markStaffAttendance(data: {
    staffId: string;
    staffName: string;
    section: Section;
    date: string;
    status: StaffAttendanceStatus;
    markedBy: string;
    notes?: string;
    override?: boolean;
  }) {
    const member = STAFF.find((s) => s.staffId === data.staffId);
    if (member && NO_ATTENDANCE_JOBS.has(member.jobRole)) {
      return { error: 'Management team and security are on payroll but not on the staff attendance register.' };
    }
    if (!data.override && !isWorkingDay(data.section, data.date)) {
      return { error: 'Not a working day for this section. Use override if intentional.' };
    }
    const existing = staffAttendance.findIndex((r) => r.staffId === data.staffId && r.date === data.date);
    const record: StaffAttendanceRecord = {
      id: existing >= 0 ? staffAttendance[existing].id : `sa${Date.now()}`,
      staffId: data.staffId,
      staffName: data.staffName,
      section: data.section,
      date: data.date,
      status: data.status,
      markedBy: data.markedBy,
      notes: data.notes,
      createdAt: new Date().toISOString(),
    };
    if (existing >= 0) staffAttendance[existing] = record;
    else staffAttendance = [record, ...staffAttendance];
    return { record };
  },

  isWorkingDay,
  getWorkingDaysConfig() {
    return WORKING_DAYS;
  },

  computePayroll(month: string): PayrollEntry[] {
    const from = `${month}-01`;
    const lastDay = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate();
    const to = `${month}-${String(lastDay).padStart(2, '0')}`;

    return STAFF.filter((s) => s.status === 'active').map((staff) => {
      const skipAtt = NO_ATTENDANCE_JOBS.has(staff.jobRole);
      const records = skipAtt
        ? []
        : staffAttendance.filter((r) => r.staffId === staff.staffId && r.date >= from && r.date <= to);
      const lateCount = records.filter((r) => r.status === 'late').length;
      const absentCount = records.filter((r) => r.status === 'absent').length;
      const lateDeduction = lateCount * LATE_DED;
      const absenceDeduction = absentCount * ABSENT_DED;
      const totalDeductions = lateDeduction + absenceDeduction;
      const netSalary = Math.max(0, staff.basicSalary - totalDeductions);
      return {
        staffId: staff.staffId,
        staffName: staff.fullName,
        section: staff.section,
        bankName: staff.bankName,
        accountNumber: staff.accountNumber,
        basicSalary: staff.basicSalary,
        lateCount,
        absentCount,
        lateDeduction,
        absenceDeduction,
        otherDeductions: 0,
        totalDeductions,
        netSalary,
        jobRole: staff.jobRole,
        category: skipAtt ? 'management' : 'staff',
      };
    });
  },

  getDeductionRates() {
    return { late: LATE_DED, absent: ABSENT_DED };
  },

  nextStaffId() {
    const nums = STAFF.map((s) => parseInt(s.staffId.split('/').pop() || '0', 10)).filter((n) => !isNaN(n));
    const n = Math.max(0, ...nums) + 1;
    return `SMA/STF/${String(n).padStart(4, '0')}`;
  },

  createStaff(input: {
    fullName: string;
    section: Section;
    jobRole: StaffJobRole;
    portalRole?: UserRole;
    qualifications?: StaffQualification[];
    basicSalary: number;
    bankName?: string;
    accountNumber?: string;
    phone?: string;
    email?: string;
    createdBy?: string;
  }) {
    const jobRole = input.jobRole;
    const portalRole = input.portalRole || portalRoleFromJob(jobRole);
    const staffId = demoStore.nextStaffId();
    const member: StaffMember = {
      id: `st${Date.now()}`,
      staffId,
      fullName: input.fullName.trim(),
      section: input.section,
      role: STAFF_JOB_LABELS[jobRole] || jobRole,
      jobRole,
      portalRole,
      qualifications: input.qualifications || [],
      basicSalary: Number(input.basicSalary) || 0,
      bankName: input.bankName,
      accountNumber: input.accountNumber,
      phone: input.phone,
      email: input.email,
      status: 'active',
      roleHistory: [
        { at: new Date().toISOString(), from: jobRole, to: jobRole, by: input.createdBy || 'system', note: 'Created' },
      ],
    };
    STAFF.push(member);
    return { staff: member };
  },

  updateStaff(staffId: string, patch: Partial<StaffMember>) {
    const i = STAFF.findIndex((s) => s.staffId === staffId);
    if (i < 0) return { error: 'Staff not found' };
    const prev = STAFF[i];
    STAFF[i] = { ...prev, ...patch, staffId: prev.staffId, id: prev.id };
    return { staff: STAFF[i] };
  },

  changeStaffRole(staffId: string, jobRole: StaffJobRole, by: string, note?: string, portalRole?: UserRole) {
    const i = STAFF.findIndex((s) => s.staffId === staffId);
    if (i < 0) return { error: 'Staff not found' };
    const prev = STAFF[i];
    const history = [
      ...(prev.roleHistory || []),
      { at: new Date().toISOString(), from: prev.jobRole, to: jobRole, by, note },
    ];
    STAFF[i] = {
      ...prev,
      jobRole,
      role: STAFF_JOB_LABELS[jobRole] || jobRole,
      portalRole: portalRole || portalRoleFromJob(jobRole),
      roleHistory: history,
    };
    return { staff: STAFF[i] };
  },

  getStudentAttendance(filter?: { className?: string; date?: string }) {
    let list = [...studentAttendance];
    if (filter?.className) list = list.filter((r) => r.className === filter.className);
    if (filter?.date) list = list.filter((r) => r.date === filter.date);
    return list;
  },

  getAnnouncements() {
    return [...announcements];
  },

  getTimetable(filter?: { className?: string; type?: string; section?: string }) {
    let list = [...timetable];
    if (filter?.className) list = list.filter((e) => (e as any).className === filter.className);
    if (filter?.type) list = list.filter((e) => (e as any).type === filter.type);
    if (filter?.section) list = list.filter((e) => (e as any).section === filter.section);
    return list;
  },

  getAllSchedules() {
    return [...schedules];
  },

  addTimetableEntry(data: Record<string, unknown>) {
    const entry = { ...data, id: String(data.id || `tt${Date.now()}`) } as TimetableEntry;
    timetable = [entry, ...timetable];
    return entry;
  },
};
