/** Exam paper archive — draft → review → approved → reuse next term */

export type ExamPaperStatus = 'draft' | 'pending_review' | 'approved' | 'rejected';
export type ExamPaperKind = 'primary' | 'nursery' | 'islamiyya';

export interface ExamPaperRecord {
  id: string;
  kind: ExamPaperKind;
  status: ExamPaperStatus;
  /** e.g. 2025/2026 */
  session: string;
  /** e.g. First Term */
  term: string;
  subject: string;
  className: string;
  sectionLabel?: string;
  stream?: 'conventional' | 'islamiyya';
  duration?: string;
  instructions?: string;
  totalMarks?: number;
  /** Primary: sectionA/B/C; Nursery: questions[] — stored as opaque payload */
  payload: Record<string, unknown>;
  createdBy: string;
  createdByName?: string;
  createdAt: string;
  updatedAt: string;
  submittedAt?: string;
  reviewedBy?: string;
  reviewedByName?: string;
  reviewedAt?: string;
  reviewNote?: string;
  /** If cloned from an older paper */
  sourcePaperId?: string;
}

export function newExamPaperId(): string {
  return `exam-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function statusLabel(s: ExamPaperStatus): string {
  switch (s) {
    case 'draft':
      return 'Draft';
    case 'pending_review':
      return 'Awaiting HM review';
    case 'approved':
      return 'Approved (archive)';
    case 'rejected':
      return 'Returned for edit';
    default:
      return s;
  }
}
