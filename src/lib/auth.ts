import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import type { SessionPayload, UserRole } from '@/types';

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || 'sarki-mudi-academy-dev-secret-change-in-production-2026');
const SESSION_COOKIE = 'sma_session';
const SESSION_MAX_AGE = 60 * 60 * 24 * 7;
const SESSION_MAX_AGE_SHORT = 60 * 60 * 8;

export async function hashPassword(password: string) {
  const salt = await bcrypt.genSalt(12);
  const hash = await bcrypt.hash(password, salt);
  return { hash, salt };
}
export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}
export async function createSessionToken(payload: Omit<SessionPayload, 'exp' | 'iat'>, staySignedIn: boolean) {
  const maxAge = staySignedIn ? SESSION_MAX_AGE : SESSION_MAX_AGE_SHORT;
  return new SignJWT({ ...payload }).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime(`${maxAge}s`).sign(JWT_SECRET);
}
export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try { const { payload } = await jwtVerify(token, JWT_SECRET); return payload as unknown as SessionPayload; } catch { return null; }
}
export async function setSessionCookie(token: string, staySignedIn: boolean) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: staySignedIn ? SESSION_MAX_AGE : SESSION_MAX_AGE_SHORT, path: '/' });
}
export async function clearSessionCookie() { const cookieStore = await cookies(); cookieStore.delete(SESSION_COOKIE); }
export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

/** Normalize login ID. STAF→STF; pad numeric tail to 4 digits. */
export function normalizeUserId(id: string) {
  let s = id.trim().toUpperCase().replace(/\s+/g, '');
  s = s.replace(/\/STAF\//g, '/STF/');
  s = s.replace(/\/STAFF\//g, '/STF/');
  // SMA/STF/3 → SMA/STF/0003 ; SMA/STU/12 → SMA/STU/0012
  s = s.replace(/\/(STF|STU|PRT|ADM|HMC|HMI|NAN|MSQ|SCT)\/(\d+)$/i, (_m, kind, num) => {
    return `/${kind}/${String(parseInt(num, 10)).padStart(4, '0')}`;
  });
  return s;
}

/** Candidate IDs to try when looking up accounts / staff records */
export function userIdVariants(id: string): string[] {
  const base = normalizeUserId(id);
  const set = new Set<string>([base, id.trim().toUpperCase().replace(/\s+/g, '')]);
  const m = base.match(/^(.*)\/(\d+)$/);
  if (m) {
    const n = parseInt(m[2], 10);
    if (!Number.isNaN(n)) {
      set.add(`${m[1]}/${n}`);
      set.add(`${m[1]}/${String(n).padStart(3, '0')}`);
      set.add(`${m[1]}/${String(n).padStart(4, '0')}`);
      set.add(`${m[1]}/${String(n).padStart(5, '0')}`);
    }
  }
  // STAF alias
  if (base.includes('/STF/')) set.add(base.replace('/STF/', '/STAF/'));
  if (base.includes('/STAF/')) set.add(base.replace('/STAF/', '/STF/'));
  return Array.from(set);
}

export const GENERIC_LOGIN_ERROR = 'Account not found or incorrect password';
export const TEMP_PASSWORD = '1234';
