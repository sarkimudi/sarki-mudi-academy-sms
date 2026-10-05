/**
 * In-memory demo store — mirrors Firestore collections.
 * Replace with real Firestore queries when credentials are available.
 * Data resets on server restart (expected for demo).
 */

import type { StudentResult, ExpenseRecord, ResultStatus, StaffMember, StaffAttendanceRecord, StaffAttendanceStatus, PayrollEntry, Section, StudentAttendanceRecord, Announcement, ExamPaperRecord, AttendanceStatus, TimetableEntry, ClassRecord, SessionRecord, RequestSubmission, RequestType, RequestStatus, StaffJobRole, StaffQualification, UserRole } from '@/types';
import { STAFF_JOB_LABELS, portalRoleFromJob } from '@/types';
import { computeGrade, computeTotal } from '@/types';

// Seed results
let results: StudentResult[] = [
  {
    id: 'r1',
    studentId: 's1',
    studentName: 'Aisha Yusuf',
    admissionNumber: 'SMA/STU/0001',
    className: 'Primary 3',
    subject: 'Mathematics',
    session: '2025/2026',
    term: 'First Term',
    scores: { ca1: 8, ca2: 9, assignment: 7, test: 12, exam: 45 },
    total: 81,
    percentage: 81,
    grade: 'A',
    remark: 'Excellent',
    status: 'submitted',
    teacherId: 'SMA/STF/0001',
    teacherName: 'Demo Teacher',
    submittedAt: '2025-09-15T10:00:00Z',
    createdAt: '2025-09-14T08:00:00Z',
    updatedAt: '2025-09-15T10:00:00Z',
  },
  {
    id: 'r2',
    studentId: 's2',
    studentName: 'Ibrahim Musa',
    admissionNumber: 'SMA/STU/0002',
    className: 'Primary 1',
    subject: 'English',
    session: '2025/2026',
    term: 'First Term',
    scores: { ca1: 7, ca2: 6, assignment: 8, test: 10, exam: 38 },
    total: 69,
    percentage: 69,
    grade: 'B',
    remark: 'Very Good',
    status: 'draft',
    teacherId: 'SMA/STF/0001',
    teacherName: 'Demo Teacher',
    createdAt: '2025-09-16T09:00:00Z',
    updatedAt: '2025-09-16T09:00:00Z',
  },
  {
    id: 'r3',
    studentId: 's1',
    studentName: 'Aisha Yusuf',
    admissionNumber: 'SMA/STU/0001',
    className: 'Primary 3',
    subject: 'English',
    session: '2025/2026',
    term: 'First Term',
    scores: { ca1: 9, ca2: 8, assignment: 9, test: 14, exam: 52 },
    total: 92,
    percentage: 92,
    grade: 'A',
    remark: 'Excellent',
    status: 'approved',
    teacherId: 'SMA/STF/0001',
    teacherName: 'Demo Teacher',
    submittedAt: '2025-09-12T11:00:00Z',
    approvedAt: '2025-09-13T14:00:00Z',
    approvedBy: 'SMA',
    createdAt: '2025-09-11T08:00:00Z',
    updatedAt: '2025-09-13T14:00:00Z',
  },
];

let expenses: ExpenseRecord[] = [
  {
    id: 'e1',
    date: '2025-09-05',
    session: '2025/2026',
    term: 'First Term',
    description: 'Classroom chalk and markers',
    category: 'Teaching Materials',
    amount: 15000,
    paymentMethod: 'cash',
    vendor: 'Local Stationers',
    recordedBy: 'SMA',
    createdAt: '2025-09-05T10:00:00Z',
  },
  {
    id: 'e2',
    date: '2025-09-08',
    session: '2025/2026',
    term: 'First Term',
    description: 'Generator fuel',
    category: 'Utilities',
    amount: 45000,
    paymentMethod: 'cash',
    recordedBy: 'SMA',
    createdAt: '2025-09-08T12:00:00Z',
  },
];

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

  saveResult(data: Omit<StudentResult, 'id' | 'total' | 'percentage' | 'grade' | 'remark' | 'createdAt' | 'updatedAt'> & { id?: string }) {
    const total = computeTotal(data.scores);
    const maxPossible = 100;
    const percentage = Math.round((total / maxPossible) * 100);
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
};

const STAFF: StaffMember[] = [
  { id: 'st1', staffId: 'SMA/STF/0001', fullName: 'Demo Teacher', section: 'conventional', role: 'Teacher', jobRole: 'teacher', portalRole: 'teacher', qualifications: ['NCE', 'BEd'], basicSalary: 27000, bankName: 'First Bank', accountNumber: '3012345678', status: 'active', phone: '08000000001' },
  { id: 'st2', staffId: 'SMA/STF/0002', fullName: 'Fatima Abdullahi', section: 'conventional', role: 'Class Teacher', jobRole: 'class_teacher', portalRole: 'teacher', qualifications: ['NCE'], basicSalary: 30000, bankName: 'Fidelity Bank', accountNumber: '6900099570', status: 'active' },
  { id: 'st3', staffId: 'SMA/STF/0003', fullName: 'Musa Ibrahim', section: 'conventional', role: 'Teacher', jobRole: 'teacher', portalRole: 'teacher', qualifications: ['BSc'], basicSalary: 27000, bankName: 'Access Bank', accountNumber: '0123456789', status: 'active' },
  { id: 'st4', staffId: 'SMA/STF/0004', fullName: 'Amina Suleiman', section: 'islamiyya', role: 'Islamiyya Teacher', jobRole: 'islamiyya_teacher', portalRole: 'teacher', qualifications: ['Quranic', 'Diploma'], basicSalary: 22000, bankName: 'Zenith Bank', accountNumber: '1011223344', status: 'active' },
  { id: 'st5', staffId: 'SMA/STF/0005', fullName: 'Usman Bello', section: 'islamiyya', role: 'Islamiyya Teacher', jobRole: 'islamiyya_teacher', portalRole: 'teacher', qualifications: ['Quranic'], basicSalary: 47000, bankName: 'GTBank', accountNumber: '0129988776', status: 'active' },
  { id: 'st6', staffId: 'SMA/STF/0006', fullName: 'Hadiza Mohammed', section: 'conventional', role: 'Teacher', jobRole: 'teacher', portalRole: 'teacher', qualifications: ['NCE'], basicSalary: 27000, bankName: 'SMA', accountNumber: '2098765432', status: 'active' },
  { id: 'st7', staffId: 'SMA/STF/0007', fullName: 'Ibrahim Sani', section: 'conventional', role: 'Senior Teacher', jobRole: 'senior_teacher', portalRole: 'teacher', qualifications: ['BSc', 'MEd'], basicSalary: 47000, bankName: 'First Bank', accountNumber: '3099887766', status: 'active' },
  { id: 'st8', staffId: 'SMA/STF/0008', fullName: 'Zainab Yusuf', section: 'conventional', role: 'Teacher', jobRole: 'teacher', portalRole: 'teacher', qualifications: ['NCE'], basicSalary: 27000, bankName: 'Access Bank', accountNumber: '0121122334', status: 'active' },
  { id: 'st9', staffId: 'SMA/STF/0009', fullName: 'Abubakar Lawal', section: 'islamiyya', role: 'Islamiyya Teacher', jobRole: 'islamiyya_teacher', portalRole: 'teacher', qualifications: ['Quranic'], basicSalary: 20000, bankName: 'Fidelity Bank', accountNumber: '0501122334', status: 'active' },
  { id: 'st10', staffId: 'SMA/STF/0010', fullName: 'Maryam Bello', section: 'conventional', role: 'Nanny', jobRole: 'nanny', portalRole: 'teacher', qualifications: ['SSCE'], basicSalary: 15000, bankName: 'Zenith Bank', accountNumber: '1015566778', status: 'active' },
  { id: 'st17', staffId: 'SMA/STF/0017', fullName: 'Security Guard A', section: 'conventional', role: 'Security', jobRole: 'security', portalRole: 'teacher', qualifications: ['SSCE'], basicSalary: 15000, bankName: 'First Bank', accountNumber: '3088990011', status: 'active' },
  { id: 'st18', staffId: 'SMA/STF/0018', fullName: 'Security Guard B', section: 'conventional', role: 'Security', jobRole: 'security', portalRole: 'teacher', qualifications: ['SSCE'], basicSalary: 15000, bankName: 'Access Bank', accountNumber: '0199001122', status: 'active' },
  { id: 'st19', staffId: 'SMA/STF/0019', fullName: 'Cleaner A', section: 'conventional', role: 'Cleaner', jobRole: 'cleaner', portalRole: 'teacher', qualifications: ['SSCE'], basicSalary: 15000, bankName: 'Zenith Bank', accountNumber: '1010011223', status: 'active' },
  { id: 'st21', staffId: 'SMA/STF/0021', fullName: 'Office Assistant', section: 'conventional', role: 'Office Assistant', jobRole: 'office_assistant', portalRole: 'staff_admin', qualifications: ['SSCE', 'Diploma'], basicSalary: 15000, bankName: 'Fidelity Bank', accountNumber: '0502233445', status: 'active' },
  { id: 'st22', staffId: 'SMA/HM/C', fullName: 'Headmaster — Conventional', section: 'conventional', role: 'Headmaster (HM)', jobRole: 'headmaster', portalRole: 'school_admin', qualifications: ['BEd', 'MEd'], basicSalary: 80000, bankName: 'Fidelity Bank', accountNumber: '0501001001', status: 'active', phone: '08010000001' },
  { id: 'st23', staffId: 'SMA/HM/I', fullName: 'Headmaster — Islamiyya', section: 'islamiyya', role: 'Headmaster (HM)', jobRole: 'headmaster', portalRole: 'school_admin', qualifications: ['Quranic', 'BEd'], basicSalary: 75000, bankName: 'First Bank', accountNumber: '3010010010', status: 'active', phone: '08010000002' },
  { id: 'st24', staffId: 'SMA/ADM/001', fullName: 'School Admin Officer', section: 'conventional', role: 'Admin', jobRole: 'admin', portalRole: 'staff_admin', qualifications: ['HND', 'Diploma'], basicSalary: 45000, bankName: 'Access Bank', accountNumber: '0122003004', status: 'active', phone: '08010000003' },
  { id: 'st25', staffId: 'SMA/ACC/001', fullName: 'School Accountant', section: 'conventional', role: 'Accountant', jobRole: 'accountant', portalRole: 'staff_admin', qualifications: ['HND', 'BSc'], basicSalary: 55000, bankName: 'GTBank', accountNumber: '0166007008', status: 'active', phone: '08010000004' },
];

const WORKING_DAYS: Record<Section, number[]> = {
  conventional: [1, 2, 3, 4, 5],
  islamiyya: [0, 1, 2, 3, 4, 5, 6],
};

const LATE_DED = 500;
const ABSENT_DED = 1000;
const NO_ATTENDANCE_JOBS = new Set(['headmaster', 'admin', 'accountant', 'security']);

let staffAttendance: StaffAttendanceRecord[] = [
  { id: 'sa1', staffId: 'SMA/STF/0001', staffName: 'Demo Teacher', section: 'conventional', date: '2025-09-15', status: 'present', markedBy: 'SMA', createdAt: '2025-09-15T08:00:00Z' },
  { id: 'sa2', staffId: 'SMA/STF/0001', staffName: 'Demo Teacher', section: 'conventional', date: '2025-09-16', status: 'late', markedBy: 'SMA', createdAt: '2025-09-16T08:30:00Z' },
  { id: 'sa3', staffId: 'SMA/STF/0002', staffName: 'Fatima Abdullahi', section: 'conventional', date: '2025-09-15', status: 'present', markedBy: 'SMA', createdAt: '2025-09-15T08:00:00Z' },
  { id: 'sa4', staffId: 'SMA/STF/0002', staffName: 'Fatima Abdullahi', section: 'conventional', date: '2025-09-16', status: 'absent', markedBy: 'SMA', createdAt: '2025-09-16T08:00:00Z' },
];

function isWorkingDay(section: Section, dateStr: string): boolean {
  const d = new Date(dateStr + 'T12:00:00');
  return WORKING_DAYS[section].includes(d.getDay());
}

Object.assign(demoStore, {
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
    staffId: string; staffName: string; section: Section; date: string;
    status: StaffAttendanceStatus; markedBy: string; notes?: string; override?: boolean;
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
  getWorkingDaysConfig() { return WORKING_DAYS; },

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
    fullName: string; section: Section; jobRole: StaffJobRole; portalRole?: UserRole;
    qualifications?: StaffQualification[]; basicSalary: number; bankName?: string;
    accountNumber?: string; phone?: string; email?: string; createdBy?: string;
  }) {
    const jobRole = input.jobRole;
    const portalRole = input.portalRole || portalRoleFromJob(jobRole);
    const staffId = (demoStore as any).nextStaffId();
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
      roleHistory: [{ at: new Date().toISOString(), from: jobRole, to: jobRole, by: input.createdBy || 'system', note: 'Created' }],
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
    const history = [...(prev.roleHistory || []), { at: new Date().toISOString(), from: prev.jobRole, to: jobRole, by, note }];
    STAFF[i] = {
      ...prev,
      jobRole,
      role: STAFF_JOB_LABELS[jobRole] || jobRole,
      portalRole: portalRole || portalRoleFromJob(jobRole),
      roleHistory: history,
    };
    return { staff: STAFF[i] };
  },
});

let studentAttendance: StudentAttendanceRecord[] = [];
let announcements: Announcement[] = [];

Object.assign(demoStore, {
  getStudentAttendance(filter?: { className?: string; date?: string }) {
    let list = [...studentAttendance];
    if (filter?.className) list = list.filter((r) => r.className === filter.className);
    if (filter?.date) list = list.filter((r) => r.date === filter.date);
    return list;
  },
  getAnnouncements() {
    return [...announcements];
  },
});
