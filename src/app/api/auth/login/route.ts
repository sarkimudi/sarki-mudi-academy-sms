import { NextRequest, NextResponse } from 'next/server';
import {
  createSessionToken,
  setSessionCookie,
  normalizeUserId,
  userIdVariants,
  GENERIC_LOGIN_ERROR,
  TEMP_PASSWORD,
} from '@/lib/auth';
import {
  verifyAccountPassword,
  ensureAccount,
  findAccount,
  findAccountByEmail,
  looksLikeEmail,
  normalizeEmail,
  resetPassword,
} from '@/lib/account-store';
import { checkLoginAllowed, recordLoginFailure, recordLoginSuccess } from '@/lib/rate-limit';
import { auditStore } from '@/lib/audit-store';
import { listDocuments } from '@/lib/school-data';
import type { UserRole, Section } from '@/types';
import { parseIdSection } from '@/lib/sections';

function idsMatch(a: string, b: string): boolean {
  const va = userIdVariants(a);
  const vb = new Set(userIdVariants(b));
  return va.some((x) => vb.has(x));
}

function isManagementStyleId(id: string): boolean {
  const u = id.toUpperCase().replace(/\//g, '');
  return /^(HMC|HMI|ADM\d*|ACC\d*|EXM\d*|MSQ\d*|SCT\d*|NAN\d*|MGT\d*)$/.test(u);
}

/** Prefer Teachers list for STF IDs; management uses HMC/ADM/… */
async function resolveSchoolPerson(
  id: string
): Promise<{ staffId: string; fullName: string; role: UserRole; section?: Section; email?: string } | null> {
  try {
    const variants = userIdVariants(id);
    const teachers = await listDocuments('teachers');
    const t = teachers.find((x) => {
      const sid = String(x.staffId || x.id || '');
      return variants.some((v) => idsMatch(v, sid));
    });
    if (t && t.fullName) {
      const staffId = normalizeUserId(String(t.staffId || t.id || id));
      const section =
        t.section === 'islamiyya' || t.section === 'conventional'
          ? (t.section as Section)
          : t.section === 'both'
            ? undefined
            : parseIdSection(staffId) || undefined;
      const email = t.email ? normalizeEmail(String(t.email)) : undefined;
      return {
        staffId,
        fullName: String(t.fullName),
        role: 'teacher',
        section,
        email,
      };
    }

    const staff = await listDocuments('staff');
    const s = staff.find((x) => {
      const sid = String(x.staffId || x.id || '');
      return variants.some((v) => idsMatch(v, sid));
    });
    if (s && s.fullName) {
      const staffId = normalizeUserId(String(s.staffId || s.id || id));
      if (/\/STF\//i.test(staffId) && !isManagementStyleId(staffId)) {
        const job = String(s.jobRole || s.role || '').toLowerCase();
        if (
          job.includes('head') ||
          job === 'admin' ||
          job === 'accountant' ||
          job === 'examiner' ||
          job === 'nanny' ||
          job === 'security' ||
          job === 'mosque_care'
        ) {
          return null;
        }
      }
      const job = String(s.jobRole || s.role || '').toLowerCase();
      let role: UserRole = 'staff_admin';
      if (job.includes('head') || job === 'headmaster') role = 'school_admin';
      else if (job === 'examiner') role = 'examiner';
      else if (job === 'admin' || job === 'accountant') role = 'staff_admin';
      const email = s.email ? normalizeEmail(String(s.email)) : undefined;
      return {
        staffId,
        fullName: String(s.fullName),
        role,
        section: (s.section as Section) || undefined,
        email,
      };
    }
  } catch (e) {
    console.error('[login] resolveSchoolPerson', e);
  }
  return null;
}

/** Find staff/teacher userId by email on school records */
async function resolveIdBySchoolEmail(email: string): Promise<string | null> {
  const normalized = normalizeEmail(email);
  if (!normalized) return null;
  try {
    const teachers = await listDocuments('teachers');
    for (const t of teachers) {
      if (t.email && normalizeEmail(String(t.email)) === normalized) {
        return normalizeUserId(String(t.staffId || t.id || ''));
      }
    }
    const staff = await listDocuments('staff');
    for (const s of staff) {
      if (s.email && normalizeEmail(String(s.email)) === normalized) {
        return normalizeUserId(String(s.staffId || s.id || ''));
      }
    }
  } catch (e) {
    console.error('[login] resolveIdBySchoolEmail', e);
  }
  return null;
}

async function provisionFromSchoolData(id: string): Promise<string | null> {
  const person = await resolveSchoolPerson(id);
  if (!person) return null;
  await ensureAccount({
    id: person.staffId,
    role: person.role,
    fullName: person.fullName,
    section: person.section,
    email: person.email,
    syncProfile: true,
  });
  return person.staffId;
}

/** Fix wrong name on existing login (management name stuck on teacher ID) */
async function syncLoginProfile(userId: string) {
  const person = await resolveSchoolPerson(userId);
  if (!person) return null;
  const out = await ensureAccount({
    id: person.staffId,
    role: person.role,
    fullName: person.fullName,
    section: person.section,
    email: person.email,
    syncProfile: true,
  });
  return out.account;
}

async function tryLogin(id: string, password: string) {
  for (const v of userIdVariants(id)) {
    const user = await verifyAccountPassword(v, password);
    if (user) return user;
  }
  return null;
}

/** Resolve login identifier (email or user ID) to a userId string */
async function resolveLoginIdentifier(raw: string): Promise<string> {
  const trimmed = raw.trim();
  if (looksLikeEmail(trimmed)) {
    const byEmail = await findAccountByEmail(trimmed);
    if (byEmail) return byEmail.id;
    const fromSchool = await resolveIdBySchoolEmail(trimmed);
    if (fromSchool) return fromSchool;
    return normalizeUserId(trimmed);
  }
  return normalizeUserId(trimmed);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { userId, password, staySignedIn = false } = body;
    if (!userId || !password) {
      return NextResponse.json({ error: GENERIC_LOGIN_ERROR }, { status: 401 });
    }

    const id = await resolveLoginIdentifier(String(userId));
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    const throttleKey = `${id}|${ip}`;

    const gate = checkLoginAllowed(throttleKey);
    if (!gate.ok) {
      return NextResponse.json(
        { error: `Too many failed attempts. Try again in ${gate.retryAfterSec} seconds.` },
        { status: 429 }
      );
    }

    let user = await tryLogin(id, password);

    if (!user) {
      const provisionedId = await provisionFromSchoolData(id);
      if (provisionedId) {
        user = await tryLogin(provisionedId, password);
      }
    }

    if (!user && password === TEMP_PASSWORD) {
      for (const v of userIdVariants(id)) {
        const existing = await findAccount(v);
        if (existing && existing.mustChangePassword && existing.status === 'active') {
          await resetPassword(existing.id);
          user = await verifyAccountPassword(existing.id, TEMP_PASSWORD);
          if (user) break;
        }
      }
      if (!user) {
        const provisionedId = await provisionFromSchoolData(id);
        if (provisionedId) {
          const existing = await findAccount(provisionedId);
          if (existing?.mustChangePassword) {
            await resetPassword(provisionedId);
          }
          user = await tryLogin(provisionedId, TEMP_PASSWORD);
        }
      }
    }

    if (!user) {
      recordLoginFailure(throttleKey);
      auditStore.write({
        actorId: id,
        action: 'login_failed',
        detail: 'Invalid credentials',
        ip,
      });
      return NextResponse.json({ error: GENERIC_LOGIN_ERROR }, { status: 401 });
    }

    try {
      const synced = await syncLoginProfile(user.id);
      if (synced) user = synced;
    } catch (e) {
      console.error('[login] profile sync', e);
    }

    recordLoginSuccess(throttleKey);
    auditStore.write({
      actorId: user.id,
      actorName: user.fullName,
      action: 'login_success',
      ip,
    });

    const section = user.section || parseIdSection(user.id);
    const sections: Section[] | undefined = section ? [section] : undefined;

    const token = await createSessionToken(
      {
        userId: user.id,
        role: user.role as UserRole,
        fullName: user.fullName,
        section,
        sections,
        mustChangePassword: !!user.mustChangePassword,
        grantedPowers: user.grantedPowers || [],
      },
      !!staySignedIn
    );
    await setSessionCookie(token, !!staySignedIn);

    return NextResponse.json({
      success: true,
      role: user.role,
      fullName: user.fullName,
      userId: user.id,
      section: section || null,
      sections: sections || null,
      mustChangePassword: !!user.mustChangePassword,
      grantedPowers: user.grantedPowers || [],
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Unable to process login.' }, { status: 500 });
  }
}
