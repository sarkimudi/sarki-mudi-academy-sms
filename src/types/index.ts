export type UserRole = 'super_admin' | 'proprietor' | 'school_admin' | 'staff_admin' | 'examiner' | 'teacher' | 'parent' | 'student';
export type UserStatus = 'active' | 'inactive' | 'suspended' | 'pending';
export type Section = 'conventional' | 'islamiyya';
export type StudentCategory = 'returning' | 'fresh_intake';
export type Gender = 'male' | 'female';
export type PaymentMethod = 'cash' | 'bank_transfer' | 'pos' | 'other';
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'leave' | 'excused';
export type ResultStatus = 'draft' | 'submitted' | 'rejected' | 'approved' | 'published' | 'hidden';

export interface Permission {
  students?: { view?: boolean; add?: boolean; edit?: boolean; archive?: boolean; print?: boolean };
  admissions?: { view?: boolean; add?: boolean; edit?: boolean; print?: boolean };
  teachers?: { view?: boolean; add?: boolean; edit?: boolean; assign?: boolean };
  classes?: { manage?: boolean; assignStudents?: boolean; assignSubjects?: boolean };
  results?: { enter?: boolean; edit?: boolean; submit?: boolean; approve?: boolean; publish?: boolean; hide?: boolean };
  reportCards?: { view?: boolean; generate?: boolean; print?: boolean; configure?: boolean; publish?: boolean };
  fees?: { view?: boolean; recordPayment?: boolean; editPayment?: boolean; printReceipt?: boolean; financialReports?: boolean };
  expenses?: { add?: boolean; edit?: boolean; delete?: boolean; view?: boolean; viewReports?: boolean; print?: boolean };
  timetable?: { create?: boolean; edit?: boolean; publish?: boolean; print?: boolean };
  examinations?: { createQuestions?: boolean; review?: boolean; approve?: boolean; print?: boolean };
  announcements?: { create?: boolean; publish?: boolean; delete?: boolean };
  settings?: { academic?: boolean; school?: boolean; userPermissions?: boolean };
  proprietor?: Record<string, boolean>;
  staffAttendance?: { view?: boolean; mark?: boolean; print?: boolean };
  payroll?: { view?: boolean; generate?: boolean; approve?: boolean; print?: boolean };
}

export interface User {
  id: string; passwordHash: string; salt: string; role: UserRole; status: UserStatus;
  fullName: string; email?: string; phone?: string; photoUrl?: string; permissions?: Permission;
  studentId?: string; parentId?: string; teacherId?: string; staffId?: string; section?: Section;
  mustChangePassword?: boolean;
  grantedPowers?: string[];
  createdAt: string; updatedAt: string; createdBy?: string; lastLoginAt?: string;
  passwordChangedAt?: string;
}

export interface SchoolSettings {
  name: string; shortName: string; address: string; phone: string; email: string;
  website?: string; motto: string; tagline: string; logoUrl?: string;
  currentSessionId?: string; currentTermId?: string;
  gradingScale?: { min: number; max: number; grade: string; remark: string }[];
  positionEnabled?: boolean; resultFeeRestriction?: boolean; resultFeeRestrictionAmount?: number;
  idPrefix?: { student: string; staff: string; parent: string; management?: string };
  workingDays?: { conventional: number[]; islamiyya: number[] };
  lateDeductionDefault?: number; absenceDeductionDefault?: number;
  islamiyyaFlatFee?: number;
  updatedAt: string; updatedBy?: string;
}

export interface SessionPayload {
  userId: string;
  role: UserRole;
  fullName: string;
  section?: Section;
  sections?: Section[];
  mustChangePassword?: boolean;
  grantedPowers?: string[];
  exp: number;
  iat: number;
}

export interface FeeComponent { name: string; amount: number; }
export interface FeeStructure {
  id: string; sessionId: string; termId?: string; section: Section; classRange: string;
  category: StudentCategory; components: FeeComponent[]; totalAmount: number;
  effectiveDate: string; isActive: boolean; createdAt: string; updatedAt: string; updatedBy?: string;
}

export const ISLAMIYYA_FLAT_FEE = 5000;

export const DEFAULT_FEE_STRUCTURES: Omit<FeeStructure, 'id' | 'sessionId' | 'createdAt' | 'updatedAt'>[] = [
  { termId: undefined, section: 'conventional', classRange: 'Nursery 1-3', category: 'returning',
    components: [{ name: 'School Fees', amount: 15000 }, { name: 'Textbooks & Exercise Books', amount: 5000 }],
    totalAmount: 15000, effectiveDate: new Date().toISOString().split('T')[0], isActive: true },
  { termId: undefined, section: 'conventional', classRange: 'Primary 1-3', category: 'returning',
    components: [{ name: 'School Fees', amount: 17000 }, { name: 'Textbooks & Exercise Books', amount: 5000 }],
    totalAmount: 17000, effectiveDate: new Date().toISOString().split('T')[0], isActive: true },
  { termId: undefined, section: 'conventional', classRange: 'Primary 4-5', category: 'returning',
    components: [{ name: 'School Fees', amount: 17000 }, { name: 'Textbooks & Exercise Books', amount: 5000 }],
    totalAmount: 17000, effectiveDate: new Date().toISOString().split('T')[0], isActive: true },
  { termId: undefined, section: 'conventional', classRange: 'Nursery 1-3', category: 'fresh_intake',
    components: [{ name: 'School Fees', amount: 15000 }, { name: 'Textbooks & Exercise Books', amount: 5000 }, { name: 'Form Fee', amount: 1500 }],
    totalAmount: 15000, effectiveDate: new Date().toISOString().split('T')[0], isActive: true },
  { termId: undefined, section: 'conventional', classRange: 'Primary 1-3', category: 'fresh_intake',
    components: [{ name: 'School Fees', amount: 17000 }, { name: 'Textbooks & Exercise Books', amount: 5000 }, { name: 'Form Fee', amount: 1500 }],
    totalAmount: 17000, effectiveDate: new Date().toISOString().split('T')[0], isActive: true },
  { termId: undefined, section: 'conventional', classRange: 'Primary 4-5', category: 'fresh_intake',
    components: [{ name: 'School Fees', amount: 17000 }, { name: 'Textbooks & Exercise Books', amount: 5000 }, { name: 'Form Fee', amount: 1500 }],
    totalAmount: 17000, effectiveDate: new Date().toISOString().split('T')[0], isActive: true },
  { termId: undefined, section: 'islamiyya', classRange: 'All Islamiyya classes', category: 'returning',
    components: [{ name: 'Islamiyya Fees', amount: ISLAMIYYA_FLAT_FEE }],
    totalAmount: ISLAMIYYA_FLAT_FEE, effectiveDate: new Date().toISOString().split('T')[0], isActive: true },
  { termId: undefined, section: 'islamiyya', classRange: 'All Islamiyya classes', category: 'fresh_intake',
    components: [{ name: 'Islamiyya Fees', amount: ISLAMIYYA_FLAT_FEE }],
    totalAmount: ISLAMIYYA_FLAT_FEE, effectiveDate: new Date().toISOString().split('T')[0], isActive: true },
];

export function totalWithIslamiyya(conventionalTotal: number, islamiyyaFee = ISLAMIYYA_FLAT_FEE): number {
  return conventionalTotal + islamiyyaFee;
}

export const DEFAULT_SCHOOL_SETTINGS: SchoolSettings = {
  name: 'SARKI MUDI ACADEMY', shortName: 'SMA',
  address: 'Old UK Hostel, Kamba, Dandi Local Government, Kebbi State, Nigeria',
  phone: '08082436915', email: 'sarkimudiacademykamba@gmail.com',
  motto: 'Education For a Brighter Tomorrow', tagline: 'Education For a Brighter Tomorrow',
  idPrefix: { student: 'SMA/STU/', staff: 'SMA/STF/', parent: 'SMA/PRT/', management: 'SMA/MGT/' },
  workingDays: { conventional: [1, 2, 3, 4, 5], islamiyya: [6, 0, 1, 2, 3] },
  lateDeductionDefault: 500, absenceDeductionDefault: 1000, positionEnabled: true, resultFeeRestriction: false,
  islamiyyaFlatFee: ISLAMIYYA_FLAT_FEE,
  gradingScale: [
    { min: 70, max: 100, grade: 'A', remark: 'Excellent' },
    { min: 60, max: 69, grade: 'B', remark: 'Very Good' },
    { min: 50, max: 59, grade: 'C', remark: 'Good' },
    { min: 40, max: 49, grade: 'D', remark: 'Pass' },
    { min: 0, max: 39, grade: 'F', remark: 'Fail' },
  ],
  updatedAt: new Date().toISOString(),
};

export interface AssessmentScores {
  ca1?: number;
  ca2?: number;
  assignment?: number;
  test?: number;
  exam?: number;
}

export interface StudentResult {
  id: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  className: string;
  subject: string;
  session: string;
  term: string;
  scores: AssessmentScores;
  total: number;
  percentage: number;
  grade: string;
  remark: string;
  status: ResultStatus;
  teacherId: string;
  teacherName: string;
  rejectionReason?: string;
  submittedAt?: string;
  approvedAt?: string;
  approvedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseRecord {
  id: string;
  date: string;
  session: string;
  term: string;
  description: string;
  category: string;
  amount: number;
  paymentMethod: PaymentMethod;
  vendor?: string;
  reference?: string;
  notes?: string;
  recordedBy: string;
  createdAt: string;
}

export function computeGrade(percentage: number, scale = DEFAULT_SCHOOL_SETTINGS.gradingScale!): { grade: string; remark: string } {
  for (const g of scale) {
    if (percentage >= g.min && percentage <= g.max) return { grade: g.grade, remark: g.remark };
  }
  return { grade: 'F', remark: 'Fail' };
}

export function computeTotal(scores: AssessmentScores): number {
  return (scores.ca1 || 0) + (scores.ca2 || 0) + (scores.assignment || 0) + (scores.test || 0) + (scores.exam || 0);
}

export type StaffAttendanceStatus = 'present' | 'absent' | 'late' | 'leave' | 'excused';
export type StaffCategory = 'management' | 'teaching' | 'support';

export type StaffJobRole =
  | 'headmaster'
  | 'admin'
  | 'accountant'
  | 'examiner'
  | 'mosque_care'
  | 'teacher'
  | 'class_teacher'
  | 'senior_teacher'
  | 'islamiyya_teacher'
  | 'nanny'
  | 'security'
  | 'cleaner'
  | 'office_assistant'
  | 'support_staff'
  | 'driver'
  | 'cook'
  | 'other';

export type StaffQualification =
  | 'SSCE' | 'NCE' | 'Diploma' | 'HND' | 'BSc' | 'BA' | 'BEd' | 'MSc' | 'MA' | 'MEd' | 'PhD' | 'Quranic' | 'Other';

export const STAFF_JOB_LABELS: Record<StaffJobRole, string> = {
  headmaster: 'Head Master',
  admin: 'Admin',
  accountant: 'Accountant',
  examiner: 'Examiner',
  mosque_care: 'Mosque Care',
  teacher: 'Teacher',
  class_teacher: 'Class Teacher',
  senior_teacher: 'Senior Teacher',
  islamiyya_teacher: 'Islamiyya Teacher',
  nanny: 'Nanny',
  security: 'Security',
  cleaner: 'Cleaner',
  office_assistant: 'Office Assistant',
  support_staff: 'Support Staff',
  driver: 'Driver',
  cook: 'Cook',
  other: 'Other',
};

export const MANAGEMENT_JOB_ROLES: StaffJobRole[] = [
  'headmaster',
  'admin',
  'accountant',
  'examiner',
  'mosque_care',
  'security',
  'nanny',
];

export const PAYROLL_ONLY_JOBS: StaffJobRole[] = [
  'mosque_care',
  'security',
  'nanny',
];

export function isPayrollOnlyJob(job: StaffJobRole | string): boolean {
  return PAYROLL_ONLY_JOBS.includes(job as StaffJobRole);
}

export function isManagementJob(job: StaffJobRole): boolean {
  return MANAGEMENT_JOB_ROLES.includes(job);
}

export function staffTakesAttendance(job: StaffJobRole): boolean {
  return !isManagementJob(job) && !isPayrollOnlyJob(job);
}

export function staffCategoryFromJob(job: StaffJobRole): StaffCategory {
  if (job === 'nanny') return 'support';
  if (isManagementJob(job)) return 'management';
  if (['teacher', 'class_teacher', 'senior_teacher', 'islamiyya_teacher'].includes(job)) return 'teaching';
  return 'support';
}

export const STAFF_QUALIFICATIONS: StaffQualification[] = [
  'SSCE', 'NCE', 'Diploma', 'HND', 'BSc', 'BA', 'BEd', 'MSc', 'MA', 'MEd', 'PhD', 'Quranic', 'Other',
];

export function portalRoleFromJob(job: StaffJobRole | string): UserRole | null {
  if (isPayrollOnlyJob(job)) return null;
  if (job === 'examiner') return 'examiner';
  if (job === 'headmaster' || job === 'admin' || job === 'accountant') return 'staff_admin';
  if (['teacher', 'class_teacher', 'senior_teacher', 'islamiyya_teacher'].includes(job as string)) return 'teacher';
  return 'staff_admin';
}

export interface StaffMember {
  id: string;
  staffId: string;
  fullName: string;
  section: Section;
  role: string;
  jobRole: StaffJobRole;
  portalRole: UserRole;
  qualifications: StaffQualification[];
  basicSalary: number;
  bankName?: string;
  accountNumber?: string;
  status: 'active' | 'inactive';
  phone?: string;
  email?: string;
  roleHistory?: { at: string; from: StaffJobRole; to: StaffJobRole; by: string; note?: string }[];
}

export interface StaffAttendanceRecord {
  id: string;
  staffId: string;
  staffName: string;
  section: Section;
  date: string;
  status: StaffAttendanceStatus;
  markedBy: string;
  notes?: string;
  createdAt: string;
}

export interface PayrollEntry {
  staffId: string;
  staffName: string;
  section: Section;
  bankName?: string;
  accountNumber?: string;
  basicSalary: number;
  lateCount: number;
  absentCount: number;
  lateDeduction: number;
  absenceDeduction: number;
  otherDeductions: number;
  totalDeductions: number;
  netSalary: number;
  jobRole?: StaffJobRole;
  jobLabel?: string;
  category?: StaffCategory | string;
}

export interface PayrollPeriod {
  id: string;
  month: string;
  label: string;
  status: 'draft' | 'approved' | 'locked';
  entries: PayrollEntry[];
  createdAt: string;
  approvedBy?: string;
}

export interface StudentAttendanceRecord {
  id: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  className: string;
  date: string;
  status: AttendanceStatus;
  markedBy: string;
  createdAt: string;
}

export interface Announcement {
  id: string;
  title: string;
  message: string;
  target: 'all' | 'teachers' | 'parents' | 'students' | 'class';
  targetClass?: string;
  publishedBy: string;
  publishedByName: string;
  createdAt: string;
  attachmentUrl?: string;
}

export interface ExamPaperRecord {
  id: string;
  subject: string;
  className: string;
  session: string;
  term: string;
  status: 'draft' | 'submitted' | 'approved' | 'returned';
  teacherId: string;
  teacherName: string;
  questionCount: number;
  totalMarks: number;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
  submittedAt?: string;
  approvedAt?: string;
  approvedBy?: string;
}

export interface TimetableEntry {
  section?: Section;
  id: string;
  day: string;
  startTime: string;
  endTime: string;
  className: string;
  subject: string;
  teacherName: string;
  venue?: string;
  type: 'regular' | 'ca' | 'exam';
  session: string;
  term: string;
}

export interface ClassRecord {
  id: string;
  name: string;
  section: Section;
  level: string;
  classTeacher?: string;
  studentCount: number;
  status: 'active' | 'inactive';
}

export interface SessionRecord {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  status: 'active' | 'closed' | 'upcoming';
  isCurrent: boolean;
  terms: { name: string; order: number; startDate: string; endDate: string; isCurrent: boolean }[];
}

export type RequestType = 'suggestion' | 'request' | 'complaint' | 'other';
export type RequestStatus = 'new' | 'under_review' | 'responded' | 'resolved' | 'closed';

export interface RequestSubmission {
  id: string;
  type: RequestType;
  title: string;
  message: string;
  isAnonymous: boolean;
  senderId?: string;
  senderName?: string;
  senderContact?: string;
  status: RequestStatus;
  response?: string;
  respondedBy?: string;
  respondedAt?: string;
  createdAt: string;
}

export interface SectionSchedule {
  section: Section;
  label: string;
  workingDays: number[];
  dayStart: string;
  dayEnd: string;
  assemblyTime?: string;
  preClassActivity?: { name: string; start: string; end: string };
  classStart: string;
  classEnd: string;
  weekendOverride?: {
    workingDays: number[];
    dayStart: string;
    dayEnd: string;
    classStart: string;
    classEnd: string;
  };
  notes?: string;
  lastAdjustedAt?: string;
  lastAdjustedBy?: string;
}

export type EnrollmentMode = 'conventional_only' | 'islamiyya_only' | 'both';

export interface StudentEnrollment {
  admissionNumber: string;
  fullName: string;
  mode: EnrollmentMode;
  sections: Section[];
  conventionalClass?: string;
  islamiyyaClass?: string;
  parentId?: string;
}

export type DutyKind = 'staff' | 'student';
export type DutyStatus = 'scheduled' | 'confirmed' | 'completed' | 'absent' | 'replaced' | 'cancelled';

export interface DutyAssignment {
  id: string;
  date: string;
  section: Section;
  kind: DutyKind;
  participantId: string;
  participantName: string;
  roleLabel?: string;
  status: DutyStatus;
  notes?: string;
  replacedById?: string;
  replacedByName?: string;
  createdBy: string;
  createdAt: string;
  updatedAt?: string;
}

export interface DutySettings {
  staffPerDay: number;
  studentsPerDay: number;
  staffRoles: string[];
  studentRoles: string[];
  notifyHourLagos: number;
  excludedStaffIds: string[];
  excludedStudentIds: string[];
}

/** Conventional: 1 duty teacher + topic + 1 prefect per day. Islamiyya: 1 teacher per week (Sat–Wed). */
export const DEFAULT_DUTY_SETTINGS: DutySettings = {
  staffPerDay: 1,
  studentsPerDay: 1,
  staffRoles: ['Duty teacher'],
  studentRoles: ['Prefect'],
  notifyHourLagos: 18,
  excludedStaffIds: [],
  excludedStudentIds: [],
};

/** Suggested Conventional assembly / duty topics by weekday (Mon=1 … Fri=5). */
export const CONVENTIONAL_DUTY_TOPICS: Record<number, string[]> = {
  1: ['Tauheed', 'Jolly Phonics'],
  2: ["Qur'anic Recitation", 'Spelling Bee'],
  3: ['Sports', 'Sports'],
  4: ['Islamic Quiz', 'Quiz'],
  5: ['Current Affairs', 'Debate'],
};
