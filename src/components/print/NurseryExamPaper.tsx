'use client';
import Image from 'next/image';
import { SCHOOL } from '@/lib/school';
import type { NurseryExamPaperData, NurseryQuestion, NurseryShape } from '@/lib/nursery-exam-types';

function ShapeIcon({ shape, size = 22 }: { shape: NurseryShape; size?: number }) {
  const s = size;
  if (shape === 'triangle') {
    return (
      <svg width={s} height={s} viewBox="0 0 24 24" className="inline-block">
        <polygon points="12,3 22,21 2,21" fill="none" stroke="#000" strokeWidth="1.5" />
      </svg>
    );
  }
  if (shape === 'circle' || shape === 'ball') {
    return (
      <svg width={s} height={s} viewBox="0 0 24 24" className="inline-block">
        <circle cx="12" cy="12" r="9" fill="none" stroke="#000" strokeWidth="1.5" />
        {shape === 'ball' && (
          <path d="M12 3c2 3 2 15 0 18M3 12h18" fill="none" stroke="#000" strokeWidth="1" />
        )}
      </svg>
    );
  }
  if (shape === 'rectangle') {
    return (
      <svg width={s + 8} height={s} viewBox="0 0 32 24" className="inline-block">
        <rect x="2" y="4" width="28" height="16" fill="none" stroke="#000" strokeWidth="1.5" />
      </svg>
    );
  }
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" className="inline-block">
      <rect x="4" y="4" width="16" height="16" fill="none" stroke="#000" strokeWidth="1.5" />
    </svg>
  );
}

function AnswerLines({ n }: { n: number }) {
  return (
    <div className="mt-1 space-y-0">
      {Array.from({ length: Math.max(1, n) }).map((_, i) => (
        <div key={i} className="border-b border-dotted border-slate-400 h-5" />
      ))}
    </div>
  );
}

function GridBoxes({ rows, cols }: { rows: number; cols: number }) {
  const r = Math.min(8, Math.max(2, rows || 5));
  const c = Math.min(12, Math.max(3, cols || 5));
  return (
    <table className="border-collapse border border-black mt-1 text-[10px]">
      <tbody>
        {Array.from({ length: r }).map((_, ri) => (
          <tr key={ri}>
            {Array.from({ length: c }).map((_, ci) => (
              <td key={ci} className="border border-black w-7 h-6 p-0" />
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function renderQuestion(q: NurseryQuestion, index: number) {
  const num = index + 1;
  const title = (
    <p className="font-medium text-[11px] leading-snug">
      Q{num}. {q.prompt}
    </p>
  );

  switch (q.type) {
    case 'short_answer':
      return (
        <div key={q.id} className="exam-q mb-3 break-inside-avoid">
          {title}
          <AnswerLines n={q.answerLines ?? 4} />
        </div>
      );
    case 'list':
      return (
        <div key={q.id} className="exam-q mb-3 break-inside-avoid">
          {title}
          <div className="ml-3 mt-1 space-y-1 text-[11px]">
            {Array.from({ length: q.count || 3 }).map((_, i) => (
              <div key={i} className="flex items-baseline gap-1">
                <span className="w-4">{i + 1}.</span>
                <span className="flex-1 border-b border-slate-400 min-h-[1.1em]">&nbsp;</span>
              </div>
            ))}
          </div>
        </div>
      );
    case 'multipart':
      return (
        <div key={q.id} className="exam-q mb-3 break-inside-avoid">
          {q.prompt ? title : <p className="font-medium text-[11px]">Q{num}.</p>}
          <div className="ml-2 mt-1 space-y-2">
            {(q.parts || []).map((p) => (
              <div key={p.label}>
                <p className="text-[11px]">
                  ({p.label}) {p.text}
                </p>
                {p.count && p.count > 0 ? (
                  <div className="ml-4 mt-0.5 space-y-1 text-[11px]">
                    {Array.from({ length: p.count }).map((_, i) => (
                      <div key={i} className="flex items-baseline gap-1">
                        <span className="w-4">{i + 1}.</span>
                        <span className="flex-1 border-b border-slate-400 min-h-[1.1em]">&nbsp;</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <AnswerLines n={2} />
                )}
              </div>
            ))}
          </div>
        </div>
      );
    case 'letter_grid':
    case 'number_grid':
      return (
        <div key={q.id} className="exam-q mb-3 break-inside-avoid">
          {title}
          <GridBoxes rows={q.gridRows || 5} cols={q.gridCols || (q.type === 'number_grid' ? 10 : 5)} />
        </div>
      );
    case 'fill_missing':
      return (
        <div key={q.id} className="exam-q mb-3 break-inside-avoid">
          {title}
          <p className="mt-2 text-[12px] tracking-wide font-mono">
            {(q.sequence || []).map((tok, i) =>
              tok === '' || tok === '_' ? (
                <span key={i} className="inline-block border-b border-black min-w-[2rem] mx-0.5">
                  &nbsp;&nbsp;&nbsp;
                </span>
              ) : (
                <span key={i} className="mx-0.5">{tok}</span>
              )
            )}
          </p>
        </div>
      );
    case 'match':
      return (
        <div key={q.id} className="exam-q mb-3 break-inside-avoid">
          {title}
          <div className="mt-2 grid grid-cols-2 gap-6 text-[11px] max-w-sm">
            <div className="space-y-1">
              {(q.leftItems || []).map((x, i) => (
                <p key={i}>{x}</p>
              ))}
            </div>
            <div className="space-y-1">
              {(q.rightItems || []).map((x, i) => (
                <p key={i}>{x}</p>
              ))}
            </div>
          </div>
        </div>
      );
    case 'count_objects':
      return (
        <div key={q.id} className="exam-q mb-3 break-inside-avoid">
          {title}
          <div className="mt-2 space-y-2">
            {(q.objectRows || []).map((row, i) => (
              <div key={i} className="flex items-center gap-1 text-[11px]">
                {Array.from({ length: row.count }).map((_, j) => (
                  <ShapeIcon key={j} shape={row.shape} />
                ))}
                <span className="ml-2">=</span>
                <span className="inline-block border-b border-black min-w-[2.5rem] mx-1">&nbsp;</span>
              </div>
            ))}
          </div>
        </div>
      );
    case 'drawing':
      return (
        <div key={q.id} className="exam-q mb-3 break-inside-avoid">
          {title}
          <div
            className={`mt-1 border border-dashed border-slate-300 rounded ${
              q.drawSpace === 'lg' ? 'h-36' : q.drawSpace === 'sm' ? 'h-16' : 'h-24'
            }`}
          />
        </div>
      );
    case 'copy_sentence':
      return (
        <div key={q.id} className="exam-q mb-3 break-inside-avoid">
          {title}
          {q.modelText ? (
            <p className="mt-2 text-center text-[14px] font-semibold tracking-wide">{q.modelText}</p>
          ) : null}
          <AnswerLines n={q.answerLines ?? 4} />
        </div>
      );
    case 'fill_blank':
      return (
        <div key={q.id} className="exam-q mb-3 break-inside-avoid">
          <p className="font-medium text-[11px] leading-relaxed">
            Q{num}.{' '}
            {q.prompt.split(/(_{2,}|…{2,}|\.{3,})/g).map((part, i) =>
              /^_{2,}$|^…{2,}$|^\.{3,}$/.test(part) ? (
                <span key={i} className="inline-block border-b border-black min-w-[5rem] mx-0.5">
                  &nbsp;&nbsp;&nbsp;&nbsp;
                </span>
              ) : (
                <span key={i}>{part}</span>
              )
            )}
          </p>
        </div>
      );
    case 'true_false':
      return (
        <div key={q.id} className="exam-q mb-3 break-inside-avoid flex items-start gap-2 text-[11px]">
          <span className="font-medium shrink-0">Q{num}.</span>
          <span className="flex-1">{q.prompt}</span>
          <span className="shrink-0 inline-flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-3.5 w-3.5 border border-black" /> True
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-3.5 w-3.5 border border-black" /> False
            </span>
          </span>
        </div>
      );
    case 'tracing':
      return (
        <div key={q.id} className="exam-q mb-3 break-inside-avoid">
          {title}
          <p
            className="mt-3 text-center text-[28px] tracking-[0.15em] font-serif"
            style={{ color: 'transparent', WebkitTextStroke: '1px #64748b' }}
          >
            {q.traceText || 'Aa  Bb  Cc  Dd'}
          </p>
        </div>
      );
    case 'oral':
      return (
        <div key={q.id} className="exam-q mb-3 break-inside-avoid">
          {title}
          <AnswerLines n={q.answerLines ?? 1} />
        </div>
      );
    case 'writing_lines':
      return (
        <div key={q.id} className="exam-q mb-3 break-inside-avoid">
          {q.prompt ? title : null}
          <div className="mt-2 space-y-0">
            {Array.from({ length: q.answerLines || 6 }).map((_, i) => (
              <div key={i} className="border-b border-slate-400 h-6 relative">
                {i % 3 === 0 ? (
                  <div className="absolute left-0 right-0 top-0 border-t-2 border-amber-800/40" />
                ) : null}
              </div>
            ))}
          </div>
        </div>
      );
    default:
      return (
        <div key={q.id} className="exam-q mb-3">
          {title}
        </div>
      );
  }
}

export function NurseryExamPaper({ data }: { data: NurseryExamPaperData }) {
  return (
    <div className="exam-sheet exam-paper-page print-doc bg-white text-black p-4 max-w-[210mm] mx-auto">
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
            {SCHOOL.name}, {SCHOOL.addressShort.toUpperCase()}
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
          SECTION: <strong>{data.sectionLabel || 'Nursery'}</strong>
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

      <hr className="border-black mt-2 mb-3" />

      <div className="space-y-1">{data.questions.map((q, i) => renderQuestion(q, i))}</div>

      <p className="text-center text-[9px] text-slate-500 mt-4">
        — End of Paper · {SCHOOL.shortName} Nursery Examination —
      </p>
    </div>
  );
}
