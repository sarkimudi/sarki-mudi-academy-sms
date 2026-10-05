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

export type ClassFeeRow = {
  className: string;
  section: string;
  students: number;
  expected: number;
  collected: number;
  outstanding: number;
  formFees: number;
};

export type FeeSummary = {
  byClass: ClassFeeRow[];
  conventional: { expected: number; collected: number; outstanding: number; students: number; formFees: number };
  islamiyya: { expected: number; collected: number; outstanding: number; students: number; formFees: number };
  school: { expected: number; collected: number; outstanding: number; students: number; formFees: number };
};

export function computeFeeSummary(
  students: StudentLike[],
  payments: PaymentLike[],
  packages: FeePkg[],
  islamiyyaFee = ISLAMIYYA_FLAT_FEE
): FeeSummary {
  const active = students.filter((s) => s.status !== 'inactive' && s.status !== 'withdrawn');

  const paidFor = (s: StudentLike) => {
    const adm = s.admissionNumber || s.id || '';
    return payments
      .filter(
        (p) =>
          p.admissionNumber === adm ||
          p.studentId === s.id ||
          p.studentId === adm ||
          p.studentId === s.admissionNumber
      )
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  };

  type Acc = { students: number; expected: number; collected: number; formFees: number };
  const map = new Map<string, Acc>();

  let schoolExpected = 0;
  let schoolCollected = 0;
  let schoolForm = 0;
  let conExp = 0, conCol = 0, conStu = 0, conForm = 0;
  let islExp = 0, islCol = 0, islStu = 0;

  for (const s of active) {
    const cat = s.category === 'fresh_intake' ? 'fresh_intake' : 'returning';
    const conClass = s.conventionalClass || (s.section !== 'islamiyya' ? s.className : '') || '';
    const islClass = s.islamiyyaClass || (s.section === 'islamiyya' ? s.className : '') || '';
    const paid = paidFor(s);
    let expected = 0;
    let formPart = 0;
    let paidLeft = paid;

    if (conClass && conClass !== '—') {
      const amt = resolveFeeAmount(conClass, 'conventional', cat, packages, islamiyyaFee);
      const form = resolveFormFee(conClass, 'conventional', cat, packages);
      expected += amt;
      formPart += form;
      const key = `conventional|${conClass}`;
      const row = map.get(key) || { students: 0, expected: 0, collected: 0, formFees: 0 };
      row.students += 1;
      row.expected += amt;
      row.formFees += form;
      const take = Math.min(paidLeft, amt);
      row.collected += take;
      paidLeft -= take;
      map.set(key, row);
      conExp += amt;
      conCol += take;
      conStu += 1;
      conForm += form;
    }

    if (islClass && islClass !== '—') {
      const amt = resolveFeeAmount(islClass, 'islamiyya', cat, packages, islamiyyaFee);
      expected += amt;
      const key = `islamiyya|${islClass}`;
      const row = map.get(key) || { students: 0, expected: 0, collected: 0, formFees: 0 };
      row.students += 1;
      row.expected += amt;
      const take = Math.min(paidLeft, amt);
      row.collected += take;
      paidLeft -= take;
      map.set(key, row);
      islExp += amt;
      islCol += take;
      islStu += 1;
    }

    if ((!conClass || conClass === '—') && (!islClass || islClass === '—') && s.className && s.className !== '—') {
      const sec = (s.section === 'islamiyya' ? 'islamiyya' : 'conventional') as 'conventional' | 'islamiyya';
      const amt = resolveFeeAmount(s.className, sec, cat, packages, islamiyyaFee);
      const form = sec === 'conventional' ? resolveFormFee(s.className, sec, cat, packages) : 0;
      expected += amt;
      formPart += form;
      const key = `${sec}|${s.className}`;
      const row = map.get(key) || { students: 0, expected: 0, collected: 0, formFees: 0 };
      row.students += 1;
      row.expected += amt;
      row.formFees += form;
      const take = Math.min(paid, amt);
      row.collected += take;
      map.set(key, row);
      if (sec === 'islamiyya') {
        islExp += amt;
        islCol += take;
        islStu += 1;
      } else {
        conExp += amt;
        conCol += take;
        conStu += 1;
        conForm += form;
      }
    }

    schoolExpected += expected;
    schoolForm += formPart;
    schoolCollected += Math.min(paid, expected || paid);
  }

  const rawPaymentsTotal = payments.reduce((s, p) => s + (Number(p.amount) || 0), 0);
  if (schoolExpected === 0 && rawPaymentsTotal > 0) schoolCollected = rawPaymentsTotal;

  const byClass: ClassFeeRow[] = Array.from(map.entries())
    .map(([key, v]) => {
      const [section, className] = key.split('|');
      return {
        className,
        section,
        students: v.students,
        expected: v.expected,
        collected: v.collected,
        outstanding: Math.max(0, v.expected - v.collected),
        formFees: v.formFees,
      };
    })
    .sort((a, b) => a.section.localeCompare(b.section) || a.className.localeCompare(b.className));

  return {
    byClass,
    conventional: {
      expected: conExp,
      collected: conCol,
      outstanding: Math.max(0, conExp - conCol),
      students: conStu,
      formFees: conForm,
    },
    islamiyya: {
      expected: islExp,
      collected: islCol,
      outstanding: Math.max(0, islExp - islCol),
      students: islStu,
      formFees: 0,
    },
    school: {
      expected: schoolExpected,
      collected: schoolCollected,
      outstanding: Math.max(0, schoolExpected - schoolCollected),
      students: active.length,
      formFees: schoolForm,
    },
  };
}

export function defaultPackages(): FeePkg[] {
  return DEFAULT_FEE_STRUCTURES.map((f, i) => ({
    id: `fp${i}`,
    section: f.section,
    classRange: f.classRange,
    category: f.category,
    components: f.components.map((c) => ({ ...c })),
    totalAmount: f.totalAmount,
  }));
}

/** Demo by name only — free IDs (0001–0004 etc.) can be reused for real students */
export function isDemoStudentName(
  fullName?: string,
  admissionNumber?: string,
  className?: string
): boolean {
  const name = (fullName || '').trim().toLowerCase();
  const cls = (className || '').toLowerCase();

  if (!name) return true;

  if (
    /\bdemo\b|sample student|test student|placeholder|john doe|jane doe|student name|new student|fake student/.test(
      name
    )
  )
    return true;

  if (
    name.includes('aisha yusuf') ||
    name.includes('ibrahim musa') ||
    name.includes('fatima abubakar') ||
    name.includes('suleiman bello') ||
    name.includes('demo teacher')
  )
    return true;

  if (/basic\s*2|primary\s*2|p\s*2\b/.test(cls)) {
    if (/aisha|ibrahim|fatima|suleiman|demo|sample|test/.test(name)) return true;
    if (name.length > 0 && name.length < 4) return true;
  }

  return false;
}

export function isDemoResultRow(r: {
  studentName?: string;
  admissionNumber?: string;
  teacherName?: string;
}): boolean {
  if (isDemoStudentName(r.studentName, r.admissionNumber))
    return true;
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
  while (used.has(n)) n += 1;
  return `SMA/STU/${String(n).padStart(4, '0')}`;
}

/** List free numbers up to maxUsed+5 (for Super Admin visibility) */
export function freeAdmissionSlots(
  students: { admissionNumber?: string }[],
  lookAhead = 20
): string[] {
  const used = new Set<number>();
  let max = 0;
  for (const s of students) {
    const m = String(s.admissionNumber || '').match(/\/(\d+)$/);
    if (m) {
      const n = parseInt(m[1], 10);
      used.add(n);
      if (n > max) max = n;
    }
  }
  const free: string[] = [];
  const limit = Math.max(max + lookAhead, lookAhead);
  for (let n = 1; n <= limit; n++) {
    if (!used.has(n)) free.push(`SMA/STU/${String(n).padStart(4, '0')}`);
  }
  return free;
}
