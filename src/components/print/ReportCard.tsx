'use client';
import Image from 'next/image';
import { SCHOOL, REPORT_GRADE_KEY } from '@/lib/school';

export interface ReportCardSubject {
  subject: string;
  ca: number;   // /40
  exam: number; // /60
  total: number;
  grade: string;
}

export interface ReportCardData {
  studentName: string;
  admissionNumber?: string;
  photoUrl?: string | null;
  className: string;
  session: string;
  term: string;
  studentsInClass?: number;
  position?: string;
  subjects: ReportCardSubject[];
  totalScore: number;
  average: number;
  classTeacherComment?: string;
  headteacherComment?: string;
  showPosition?: boolean;
}

export function ReportCard({ data }: { data: ReportCardData }) {
  return (
    <div className="report-card-sheet report-card-page border-2 border-school-navy rounded-sm">
      {/* Header — matches sample letterhead */}
      <div className="flex items-start gap-3 pb-2 border-b-2 border-school-navy mb-3">
        <Image src={SCHOOL.logoSmall} alt="" width={72} height={72} className="object-contain shrink-0" />
        <div className="flex-1 text-center pt-1">
          <h1 className="text-lg font-black text-school-navy tracking-wide leading-tight">{SCHOOL.name}</h1>
          <p className="text-xs font-bold text-school-navy uppercase tracking-wide">{SCHOOL.addressShort}</p>
          <p className="text-[10px] text-slate-600 mt-0.5">📍 {SCHOOL.address}</p>
          <p className="text-[10px] text-slate-600">✉ {SCHOOL.email}</p>
          <p className="text-[10px] text-slate-600">☎ Tel: {SCHOOL.phones.join(', ')}</p>
        </div>
      </div>

      <div className="flex justify-center mb-3">
        <span className="bg-school-navy text-white text-xs font-bold tracking-widest px-6 py-1.5 rounded-full uppercase">
          Student Termly Report
        </span>
      </div>

      {/* Bio fields + student photo */}
      <div className="flex gap-3 mb-3 items-stretch">
        <div className="shrink-0 w-[72px] h-[90px] border border-school-navy/40 rounded overflow-hidden bg-slate-100 flex items-center justify-center">
          {data.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={data.photoUrl} alt="" className="w-full h-full object-cover" />
          ) : (
            <span className="text-[10px] text-slate-400 text-center px-1">Photo</span>
          )}
        </div>
        <div className="flex-1 grid grid-cols-2 gap-x-6 gap-y-1.5 text-[11px] border border-school-navy/30 rounded-lg px-3 py-2 content-center">
        <div><span className="text-slate-500">Student Name:</span> <strong>{data.studentName}</strong></div>
        <div><span className="text-slate-500">Term:</span> <strong>{data.term}</strong></div>
        <div><span className="text-slate-500">Class:</span> <strong>{data.className}</strong></div>
        <div><span className="text-slate-500">Student in Class:</span> <strong>{data.studentsInClass ?? '—'}</strong></div>
        <div><span className="text-slate-500">Academic Session:</span> <strong>{data.session}</strong></div>
        {data.showPosition !== false && (
          <div><span className="text-slate-500">Position:</span> <strong>{data.position || '—'}</strong></div>
        )}
        {data.admissionNumber && (
          <div className="col-span-2"><span className="text-slate-500">Student ID:</span> <strong className="font-mono">{data.admissionNumber}</strong></div>
        )}
      </div>
      </div>

      {/* Scores table — CA (40) + EXAM (60) as per sample */}
      <table className="mb-3 w-full border-collapse text-[11px]">
        <thead>
          <tr className="bg-school-navy text-white">
            <th className="border border-school-navy px-2 py-1.5 w-8">S/N</th>
            <th className="border border-school-navy px-2 py-1.5 text-left">SUBJECTS</th>
            <th className="border border-school-navy px-2 py-1.5">C.A (40)</th>
            <th className="border border-school-navy px-2 py-1.5">EXAM (60)</th>
            <th className="border border-school-navy px-2 py-1.5">TOTAL (100)</th>
            <th className="border border-school-navy px-2 py-1.5">GRADE</th>
          </tr>
        </thead>
        <tbody>
          {data.subjects.map((s, i) => (
            <tr key={s.subject} className={i % 2 ? 'bg-slate-50' : ''}>
              <td className="border border-slate-300 px-2 py-1 text-center">{i + 1}</td>
              <td className="border border-slate-300 px-2 py-1 text-left font-medium">{s.subject}</td>
              <td className="border border-slate-300 px-2 py-1 text-center">{s.ca}</td>
              <td className="border border-slate-300 px-2 py-1 text-center">{s.exam}</td>
              <td className="border border-slate-300 px-2 py-1 text-center font-semibold">{s.total}</td>
              <td className="border border-slate-300 px-2 py-1 text-center font-bold">{s.grade}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="flex gap-3 mb-3 text-[11px]">
        <div className="flex-1 border border-school-navy rounded px-3 py-1.5 flex items-center gap-2">
          <span className="bg-school-navy text-white text-[10px] font-bold px-2 py-0.5 rounded">TOTAL SCORE</span>
          <strong>{data.totalScore}</strong>
        </div>
        <div className="flex-1 border border-school-navy rounded px-3 py-1.5 flex items-center gap-2">
          <span className="bg-school-navy text-white text-[10px] font-bold px-2 py-0.5 rounded">AVERAGE</span>
          <strong>{data.average.toFixed(1)}</strong>
        </div>
      </div>

      {/* Key to grades */}
      <div className="mb-3">
        <div className="bg-school-navy text-white text-center text-[10px] font-bold py-1 tracking-wide">KEY TO GRADES</div>
        <div className="grid grid-cols-9 border border-school-navy text-[9px] text-center">
          {REPORT_GRADE_KEY.map((g) => (
            <div key={g.grade} className="border-r border-school-navy last:border-r-0 px-0.5 py-1">
              <div className="font-bold">{g.grade}</div>
              <div>{g.range}</div>
              <div className="text-slate-500">{g.remark}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Comments */}
      <div className="grid grid-cols-2 gap-3 mb-3 text-[11px]">
        <div className="border border-school-navy/40 rounded p-2 min-h-[70px]">
          <p className="font-semibold text-school-navy text-[10px] mb-1">Teacher&apos;s Comment:</p>
          <p>{data.classTeacherComment || '…………………………………………'}</p>
          <div className="mt-3 flex gap-4 text-[10px] text-slate-500">
            <span>Sign: ____________</span>
            <span>Date: ____________</span>
          </div>
        </div>
        <div className="border border-school-navy/40 rounded p-2 min-h-[70px]">
          <p className="font-semibold text-school-navy text-[10px] mb-1">Headteacher&apos;s Comment:</p>
          <p>{data.headteacherComment || '…………………………………………'}</p>
          <div className="mt-3 flex gap-4 text-[10px] text-slate-500">
            <span>Sign: ____________</span>
            <span>Date: ____________</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 text-[10px] border-t border-school-navy/30 pt-3">
        <div>
          <p className="font-bold text-school-navy">CLASS TEACHER&apos;S SIGNATURE:</p>
          <p className="mt-4 text-slate-500">Date: _______________</p>
        </div>
        <div>
          <p className="font-bold text-school-navy">HEAD OF SCHOOL SIGNATURE:</p>
          <p className="mt-4 text-slate-500">Date: _______________</p>
        </div>
      </div>

      <p className="text-center text-[9px] text-slate-400 mt-3 italic">{SCHOOL.motto}</p>
    </div>
  );
}
