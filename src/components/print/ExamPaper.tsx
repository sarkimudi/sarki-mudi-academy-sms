'use client';
import Image from 'next/image';
import { SCHOOL } from '@/lib/school';

export interface ObjectiveQ {
  number: number;
  text: string;
  options: { A: string; B: string; C: string; D: string };
}

export interface TrueFalseQ {
  number: number;
  statement: string;
}

/** Essay = long answer lines; fill_blank = statement with 1–2 blanks */
export interface EssayQ {
  number: number;
  text: string;
  marks: number;
  answerLines: number;
  kind?: 'essay' | 'fill_blank';
  /** For fill_blank when text has no ___: how many blanks (1 or 2) */
  blankCount?: number;
}

export interface ExamPaperData {
  subject: string;
  className: string;
  /** e.g. Primary / Conventional — Islamiyya header comes later */
  sectionLabel?: string;
  stream?: 'conventional' | 'islamiyya';
  session: string;
  term: string;
  date: string;
  duration: string;
  instructions: string;
  sectionA: ObjectiveQ[];
  sectionB: TrueFalseQ[];
  sectionC: EssayQ[];
  totalMarks: number;
}

function CheckBox() {
  return (
    <span
      className="inline-block h-3.5 w-3.5 border border-black rounded-[1px] shrink-0"
      aria-hidden
    />
  );
}

function BlankLine({ wide }: { wide?: boolean }) {
  return (
    <span
      className={`inline-block border-b border-black align-baseline mx-0.5 ${
        wide ? 'min-w-[7rem]' : 'min-w-[4.5rem]'
      }`}
      aria-hidden
    >
      &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
    </span>
  );
}

/** Render text, turning ___ / ______ into underline blanks */
function renderWithBlanks(text: string, blankCount?: number) {
  const parts = text.split(/(_{3,})/g);
  const hasMarkers = parts.some((p) => /^_{3,}$/.test(p));

  if (hasMarkers) {
    return parts.map((part, i) =>
      /^_{3,}$/.test(part) ? <BlankLine key={i} wide={part.length >= 6} /> : <span key={i}>{part}</span>
    );
  }

  const n = Math.min(2, Math.max(1, blankCount || 1));
  return (
    <>
      <span>{text}</span>
      {Array.from({ length: n }).map((_, i) => (
        <BlankLine key={i} wide />
      ))}
    </>
  );
}

export function ExamPaper({ data }: { data: ExamPaperData }) {
  const mid = Math.ceil(data.sectionA.length / 2);
  const leftCol = data.sectionA.slice(0, mid);
  const rightCol = data.sectionA.slice(mid);
  const sectionDisplay = data.sectionLabel || (data.stream === 'islamiyya' ? 'Islamiyya' : 'Primary');

  return (
    <div className="exam-sheet exam-paper-page print-doc">
      <div className="flex items-start gap-2">
        <Image
          src={SCHOOL.logoSmall}
          alt=""
          width={48}
          height={48}
          className="object-contain shrink-0 mt-0.5"
        />
        <div className="flex-1 text-center min-w-0">
          <h1 className="text-[13px] font-black tracking-wide text-black leading-tight uppercase">
            {SCHOOL.nameIslamic}, {SCHOOL.addressShort.toUpperCase()}
          </h1>
          <p className="text-[9px] leading-tight mt-0.5">{SCHOOL.address}</p>
          <p className="text-[9px] leading-tight">
            Email: {SCHOOL.email} Tel: {SCHOOL.phones.join(', ')}
          </p>
        </div>
      </div>

      <p className="text-center text-[10px] my-1.5 leading-none tracking-wide">
        {'-'.repeat(28)} (EXAMINATION) {'-'.repeat(28)}
      </p>

      <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-[11px] leading-snug">
        <div className="flex items-baseline gap-1 min-w-0">
          <span className="shrink-0">NAME:</span>
          <span className="flex-1 border-b border-black min-h-[1em]">&nbsp;</span>
        </div>
        <div className="flex items-baseline gap-1 min-w-0">
          <span className="shrink-0">ADMISSION NO.:</span>
          <span className="flex-1 border-b border-black min-h-[1em]">&nbsp;</span>
        </div>
        <div>
          SECTION: <strong>{sectionDisplay}</strong>
        </div>
        <div>
          CLASS: <strong>{data.className}</strong>
        </div>
        <div>
          SESSION: <strong>{data.session}</strong>
        </div>
        <div>
          TERM: <strong>{data.term}</strong>
        </div>
        <div>
          SUBJECT: <strong>{data.subject}</strong>
        </div>
        <div>
          DATE: <strong>{data.date}</strong>
        </div>
        <div>
          DURATION: <strong>{data.duration}</strong>
        </div>
        <div>
          INSTRUCTION: <strong>{data.instructions}</strong>
        </div>
      </div>

      <hr className="border-black mt-2 mb-2" />

      {data.sectionA.length > 0 && (
        <div className="mb-3">
          <h3 className="text-center font-bold text-[12px] uppercase tracking-wide mb-1.5">SECTION A</h3>
          <div className="exam-two-col text-[11px]">
            <div>
              {leftCol.map((q) => (
                <div key={q.number} className="exam-q mb-1.5">
                  <p className="font-medium">
                    {q.number}. {q.text}
                  </p>
                  <div className="ml-3 mt-0.5 space-y-0.5 text-[10px]">
                    <p>(a) {q.options.A}</p>
                    <p>(b) {q.options.B}</p>
                    <p>(c) {q.options.C}</p>
                    <p>(d) {q.options.D}</p>
                  </div>
                </div>
              ))}
            </div>
            <div>
              {rightCol.map((q) => (
                <div key={q.number} className="exam-q mb-1.5">
                  <p className="font-medium">
                    {q.number}. {q.text}
                  </p>
                  <div className="ml-3 mt-0.5 space-y-0.5 text-[10px]">
                    <p>(a) {q.options.A}</p>
                    <p>(b) {q.options.B}</p>
                    <p>(c) {q.options.C}</p>
                    <p>(d) {q.options.D}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {data.sectionB.length > 0 && (
        <div className="mb-3">
          <h3 className="text-center text-[12px] mb-1 leading-tight">
            <span className="font-bold uppercase tracking-wide">SECTION B</span>
            <span className="font-normal italic normal-case tracking-normal"> True or False</span>
          </h3>

          {data.sectionB.map((q) => (
            <div
              key={q.number}
              className="exam-q flex items-start gap-2 text-[11px] leading-snug py-0.5"
            >
              <span className="shrink-0 font-medium w-5 pt-0.5">{q.number}.</span>
              <span className="flex-1 pt-0.5">{q.statement}</span>
              <span className="shrink-0 inline-flex items-center gap-3 pt-0.5">
                <span className="inline-flex items-center gap-1">
                  <CheckBox />
                  <span className="text-[10px]">True</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <CheckBox />
                  <span className="text-[10px]">False</span>
                </span>
              </span>
            </div>
          ))}
        </div>
      )}

      {data.sectionC.length > 0 && (
        <div className="mb-3">
          <h3 className="text-center font-bold text-[12px] uppercase tracking-wide mb-1.5">SECTION C</h3>
          {data.sectionC.map((q) => {
            const isFill = q.kind === 'fill_blank';
            return (
              <div key={q.number} className="exam-q mb-3 text-[11px] break-inside-avoid">
                <p className="font-medium leading-relaxed">
                  <span className="mr-1">{q.number}.</span>
                  {isFill ? (
                    renderWithBlanks(q.text, q.blankCount)
                  ) : (
                    <>
                      {q.text}{' '}
                      <span className="text-slate-500 font-normal">({q.marks} marks)</span>
                    </>
                  )}
                  {isFill && q.marks ? (
                    <span className="text-slate-500 font-normal"> ({q.marks} marks)</span>
                  ) : null}
                </p>
                {!isFill && (
                  <div className="mt-1.5 space-y-0">
                    {Array.from({ length: q.answerLines || 6 }).map((_, i) => (
                      <div key={i} className="border-b border-slate-300 h-5" />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <p className="text-center text-[9px] text-slate-500 mt-3">
        Total Marks: {data.totalMarks} · End of Paper
      </p>
    </div>
  );
}
