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

const STATS_CACHE_KEY = 'sma_dash_stats_v1';
const LIST_CACHE_KEY = 'sma_dash_lists_v1';
const CACHE_TTL_MS = 10 * 60 * 1000;

function readCache<T>(key: string): T | null {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { t: number; data: T };
    if (!parsed?.t || Date.now() - parsed.t > CACHE_TTL_MS) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

function writeCache(key: string, data: unknown) {
  try {
    sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), data }));
  } catch {
    /* quota */
  }
}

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
  const [countStudents, setCountStudents] = useState(0);
  const [countTeachers, setCountTeachers] = useState(0);
  const [countClasses, setCountClasses] = useState(0);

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
        if (data.role === 'examiner') {
          router.replace('/portal/examiner/exams');
          return;
        }
        setSession(data);

        if (['super_admin', 'school_admin', 'staff_admin', 'proprietor'].includes(data.role)) {
          try {
            const withTimeout = (p: Promise<Response>, ms = 10000) =>
              Promise.race([
                p,
                new Promise<Response>((_, rej) => setTimeout(() => rej(new Error('timeout')), ms)),
              ]);

            const cachedStats = readCache<{
              totalStudents: number;
              activeTeachers: number;
              currentClasses: number;
              pendingAdmissions: number;
              sessionLabel?: string;
              termLabel?: string;
            }>(STATS_CACHE_KEY);

            if (cachedStats) {
              setCountStudents(Number(cachedStats.totalStudents) || 0);
              setCountTeachers(Number(cachedStats.activeTeachers) || 0);
              setCountClasses(Number(cachedStats.currentClasses) || 0);
              setAdmissionsCount(Number(cachedStats.pendingAdmissions) || 0);
              setSessionLabel(cachedStats.sessionLabel || '');
              setTermLabel(cachedStats.termLabel || '');
            }

            const statsRes = await withTimeout(fetch('/api/dashboard-stats'));
            if (statsRes.ok) {
              const st = await statsRes.json();
              writeCache(STATS_CACHE_KEY, st);
              setCountStudents(Number(st.totalStudents) || 0);
              setCountTeachers(Number(st.activeTeachers) || 0);
              setCountClasses(Number(st.currentClasses) || 0);
              setAdmissionsCount(Number(st.pendingAdmissions) || 0);
              setSessionLabel(st.sessionLabel || '');
              setTermLabel(st.termLabel || '');
            }
          } catch {
            /* zeros */
          }
        }
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  useEffect(() => {
    if (!session) return;
    if (q.trim().length < 2) return;
    const cached = readCache<{ students: StudentRow[]; teachers: StaffRow[] }>(LIST_CACHE_KEY);
    if (cached?.students?.length) {
      setStudents(cached.students);
      setTeachers(cached.teachers || []);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const withTimeout = (p: Promise<Response>, ms = 10000) =>
          Promise.race([
            p,
            new Promise<Response>((_, rej) => setTimeout(() => rej(new Error('timeout')), ms)),
          ]);
        const [sRes, tRes] = await Promise.all([
          withTimeout(fetch('/api/school-data?resource=students')),
          withTimeout(fetch('/api/school-data?resource=teachers')),
        ]);
        const sData = await sRes.json();
        const tData = await tRes.json();
        let items: StudentRow[] = Array.isArray(sData.items) ? sData.items : [];
        items = stripDemos(items);
        const teacherList: StaffRow[] = Array.isArray(tData.items) ? tData.items : [];
        if (!cancelled) {
          setStudents(items);
          setTeachers(teacherList);
          writeCache(LIST_CACHE_KEY, { students: items, teachers: teacherList });
        }
      } catch {
        /* keep empty until retry */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session, q]);

  const showFinance =
    session?.role === 'super_admin' || session?.role === 'proprietor';

  const canEditProfile =
    session?.role === 'super_admin' ||
    session?.role === 'school_admin' ||
    session?.role === 'staff_admin';

  const stats = useMemo(() => {
    return {
      totalStudents: countStudents,
      newAdmissions: admissionsCount,
      activeTeachers: countTeachers,
      currentClasses: countClasses,
      feesCollected: 0,
      outstandingFees: 0,
      feesExpected: 0,
      formFees: 0,
      expenses: 0,
      pendingResults: 0,
      approvedResults: 0,
      attendanceRate: 0,
    };
  }, [countStudents, countTeachers, countClasses, admissionsCount]);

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
        body: JSON.stringify({
          resource: 'students',
          action: 'update',
          id,
          item: {
            fullName: sFullName.trim(),
            gender: sGender,
            category: sCategory,
            status: sStatus,
            parentName: sParentName.trim() || undefined,
            parentPhone: sParentPhone.trim() || undefined,
            phone: sPhone.trim() || undefined,
            dateOfBirth: sDob || undefined,
            address: sAddress.trim() || undefined,
            photoUrl: sPhoto || selected.data.photoUrl || undefined,
          },
        }),
      });
      if (sPhoto && sPhoto.startsWith('data:image/')) {
        try {
          await fetch('/api/photos', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ personKey: selected.data.admissionNumber, photoUrl: sPhoto }),
          });
        } catch {
          /* ignore */
        }
      }
      setStudents(next);
      writeCache(LIST_CACHE_KEY, { students: next, teachers });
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
        body: JSON.stringify({
          resource: 'teachers',
          action: 'update',
          id,
          item: {
            fullName: tFullName.trim(),
            gender: tGender,
            phone: tPhone.trim() || undefined,
            qualification: tQual.trim() || undefined,
            bankName: tBank.trim() || undefined,
            accountName: tAccName.trim() || undefined,
            accountNumber: tAccNo.trim() || undefined,
            basicSalary: tSalary ? Number(tSalary) || 0 : undefined,
            status: tStatus,
          },
        }),
      });
      setTeachers(next);
      writeCache(LIST_CACHE_KEY, { students, teachers: next });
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
                  className="w-full text-left px-3 py-2 hover:bg-slate-50 border-b last:border-0"
                >
                  <span className="font-medium text-sm">{hit.data.fullName}</span>
                  <span className="text-xs text-slate-500 ml-2">
                    {hit.kind === 'student'
                      ? hit.data.admissionNumber
                      : hit.data.staffId || hit.data.id}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Card title="Total Students" value={stats.totalStudents} icon={Users} color="bg-school-navy" href="/portal/students" />
          <Card title="Staff attendance" value="Today" icon={CheckCircle} color="bg-emerald-600" subtitle="Mark / view attendance" href="/portal/attendance" />
          <Card title="Open Admissions" value={stats.newAdmissions} icon={UserPlus} color="bg-amber-500" href="/portal/admissions" />
          <Card title="Active Teachers" value={stats.activeTeachers} icon={GraduationCap} color="bg-indigo-600" href="/portal/teachers" />
          <Card title="Current Classes" value={stats.currentClasses} icon={School} color="bg-cyan-600" href="/portal/classes" />
          <Card title="Results workspace" value="Open" icon={FileSpreadsheet} color="bg-violet-600" href="/portal/results" />
        </div>

        {showFinance && (
          <>
            <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wide">Finance</h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <Card title="Fee Collection" value="Open" icon={CreditCard} color="bg-emerald-600" href="/portal/finance/collection" subtitle="Collected & outstanding" />
              <Card title="School Expenses" value="Open" icon={Wallet} color="bg-rose-500" href="/portal/finance/expenses" subtitle="Record & review" />
              <Card title="Payroll" value="Open" icon={TrendingUp} color="bg-teal-600" href="/portal/finance/payroll" subtitle="Staff pay" />
            </div>
            <p className="text-sm text-slate-500">
              Live fee totals load only on the finance pages (saves Firestore daily reads).
            </p>
          </>
        )}

        {selected && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
            <div className="bg-white rounded-xl max-w-lg w-full p-5 space-y-3 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center">
                <h3 className="font-semibold">{selected.kind === 'student' ? 'Student' : 'Staff'}</h3>
                <button type="button" onClick={() => setSelected(null)}>
                  <X size={18} />
                </button>
              </div>
              {!editing ? (
                <>
                  <p className="text-lg font-semibold">{selected.data.fullName}</p>
                  <p className="text-sm text-slate-500">
                    {selected.kind === 'student'
                      ? selected.data.admissionNumber
                      : selected.data.staffId || selected.data.id}
                  </p>
                  {canEditProfile && (
                    <button
                      type="button"
                      onClick={() => setEditing(true)}
                      className="inline-flex items-center gap-1 text-sm text-school-navy font-medium"
                    >
                      <Pencil size={14} /> Edit
                    </button>
                  )}
                </>
              ) : selected.kind === 'student' ? (
                <form onSubmit={saveStudentProfile} className="space-y-2">
                  <input className="w-full border rounded-lg px-3 py-2 text-sm" value={sFullName} onChange={(e) => setSFullName(e.target.value)} placeholder="Full name" />
                  <div className="grid grid-cols-2 gap-2">
                    <select className="border rounded-lg px-3 py-2 text-sm" value={sGender} onChange={(e) => setSGender(e.target.value)}>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                    </select>
                    <select className="border rounded-lg px-3 py-2 text-sm" value={sStatus} onChange={(e) => setSStatus(e.target.value)}>
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                      <option value="withdrawn">Withdrawn</option>
                    </select>
                  </div>
                  <input className="w-full border rounded-lg px-3 py-2 text-sm" value={sParentName} onChange={(e) => setSParentName(e.target.value)} placeholder="Parent name" />
                  <input className="w-full border rounded-lg px-3 py-2 text-sm" value={sParentPhone} onChange={(e) => setSParentPhone(e.target.value)} placeholder="Parent phone" />
                  <div className="flex gap-2">
                    <button type="submit" disabled={saving} className="bg-school-navy text-white px-4 py-2 rounded-lg text-sm">
                      {saving ? 'Saving…' : 'Save'}
                    </button>
                    <button type="button" onClick={() => setEditing(false)} className="border px-4 py-2 rounded-lg text-sm">
                      Cancel
                    </button>
                  </div>
                  {saveMsg ? <p className="text-sm text-slate-500">{saveMsg}</p> : null}
                </form>
              ) : (
                <form onSubmit={saveStaffProfile} className="space-y-2">
                  <input className="w-full border rounded-lg px-3 py-2 text-sm" value={tFullName} onChange={(e) => setTFullName(e.target.value)} placeholder="Full name" />
                  <input className="w-full border rounded-lg px-3 py-2 text-sm" value={tPhone} onChange={(e) => setTPhone(e.target.value)} placeholder="Phone" />
                  <div className="flex gap-2">
                    <button type="submit" disabled={saving} className="bg-school-navy text-white px-4 py-2 rounded-lg text-sm">
                      {saving ? 'Saving…' : 'Save'}
                    </button>
                    <button type="button" onClick={() => setEditing(false)} className="border px-4 py-2 rounded-lg text-sm">
                      Cancel
                    </button>
                  </div>
                  {saveMsg ? <p className="text-sm text-slate-500">{saveMsg}</p> : null}
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </PortalShell>
  );
}
