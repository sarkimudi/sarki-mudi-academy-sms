import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { listDocuments, upsertList } from '@/lib/school-data';

type ImportRow = {
  fullName?: string;
  gender?: string;
  section?: string;
  conventionalClass?: string;
  islamiyyaClass?: string;
  className?: string;
  intake?: string;
  parentName?: string;
  phone?: string;
  admissionNumber?: string;
};

function normGender(g: string): 'male' | 'female' | null {
  const v = g.trim().toLowerCase();
  if (v === 'male' || v === 'm') return 'male';
  if (v === 'female' || v === 'f') return 'female';
  return null;
}

function normSection(s: string): 'conventional' | 'islamiyya' | 'both' {
  const v = s.trim().toLowerCase();
  if (v === 'both' || v === 'dual') return 'both';
  if (v.startsWith('islam')) return 'islamiyya';
  if (v.startsWith('con')) return 'conventional';
  return 'conventional';
}

function normIntake(s: string): 'fresh_intake' | 'returning' {
  const v = s.trim().toLowerCase();
  if (v.startsWith('return')) return 'returning';
  return 'fresh_intake';
}

function nextAdmissionNumbers(existing: string[], count: number): string[] {
  const used = new Set<number>();
  for (const id of existing) {
    const m = String(id || '').match(/\/(\d+)$/);
    if (m) used.add(parseInt(m[1], 10));
  }
  const out: string[] = [];
  let n = 1;
  while (out.length < count) {
    if (!used.has(n)) {
      used.add(n);
      out.push(`SMA/STU/${String(n).padStart(4, '0')}`);
    }
    n += 1;
  }
  return out;
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!['super_admin', 'school_admin'].includes(session.role)) {
    return NextResponse.json({ error: 'Only Super Admin and Admins can import' }, { status: 403 });
  }

  let body: { rows?: ImportRow[]; preview?: boolean };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const rows = Array.isArray(body.rows) ? body.rows : [];
  if (rows.length === 0) {
    return NextResponse.json({ error: 'No rows' }, { status: 400 });
  }
  if (rows.length > 500) {
    return NextResponse.json({ error: 'Max 500 students per import' }, { status: 400 });
  }

  const [existingStudents, classes] = await Promise.all([
    listDocuments('students'),
    listDocuments('classes'),
  ]);

  const convNames = new Set<
    string
  >();
  const islNames = new Set<string>();
  for (const c of classes) {
    if (c.status === 'inactive') continue;
    const name = String(c.name || '').trim();
    if (!name) continue;
    if (c.section === 'islamiyya') islNames.add(name);
    else convNames.add(name);
  }

  const existingIds = existingStudents.map((s) =>
    String(s.admissionNumber || s.id || '')
  );
  const existingIdSet = new Set(existingIds.map((x) => x.toUpperCase()));

  type Prepared = {
    fullName: string;
    gender: string;
    section: string;
    conventionalClass?: string;
    islamiyyaClass?: string;
    className: string;
    category: string;
    parentName?: string;
    parentPhone?: string;
    phone?: string;
    admissionNumber: string;
    autoId: boolean;
    error?: string;
  };

  const needAuto: number[] = [];
  const prepared: Prepared[] = rows.map((row, idx) => {
    const fullName = String(row.fullName || '').trim();
    const gender = normGender(String(row.gender || ''));
    if (!fullName || !gender) {
      return {
        fullName: fullName || `(row ${idx + 1})`,
        gender: gender || '',
        section: 'conventional',
        className: '—',
        category: 'fresh_intake',
        admissionNumber: '',
        autoId: true,
        error: !fullName ? 'Missing name' : 'Missing/invalid gender',
      };
    }

    let section = normSection(String(row.section || 'conventional'));
    let cClass = String(row.conventionalClass || '').trim();
    let iClass = String(row.islamiyyaClass || '').trim();
    const legacyClass = String(row.className || '').trim();

    if (!cClass && !iClass && legacyClass) {
      if (convNames.has(legacyClass)) cClass = legacyClass;
      else if (islNames.has(legacyClass)) iClass = legacyClass;
      else if (section === 'islamiyya') iClass = legacyClass;
      else cClass = legacyClass;
    }

    if (section === 'conventional') {
      iClass = '';
      if (cClass && convNames.size && !convNames.has(cClass)) {
        /* keep name; class may be new */
      }
    } else if (section === 'islamiyya') {
      cClass = '';
    }

    if (section === 'both' && !cClass && !iClass) {
      return {
        fullName,
        gender,
        section,
        className: '—',
        category: normIntake(String(row.intake || '')),
        admissionNumber: '',
        autoId: true,
        error: 'Both requires Conventional Class and/or Islamiyya Class',
      };
    }

    const primary =
      section === 'islamiyya'
        ? iClass || '—'
        : section === 'both'
          ? cClass || iClass || '—'
          : cClass || '—';

    let admissionNumber = String(row.admissionNumber || '').trim();
    let autoId = !admissionNumber;
    if (admissionNumber && existingIdSet.has(admissionNumber.toUpperCase())) {
      return {
        fullName,
        gender,
        section,
        conventionalClass: cClass || undefined,
        islamiyyaClass: iClass || undefined,
        className: primary,
        category: normIntake(String(row.intake || '')),
        parentName: String(row.parentName || '').trim() || undefined,
        phone: String(row.phone || '').trim() || undefined,
        admissionNumber,
        autoId: false,
        error: `ID already exists: ${admissionNumber}`,
      };
    }

    return {
      fullName,
      gender,
      section,
      conventionalClass: section === 'conventional' || section === 'both' ? cClass || undefined : undefined,
      islamiyyaClass: section === 'islamiyya' || section === 'both' ? iClass || undefined : undefined,
      className: primary,
      category: normIntake(String(row.intake || '')),
      parentName: String(row.parentName || '').trim() || undefined,
      parentPhone: String(row.phone || '').trim() || undefined,
      phone: String(row.phone || '').trim() || undefined,
      admissionNumber,
      autoId,
    };
  });

  prepared.forEach((p, i) => {
    if (!p.error && p.autoId) needAuto.push(i);
  });
  const assigned = nextAdmissionNumbers(existingIds, needAuto.length);
  needAuto.forEach((idx, j) => {
    prepared[idx].admissionNumber = assigned[j];
  });

  if (body.preview) {
    return NextResponse.json({
      preview: true,
      total: prepared.length,
      ok: prepared.filter((p) => !p.error).length,
      errors: prepared.filter((p) => p.error).length,
      rows: prepared,
    });
  }

  const toSave = prepared.filter((p) => !p.error && p.admissionNumber);
  if (toSave.length === 0) {
    return NextResponse.json({
      error: 'No valid rows to import',
      rows: prepared,
    }, { status: 400 });
  }

  const today = new Date().toISOString().split('T')[0];
  const items = toSave.map((p) => ({
    id: p.admissionNumber,
    admissionNumber: p.admissionNumber,
    fullName: p.fullName,
    gender: p.gender,
    section: p.section,
    className: p.className,
    conventionalClass: p.conventionalClass,
    islamiyyaClass: p.islamiyyaClass,
    category: p.category,
    status: 'active',
    admissionDate: today,
    parentName: p.parentName,
    parentPhone: p.parentPhone || p.phone,
    phone: p.phone,
    isPrefect: false,
  }));

  try {
    const result = await upsertList('students', items);
    return NextResponse.json({
      ok: true,
      imported: items.length,
      skipped: prepared.length - items.length,
      backend: result.backend,
      rows: prepared,
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Import failed' }, { status: 500 });
  }
}
