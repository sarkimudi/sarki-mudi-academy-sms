import { DEFAULT_FEE_STRUCTURES, ISLAMIYYA_FLAT_FEE } from '@/types';

export type FeePkg = {
  id?: string;
  section: string;
  classRange: string;
  category: string;
  components?: { name: string; amount: number }[];
  totalAmount: number;
};

export type StudentLike = {
  id?: string;
  admissionNumber?: string;
  fullName?: string;
  className?: string;
  conventionalClass?: string;
  islamiyyaClass?: string;
  section?: string;
  category?: string;
  status?: string;
};

export type PaymentLike = {
  studentId?: string;
  admissionNumber?: string;
  amount?: number;
  section?: string;
};

const WORD_NUM: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
};

function isTextbook(name: string): boolean {
  return /text\s*book|note\s*book|exercise|work\s*book/i.test(name);
}

function isFormFee(name: string): boolean {
  return /form\s*fee|admission\s*form|form/i.test(name);
}

export function tuitionFromPackage(pkg: FeePkg | null | undefined, fallback = 0): number {
  if (!pkg) return fallback;
  const comps = pkg.components;
  if (Array.isArray(comps) && comps.length > 0) {
    const sum = comps
      .filter((c) => !isTextbook(c.name || '') && !isFormFee(c.name || ''))
      .reduce((s, c) => s + (Number(c.amount) || 0), 0);
    if (sum > 0) return sum;
  }
  return Number(pkg.totalAmount) || fallback;
}

export function formFeeFromPackage(pkg: FeePkg | null | undefined): number {
  if (!pkg?.components?.length) return 0;
  return pkg.components
    .filter((c) => isFormFee(c.name || ''))
    .reduce((s, c) => s + (Number(c.amount) || 0), 0);
}

function classNumber(className: string): number | null {
  const n = className.toLowerCase();
  const digit = n.match(/(?:basic|primary|p|class)\s*(\d+)/i) || n.match(/\b(\d+)\b/);
  if (digit) return parseInt(digit[1], 10);
  for (const [w, num] of Object.entries(WORD_NUM)) {
    if (new RegExp(`\\b${w}\\b`).test(n)) return num;
  }
  return null;
}

function bandForClass(className: string): 'nursery' | 'p13' | 'p45' | 'islamiyya' | 'other' {
  const n = className.toLowerCase();
  if (/pre-?nur|hanan|nursery|rauda/.test(n)) return 'nursery';
  if (/ibtid|tahfiz|qur.?anic|islamiyya\s*(junior|senior)|junior|senior/.test(n) && !/basic|primary/.test(n)) {
    return 'islamiyya';
  }
  const num = classNumber(className);
  if (num != null) {
    if (num <= 3) return 'p13';
    return 'p45';
  }
  if (/basic|primary/.test(n)) return 'p13';
  if (/islami/.test(n)) return 'islamiyya';
  return 'other';
}

function packageMatchesBand(classRange: string, band: string): boolean {
  const r = classRange.toLowerCase();
  if (band === 'nursery') return /nursery|pre|hanan|rauda/.test(r) || (/1-3/.test(r) && !/primary|basic/.test(r));
  if (band === 'p13') return /primary\s*1-3|basic\s*1-3/.test(r) || (/1-3/.test(r) && /primary|basic/.test(r));
  if (band === 'p45') return /primary\s*4|basic\s*4|4-5|4-6/.test(r);
  if (band === 'islamiyya') return /islami|all/.test(r);
  return false;
}

function findPackage(
  className: string,
  section: 'conventional' | 'islamiyya',
  category: string,
  packages: FeePkg[]
): FeePkg | null {
  const cat = category === 'fresh_intake' ? 'fresh_intake' : 'returning';
  if (section === 'islamiyya') {
    return packages.find((p) => p.section === 'islamiyya' && p.category === cat) || null;
  }
  const band = bandForClass(className);
  const pool = packages.filter((p) => p.section === 'conventional' && p.category === cat);
  return pool.find((p) => packageMatchesBand(p.classRange, band)) || pool[0] || null;
}

export function resolveFeeAmount(
  className: string,
  section: 'conventional' | 'islamiyya',
  category: string,
  packages: FeePkg[],
  islamiyyaFee = ISLAMIYYA_FLAT_FEE
): number {
  const pkg = findPackage(className, section, category, packages);
  if (section === 'islamiyya') return tuitionFromPackage(pkg, islamiyyaFee);
  if (pkg) return tuitionFromPackage(pkg, 0);
  const cat = category === 'fresh_intake' ? 'fresh_intake' : 'returning';
  const band = bandForClass(className);
  const def = DEFAULT_FEE_STRUCTURES.find(
    (f) => f.section === 'conventional' && f.category === cat && packageMatchesBand(f.classRange, band)
  );
  if (def) return tuitionFromPackage(def as FeePkg, def.totalAmount);
  const anyDef = DEFAULT_FEE_STRUCTURES.find((f) => f.section === 'conventional' && f.category === cat);
  return anyDef ? tuitionFromPackage(anyDef as FeePkg, anyDef.totalAmount) : 0;
}

export function resolveFormFee(
  className: string,
  section: 'conventional' | 'islamiyya',
  category: string,
  packages: FeePkg[]
): number {
  if (category !== 'fresh_intake' || section === 'islamiyya') return 0;
  const pkg = findPackage(className, section, category, packages);
  if (pkg) return formFeeFromPackage(pkg);
  const band = bandForClass(className);
  const def = DEFAULT_FEE_STRUCTURES.find(
    (f) => f.section === 'conventional' && f.category === 'fresh_intake' && packageMatchesBand(f.classRange, band)
  );
  return def ? formFeeFromPackage(def as FeePkg) : 0;
}

type SectionBucket = {
  expected: number;
  collected: number;
  outstanding: number;
  students: number;
  formFees: number;
};

function emptyBucket(): SectionBucket {
  return { expected: 0, collected: 0, outstanding: 0, students: 0, formFees: 0 };
}

/**
 * Dashboard expects: { byClass, conventional, islamiyya, school }
 * Each section bucket: expected, collected, outstanding, students, formFees
 */
export function computeFeeSummary(
  students: StudentLike[],
  payments: PaymentLike[],
  packages: FeePkg[],
  islamiyyaFee = ISLAMIYYA_FLAT_FEE
) {
  const conventional = emptyBucket();
  const islamiyya = emptyBucket();
  const byClass: { className: string; section: string; expected: number; collected: number; outstanding: number; students: number }[] = [];

  const classMap = new Map<string, { className: string; section: string; expected: number; collected: number; students: number }>();

  for (const s of students) {
    if (s.status === 'inactive' || s.status === 'withdrawn') continue;
    const sec = (s.section === 'islamiyya' ? 'islamiyya' : 'conventional') as 'conventional' | 'islamiyya';
    const cls =
      sec === 'islamiyya'
        ? s.islamiyyaClass || s.className || ''
        : s.conventionalClass || s.className || '';
    const cat = s.category === 'fresh_intake' ? 'fresh_intake' : 'returning';
    const tuition = resolveFeeAmount(cls, sec, cat, packages, islamiyyaFee);
    const form = resolveFormFee(cls, sec, cat, packages);
    const bucket = sec === 'islamiyya' ? islamiyya : conventional;
    bucket.expected += tuition + form;
    bucket.formFees += form;
    bucket.students += 1;

    const key = `${sec}::${cls || 'Unassigned'}`;
    const row = classMap.get(key) || { className: cls || 'Unassigned', section: sec, expected: 0, collected: 0, students: 0 };
    row.expected += tuition + form;
    row.students += 1;
    classMap.set(key, row);
  }

  for (const p of payments) {
    const amt = Number(p.amount) || 0;
    const sec = p.section === 'islamiyya' ? 'islamiyya' : 'conventional';
    if (sec === 'islamiyya') islamiyya.collected += amt;
    else conventional.collected += amt;
  }

  conventional.outstanding = Math.max(0, conventional.expected - conventional.collected);
  islamiyya.outstanding = Math.max(0, islamiyya.expected - islamiyya.collected);

  for (const row of classMap.values()) {
    byClass.push({
      className: row.className,
      section: row.section,
      expected: row.expected,
      collected: row.collected,
      outstanding: Math.max(0, row.expected - row.collected),
      students: row.students,
    });
  }

  const school: SectionBucket = {
    expected: conventional.expected + islamiyya.expected,
    collected: conventional.collected + islamiyya.collected,
    outstanding: conventional.outstanding + islamiyya.outstanding,
    students: conventional.students + islamiyya.students,
    formFees: conventional.formFees + islamiyya.formFees,
  };

  return { byClass, conventional, islamiyya, school };
}

export function defaultPackages(): FeePkg[] {
  return DEFAULT_FEE_STRUCTURES.map((f) => ({
    id: f.id,
    section: f.section,
    classRange: f.classRange,
    category: f.category,
    components: f.components.map((c) => ({ ...c })),
    totalAmount: f.totalAmount,
  }));
}

/** Exact allowlist of known seed demo names only — never fuzzy-match real short names */
export function isDemoStudentName(
  fullName?: string,
  _admissionNumber?: string,
  _className?: string
): boolean {
  const name = (fullName || '').trim().toLowerCase();
  if (!name) return true;

  if (
    /\bdemo\b|sample student|test student|placeholder|john doe|jane doe|student name|new student|fake student/.test(
      name
    )
  )
    return true;

  const SEED_DEMOS = new Set([
    'aisha yusuf',
    'ibrahim musa',
    'fatima abubakar',
    'suleiman bello',
    'demo teacher',
  ]);
  if (SEED_DEMOS.has(name)) return true;

  return false;
}

export function isDemoResultRow(r: {
  studentName?: string;
  admissionNumber?: string;
  teacherName?: string;
}): boolean {
  if (isDemoStudentName(r.studentName, r.admissionNumber)) return true;
  const t = (r.teacherName || '').toLowerCase();
  return /\bdemo\b|sample teacher|test teacher/.test(t);
}

/** Next free admission number — fills gaps (1,2,3…) before going past max */
export function nextAdmissionNumber(students: { admissionNumber?: string }[]): string {
  const used = new Set<number>();
  for (const s of students) {
    const m = String(s.admissionNumber || '').match(/\/(\d+)$/);
    if (m) used.add(parseInt(m[1], 10));
  }
  let n = 1;
  while (used.has(n)) n++;
  return `SMA/STU/${String(n).padStart(4, '0')}`;
}

export function freeAdmissionSlots(students: { admissionNumber?: string }[], count = 20): string[] {
  const used = new Set<number>();
  for (const s of students) {
    const m = String(s.admissionNumber || '').match(/\/(\d+)$/);
    if (m) used.add(parseInt(m[1], 10));
  }
  const out: string[] = [];
  let n = 1;
  while (out.length < count) {
    if (!used.has(n)) out.push(`SMA/STU/${String(n).padStart(4, '0')}`);
    n++;
  }
  return out;
}
