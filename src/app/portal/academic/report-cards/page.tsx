'use client';
import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import { ReportCard, type ReportCardData } from '@/components/print/ReportCard';
import type { UserRole } from '@/types';
import { Printer, Download, CheckSquare, Square } from 'lucide-react';

export default function ReportCardsPage() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string } | null>(null);
  const [cards, setCards] = useState<ReportCardData[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const [showPosition, setShowPosition] = useState(true);
  const [preview, setPreview] = useState(false);
  const [loading, setLoading] = useState(true);
  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then(async (data) => {
        if (!data.authenticated) {
          router.replace('/login');
          return;
        }
        setSession(data);

        try {
          const [stuRes, resRes, sessRes] = await Promise.all([
            fetch('/api/school-data?resource=students'),
            fetch('/api/results'),
            fetch('/api/sessions'),
          ]);
          const stuData = await stuRes.json();
          const resData = await resRes.json();
          const sessData = await sessRes.json();

          const students = Array.isArray(stuData.items) ? stuData.items : [];
          const results = Array.isArray(resData.results) ? resData.results : [];
          const sessionName = sessData.currentSessionName || '';
          const termName = sessData.currentTermName || '';

          // Build cards only from real students + approved/published results
          const built: ReportCardData[] = [];
          for (const s of students) {
            if (s.status === 'inactive' || s.status === 'withdrawn') continue;
            const adm = s.admissionNumber || s.id;
            const mine = results.filter(
              (r: any) =>
                (r.admissionNumber === adm || r.studentId === adm) &&
                (r.status === 'approved' || r.status === 'published')
            );
            if (mine.length === 0) continue;

            const subjects = mine.map((r: any) => ({
              subject: r.subject,
              ca: (r.scores?.ca1 || 0) + (r.scores?.ca2 || 0) + (r.scores?.test || 0) + (r.scores?.assignment || 0),
              exam: r.scores?.exam || 0,
              total: r.total || 0,
              grade: r.grade || '',
            }));
            const totalScore = subjects.reduce((a: number, x: any) => a + x.total, 0);
            const average = subjects.length ? totalScore / subjects.length : 0;

            built.push({
              studentName: s.fullName,
              admissionNumber: adm,
              className: s.conventionalClass || s.islamiyyaClass || s.className || '',
              session: sessionName,
              term: termName,
              studentsInClass: 0,
              position: '',
              subjects,
              totalScore,
              average,
              classTeacherComment: '',
              headteacherComment: '',
              showPosition: false,
            });
          }
          setCards(built);
        } catch {
          setCards([]);
        }
        setLoading(false);
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  useEffect(() => {
    fetch('/api/photos?all=1')
      .then((r) => r.json())
      .then((d) => setPhotos(d.photos || {}))
      .catch(() => {});
  }, []);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectAll() {
    setSelected(
      new Set(cards.map((c) => c.admissionNumber).filter((id): id is string => Boolean(id)))
    );
  }

  function selectNone() {
    setSelected(new Set());
  }

  function handlePrint() {
    setPreview(true);
    setTimeout(() => window.print(), 300);
  }

  const cardsToPrint = cards
    .filter((c) => c.admissionNumber && selected.has(c.admissionNumber))
    .map((c) => ({
      ...c,
      photoUrl: photos[c.admissionNumber!] || null,
      showPosition,
    }));

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-400">Loading...</div>
    );
  }

  return (
    <>
      <div className="no-print">
        <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Report Cards">
          <div className="space-y-4">
            <div className="bg-white rounded-xl border p-4 space-y-3">
              <div className="flex flex-wrap gap-3 items-center justify-between">
                <div className="flex gap-2">
                  <button type="button" onClick={selectAll} className="text-sm px-3 py-1.5 border rounded-lg hover:bg-slate-50">
                    Select All
                  </button>
                  <button type="button" onClick={selectNone} className="text-sm px-3 py-1.5 border rounded-lg hover:bg-slate-50">
                    Clear
                  </button>
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={showPosition}
                    onChange={(e) => setShowPosition(e.target.checked)}
                    className="w-4 h-4"
                  />
                  Show position
                </label>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handlePrint}
                  disabled={selected.size === 0}
                  className="inline-flex items-center gap-2 bg-school-navy text-white font-semibold px-4 py-2 rounded-lg text-sm disabled:opacity-50"
                >
                  <Printer size={18} /> Print ({selected.size})
                </button>
                <button
                  type="button"
                  onClick={() => setPreview(true)}
                  disabled={selected.size === 0}
                  className="inline-flex items-center gap-2 border border-school-navy text-school-navy font-semibold px-4 py-2 rounded-lg text-sm disabled:opacity-50"
                >
                  <Download size={18} /> Preview
                </button>
              </div>
            </div>

            <div className="bg-white rounded-xl border overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b text-left text-slate-500">
                    <th className="px-4 py-3 w-10"></th>
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Adm. No</th>
                    <th className="px-4 py-3">Class</th>
                    <th className="px-4 py-3 text-right">Average</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                        Loading...
                      </td>
                    </tr>
                  ) : cards.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                        —
                      </td>
                    </tr>
                  ) : (
                    cards.map((c) => (
                      <tr
                        key={c.admissionNumber}
                        className="border-b border-slate-100 hover:bg-slate-50 cursor-pointer"
                        onClick={() => c.admissionNumber && toggle(c.admissionNumber)}
                      >
                        <td className="px-4 py-3">
                          {c.admissionNumber && selected.has(c.admissionNumber) ? (
                            <CheckSquare size={18} className="text-school-navy" />
                          ) : (
                            <Square size={18} className="text-slate-300" />
                          )}
                        </td>
                        <td className="px-4 py-3 font-medium">{c.studentName}</td>
                        <td className="px-4 py-3 font-mono text-xs">{c.admissionNumber}</td>
                        <td className="px-4 py-3">{c.className}</td>
                        <td className="px-4 py-3 text-right font-semibold">{c.average.toFixed(1)}%</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </PortalShell>
      </div>

      {(preview || true) && (
        <div ref={printRef} className={preview ? 'block' : 'print-only'}>
          {preview && (
            <div className="no-print sticky top-0 bg-white border-b px-4 py-3 flex gap-3 z-50 shadow">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 bg-school-navy text-white font-semibold px-4 py-2 rounded-lg text-sm"
              >
                <Printer size={18} /> Print / Save PDF
              </button>
              <button type="button" onClick={() => setPreview(false)} className="px-4 py-2 border rounded-lg text-sm">
                Close
              </button>
            </div>
          )}
          <div className="bg-slate-200 py-6 space-y-6 print:bg-white print:py-0 print:space-y-0">
            {cardsToPrint.map((card) => (
              <ReportCard key={card.admissionNumber} data={card} />
            ))}
          </div>
        </div>
      )}
    </>
  );
}
