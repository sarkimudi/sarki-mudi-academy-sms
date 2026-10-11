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

            const withTimeout = (p: Promise<Response>, ms = 10000) =>
              Promise.race([
                p,
                new Promise<Response>((_, rej) => setTimeout(() => rej(new Error('timeout')), ms)),
              ]);
            const fetches: Promise<Response>[] = [
              withTimeout(fetch('/api/school-data?resource=students')),
              withTimeout(fetch('/api/school-data?resource=teachers')),
              withTimeout(fetch('/api/school-data?resource=classes')),
              withTimeout(fetch('/api/sessions')),
              withTimeout(fetch(`/api/staff-attendance?${attQ}`)),
              withTimeout(fetch('/api/admissions')),
            ];
            if (showFinance) {
              fetches.push(
                withTimeout(fetch('/api/school-data?resource=payments')),
                withTimeout(fetch('/api/school-data?resource=expenses')),
                withTimeout(fetch('/api/school-data?resource=fees'))
              );
            }
            const results = await Promise.all(fetches);
            const sData = await results[0].json();
            const tData = await results[1].json();
            const cData = await results[2].json();
            const sessData = await results[3].json();
            const attData = await results[4].json().catch(() => ({ records: [], staff: [] }));
            const admData = await results[5].json().catch(() => ({ applications: [] }));

            // Display-only filter — NEVER write cleaned list back (caused mass deletes)
            let items: StudentRow[] = Array.isArray(sData.items) ? sData.items : [];
            items = stripDemos(items);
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
          {headerSub ? <p className="text-white/80 text-sm mt-1">{headerSub}</p> : null}
        </div>

        <div className="relative max-w-xl">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search students or staff..."
            className="w-full pl-10 pr-3 py-2.5 border border-slate-200 rounded-xl text-sm bg-white"
          />
          {results.length > 0 && (
            <div className="absolute z-20 mt-1 w-full bg-white border rounded-xl shadow-lg max-h-72 overflow-y-auto">
              {results.map((hit) => (
                <button
                  key={`${hit.kind}-${hit.data.id}`}
                  type="button"
                  onClick={() => openHit(hit)}
                  className="w-full text-left px-4 py-2.5 hover:bg-slate-50 border-b last:border-0 text-sm"
                >
                  <span className="font-medium">{hit.data.fullName}</span>
                  <span className="text-slate-400 ml-2 text-xs">
                    {hit.kind === 'student'
                      ? hit.data.admissionNumber || hit.data.id
                      : hit.data.staffId || hit.data.id}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Card title="Total Students" value={stats.totalStudents} icon={Users} color="bg-school-navy" href="/portal/students" />
          <Card title="Staff attendance today" value={`${stats.attendanceRate}%`} icon={CheckCircle} color="bg-emerald-600" subtitle={`${staffAtt.present + staffAtt.late} in / ${staffAtt.total || 0} staff`} href="/portal/attendance" />
          <Card title="Open Admissions" value={stats.newAdmissions} icon={UserPlus} color="bg-amber-500" href="/portal/admissions" />
          <Card title="Active Teachers" value={stats.activeTeachers} icon={GraduationCap} color="bg-indigo-600" href="/portal/teachers" />
          <Card title="Current Classes" value={stats.currentClasses} icon={School} color="bg-cyan-600" href="/portal/classes" />
          <Card title="Results workspace" value="Open" icon={FileSpreadsheet} color="bg-violet-600" href="/portal/results" />
        </div>

        {showFinance && (
          <>
            <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wide">Finance</h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card title="Fees Collected" value={formatCurrency(stats.feesCollected)} icon={CreditCard} color="bg-emerald-600" href="/portal/finance/collection" />
              <Card title="Outstanding Fees" value={formatCurrency(stats.outstandingFees)} icon={AlertCircle} color="bg-amber-500" href="/portal/finance/collection" />
              <Card title="School Expenses" value={formatCurrency(stats.expenses)} icon={Wallet} color="bg-rose-500" href="/portal/finance/expenses" />
              <Card
                title="Net Position"
                value={formatCurrency(net)}
                icon={TrendingUp}
                color={net >= 0 ? 'bg-teal-600' : 'bg-red-600'}
                href="/portal/finance/collection"
              />
            </div>
            <p className="text-sm text-slate-500">
              Full breakdown and print →{' '}
              <Link href="/portal/finance/collection" className="text-school-navy font-semibold underline">
                Fee Collection
              </Link>
            </p>
          </>
        )}

        {selected && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
            <div className="bg-white rounded-xl max-w-lg w-full p-5 space-y-3 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center">
                <h3 className="font-semibold">{selected.kind === 'student' ? 'Student' : 'Staff'}</h3>
                <button type="button" onClick={() => setSelected(null)}><X size={18} /></button>
              </div>
              {!editing ? (
                <>
                  <p className="text-lg font-semibold">{selected.data.fullName}</p>
                  <p className="text-sm text-slate-500">
                    {selected.kind === 'student'
                      ? selected.data.admissionNumber
                      : selected.data.staffId || selected.data.id}
                  </p>
                  {canWrite && (
                    <button type="button" onClick={() => setEditing(true)} className="inline-flex items-center gap-1 text-sm text-school-navy font-semibold">
                      <Pencil size={14} /> Edit
                    </button>
                  )}
                  {saveMsg && <p className="text-sm text-green-700">{saveMsg}</p>}
                </>
              ) : selected.kind === 'student' ? (
                <form onSubmit={saveStudentProfile} className="space-y-2">
                  <input required value={sFullName} onChange={(e) => setSFullName(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Full name" />
                  <div className="grid grid-cols-2 gap-2">
                    <select value={sGender} onChange={(e) => setSGender(e.target.value)} className="border rounded-lg px-3 py-2 text-sm"><option value="male">Male</option><option value="female">Female</option></select>
                    <select value={sCategory} onChange={(e) => setSCategory(e.target.value)} className="border rounded-lg px-3 py-2 text-sm"><option value="fresh_intake">New intake</option><option value="returning">Returning</option></select>
                  </div>
                  <select value={sStatus} onChange={(e) => setSStatus(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm"><option value="active">Active</option><option value="inactive">Inactive</option></select>
                  <input value={sParentName} onChange={(e) => setSParentName(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Parent name" />
                  <input value={sParentPhone} onChange={(e) => setSParentPhone(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Parent phone" />
                  <input value={sPhone} onChange={(e) => setSPhone(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Phone" />
                  <input type="date" value={sDob} onChange={(e) => setSDob(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" />
                  <input value={sAddress} onChange={(e) => setSAddress(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Address" />
                  <div className="flex gap-2">
                    <button type="submit" disabled={saving} className="flex-1 bg-school-navy text-white py-2 rounded-lg text-sm font-semibold">{saving ? 'Saving…' : 'Save'}</button>
                    <button type="button" onClick={() => setEditing(false)} className="px-4 border rounded-lg text-sm">Cancel</button>
                  </div>
                </form>
              ) : (
                <form onSubmit={saveStaffProfile} className="space-y-2">
                  <input required value={tFullName} onChange={(e) => setTFullName(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Full name" />
                  <select value={tGender} onChange={(e) => setTGender(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm"><option value="male">Male</option><option value="female">Female</option></select>
                  <input value={tPhone} onChange={(e) => setTPhone(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Phone" />
                  <input value={tQual} onChange={(e) => setTQual(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Qualification" />
                  <input value={tBank} onChange={(e) => setTBank(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Bank" />
                  <input value={tAccName} onChange={(e) => setTAccName(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Account name" />
                  <input value={tAccNo} onChange={(e) => setTAccNo(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Account number" />
                  <input value={tSalary} onChange={(e) => setTSalary(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Basic salary" />
                  <select value={tStatus} onChange={(e) => setTStatus(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm"><option value="active">Active</option><option value="inactive">Inactive</option></select>
                  <div className="flex gap-2">
                    <button type="submit" disabled={saving} className="flex-1 bg-school-navy text-white py-2 rounded-lg text-sm font-semibold">{saving ? 'Saving…' : 'Save'}</button>
                    <button type="button" onClick={() => setEditing(false)} className="px-4 border rounded-lg text-sm">Cancel</button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </PortalShell>
  );
}
