/**
 * Firestore collection layout for Sarki Mudi Academy SMS
 * All documents that are section-specific include `section: 'conventional' | 'islamiyya'`
 */

export const COLLECTIONS = {
  users: 'users',                 // id = login ID (SMA, SMA/STU/0001, …)
  students: 'students',
  staff: 'staff',
  classes: 'classes',
  subjects: 'subjects',
  sessions: 'sessions',
  results: 'results',
  payments: 'payments',           // immutable fee payments
  expenses: 'expenses',
  feeStructures: 'feeStructures',
  staffAttendance: 'staffAttendance',
  studentAttendance: 'studentAttendance',
  timetable: 'timetable',
  announcements: 'announcements',
  requests: 'requests',
  examPapers: 'examPapers',
  sectionSchedules: 'sectionSchedules', // doc id = conventional | islamiyya
  settings: 'settings',           // doc id = school
  auditLog: 'auditLog',
} as const;

export type CollectionName = (typeof COLLECTIONS)[keyof typeof COLLECTIONS];
