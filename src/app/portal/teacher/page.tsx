'use client';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { PortalShell } from '@/components/layout/PortalShell';
import type { UserRole, Section } from '@/types';
import { lockedSectionFor, type ElevatedPower } from '@/lib/permissions';
import {
  School,
  Clock,
  ClipboardList,
  FileText,
  Megaphone,
  MessageSquare,
  Users,
  Calendar,
} from 'lucide-react';

type Student = {
  id?: string;
  admissionNumber?: string;
  fullName?: string;
  className?: string;
  conventionalClass?: string;
  islamiyyaClass?: string;
  status?: string;
};

function teacherClassNames(me: Record<string, unknown> | null | undefined): string[] {
  if (!me) return [];
  const names: string[] = [];
  if (me.conventionalClass) names.push(String(me.conventionalClass));
  if (me.islamiyyaClass) names.push(String(me.islamiyyaClass));
  if (me.className) names.push(String(me.className));
  if (Array.isArray(me.classNames)) names.push(...me.classNames.map(String));
  if (me.classes) {
    String(me.classes)
      .split(/[,;|/·]+/)
      .map((s) => s.replace(/^(Con|Isl):\s*/i, '').trim())
      .filter(Boolean)
      .forEach((n) => names.push(n));
  }
  return Array.from(new Set(names.filter(Boolean)));
}

function inClass(s: Student, className: string) {
  return (
    s.className === className ||
    s.conventionalClass === className ||
    s.islamiyyaClass === className
  );
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function isWeekend() {
  const d = new Date().getDay();
  return d === 0 || d === 6;
}

export default function TeacherDashboard() {
  const router = useRouter();
  const [session, setSession] = useState<{
    userId: string;
    role: UserRole;
    fullName: string;
    section?: Section | null;
    grantedPowers?: ElevatedPower[];
  } | null>(null);
  const [myClasses, setMyClasses] = useState<string[]>([]);
  const [studentCount, setStudentCount] = useState(0);
  const [staffAtt, setStaffAtt] = useState({ present: 0, absent: 0, late: 0, leave: 0, total: 0 });
  const [dutyStaff, setDutyStaff] = useState<{ name: string; role?: string }[]>([]);
  const [dutyPrefects, setDutyPrefects] = useState<{ name: string; role?: string }[]>([]);
  const [dutySkipped, setDutySkipped] = useState(false);
  const [announcement, setAnnouncement] = useState<{ title: string; message: string } | null>(null);
  const [examInfo, setExamInfo] = useState<{ label: string; detail: string } | null>(null);
  const [draftResults, setDraftResults] = useState(0);

  useEffect(() => {
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then(async (d) => {
        if (!d.authenticated) {
          router.replace('/login');
          return;
        }
        setSession(d);

        try {
          const today = todayISO();
          const lock = lockedSectionFor(d.role, d.section, d.grantedPowers);
          const attQ = new URLSearchParams({ date: today });
          if (lock) attQ.set('section', lock);
          const dutyQ = new URLSearchParams({ date: today });
          if (lock) dutyQ.set('section', lock);

          const [tRes, sRes, attRes, dutyRes, annRes, examRes, resRes] = await Promise.all([
            fetch('/api/school-data?resource=teachers'),
            fetch('/api/school-data?resource=students'),
            fetch(`/api/staff-attendance?${attQ}`),
            fetch(`/api/duty?${dutyQ}`),
            fetch('/api/announcements'),
            fetch('/api/exams'),
            fetch('/api/results'),
          ]);

          const tData = await tRes.json();
          const sData = await sRes.json();
          const attData = await attRes.json().catch(() => ({ records: [], staff: [] }));
          const dutyData = await dutyRes.json().catch(() => ({ assignments: [] }));
          const annData = await annRes.json().catch(() => ({ announcements: [] }));
          const examData = await examRes.json().catch(() => ({ papers: [] }));
          const resultsData = await resRes.json().catch(() => ({ results: [] }));

          const me = (tData.items || []).find(
            (t: { staffId?: string; id?: string }) =>
              String(t.staffId || t.id).toUpperCase() === String(d.userId).toUpperCase()
          );
          const classes = teacherClassNames(me);
          setMyClasses(classes);

          const students: Student[] = Array.isArray(sData.items) ? sData.items : [];
          const classStudents = students.filter(
            (s) =>
              s.status !== 'inactive' &&
              s.status !== 'withdrawn' &&
              classes.some((c) => inClass(s, c))
          );
          setStudentCount(classStudents.length);

          const staffList = Array.isArray(attData.staff) ? attData.staff : [];
          const records = Array.isArray(attData.records) ? attData.records : [];
          const dayRecs = records.filter((r: { date?: string }) => String(r.date) === today);
          const present = dayRecs.filter((r: { status: string }) => r.status === 'present').length;
          const absent = dayRecs.filter((r: { status: string }) => r.status === 'absent').length;
          const late = dayRecs.filter((r: { status: string }) => r.status === 'late').length;
          const leave = dayRecs.filter((r: { status: string }) =>
            r.status === 'leave' || r.status === 'excused'
          ).length;
          setStaffAtt({
            present,
            absent,
            late,
            leave,
            total: staffList.length || dayRecs.length,
          });

          if (isWeekend()) {
            setDutySkipped(true);
            setDutyStaff([]);
            setDutyPrefects([]);
          } else {
            setDutySkipped(false);
            const assigns = Array.isArray(dutyData.assignments) ? dutyData.assignments : [];
            const active = assigns.filter(
              (a: { status?: string }) => a.status !== 'cancelled' && a.status !== 'replaced'
            );
            setDutyStaff(
              active
                .filter((a: { kind?: string }) => a.kind === 'staff')
                .map((a: { participantName?: string; roleLabel?: string }) => ({
                  name: String(a.participantName || ''),
                  role: a.roleLabel ? String(a.roleLabel) : undefined,
                }))
            );
            setDutyPrefects(
              active
                .filter((a: { kind?: string }) => a.kind === 'student')
                .map((a: { participantName?: string; roleLabel?: string }) => ({
                  name: String(a.participantName || ''),
                  role: a.roleLabel ? String(a.roleLabel) : undefined,
                }))
            );
          }

          const anns = Array.isArray(annData.announcements) ? annData.announcements : [];
          if (anns.length > 0) {
            const latest = [...anns].sort((a: { createdAt?: string }, b: { createdAt?: string }) =>
              String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
            )[0];
            setAnnouncement({
              title: String(latest.title || 'Announcement'),
              message: String(latest.message || ''),
            });
          } else {
            setAnnouncement(null);
          }

          const papers = Array.isArray(examData.papers) ? examData.papers : [];
          const minePapers = papers.filter(
            (p: { teacherId?: string; className?: string }) =>
              p.teacherId === d.userId ||
              (p.className && classes.includes(String(p.className)))
          );
          if (minePapers.length > 0) {
            const open = minePapers.filter((p: { status?: string }) =>
              ['draft', 'submitted', 'returned'].includes(String(p.status))
            );
            const next = open[0] || minePapers[0];
            setExamInfo({
              label: String(next.subject || 'Exam paper'),
              detail: `${next.className || ''} · ${next.status || ''}`.trim(),
            });
          } else {
            setExamInfo(null);
          }

          const results = Array.isArray(resultsData.results) ? resultsData.results : [];
          setDraftResults(
            results.filter(
              (r: { status?: string; teacherId?: string }) =>
                (r.teacherId === d.userId || !r.teacherId) &&
                (r.status === 'draft' || r.status === 'rejected')
            ).length
          );
        } catch {
          /* leave zeros */
        }
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  const attPct = useMemo(() => {
    if (!staffAtt.total) return { present: 0, absent: 0, late: 0 };
    const t = staffAtt.total;
    return {
      present: Math.round((staffAtt.present / t) * 100),
      absent: Math.round((staffAtt.absent / t) * 100),
      late: Math.round((staffAtt.late / t) * 100),
    };
  }, [staffAtt]);

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-400">Loading...</div>
    );
  }

  const previewMsg = announcement
    ? announcement.message.length > 90
      ? announcement.message.slice(0, 90) + '…'
      : announcement.message
    : '';

  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Dashboard">
      <div className="space-y-5">
        <div className="bg-gradient-to-r from-school-navy to-slate-800 rounded-xl p-5 text-white">
          <h2 className="text-xl font-bold">Welcome, {session.fullName}</h2>
          <p className="text-white/70 text-sm mt-1">
            {myClasses.length > 0 ? myClasses.join(' · ') : 'Class teacher portal'}
          </p>
        </div>

        {announcement && (
          <Link
            href="/portal/teacher/announcements"
            className="block bg-amber-50 border border-amber-200 rounded-xl px-4 py-3"
          >
            <div className="flex items-start gap-2">
              <Megaphone size={16} className="text-amber-700 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-amber-900">{announcement.title}</p>
                <p className="text-sm text-amber-800/90 mt-0.5">{previewMsg}</p>
              </div>
            </div>
          </Link>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Link
            href="/portal/teacher/classes"
            className="bg-white rounded-xl border p-5 hover:border-school-navy hover:shadow-md transition"
          >
            <div className="flex justify-between items-start">
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">My Class</p>
                <p className="text-3xl font-bold text-school-navy mt-1">{studentCount}</p>
                <p className="text-xs text-slate-500 mt-1">
                  {myClasses.length ? myClasses.join(', ') : 'No class assigned'}
                </p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-blue-600 flex items-center justify-center">
                <Users size={20} className="text-white" />
              </div>
            </div>
          </Link>

          <Link
            href="/portal/teacher/attendance"
            className="bg-white rounded-xl border p-5 hover:border-school-navy hover:shadow-md transition"
          >
            <div className="flex justify-between items-start mb-3">
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">Staff attendance today</p>
                <p className="text-sm font-semibold text-school-navy mt-1">
                  {staffAtt.present + staffAtt.late}/{staffAtt.total || 0} marked in
                </p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-emerald-600 flex items-center justify-center">
                <Clock size={20} className="text-white" />
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs">
                <span className="w-14 text-slate-500">Present</span>
                <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${attPct.present}%` }} />
                </div>
                <span className="w-6 text-right text-slate-600">{staffAtt.present}</span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="w-14 text-slate-500">Late</span>
                <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-amber-400 rounded-full" style={{ width: `${attPct.late}%` }} />
                </div>
                <span className="w-6 text-right text-slate-600">{staffAtt.late}</span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="w-14 text-slate-500">Absent</span>
                <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-red-400 rounded-full" style={{ width: `${attPct.absent}%` }} />
                </div>
                <span className="w-6 text-right text-slate-600">{staffAtt.absent}</span>
              </div>
            </div>
          </Link>

          <Link
            href="/portal/duty"
            className="bg-white rounded-xl border p-5 hover:border-school-navy hover:shadow-md transition"
          >
            <div className="flex justify-between items-start mb-2">
              <p className="text-xs uppercase tracking-wide text-slate-500">Duty today</p>
              <div className="w-10 h-10 rounded-lg bg-amber-600 flex items-center justify-center">
                <ClipboardList size={20} className="text-white" />
              </div>
            </div>
            {dutySkipped ? (
              <p className="text-sm text-slate-500 mt-2">No duty on weekend (Conventional)</p>
            ) : (
              <div className="space-y-2 text-sm">
                <div>
                  <p className="text-xs font-medium text-slate-400">Staff</p>
                  {dutyStaff.length === 0 ? (
                    <p className="text-slate-400">—</p>
                  ) : (
                    dutyStaff.map((s, i) => (
                      <p key={i} className="font-medium text-school-navy">
                        {s.name}
                        {s.role ? <span className="text-slate-400 font-normal"> · {s.role}</span> : null}
                      </p>
                    ))
                  )}
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-400">Prefect</p>
                  {dutyPrefects.length === 0 ? (
                    <p className="text-slate-400">—</p>
                  ) : (
                    dutyPrefects.map((s, i) => (
                      <p key={i} className="font-medium text-school-navy">
                        {s.name}
                        {s.role ? <span className="text-slate-400 font-normal"> · {s.role}</span> : null}
                      </p>
                    ))
                  )}
                </div>
              </div>
            )}
          </Link>

          <Link
            href="/portal/teacher/exams"
            className="bg-white rounded-xl border p-5 hover:border-school-navy hover:shadow-md transition"
          >
            <div className="flex justify-between items-start">
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">Examinations</p>
                {examInfo ? (
                  <>
                    <p className="text-base font-semibold text-school-navy mt-1">{examInfo.label}</p>
                    <p className="text-xs text-slate-500 mt-0.5 capitalize">{examInfo.detail}</p>
                  </>
                ) : (
                  <p className="text-sm text-slate-500 mt-2">No exam set yet</p>
                )}
              </div>
              <div className="w-10 h-10 rounded-lg bg-violet-600 flex items-center justify-center">
                <FileText size={20} className="text-white" />
              </div>
            </div>
          </Link>

          <Link
            href="/portal/teacher/results"
            className="bg-white rounded-xl border p-5 hover:border-school-navy hover:shadow-md transition"
          >
            <div className="flex justify-between items-start">
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">Results</p>
                <p className="text-3xl font-bold text-school-navy mt-1">{draftResults}</p>
                <p className="text-xs text-slate-500 mt-1">Draft / returned to fix</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-indigo-600 flex items-center justify-center">
                <Calendar size={20} className="text-white" />
              </div>
            </div>
          </Link>

          <Link
            href="/portal/requests"
            className="bg-white rounded-xl border p-5 hover:border-school-navy hover:shadow-md transition"
          >
            <div className="flex justify-between items-start">
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">Feedback</p>
                <p className="text-sm font-semibold text-school-navy mt-2">Inbox</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-rose-600 flex items-center justify-center">
                <MessageSquare size={20} className="text-white" />
              </div>
            </div>
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <Link
            href="/portal/teacher/classes"
            className="inline-flex items-center gap-2 text-sm text-school-navy font-medium bg-white border rounded-lg px-4 py-3 hover:border-school-navy"
          >
            <School size={16} /> Open My Class
          </Link>
          <Link
            href="/portal/teacher/timetable"
            className="inline-flex items-center gap-2 text-sm text-school-navy font-medium bg-white border rounded-lg px-4 py-3 hover:border-school-navy"
          >
            <Calendar size={16} /> My Class Timetable
          </Link>
        </div>
      </div>
    </PortalShell>
  );
}
