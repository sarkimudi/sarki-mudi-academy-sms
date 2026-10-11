'use client';

import Link from 'next/link';
import { Archive } from 'lucide-react';

export type ExamBuilderMode = 'primary' | 'nursery';

type Props = {
  active: ExamBuilderMode;
  /** When provided, Primary/Nursery switch in-place (no page navigation). */
  onChange?: (mode: ExamBuilderMode) => void;
};

export function ExamModeTabs({ active, onChange }: Props) {
  const base =
    'px-4 py-2.5 text-sm font-semibold rounded-lg transition whitespace-nowrap';
  const on = 'bg-school-navy text-white shadow-sm';
  const off = 'text-slate-600 hover:bg-slate-100';

  function ModeControl({ mode, label }: { mode: ExamBuilderMode; label: string }) {
    const className = `${base} ${active === mode ? on : off}`;
    if (onChange) {
      return (
        <button type="button" onClick={() => onChange(mode)} className={className} aria-pressed={active === mode}>
          {label}
        </button>
      );
    }
    const href = mode === 'primary' ? '/portal/academic/exams' : '/portal/academic/exams?mode=nursery';
    return (
      <Link href={href} className={className}>
        {label}
      </Link>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
        <ModeControl mode="primary" label="Primary" />
        <ModeControl mode="nursery" label="Nursery" />
      </div>
      <Link
        href="/portal/academic/exams/archive"
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
      >
        <Archive size={16} /> Archive / review
      </Link>
    </div>
  );
}
