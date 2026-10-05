/**
 * Authorization matrix
 *
 * - Academic: available by default to every operational account
 * - Finance: Super Admin + Proprietor only (others need access_finance grant)
 * - HM / Admin / Staff: section-locked unless access_both_sections
 */

import type { UserRole, Permission, Section } from '@/types';

export type ElevatedPower =
  | 'reset_passwords'
  | 'manage_permissions'
  | 'publish_results'
  | 'approve_results'
  | 'manage_fees'
  | 'record_payments'
  | 'manage_payroll'
  | 'manage_staff_roles'
  | 'manage_users'
  | 'manage_settings'
  | 'view_audit'
  | 'access_finance'
  | 'access_academic'
  | 'access_admissions'
  | 'access_reports'
  | 'access_both_sections'
  | 'edit_class_student_names';

export const ELEVATED_POWER_LABELS: Record<ElevatedPower, string> = {
  reset_passwords: 'Reset user passwords',
  manage_permissions: 'Grant / revoke elevated powers',
  publish_results: 'Publish results',
  approve_results: 'Approve / verify results',
  manage_fees: 'Edit fee structures',
  record_payments: 'Record fee payments',
  manage_payroll: 'Generate / approve payroll',
  manage_staff_roles: 'Promote / demote staff job roles',
  manage_users: 'Create / deactivate users',
  manage_settings: 'Change school settings',
  view_audit: 'View audit logs',
  access_finance: 'Access Finance module (fees, payments, payroll, expenses)',
  access_academic: 'Access Academic module (results, report cards, exams)',
  access_admissions: 'Access Admissions module',
  access_reports: 'Access Reports',
  access_both_sections: 'View both Conventional and Islamiyya (not only own section)',
  edit_class_student_names: 'Class teachers may edit full profiles of students in their class',
};

const DEFAULT_POWERS: Record<UserRole, ElevatedPower[]> = {
  super_admin: [
    'reset_passwords',
    'manage_permissions',
    'publish_results',
    'approve_results',
    'manage_fees',
    'record_payments',
    'manage_payroll',
    'manage_staff_roles',
    'manage_users',
    'manage_settings',
    'view_audit',
    'access_finance',
    'access_academic',
    'access_admissions',
    'access_reports',
    'access_both_sections',
    'edit_class_student_names',
  ],
  proprietor: ['access_finance', 'access_academic', 'access_reports', 'access_both_sections'],
  school_admin: ['access_academic', 'access_admissions'],
  staff_admin: ['access_academic', 'access_admissions'],
  teacher: ['access_academic'],
  parent: [],
  student: [],
};

export function getDefaultPowers(role: UserRole): ElevatedPower[] {
  return [...(DEFAULT_POWERS[role] || [])];
}

export function hasPower(
  role: UserRole,
  granted: ElevatedPower[] | undefined,
  power: ElevatedPower
): boolean {
  if (role === 'super_admin') return true;
  if (role === 'proprietor' && (power === 'manage_permissions' || power === 'manage_users')) {
    return false;
  }
  const set = new Set([...(DEFAULT_POWERS[role] || []), ...(granted || [])]);
  return set.has(power);
}

export function canManagePermissions(role: UserRole): boolean {
  return role === 'super_admin';
}

export function canResetPasswords(role: UserRole, granted?: ElevatedPower[]): boolean {
  return hasPower(role, granted, 'reset_passwords');
}

/** Class teachers: edit full profiles of students in their own class only (when granted). */
export function canEditClassStudentNames(role: UserRole, granted?: ElevatedPower[]): boolean {
  if (role === 'super_admin' || role === 'school_admin' || role === 'staff_admin') return true;
  return hasPower(role, granted, 'edit_class_student_names');
}

/** Finance: Super Admin + Proprietor only, unless Super Admin granted access_finance */
export function canAccessFinance(role: UserRole, granted?: ElevatedPower[]): boolean {
  if (role === 'super_admin' || role === 'proprietor') return true;
  return hasPower(role, granted, 'access_finance');
}

/** Academic: every operational account by default */
export function canAccessAcademic(role: UserRole, granted?: ElevatedPower[]): boolean {
  if (role === 'parent' || role === 'student') return false;
  if (
    role === 'super_admin' ||
    role === 'proprietor' ||
    role === 'school_admin' ||
    role === 'staff_admin' ||
    role === 'teacher'
  ) {
    return true;
  }
  return hasPower(role, granted, 'access_academic');
}

export function canAccessAdmissions(role: UserRole, granted?: ElevatedPower[]): boolean {
  if (role === 'super_admin') return true;
  return hasPower(role, granted, 'access_admissions');
}

export function canAccessReports(role: UserRole, granted?: ElevatedPower[]): boolean {
  if (role === 'super_admin' || role === 'proprietor') return true;
  return hasPower(role, granted, 'access_reports');
}

export function lockedSectionFor(
  role: UserRole,
  section: Section | null | undefined,
  granted?: ElevatedPower[]
): Section | null {
  if (role === 'super_admin' || role === 'proprietor') return null;
  if (hasPower(role, granted, 'access_both_sections')) return null;
  if (role === 'parent' || role === 'student') return null;
  if (section === 'islamiyya' || section === 'conventional') return section;
  return null;
}

export function canAccessModule(role: UserRole, module: string, granted?: ElevatedPower[]): boolean {
  if (role === 'super_admin') return true;
  const map: Record<string, UserRole[]> = {
    dashboard: ['super_admin', 'proprietor', 'school_admin', 'staff_admin', 'teacher', 'parent', 'student'],
    students: ['super_admin', 'proprietor', 'school_admin', 'staff_admin'],
    admissions: ['super_admin', 'school_admin', 'staff_admin'],
    teachers: ['super_admin', 'proprietor', 'school_admin'],
    classes: ['super_admin', 'school_admin', 'staff_admin', 'teacher', 'proprietor'],
    subjects: ['super_admin', 'school_admin', 'staff_admin'],
    attendance: ['super_admin', 'school_admin', 'teacher', 'proprietor'],
    staff_attendance: ['super_admin', 'school_admin', 'staff_admin', 'proprietor'],
    duty: ['super_admin', 'proprietor', 'school_admin', 'staff_admin', 'teacher'],
    announcements: ['super_admin', 'school_admin', 'staff_admin', 'teacher', 'parent', 'student', 'proprietor'],
    users: ['super_admin'],
  };
  if (module === 'finance') return canAccessFinance(role, granted);
  if (module === 'academic') return canAccessAcademic(role, granted);
  if (module === 'admissions') return canAccessAdmissions(role, granted) || (map.admissions || []).includes(role);
  if (module === 'reports') return canAccessReports(role, granted);
  return (map[module] || []).includes(role);
}

export function isProprietorViewOnly(role: UserRole): boolean {
  return role === 'proprietor';
}

export function defaultPermissionForRole(role: UserRole): Permission {
  if (role === 'super_admin') {
    return {
      students: { view: true, add: true, edit: true, archive: true, print: true },
      admissions: { view: true, add: true, edit: true, print: true },
      teachers: { view: true, add: true, edit: true, assign: true },
      classes: { manage: true, assignStudents: true, assignSubjects: true },
      results: { enter: true, edit: true, submit: true, approve: true, publish: true, hide: true },
      reportCards: { view: true, generate: true, print: true, configure: true, publish: true },
      fees: { view: true, recordPayment: true, editPayment: true, printReceipt: true, financialReports: true },
      expenses: { add: true, edit: true, delete: true, view: true, viewReports: true, print: true },
      timetable: { create: true, edit: true, publish: true, print: true },
      examinations: { createQuestions: true, review: true, approve: true, print: true },
      announcements: { create: true, publish: true, delete: true },
      settings: { academic: true, school: true, userPermissions: true },
      staffAttendance: { view: true, mark: true, print: true },
      payroll: { view: true, generate: true, approve: true, print: true },
    };
  }
  if (role === 'proprietor') {
    return {
      students: { view: true, print: true },
      teachers: { view: true },
      reportCards: { view: true, print: true },
      fees: { view: true, financialReports: true },
      expenses: { view: true, viewReports: true },
      payroll: { view: true },
      staffAttendance: { view: true, print: true },
      results: {},
      timetable: { print: true },
    };
  }
  if (role === 'school_admin' || role === 'staff_admin') {
    return {
      students: { view: true, add: true, edit: true, print: true },
      admissions: { view: true, add: true, edit: true },
      teachers: { view: true },
      classes: { manage: true, assignStudents: true },
      results: { enter: true, edit: true, submit: true },
      reportCards: { view: true, generate: true, print: true },
      timetable: { create: true, edit: true, print: true },
      examinations: { createQuestions: true, review: true, print: true },
      announcements: { create: true, publish: true },
      staffAttendance: { view: true, mark: true, print: true },
      settings: { academic: true },
    };
  }
  if (role === 'teacher') {
    return {
      results: { enter: true, edit: true, submit: true },
      reportCards: { view: true, print: true },
      timetable: { print: true },
      examinations: { createQuestions: true },
      staffAttendance: { view: true },
    };
  }
  return {};
}
