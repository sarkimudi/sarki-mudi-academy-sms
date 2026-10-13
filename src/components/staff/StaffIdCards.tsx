'use client';

import { Printer } from 'lucide-react';
import { SCHOOL } from '@/lib/school';

/** Same design system as student cards — CR80 85.6mm × 54mm */
const CARD_W = '85.6mm';
const CARD_H = '54mm';
const MAROON = '#2C0404';
const GOLD = '#C9A227';
const GOLD_SOFT = '#E8D5A3';

export type IdCardStaff = {
  staffId: string;
  fullName: string;
  role?: string;
  kind?: string;
  section?: string;
  classes?: string;
  subjects?: string;
  phone?: string;
  qualification?: string;
  photoUrl?: string;
};

function FrontCard({ t }: { t: IdCardStaff }) {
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
          className="shrink-0 rounded-full flex items-center justify-center font-bold"
          style={{ width: '6.5mm', height: '6.5mm', background: GOLD, color: MAROON, fontSize: '5pt' }}
        >
          STF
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
          {t.photoUrl ? (
            <img src={t.photoUrl} alt="" className="w-full h-full object-cover" />
          ) : (
            <span className="text-slate-400 text-center px-1" style={{ fontSize: '6pt' }}>
              Photo
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-0.5" style={{ fontSize: '6.5pt', color: MAROON }}>
          <p className="font-bold leading-tight" style={{ fontSize: '8.5pt' }}>
            {t.fullName}
          </p>
          <p>
            <span style={{ color: '#666' }}>ID:</span>{' '}
            <span className="font-mono font-semibold">{t.staffId}</span>
          </p>
          <p>
            <span style={{ color: '#666' }}>Role:</span> {t.role || t.kind || 'Staff'}
          </p>
          <p className="capitalize">
            <span style={{ color: '#666' }}>Section:</span> {t.section || '—'}
          </p>
          {t.classes ? (
            <p className="truncate">
              <span style={{ color: '#666' }}>Class:</span> {t.classes}
            </p>
          ) : null}
          <p>
            <span style={{ color: '#666' }}>Phone:</span> {t.phone || '—'}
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
          STAFF IDENTITY CARD
        </span>
        <span style={{ fontSize: '4.5pt', color: GOLD }}>{SCHOOL.shortName}</span>
      </div>
    </div>
  );
}

function BackCard({ t }: { t: IdCardStaff }) {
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
        <span style={{ fontSize: '6pt', color: GOLD }}>STAFF · BACK</span>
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
            Staff phone
          </p>
          <p>{t.phone || '—'}</p>
        </div>
        {t.qualification ? (
          <div>
            <p className="font-semibold" style={{ color: MAROON, fontSize: '7pt' }}>
              Qualification
            </p>
            <p>{t.qualification}</p>
          </div>
        ) : null}
        {t.subjects ? (
          <div>
            <p className="font-semibold" style={{ color: MAROON, fontSize: '7pt' }}>
              Subjects
            </p>
            <p>{t.subjects}</p>
          </div>
        ) : null}
        <div className="border-t pt-1" style={{ borderColor: GOLD_SOFT }}>
          <p className="font-semibold mb-0.5" style={{ color: MAROON, fontSize: '7pt' }}>
            Terms
          </p>
          <ul className="list-disc pl-3 space-y-0.5" style={{ fontSize: '5.5pt', color: '#555' }}>
            <li>Property of the school — present while on duty.</li>
            <li>Report loss immediately to administration.</li>
            <li>If found, return to the school office, Kamba.</li>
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

export function StaffIdCards({ staff, onClose }: { staff: IdCardStaff[]; onClose: () => void }) {
  if (!staff.length) return null;
  return (
    <div className="fixed inset-0 z-[60] bg-slate-900/50 flex flex-col">
      <div className="print:hidden bg-white border-b px-4 py-3 flex flex-wrap gap-2 items-center justify-between">
        <p className="text-sm font-semibold" style={{ color: MAROON }}>
          {staff.length} staff ID card(s) — CR80 (85.6 × 54 mm) · front & back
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
          {staff.map((t) => (
            <div
              key={t.staffId}
              className="flex flex-wrap justify-center gap-4 print:gap-3 print:break-inside-avoid"
            >
              <div>
                <p className="print:hidden text-[10px] text-slate-400 mb-1 text-center">Front</p>
                <FrontCard t={t} />
              </div>
              <div>
                <p className="print:hidden text-[10px] text-slate-400 mb-1 text-center">Back</p>
                <BackCard t={t} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
