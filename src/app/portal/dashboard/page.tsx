'use client';
import { useEffect, useState, useMemo, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { PortalShell } from '@/components/layout/PortalShell';
import {
  Users,
  UserPlus,
  GraduationCap,
  School,
  CreditCard,
  Wallet,
  FileText,
  CheckCircle,
  TrendingUp,
  AlertCircle,
  Clock,
  Search,
  FileSpreadsheet,
  X,
  Pencil,
} from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import type { UserRole, Section } from '@/types';
import { lockedSectionFor, type ElevatedPower } from '@/lib/permissions';
import {
  computeFeeSummary,
  defaultPackages,
  isDemoStudentName,
  type FeePkg,
  type StudentLike,
  type PaymentLike,
} from '@/lib/fee-collection';

function Card({
  title,
  value,
  icon: Icon,
  color,
  href,
  subtitle,
}: {
  title: string;
  value: string | number;
  icon: React.ElementType;
  color: string;
  href?: string;
  subtitle?: string;
}) {
  const inner = (
    <div
      className={`bg-white rounded-xl border border-slate-200 p-5 shadow-sm ${href ? 'hover:border-school-navy hover:shadow-md transition cursor-pointer' : ''}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-lg font-bold text-slate-800 leading-snug">{title}</p>
          <p className="text-2xl font-bold text-slate-900 mt-2 tracking-tight">{value}</p>
          {subtitle ? <p className="text-sm text-slate-500 mt-1.5 leading-snug">{subtitle}</p> : null}
        </div>
        <div className={`w-11 h-11 shrink-0 rounded-lg flex items-center justify-center ${color}`}>
          <Icon size={22} className="text-white" />
        </div>
      </div>
    </div>
  );
  if (href) return <Link href={href}>{inner}</Link>;
  return inner;
}

type StudentRow = StudentLike & {
  id: string;
  gender?: string;
  status?: string;
  category?: string;
  parentName?: string;
  parentPhone?: string;
  phone?: string;
  dateOfBirth?: string;
  address?: string;
  photoUrl?: string;
  isPrefect?: boolean;
  admissionDate?: string;
};

type StaffRow = {
  id: string;
  staffId?: string;
  fullName: string;
  gender?: string;
  roleTag?: string;
  jobTitle?: string;
  section?: string;
  className?: string;
  conventionalClass?: string;
  islamiyyaClass?: string;
  phone?: string;
  qualification?: string;
  bankName?: string;
  accountName?: string;
  accountNumber?: string;
  basicSalary?: number;
  status?: string;
  photoUrl?: string;
};

type ExpenseRow = { amount?: number };

type SearchHit =
  | { kind: 'student'; data: StudentRow }
  | { kind: 'staff'; data: StaffRow };

function stripDemos(items: StudentRow[]): StudentRow[] {
  return items.filter((s) => {
    const cls = [s.className, s.conventionalClass, s.islamiyyaClass].filter(Boolean).join(' ');
    return !isDemoStudentName(s.fullName, s.admissionNumber, cls);
  });
}

function intakeLabel(category?: string) {
  return category === 'returning' ? 'Returning' : 'New intake';
}

export default function DashboardPage() {
  const router = useRouter();
  const [session, setSession] = useState<{
    userId: string;
    role: UserRole;
    fullName: string;
    section?: Section | null;
    grantedPowers?: ElevatedPower[];
  } | null>(null);
  const [q, setQ] = useState('');
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [payments, setPayments] = useState<PaymentLike[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRow[]>([]);
  const [teachers, setTeachers] = useState<StaffRow[]>([]);
  const [classes, setClasses] = useState<unknown[]>([]);
  const [packages, setPackages] = useState<FeePkg[]>(defaultPackages());
  const [islFee, setIslFee] = useState(5000);
  const [admissionsCount, setAdmissionsCount] = useState(0);
  const [selected, setSelected] = useState<SearchHit | null>(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');
  const [sessionLabel, setSessionLabel] = useState('');
  const [termLabel, setTermLabel] = useState('');
  const [staffAtt, setStaffAtt] = useState({ present: 0, late: 0, absent: 0, total: 0 });

  // Student edit fields
  const [sFullName, setSFullName] = useState('');
  const [sGender, setSGender] = useState('male');
  const [sCategory, setSCategory] = useState('fresh_intake');
  const [sStatus, setSStatus] = useState('active');
  const [sParentName, setSParentName] = useState('');
  const [sParentPhone, setSParentPhone] = useState('');
  const [sPhone, setSPhone] = useState('');
  const [sDob, setSDob] = useState('');
  const [sAddress, setSAddress] = useState('');
  const [sPhoto, setSPhoto] = useState('');

  // Staff edit fields
  const [tFullName, setTFullName] = useState('');
  const [tGender, setTGender] = useState('male');
  const [tPhone, setTPhone] = useState('');
  const [tQual, setTQual] = useState('');
  const [tBank, setTBank] = useState('');
  const [tAccName, setTAccName] = useState('');
  const [tAccNo, setTAccNo] = useState('');
  const [tSalary, setTSalary] = useState('');
  const [tStatus, setTStatus] = useState('active');

  useEffect(() => {
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then(async (data) => {
        if (!data.authenticated) {
          router.replace('/login');
          return;
        }
        if (data.role === 'parent') {
          router.replace('/portal/parent');
          return;
        }
        if (data.role === 'student') {
          router.replace('/portal/student');
          return;
        }
        if (data.role === 'teacher') {
          router.replace('/portal/teacher');
          return;
        }
        setSession(data);

        if (['super_admin', 'school_admin', 'staff_admin', 'proprietor'].includes(data.role)) {
          try {
            const today = new Date().toISOString().slice(0, 10);
            const showFinance = data.role === 'super_admin' || data.role === 'proprietor';
            const lock = lockedSectionFor(data.role, data.section, data.grantedPowers);
            const attQ = new URLSearchParams({ date: today });
            if (lock) attQ.set('section', lock);

            const fetches: Promise<Response>[] = [
              fetch('/api/school-data?resource=students'),
              fetch('/api/school-data?resource=teachers'),
              fetch('/api/school-data?resource=classes'),
              fetch('/api/sessions'),
              fetch(`/api/staff-attendance?${attQ}`),
              fetch('/api/admissions'),
            ];
            if (showFinance) {
              fetches.push(
                fetch('/api/school-data?resource=payments'),
                fetch('/api/school-data?resource=expenses'),
                fetch('/api/school-data?resource=fees')
              );
            }
            const results = await Promise.all(fetches);
            const sData = await results[0].json();
            const tData = await results[1].json();
            const cData = await results[2].json();
            const sessData = await results[3].json();
            const attData = await results[4].json().catch(() => ({ records: [], staff: [] }));
            const admData = await results[5].json().catch(() => ({ applications: [] }));

            let items: StudentRow[] = Array.isArray(sData.items) ? sData.items : [];
            if (['super_admin', 'school_admin'].includes(data.role)) {
              const cleaned = stripDemos(items);
              if (cleaned.length !== items.length) {
                items = cleaned;
                await fetch('/api/school-data', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ resource: 'students', items: cleaned }),
                });
              }
            } else {
              items = stripDemos(items);
            }
            if (lock) {
              items = items.filter(
                (s) =>
                  s.section === lock ||
                  s.section === 'both' ||
                  (!s.section && lock === 'conventional')
              );
            }
            setStudents(items);

            let teacherList: StaffRow[] = Array.isArray(tData.items) ? tData.items : [];
            let classList = Array.isArray(cData.items) ? cData.items : [];
            if (lock) {
              teacherList = teacherList.filter(
                (t) => t.section === lock || t.section === 'both' || !t.section
              );
              classList = classList.filter((c: { section?: string }) => c.section === lock);
            }
            setTeachers(teacherList);
            setClasses(classList);
            setSessionLabel(sessData.currentSessionName || '');
            setTermLabel(sessData.currentTermName || '');
            const apps = Array.isArray(admData.applications) ? admData.applications : [];
            setAdmissionsCount(
              apps.filter((a: { status?: string }) => a.status !== 'enrolled' && a.status !== 'rejected')
                .length
            );

            if (showFinance && results.length >= 9) {
              const pData = await results[6].json();
              const eData = await results[7].json();
              const fData = await results[8].json().catch(() => ({}));
              if (Array.isArray(pData.items)) setPayments(pData.items);
              if (Array.isArray(eData.items)) setExpenses(eData.items);
              if (fData.data?.packages?.length) setPackages(fData.data.packages);
              if (fData.data?.islamiyyaFee != null) setIslFee(Number(fData.data.islamiyyaFee) || 5000);
            }

            const staffList = Array.isArray(attData.staff) ? attData.staff : [];
            const dayRecs = Array.isArray(attData.records)
              ? attData.records.filter((r: { date?: string }) => String(r.date) === today)
              : [];
            setStaffAtt({
              present: dayRecs.filter((r: { status: string }) => r.status === 'present').length,
              late: dayRecs.filter((r: { status: string }) => r.status === 'late').length,
              absent: dayRecs.filter((r: { status: string }) => r.status === 'absent').length,
              total: staffList.length,
            });
          } catch {
            /* zeros */
          }
        }
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  const showFinance =
    session?.role === 'super_admin' || session?.role === 'proprietor';

  const canEditProfile =
    session?.role === 'super_admin' ||
    session?.role === 'school_admin' ||
    session?.role === 'staff_admin';

  const feeSummary = useMemo(
    () =>
      showFinance
        ? computeFeeSummary(students, payments, packages, islFee)
        : {
            byClass: [],
            conventional: { expected: 0, collected: 0, outstanding: 0, students: 0, formFees: 0 },
            islamiyya: { expected: 0, collected: 0, outstanding: 0, students: 0, formFees: 0 },
            school: { expected: 0, collected: 0, outstanding: 0, students: 0, formFees: 0 },
          },
    [students, payments, packages, islFee, showFinance]
  );

  const stats = useMemo(() => {
    const activeStudents = students.filter((s) => s.status !== 'inactive' && s.status !== 'withdrawn');
    const expensesTotal = expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    const denom = staffAtt.total || 0;
    const inCount = staffAtt.present + staffAtt.late;
    const attendanceRate = denom > 0 ? Math.round((inCount / denom) * 100) : 0;
    return {
      totalStudents: activeStudents.length,
      newAdmissions: admissionsCount,
      activeTeachers: teachers.length,
      currentClasses: classes.length,
      feesCollected: feeSummary.school.collected,
      outstandingFees: feeSummary.school.outstanding,
      feesExpected: feeSummary.school.expected,
      formFees: feeSummary.school.formFees,
      expenses: expensesTotal,
      pendingResults: 0,
      approvedResults: 0,
      attendanceRate,
    };
  }, [students, expenses, teachers, classes, staffAtt, admissionsCount, feeSummary]);

  const results = useMemo((): SearchHit[] => {
    const term = q.trim().toLowerCase();
    if (!term || term.length < 2) return [];
    const stuHits: SearchHit[] = students
      .filter((s) => {
        const name = (s.fullName || '').toLowerCase();
        const adm = (s.admissionNumber || '').toLowerCase();
        return name.includes(term) || adm.includes(term);
      })
      .slice(0, 8)
      .map((data) => ({ kind: 'student' as const, data }));
    const staffHits: SearchHit[] = teachers
      .filter((t) => {
        const name = (t.fullName || '').toLowerCase();
        const id = String(t.staffId || t.id || '').toLowerCase();
        return name.includes(term) || id.includes(term);
      })
      .slice(0, 8)
      .map((data) => ({ kind: 'staff' as const, data }));
    return [...stuHits, ...staffHits].slice(0, 12);
  }, [q, students, teachers]);

  function feeStatus(s: StudentRow) {
    const adm = s.admissionNumber || s.id;
    const paid = payments
      .filter((p) => p.admissionNumber === adm || p.studentId === s.id || p.studentId === adm)
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    return { paid };
  }

  function openHit(hit: SearchHit) {
    setSelected(hit);
    setEditing(false);
    setSaveMsg('');
    if (hit.kind === 'student') {
      const s = hit.data;
      setSFullName(s.fullName || '');
      setSGender(s.gender || 'male');
      setSCategory(s.category === 'returning' ? 'returning' : 'fresh_intake');
      setSStatus(s.status || 'active');
      setSParentName(s.parentName || '');
      setSParentPhone(s.parentPhone || '');
      setSPhone(s.phone || '');
      setSDob(s.dateOfBirth || '');
      setSAddress(s.address || '');
      setSPhoto(s.photoUrl || '');
    } else {
      const t = hit.data;
      setTFullName(t.fullName || '');
      setTGender(t.gender || 'male');
      setTPhone(t.phone || '');
      setTQual(t.qualification || '');
      setTBank(t.bankName || '');
      setTAccName(t.accountName || '');
      setTAccNo(t.accountNumber || '');
      setTSalary(t.basicSalary != null ? String(t.basicSalary) : '');
      setTStatus(t.status || 'active');
    }
  }

  async function saveStudentProfile(e: FormEvent) {
    e.preventDefault();
    if (!selected || selected.kind !== 'student' || !canEditProfile) return;
    if (!sFullName.trim()) return;
    setSaving(true);
    setSaveMsg('');
    const id = selected.data.id;
    const next = students.map((s) =>
      s.id === id
        ? {
            ...s,
            fullName: sFullName.trim(),
            gender: sGender,
            category: sCategory,
            status: sStatus,
            parentName: sParentName.trim() || undefined,
            parentPhone: sParentPhone.trim() || undefined,
            phone: sPhone.trim() || undefined,
            dateOfBirth: sDob || undefined,
            address: sAddress.trim() || undefined,
            photoUrl: sPhoto || s.photoUrl || undefined,
          }
        : s
    );
    try {
      await fetch('/api/school-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resource: 'students', items: next }),
      });
      if (sPhoto && sPhoto.startsWith('data:image/')) {
        try {
          await fetch('/api/photos', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ personKey: selected.data.admissionNumber, photoUrl: sPhoto }),
          });
        } catch { /* ignore */ }
      }
      setStudents(next);
      const updated = next.find((s) => s.id === id);
      if (updated) setSelected({ kind: 'student', data: updated });
      setEditing(false);
      setSaveMsg('Saved');
    } catch {
      setSaveMsg('Could not save');
    }
    setSaving(false);
  }

  async function saveStaffProfile(e: FormEvent) {
    e.preventDefault();
    if (!selected || selected.kind !== 'staff' || !canEditProfile) return;
    if (!tFullName.trim()) return;
    setSaving(true);
    setSaveMsg('');
    const id = selected.data.id;
    const next = teachers.map((t) =>
      t.id === id
        ? {
            ...t,
            fullName: tFullName.trim(),
            gender: tGender,
            phone: tPhone.trim() || undefined,
            qualification: tQual.trim() || undefined,
            bankName: tBank.trim() || undefined,
            accountName: tAccName.trim() || undefined,
            accountNumber: tAccNo.trim() || undefined,
            basicSalary: tSalary ? Number(tSalary) || 0 : t.basicSalary,
            status: tStatus,
          }
        : t
    );
    try {
      await fetch('/api/school-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resource: 'teachers', items: next }),
      });
      setTeachers(next);
      const updated = next.find((t) => t.id === id);
      if (updated) setSelected({ kind: 'staff', data: updated });
      setEditing(false);
      setSaveMsg('Saved');
    } catch {
      setSaveMsg('Could not save');
    }
    setSaving(false);
  }

  function onPhotoFile(file: File | null) {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => setSPhoto(String(reader.result || ''));
    reader.readAsDataURL(file);
  }

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-400">Loading...</div>
    );
  }

  const net = stats.feesCollected - stats.expenses;
  const canWrite = ['super_admin', 'school_admin', 'staff_admin'].includes(session.role);
  const headerSub =
    sessionLabel || termLabel ? [sessionLabel, termLabel].filter(Boolean).join(' · ') : '';

  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Dashboard">
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-school-navy to-school-navy-600 rounded-xl p-6 text-white">
          <h2 className="text-xl font-bold">Welcome, {session.fullName}</h2>
          {headerSub ? <p className="text-white/70 text-sm mt-1">{headerSub}</p> : null}
        </div>

        {canWrite && (
          <div className="bg-white rounded-xl border p-4 space-y-3">
            <label className="block text-base font-semibold text-school-navy">Find student or staff</label>
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setSelected(null);
                  setEditing(false);
                }}
                placeholder="Name, admission no, or staff ID"
                className="w-full border rounded-lg pl-9 pr-3 py-2.5 text-sm"
              />
            </div>
            {results.length > 0 && !selected && (
              <ul className="border rounded-lg divide-y max-h-56 overflow-y-auto">
                {results.map((hit) => {
                  const key =
                    hit.kind === 'student'
                      ? hit.data.id || hit.data.admissionNumber
                      : hit.data.id || hit.data.staffId;
                  const label =
                    hit.kind === 'student'
                      ? hit.data.fullName
                      : hit.data.fullName;
                  const sub =
                    hit.kind === 'student'
                      ? hit.data.admissionNumber
                      : hit.data.staffId || hit.data.id;
                  return (
                    <li key={`${hit.kind}-${key}`}>
                      <button
                        type="button"
                        onClick={() => openHit(hit)}
                        className="w-full text-left px-3 py-2.5 text-sm hover:bg-slate-50"
                      >
                        <span className="font-medium">{label}</span>
                        <span className="text-slate-400 text-xs ml-2 font-mono">{sub}</span>
                        <span className="text-xs text-slate-400 ml-2">
                          {hit.kind === 'student' ? 'Student' : 'Staff'}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            {selected && selected.kind === 'student' && (
              <div className="border rounded-lg p-4 bg-slate-50 space-y-3 text-sm">
                <div className="flex justify-between items-start gap-2">
                  <div className="flex gap-3 items-start">
                    {selected.data.photoUrl || sPhoto ? (
                      <img
                        src={editing ? sPhoto || selected.data.photoUrl : selected.data.photoUrl}
                        alt=""
                        className="w-14 h-14 rounded-full object-cover border"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-full bg-slate-200 border flex items-center justify-center text-slate-400 text-xs">
                        Photo
                      </div>
                    )}
                    <div>
                      <p className="font-bold text-school-navy text-base">{selected.data.fullName}</p>
                      <p className="font-mono text-xs text-slate-500">{selected.data.admissionNumber}</p>
                      <p className="text-xs text-slate-500 mt-0.5">Student</p>
                    </div>
                  </div>
                  <div className="flex gap-2 items-center shrink-0">
                    {canEditProfile && !editing && (
                      <button
                        type="button"
                        onClick={() => setEditing(true)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-school-navy border rounded-lg px-2 py-1"
                      >
                        <Pencil size={12} /> Edit
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setSelected(null);
                        setEditing(false);
                      }}
                      className="text-slate-400 hover:text-slate-600"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>

                {saveMsg && <p className="text-green-700 text-xs font-medium">{saveMsg}</p>}

                {!editing ? (
                  <div className="grid sm:grid-cols-2 gap-x-4 gap-y-1.5">
                    <p>
                      <span className="text-slate-500">Gender:</span>{' '}
                      <span className="capitalize">{selected.data.gender || '—'}</span>
                    </p>
                    <p>
                      <span className="text-slate-500">Status:</span>{' '}
                      <span className="capitalize">{selected.data.status || 'active'}</span>
                    </p>
                    <p>
                      <span className="text-slate-500">Intake:</span> {intakeLabel(selected.data.category)}
                    </p>
                    <p>
                      <span className="text-slate-500">Class:</span>{' '}
                      {selected.data.className ||
                        selected.data.conventionalClass ||
                        selected.data.islamiyyaClass ||
                        '—'}
                    </p>
                    <p>
                      <span className="text-slate-500">Section:</span>{' '}
                      <span className="capitalize">{selected.data.section || '—'}</span>
                    </p>
                    <p>
                      <span className="text-slate-500">DOB:</span> {selected.data.dateOfBirth || '—'}
                    </p>
                    <p className="sm:col-span-2">
                      <span className="text-slate-500">Parent:</span> {selected.data.parentName || '—'}
                    </p>
                    <p>
                      <span className="text-slate-500">Parent phone:</span>{' '}
                      {selected.data.parentPhone || '—'}
                    </p>
                    <p>
                      <span className="text-slate-500">Phone:</span> {selected.data.phone || '—'}
                    </p>
                    <p className="sm:col-span-2">
                      <span className="text-slate-500">Address:</span> {selected.data.address || '—'}
                    </p>
                    {showFinance && (
                      <p className="sm:col-span-2">
                        <span className="text-slate-500">Fees paid:</span>{' '}
                        <span className="font-semibold">{formatCurrency(feeStatus(selected.data).paid)}</span>
                      </p>
                    )}
                  </div>
                ) : (
                  <form onSubmit={saveStudentProfile} className="space-y-2">
                    <div className="flex gap-2 items-center">
                      <label className="text-xs border rounded-lg px-2 py-1 cursor-pointer">
                        Photo
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => onPhotoFile(e.target.files?.[0] || null)}
                        />
                      </label>
                    </div>
                    <input
                      required
                      value={sFullName}
                      onChange={(e) => setSFullName(e.target.value)}
                      placeholder="Full name"
                      className="w-full border rounded-lg px-3 py-2 text-sm"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={sGender}
                        onChange={(e) => setSGender(e.target.value)}
                        className="border rounded-lg px-3 py-2 text-sm"
                      >
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                      </select>
                      <select
                        value={sCategory}
                        onChange={(e) => setSCategory(e.target.value)}
                        className="border rounded-lg px-3 py-2 text-sm"
                      >
                        <option value="fresh_intake">New intake</option>
                        <option value="returning">Returning</option>
                      </select>
                    </div>
                    <select
                      value={sStatus}
                      onChange={(e) => setSStatus(e.target.value)}
                      className="w-full border rounded-lg px-3 py-2 text-sm"
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                      <option value="withdrawn">Withdrawn</option>
                    </select>
                    <input
                      value={sParentName}
                      onChange={(e) => setSParentName(e.target.value)}
                      placeholder="Parent / guardian"
                      className="w-full border rounded-lg px-3 py-2 text-sm"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        value={sParentPhone}
                        onChange={(e) => setSParentPhone(e.target.value)}
                        placeholder="Parent phone"
                        className="border rounded-lg px-3 py-2 text-sm"
                      />
                      <input
                        value={sPhone}
                        onChange={(e) => setSPhone(e.target.value)}
                        placeholder="Student phone"
                        className="border rounded-lg px-3 py-2 text-sm"
                      />
                    </div>
                    <input
                      type="date"
                      value={sDob}
                      onChange={(e) => setSDob(e.target.value)}
                      className="w-full border rounded-lg px-3 py-2 text-sm"
                    />
                    <input
                      value={sAddress}
                      onChange={(e) => setSAddress(e.target.value)}
                      placeholder="Address"
                      className="w-full border rounded-lg px-3 py-2 text-sm"
                    />
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        disabled={saving}
                        className="flex-1 bg-school-navy text-white rounded-lg py-2 text-sm font-semibold disabled:opacity-60"
                      >
                        {saving ? 'Saving…' : 'Save'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditing(false)}
                        className="px-3 border rounded-lg text-sm"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {selected && selected.kind === 'staff' && (
              <div className="border rounded-lg p-4 bg-slate-50 space-y-3 text-sm">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <p className="font-bold text-school-navy text-base">{selected.data.fullName}</p>
                    <p className="font-mono text-xs text-slate-500">
                      {selected.data.staffId || selected.data.id}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 capitalize">
                      {selected.data.roleTag || selected.data.jobTitle || 'Staff'}
                    </p>
                  </div>
                  <div className="flex gap-2 items-center shrink-0">
                    {canEditProfile && !editing && (
                      <button
                        type="button"
                        onClick={() => setEditing(true)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-school-navy border rounded-lg px-2 py-1"
                      >
                        <Pencil size={12} /> Edit
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setSelected(null);
                        setEditing(false);
                      }}
                      className="text-slate-400 hover:text-slate-600"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>

                {saveMsg && <p className="text-green-700 text-xs font-medium">{saveMsg}</p>}

                {!editing ? (
                  <div className="grid sm:grid-cols-2 gap-x-4 gap-y-1.5">
                    <p>
                      <span className="text-slate-500">Gender:</span>{' '}
                      <span className="capitalize">{selected.data.gender || '—'}</span>
                    </p>
                    <p>
                      <span className="text-slate-500">Status:</span>{' '}
                      <span className="capitalize">{selected.data.status || 'active'}</span>
                    </p>
                    <p>
                      <span className="text-slate-500">Section:</span>{' '}
                      <span className="capitalize">{selected.data.section || '—'}</span>
                    </p>
                    <p>
                      <span className="text-slate-500">Class:</span>{' '}
                      {selected.data.className ||
                        selected.data.conventionalClass ||
                        selected.data.islamiyyaClass ||
                        '—'}
                    </p>
                    <p>
                      <span className="text-slate-500">Phone:</span> {selected.data.phone || '—'}
                    </p>
                    <p>
                      <span className="text-slate-500">Qualification:</span>{' '}
                      {selected.data.qualification || '—'}
                    </p>
                    <p>
                      <span className="text-slate-500">Bank:</span> {selected.data.bankName || '—'}
                    </p>
                    <p>
                      <span className="text-slate-500">Account name:</span>{' '}
                      {selected.data.accountName || '—'}
                    </p>
                    <p>
                      <span className="text-slate-500">Account no:</span>{' '}
                      {selected.data.accountNumber || '—'}
                    </p>
                    {showFinance && (
                      <p>
                        <span className="text-slate-500">Basic salary:</span>{' '}
                        {selected.data.basicSalary != null
                          ? formatCurrency(Number(selected.data.basicSalary))
                          : '—'}
                      </p>
                    )}
                  </div>
                ) : (
                  <form onSubmit={saveStaffProfile} className="space-y-2">
                    <input
                      required
                      value={tFullName}
                      onChange={(e) => setTFullName(e.target.value)}
                      placeholder="Full name"
                      className="w-full border rounded-lg px-3 py-2 text-sm"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={tGender}
                        onChange={(e) => setTGender(e.target.value)}
                        className="border rounded-lg px-3 py-2 text-sm"
                      >
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                      </select>
                      <select
                        value={tStatus}
                        onChange={(e) => setTStatus(e.target.value)}
                        className="border rounded-lg px-3 py-2 text-sm"
                      >
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                      </select>
                    </div>
                    <input
                      value={tPhone}
                      onChange={(e) => setTPhone(e.target.value)}
                      placeholder="Phone"
                      className="w-full border rounded-lg px-3 py-2 text-sm"
                    />
                    <input
                      value={tQual}
                      onChange={(e) => setTQual(e.target.value)}
                      placeholder="Qualification"
                      className="w-full border rounded-lg px-3 py-2 text-sm"
                    />
                    <input
                      value={tBank}
                      onChange={(e) => setTBank(e.target.value)}
                      placeholder="Bank name"
                      className="w-full border rounded-lg px-3 py-2 text-sm"
                    />
                    <input
                      value={tAccName}
                      onChange={(e) => setTAccName(e.target.value)}
                      placeholder="Account name"
                      className="w-full border rounded-lg px-3 py-2 text-sm"
                    />
                    <input
                      value={tAccNo}
                      onChange={(e) => setTAccNo(e.target.value)}
                      placeholder="Account number"
                      className="w-full border rounded-lg px-3 py-2 text-sm"
                    />
                    {showFinance && (
                      <input
                        value={tSalary}
                        onChange={(e) => setTSalary(e.target.value)}
                        placeholder="Basic salary"
                        type="number"
                        className="w-full border rounded-lg px-3 py-2 text-sm"
                      />
                    )}
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        disabled={saving}
                        className="flex-1 bg-school-navy text-white rounded-lg py-2 text-sm font-semibold disabled:opacity-60"
                      >
                        {saving ? 'Saving…' : 'Save'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditing(false)}
                        className="px-3 border rounded-lg text-sm"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card title="Total Students" value={stats.totalStudents} icon={Users} color="bg-blue-600" href="/portal/students" />
          <Card
            title="Staff attendance today"
            value={stats.attendanceRate ? `${stats.attendanceRate}%` : '0%'}
            subtitle={`P ${staffAtt.present} · L ${staffAtt.late} · A ${staffAtt.absent}`}
            icon={Clock}
            color="bg-teal-600"
            href="/portal/staff-attendance"
          />
          <Card title="Open Admissions" value={stats.newAdmissions} icon={UserPlus} color="bg-emerald-600" href="/portal/admissions" />
          <Card title="Active Teachers" value={stats.activeTeachers} icon={GraduationCap} color="bg-violet-600" href="/portal/teachers" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card title="Current Classes" value={stats.currentClasses} icon={School} color="bg-amber-600" href="/portal/classes" />
          <Card title="Pending Results" value={stats.pendingResults} icon={FileText} color="bg-yellow-500" href="/portal/academic/results" />
          <Card title="Approved Results" value={stats.approvedResults} icon={CheckCircle} color="bg-teal-600" href="/portal/academic/results" />
        </div>

        {showFinance && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card
                title="Fees Expected"
                value={formatCurrency(stats.feesExpected)}
                icon={CreditCard}
                color="bg-sky-600"
                href="/portal/finance/collection"
              />
              <Card
                title="Form Fees"
                value={formatCurrency(stats.formFees)}
                icon={FileSpreadsheet}
                color="bg-cyan-700"
                href="/portal/finance/collection"
              />
              <Card
                title="Fees Collected"
                value={formatCurrency(stats.feesCollected)}
                icon={CreditCard}
                color="bg-green-600"
                href="/portal/finance/collection"
              />
              <Card
                title="Outstanding Fees"
                value={formatCurrency(stats.outstandingFees)}
                icon={AlertCircle}
                color="bg-orange-500"
                href="/portal/finance/collection"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card
                title="School Expenses"
                value={formatCurrency(stats.expenses)}
                icon={Wallet}
                color="bg-rose-600"
                href="/portal/finance/expenses"
              />
              <Card
                title="Conventional outstanding"
                value={formatCurrency(feeSummary.conventional.outstanding)}
                icon={School}
                color="bg-indigo-600"
                href="/portal/finance/collection"
              />
              <Card
                title="Islamiyya outstanding"
                value={formatCurrency(feeSummary.islamiyya.outstanding)}
                icon={School}
                color="bg-violet-700"
                href="/portal/finance/collection"
              />
              <Card
                title="Net Position"
                value={formatCurrency(net)}
                icon={TrendingUp}
                color={net >= 0 ? 'bg-school-navy' : 'bg-rose-700'}
                href="/portal/finance/collection"
              />
            </div>
          </>
        )}
      </div>
    </PortalShell>
  );
}
