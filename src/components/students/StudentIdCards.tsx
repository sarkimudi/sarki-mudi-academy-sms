'use client';

import { Printer, X } from 'lucide-react';

export type IdCardStudent = {
  id: string;
  admissionNumber: string;
  fullName: string;
  gender: string;
  className: string;
  conventionalClass?: string;
  islamiyyaClass?: string;
  section?: string;
  photoUrl?: string;
  parentName?: string;
  parentPhone?: string;
  phone?: string;
};

function CardShell({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <div
      className="bg-white border-2 border-[#0B3D2A] rounded-xl overflow-hidden shadow-sm print:shadow-none print:break-inside-avoid relative"
      style={{ width: '100%', maxWidth: '340px', minHeight: '210px' }}
    >
      <span className="print:hidden absolute top-1 right-2 text-[9px] font-semibold uppercase tracking-wide text-slate-400">{label}</span>
      {children}
    </div>
  );
}

export function StudentIdCards({
  students,
  onClose,
}: {
  students: IdCardStudent[];
  onClose: () => void;
}) {
  if (!students.length) return null;

  return (
    <div className="fixed inset-0 z-[60] bg-slate-900/50 flex flex-col">
      <div className="print:hidden bg-white border-b px-4 py-3 flex flex-wrap gap-2 items-center justify-between">
        <p className="text-sm font-semibold text-school-navy">{students.length} student ID card(s) — front & back</p>
        <div className="flex gap-2">
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 bg-school-navy text-white px-4 py-2 rounded-lg text-sm font-semibold">
            <Printer size={16} /> Print
          </button>
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border text-sm">Close</button>
        </div>
      </div>
      <div className="flex-1 overflow-auto p-4 bg-slate-100 print:bg-white print:p-0">
        <div className="mx-auto max-w-5xl space-y-6 print:space-y-4">
          {students.map((s) => {
            const cls =
              s.section === 'both'
                ? [s.conventionalClass, s.islamiyyaClass].filter(Boolean).join(' / ')
                : s.section === 'islamiyya'
                  ? s.islamiyyaClass || s.className
                  : s.conventionalClass || s.className;
            const emergency = s.parentPhone || s.phone || '—';
            return (
              <div key={s.id} className="grid gap-3 sm:grid-cols-2 print:grid-cols-2 print:gap-3 print:break-inside-avoid">
                {/* FRONT */}
                <CardShell label="Front">
                  <div className="bg-[#0B3D2A] text-white px-3 py-2 flex items-center gap-2">
                    <img src="/brand/logo-128.png" alt="" className="h-10 w-10 object-contain bg-white rounded-full p-0.5" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold leading-tight truncate">SARKI MUDI ACADEMY</p>
                      <p className="text-[9px] opacity-90 leading-tight">Education For a Brighter Tomorrow</p>
                    </div>
                  </div>
                  <div className="p-3 flex gap-3">
                    <div className="h-20 w-16 shrink-0 rounded border border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center">
                      {s.photoUrl ? (
                        <img src={s.photoUrl} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <span className="text-[10px] text-slate-400 text-center px-1">No photo</span>
                      )}
                    </div>
                    <div className="min-w-0 text-[11px] space-y-0.5">
                      <p className="font-bold text-sm text-[#0B3D2A] leading-tight">{s.fullName}</p>
                      <p><span className="text-slate-500">ID:</span> <span className="font-mono font-semibold">{s.admissionNumber}</span></p>
                      <p><span className="text-slate-500">Class:</span> {cls || '—'}</p>
                      <p className="capitalize"><span className="text-slate-500">Section:</span> {s.section || '—'}</p>
                      <p className="capitalize"><span className="text-slate-500">Gender:</span> {s.gender || '—'}</p>
                    </div>
                  </div>
                  <div className="bg-[#0B5C2E]/10 border-t border-[#0B3D2A]/20 px-3 py-1.5 text-[8px] text-slate-600">
                    STUDENT IDENTITY CARD
                  </div>
                </CardShell>

                {/* BACK */}
                <CardShell label="Back">
                  <div className="bg-[#0B5C2E] text-white px-3 py-1.5 text-[10px] font-semibold tracking-wide">
                    CARD BACK · SARKI MUDI ACADEMY
                  </div>
                  <div className="p-3 text-[10px] text-slate-700 space-y-2 leading-snug">
                    <div>
                      <p className="font-semibold text-[#0B3D2A] text-[11px] mb-0.5">School address</p>
                      <p>Nahuta Area, Bayan Filin Sukuwa</p>
                    </div>
                    <div>
                      <p className="font-semibold text-[#0B3D2A] text-[11px] mb-0.5">Contact</p>
                      <p>08082436915 · 08130344884 · 09064910587</p>
                      <p>sarkimudiacademykamba@gmail.com</p>
                    </div>
                    <div>
                      <p className="font-semibold text-[#0B3D2A] text-[11px] mb-0.5">Emergency / parent</p>
                      <p>{s.parentName || 'Parent/Guardian'}: {emergency}</p>
                    </div>
                    <div className="border-t border-slate-200 pt-2">
                      <p className="font-semibold text-[#0B3D2A] text-[11px] mb-0.5">Instructions</p>
                      <ul className="list-disc pl-3 space-y-0.5 text-slate-600">
                        <li>This card remains property of the school.</li>
                        <li>Present when requested by staff or security.</li>
                        <li>Report loss immediately to the office.</li>
                        <li>If found, please return to the school.</li>
                      </ul>
                    </div>
                    <p className="text-center text-[9px] text-slate-500 pt-1 italic">Education For a Brighter Tomorrow</p>
                  </div>
                </CardShell>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
