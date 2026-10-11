'use client';

import Link from 'next/link';
import { Archive } from 'lucide-react';

type Mode = 'primary' | 'nursery';

export function ExamModeTabs({ active }: { active: Mode }) {
  const base =
    'px-4 py-2 text-sm font-semibold rounded-lg transition whitespace-nowrap';
  const on = 'bg-school-navy text-white shadow-sm';
  const off = 'text-slate-600 hover:bg-slate-100';

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
        <Link
          href="/portal/academic/exams"
          className={`${base} ${active === 'primary' ? on : off}`}
        >
          Primary
        </Link>
        <Link
          href="/portal/academic/exams/nursery"
          className={`${base} ${active === 'nursery' ? on : off}`}
        >
          Nursery
        </Link>
      </div>
      <Link
        href="/portal/academic/exams/archive"
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
      >
        <Archive size={16} /> Archive / review
      </Link>
    </div>
  );
}
