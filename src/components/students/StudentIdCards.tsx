'use client';

import { Printer } from 'lucide-react';
import { SCHOOL } from '@/lib/school';

/** CR80 official ID size: 85.6mm × 54mm */
const CARD_W = '85.6mm';
const CARD_H = '54mm';
const MAROON = '#2C0404';
const GOLD = '#C9A227';
const GOLD_SOFT = '#E8D5A3';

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
  dateOfBirth?: string;
};

function FrontCard({ s }: { s: IdCardStudent }) {
  const cls =
    s.section === 'both'
      ? [s.conventionalClass, s.islamiyyaClass].filter(Boolean).join(' / ')
      : s.section === 'islamiyya'
        ? s.islamiyyaClass || s.className
        : s.conventionalClass || s.className;
  const parentContact = [s.parentName, s.parentPhone || s.phone].filter(Boolean).join(' · ') || '—';

  return (
    <div
      className="relative overflow-hidden bg-white print:break-inside-avoid"
      style={{
        width: CARD_W,
        height: CARD_H,
        border: `2px solid ${MAROON}`,
        borderRadius: '3mm',
        boxSizing: 'border-box',
      }}
    >
      <div className="flex items-center gap-2 px-2" style={{ background: MAROON, height: '12mm' }}>
        <img
          src={SCHOOL.logoSmall}
          alt=""
          className="object-contain bg-white rounded-full p-0.5 shrink-0"
          style={{ width: '9mm', height: '9mm' }}
        />
        <div className="min-w-0 flex-1">
          <p className="font-bold text-white leading-tight truncate" style={{ fontSize: '7.5pt' }}>
            {SCHOOL.name}
          </p>
          <p className="text-white/90 leading-tight truncate" style={{ fontSize: '5pt' }}>
            {SCHOOL.addressShort}
          </p>
        </div>
        <div
          className="shrink-0 rounded-full flex items-center justify-center text-white font-bold"
          style={{ width: '6.5mm', height: '6.5mm', background: GOLD, fontSize: '5.5pt' }}
        >
          ID
        </div>
      </div>

      <div className="flex gap-2 px-2 py-1" style={{ height: 'calc(54mm - 12mm - 6.5mm)' }}>
        <div
          className="shrink-0 overflow-hidden bg-slate-100 flex items-center justify-center"
          style={{
            width: '20mm',
            height: '26mm',
            border: `1.5px solid ${GOLD}`,
            borderRadius: '1.5mm',
          }}
        >
          {s.photoUrl ? (
            <img src={s.photoUrl} alt="" className="w-full h-full object-cover" />
          ) : (
            <span className="text-slate-400 text-center px-1" style={{ fontSize: '6pt' }}>
              Photo
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-0.5" style={{ fontSize: '6.5pt', color: MAROON }}>
          <p className="font-bold leading-tight" style={{ fontSize: '8.5pt', color: MAROON }}>
            {s.fullName}
          </p>
          <p>
            <span style={{ color: '#666' }}>ID No:</span>{' '}
            <span className="font-mono font-semibold">{s.admissionNumber}</span>
          </p>
          <p>
            <span style={{ color: '#666' }}>Class:</span> {cls || '—'}
          </p>
          <p className="capitalize">
            <span style={{ color: '#666' }}>Section:</span> {s.section || '—'}
          </p>
          <p className="capitalize">
            <span style={{ color: '#666' }}>Gender:</span> {s.gender || '—'}
          </p>
          <p className="leading-tight">
            <span style={{ color: '#666' }}>Parent:</span> {parentContact}
          </p>
        </div>
      </div>

      <div
        className="absolute bottom-0 left-0 right-0 flex items-center justify-between px-2"
        style={{
          height: '6.5mm',
          background: `linear-gradient(90deg, ${MAROON}, #4a1010)`,
          color: GOLD_SOFT,
        }}
      >
        <span className="font-semibold tracking-wide" style={{ fontSize: '5.5pt' }}>
          STUDENT IDENTITY CARD
        </span>
        <span style={{ fontSize: '4.5pt', color: GOLD }}>{SCHOOL.motto}</span>
      </div>
    </div>
  );
}

function BackCard({ s }: { s: IdCardStudent }) {
  const emergency = s.parentPhone || s.phone || '—';
  return (
    <div
      className="relative overflow-hidden bg-white print:break-inside-avoid"
      style={{
        width: CARD_W,
        height: CARD_H,
        border: `2px solid ${MAROON}`,
        borderRadius: '3mm',
        boxSizing: 'border-box',
      }}
    >
      <div
        className="flex items-center justify-between px-2"
        style={{ background: MAROON, height: '9mm', color: GOLD_SOFT }}
      >
        <span className="font-semibold tracking-wide" style={{ fontSize: '7pt' }}>
          {SCHOOL.name}
        </span>
        <span style={{ fontSize: '6pt', color: GOLD }}>CARD BACK</span>
      </div>
      <div className="px-2.5 py-1.5 space-y-1 leading-snug" style={{ fontSize: '6.5pt', color: '#333' }}>
        <div>
          <p className="font-semibold" style={{ color: MAROON, fontSize: '7pt' }}>
            Address
          </p>
          <p>{SCHOOL.address}</p>
        </div>
        <div>
          <p className="font-semibold" style={{ color: MAROON, fontSize: '7pt' }}>
            School contact
          </p>
          <p>
            {SCHOOL.phones.join(' · ')} · {SCHOOL.email}
          </p>
        </div>
        <div>
          <p className="font-semibold" style={{ color: MAROON, fontSize: '7pt' }}>
            Parent / emergency
          </p>
          <p>
            {s.parentName || 'Parent/Guardian'}: {emergency}
          </p>
        </div>
        <div className="border-t pt-1" style={{ borderColor: GOLD_SOFT }}>
          <p className="font-semibold mb-0.5" style={{ color: MAROON, fontSize: '7pt' }}>
            Terms
          </p>
          <ul className="list-disc pl-3 space-y-0.5" style={{ fontSize: '5.5pt', color: '#555' }}>
            <li>Official proof of student status; carry while on school premises.</li>
            <li>Property of the school — report loss to the office immediately.</li>
            <li>If found, please return to Sarki Mudi Academy, Kamba.</li>
          </ul>
        </div>
      </div>
      <div
        className="absolute bottom-0 left-0 right-0 text-center"
        style={{
          height: '5mm',
          background: GOLD,
          color: MAROON,
          fontSize: '5.5pt',
          lineHeight: '5mm',
          fontWeight: 600,
        }}
      >
        {SCHOOL.motto}
      </div>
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
        <p className="text-sm font-semibold" style={{ color: MAROON }}>
          {students.length} student ID card(s) — CR80 (85.6 × 54 mm) · front & back
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 text-white px-4 py-2 rounded-lg text-sm font-semibold"
            style={{ background: MAROON }}
          >
            <Printer size={16} /> Print
          </button>
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border text-sm">
            Close
          </button>
        </div>
      </div>
      <div className="flex-1 overflow-auto p-4 bg-slate-100 print:bg-white print:p-2">
        <div className="mx-auto flex flex-col items-center gap-6 print:gap-4">
          {students.map((s) => (
            <div
              key={s.id}
              className="flex flex-wrap justify-center gap-4 print:gap-3 print:break-inside-avoid"
            >
              <div>
                <p className="print:hidden text-[10px] text-slate-400 mb-1 text-center">Front</p>
                <FrontCard s={s} />
              </div>
              <div>
                <p className="print:hidden text-[10px] text-slate-400 mb-1 text-center">Back</p>
                <BackCard s={s} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
