import type { Section, StudentCategory, Gender } from '@/types';

export type AdmissionStatus =
  | 'application'
  | 'documents'
  | 'interview'
  | 'review'
  | 'approved'
  | 'rejected'
  | 'enrolled';

export interface AdmissionApplication {
  id: string;
  trackingNumber: string;
  fullName: string;
  gender: Gender;
  dateOfBirth?: string;
  parentName: string;
  parentPhone: string;
  sectionPreference: Section | 'both';
  classApplied: string;
  admissionType: StudentCategory | 'transfer';
  status: AdmissionStatus;
  notes?: string;
  rejectionReason?: string;
  interviewDate?: string;
  interviewNotes?: string;
  createdAt: string;
  updatedAt: string;
  reviewedBy?: string;
  enrolledStudentId?: string;
  statusHistory: { at: string; status: AdmissionStatus; by: string; note?: string }[];
}

let apps: AdmissionApplication[] = [];
let seq = 1000;

function tracking() {
  seq += 1;
  return `SMA/ADM/${new Date().getFullYear()}/${String(seq).slice(-4)}`;
}

const FLOW: AdmissionStatus[] = [
  'application',
  'documents',
  'interview',
  'review',
  'approved',
  'enrolled',
];

export const admissionsStore = {
  list() {
    return [...apps].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },
  get(id: string) {
    return apps.find((a) => a.id === id || a.trackingNumber === id) || null;
  },
  create(input: {
    fullName: string;
    gender: Gender;
    parentName: string;
    parentPhone: string;
    sectionPreference: Section | 'both';
    classApplied: string;
    admissionType: StudentCategory | 'transfer';
    dateOfBirth?: string;
    by?: string;
  }) {
    const now = new Date().toISOString();
    const row: AdmissionApplication = {
      id: `adm${Date.now()}`,
      trackingNumber: tracking(),
      fullName: input.fullName.trim(),
      gender: input.gender,
      dateOfBirth: input.dateOfBirth,
      parentName: input.parentName.trim(),
      parentPhone: input.parentPhone.trim(),
      sectionPreference: input.sectionPreference,
      classApplied: input.classApplied,
      admissionType: input.admissionType,
      status: 'application',
      createdAt: now,
      updatedAt: now,
      statusHistory: [{ at: now, status: 'application', by: input.by || 'system' }],
    };
    apps = [row, ...apps];
    return row;
  },
  advance(id: string, to: AdmissionStatus, by: string, note?: string) {
    const i = apps.findIndex((a) => a.id === id);
    if (i < 0) return { error: 'Not found' };
    const cur = apps[i];
    if (to === 'rejected') {
      apps[i] = {
        ...cur,
        status: 'rejected',
        rejectionReason: note,
        updatedAt: new Date().toISOString(),
        reviewedBy: by,
        statusHistory: [
          ...cur.statusHistory,
          { at: new Date().toISOString(), status: 'rejected', by, note },
        ],
      };
      return { application: apps[i] };
    }
    apps[i] = {
      ...cur,
      status: to,
      updatedAt: new Date().toISOString(),
      reviewedBy: by,
      interviewNotes: to === 'interview' ? note || cur.interviewNotes : cur.interviewNotes,
      statusHistory: [
        ...cur.statusHistory,
        { at: new Date().toISOString(), status: to, by, note },
      ],
    };
    return { application: apps[i] };
  },
  enroll(id: string, by: string) {
    const i = apps.findIndex((a) => a.id === id);
    if (i < 0) return { error: 'Not found' };
    const cur = apps[i];
    if (cur.status !== 'approved' && cur.status !== 'review') {
      return { error: 'Approve application before enrollment' };
    }
    const studentId = `SMA/STU/${String(2000 + apps.length).padStart(4, '0')}`;
    apps[i] = {
      ...cur,
      status: 'enrolled',
      enrolledStudentId: studentId,
      updatedAt: new Date().toISOString(),
      reviewedBy: by,
      statusHistory: [
        ...cur.statusHistory,
        { at: new Date().toISOString(), status: 'enrolled', by, note: `Student ID ${studentId}` },
      ],
    };
    return { application: apps[i], studentId };
  },
  nextStatuses(current: AdmissionStatus): AdmissionStatus[] {
    if (current === 'rejected' || current === 'enrolled') return [];
    const idx = FLOW.indexOf(current);
    if (idx < 0) return FLOW;
    return FLOW.slice(idx + 1);
  },
};
