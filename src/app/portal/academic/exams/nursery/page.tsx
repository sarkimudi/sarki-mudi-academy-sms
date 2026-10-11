'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/** Old nursery URL — redirect into unified exams page with Nursery tab active. */
export default function NurseryExamsRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/portal/academic/exams?mode=nursery');
  }, [router]);
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-500 text-sm">
      Opening Nursery exam builder…
    </div>
  );
}
