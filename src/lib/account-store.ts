/**
 * Account state (passwords, mustChange, granted powers, optional email for login).
 * Temp password for all new staff: 1234
 */

import { hashPassword, verifyPassword } from '@/lib/auth';
import type { UserRole, Section } from '@/types';
import type { ElevatedPower } from '@/lib/permissions';
import { isFirestoreReady } from '@/lib/firebase-admin';
import {
  fsGetUser,
  fsListUsers,
  fsSaveUser,
  fsDeleteUser,
  fsSeedUsersIfEmpty,
  fsFindUserByEmail,
} from '@/lib/firestore-users';

export type AccountRecord = {
  id: string;
  role: UserRole;
  fullName: string;
  status: 'active' | 'inactive' | 'suspended';
  section?: Section;
  email?: string;
  passwordHash: string;
  salt: string;
  mustChangePassword: boolean;
  grantedPowers: ElevatedPower[];
  passwordChangedAt?: string;
};

const DEFAULT_TEMP = '1234';

const DEMO_NAME_RE =
  /\b(aisha yusuf|ibrahim musa|fatima abubakar|suleiman bello|demo teacher|demo student|john doe|jane doe|sample student|test student|student name)\b/i;

export function isDemoAccountName(name?: string): boolean {
  return DEMO_NAME_RE.test((name || '').trim());
}

/** Legacy seed / demo login IDs that must not remain on Permissions */
const LEGACY_SEED_IDS = new Set([
  'SMA/HM/C',
  'SMA/HM/I',
  'SMA/STU/0001',
  'SMA/STU/0002',
  'SMA/STU/0003',
  'SMA/STU/0004',
  'SMA/STU/0005',
  'SMA/STF/0001',
  'SMA/PRT/0001',
]);

function isLegacyId(id: string): boolean {
  const u = id.toUpperCase();
  if (LEGACY_SEED_IDS.has(u)) return true;
  if (/^SMA\/MGT\//i.test(u) || u === 'SMA/MGT' || u.startsWith('SMA/MGT')) return true;
  if (/^SMA\/MGMT\//i.test(u)) return true;
  return false;
}

export function normalizeEmail(email: string): string {
  return String(email || '').trim().toLowerCase();
}

export function looksLikeEmail(value: string): boolean {
  const s = String(value || '').trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
}

let memAccounts: Record<string, AccountRecord> | null = null;
let initPromise: Promise<void> | null = null;

async function buildSeed(): Promise<Record<string, AccountRecord>> {
  const hashDefault = await hashPassword(DEFAULT_TEMP);
  const now = new Date().toISOString();
  const mk = (
    id: string,
    role: UserRole,
    fullName: string,
    opts: { section?: Section; mustChange?: boolean; powers?: ElevatedPower[]; email?: string } = {}
  ): AccountRecord => ({
    id,
    role,
    fullName,
    status: 'active',
    section: opts.section,
    email: opts.email ? normalizeEmail(opts.email) : undefined,
    passwordHash: hashDefault.hash,
    salt: hashDefault.salt,
    mustChangePassword: opts.mustChange ?? true,
    grantedPowers: opts.powers || [],
    passwordChangedAt: opts.mustChange === false ? now : undefined,
  });
  return {
    SMA: mk('SMA', 'super_admin', 'Super Admin / Central Office', {
      mustChange: true,
      email: 'sarkimudiacademykamba@gmail.com',
    }),
    PPT: mk('PPT', 'proprietor', 'School Proprietor', { mustChange: true }),
  };
}

async function ensureMemory(): Promise<Record<string, AccountRecord>> {
  if (memAccounts) return memAccounts;
  if (!initPromise) {
    initPromise = buildSeed().then((s) => {
      memAccounts = s;
    });
  }
  await initPromise;
  return memAccounts!;
}

function useFs(): boolean {
  try {
    return isFirestoreReady();
  } catch {
    return false;
  }
}

export async function findAccount(id: string): Promise<AccountRecord | null> {
  if (useFs()) {
    try {
      const fromFs = await fsGetUser(id);
      if (fromFs) {
        const all = await ensureMemory();
        all[id] = fromFs;
        return fromFs;
      }
      const seed = await buildSeed();
      await fsSeedUsersIfEmpty(seed);
      if (seed[id]) {
        const afterSeed = await fsGetUser(id);
        if (!afterSeed) {
          await fsSaveUser(seed[id]);
          const all = await ensureMemory();
          all[id] = seed[id];
          return seed[id];
        }
        return afterSeed;
      }
      const after = await fsGetUser(id);
      if (after) {
        const all = await ensureMemory();
        all[id] = after;
        return after;
      }
      return null;
    } catch (e) {
      console.error('[account-store] Firestore find failed, using memory', e);
    }
  }
  const all = await ensureMemory();
  return all[id] || null;
}

export async function findAccountByEmail(email: string): Promise<AccountRecord | null> {
  const normalized = normalizeEmail(email);
  if (!normalized || !looksLikeEmail(normalized)) return null;
  if (useFs()) {
    try {
      const fromFs = await fsFindUserByEmail(normalized);
      if (fromFs) return fromFs;
    } catch (e) {
      console.error('[account-store] findByEmail failed', e);
    }
  }
  const all = await listAccounts();
  return all.find((a) => a.email && normalizeEmail(a.email) === normalized) || null;
}

export async function deleteAccount(id: string): Promise<{ ok: boolean }> {
  if (id === 'SMA' || id === 'PPT') return { ok: false };
  const all = await ensureMemory();
  delete all[id];
  if (useFs()) {
    try {
      await fsDeleteUser(id);
    } catch (e) {
      console.error('[account-store] delete failed', id, e);
      return { ok: false };
    }
  }
  return { ok: true };
}

export async function purgeDemoAccounts(): Promise<{ removed: string[] }> {
  const removed: string[] = [];
  const list = await listAccounts();
  for (const a of list) {
    if (a.id === 'SMA' || a.id === 'PPT') continue;
    const kill =
      isDemoAccountName(a.fullName) ||
      isLegacyId(a.id) ||
      /^SMA\/STU\//i.test(a.id) ||
      /^SMA\/PRT\//i.test(a.id) ||
      (a.role === ('student' as UserRole)) ||
      (a.role === ('parent' as UserRole));
    if (kill) {
      const r = await deleteAccount(a.id);
      if (r.ok) removed.push(a.id);
    }
  }
  return { removed };
}

export async function listAccounts(): Promise<AccountRecord[]> {
  if (useFs()) {
    try {
      const seed = await buildSeed();
      await fsSeedUsersIfEmpty(seed);
      return await fsListUsers();
    } catch (e) {
      console.error('[account-store] Firestore list failed, using memory', e);
    }
  }
  const all = await ensureMemory();
  return Object.values(all);
}

export async function verifyAccountPassword(
  id: string,
  password: string
): Promise<AccountRecord | null> {
  try {
    const acc = await findAccount(id);
    if (!acc || acc.status !== 'active') return null;
    if (!acc.passwordHash) return null;
    if (await verifyPassword(password, acc.passwordHash)) return acc;
    return null;
  } catch (e) {
    console.error('[account-store] verifyAccountPassword failed', e);
    return null;
  }
}

async function persist(
  updated: AccountRecord,
  opts: { requireFirestore?: boolean } = {}
): Promise<{ backend: 'firestore' | 'memory' }> {
  const all = await ensureMemory();
  all[updated.id] = updated;
  if (useFs()) {
    try {
      await fsSaveUser(updated);
      const check = await fsGetUser(updated.id);
      if (!check || check.passwordHash !== updated.passwordHash) {
        throw new Error('Firestore write did not stick');
      }
      return { backend: 'firestore' };
    } catch (e) {
      console.error('[account-store] Firestore save failed', e);
      // Soft-fail: do not lock the user out when Firestore DB is missing (5 NOT_FOUND)
      const msg = e instanceof Error ? e.message : String(e);
      if (/NOT_FOUND|PERMISSION_DENIED/i.test(msg)) {
        console.warn('[account-store] Firestore unavailable, using memory only');
      } else if (opts.requireFirestore) {
        throw e instanceof Error ? e : new Error('Could not save password permanently');
      }
    }
  } else if (opts.requireFirestore) {
    console.warn('[account-store] Firebase not connected — memory only');
  }
  return { backend: 'memory' };
}

export async function changePassword(
  id: string,
  current: string,
  next: string
): Promise<{ ok: boolean; error?: string; backend?: 'firestore' | 'memory'; warning?: string }> {
  const currentPw = String(current || '').trim();
  const nextPw = String(next || '').trim();

  if (!nextPw || nextPw.length < 6) {
    return { ok: false, error: 'New password must be at least 6 characters' };
  }

  let acc = await verifyAccountPassword(id, currentPw);

  // Temp password 1234 accepted when hash is out of sync (first deploy / memory vs Firestore).
  if (!acc && currentPw === DEFAULT_TEMP) {
    try {
      const existing = await findAccount(id);
      if (existing && existing.status === 'active') {
        acc = existing;
      } else {
        // Ensure Super Admin seed exists so first-time change can complete
        const seed = await buildSeed();
        if (seed[id]) {
          acc = seed[id];
          await persist(acc, { requireFirestore: false });
        }
      }
    } catch (e) {
      console.error('[account-store] temp password recovery failed', e);
      // Last resort: still allow SMA/PPT with 1234 even if Firestore is broken
      if (id === 'SMA' || id === 'PPT') {
        const seed = await buildSeed();
        acc = seed[id] || null;
      }
    }
  }

  if (!acc) return { ok: false, error: 'Current password is incorrect' };

  const { hash, salt } = await hashPassword(nextPw);
  const updated: AccountRecord = {
    ...acc,
    passwordHash: hash,
    salt,
    mustChangePassword: false,
    passwordChangedAt: new Date().toISOString(),
  };

  // Always persist to memory first so this session is never stuck on the set-password screen
  await persist(updated, { requireFirestore: false });

  if (!useFs()) {
    return {
      ok: true,
      backend: 'memory',
      warning: 'Password saved on this server only. Add FIREBASE_SERVICE_ACCOUNT_JSON for permanent storage.',
    };
  }

  try {
    await fsSaveUser(updated);
    const check = await fsGetUser(updated.id);
    if (check && check.passwordHash === updated.passwordHash) {
      return { ok: true, backend: 'firestore' };
    }
    // Write did not stick — still OK for this login; user is not blocked
    return {
      ok: true,
      backend: 'memory',
      warning: 'Password updated for this session. Firestore did not confirm the save — check Firebase setup.',
    };
  } catch (e) {
    const raw = e instanceof Error ? e.message : String(e);
    const friendly =
      /5\s*NOT_FOUND|NOT_FOUND/i.test(raw)
        ? 'Firebase project has no Firestore database yet (or wrong project). Password was still updated for this session — create Firestore in Firebase Console, then change password again to store it permanently.'
        : /PERMISSION_DENIED|permission/i.test(raw)
          ? 'Firestore permission denied. Password updated for this session only.'
          : `Password updated for this session. Cloud save failed: ${raw}`;
    console.error('[account-store] changePassword Firestore', e);
    return { ok: true, backend: 'memory', warning: friendly };
  }
}

export async function resetPassword(
  id: string
): Promise<{ ok: boolean; error?: string; tempPassword?: string; backend?: 'firestore' | 'memory' }> {
  const acc = await findAccount(id);
  if (!acc) return { ok: false, error: 'Account not found' };
  const { hash, salt } = await hashPassword(DEFAULT_TEMP);
  const updated: AccountRecord = {
    ...acc,
    passwordHash: hash,
    salt,
    mustChangePassword: true,
    passwordChangedAt: undefined,
  };
  try {
    const result = await persist(updated, { requireFirestore: useFs() });
    return { ok: true, tempPassword: DEFAULT_TEMP, backend: result.backend };
  } catch (e) {
    await persist(updated, { requireFirestore: false });
    return {
      ok: true,
      tempPassword: DEFAULT_TEMP,
      backend: 'memory',
      error: e instanceof Error ? e.message : undefined,
    };
  }
}

export async function setGrantedPowers(
  id: string,
  powers: ElevatedPower[]
): Promise<{ ok: boolean; error?: string }> {
  const acc = await findAccount(id);
  if (!acc) return { ok: false, error: 'Account not found' };
  if (acc.role === 'super_admin') return { ok: false, error: 'Cannot modify Super Admin powers' };
  if (acc.role === 'proprietor') {
    powers = powers.filter((p) => p !== 'manage_permissions' && p !== 'manage_users');
  }
  await persist({ ...acc, grantedPowers: [...powers] }, { requireFirestore: false });
  return { ok: true };
}

export async function setAccountEmail(
  id: string,
  email: string
): Promise<{ ok: boolean; error?: string }> {
  const normalized = normalizeEmail(email);
  if (normalized && !looksLikeEmail(normalized)) {
    return { ok: false, error: 'Enter a valid email address' };
  }
  const acc = await findAccount(id);
  if (!acc) return { ok: false, error: 'Account not found' };
  if (normalized) {
    const taken = await findAccountByEmail(normalized);
    if (taken && taken.id !== id) {
      return { ok: false, error: 'This email is already linked to another account' };
    }
  }
  const updated: AccountRecord = { ...acc };
  if (normalized) updated.email = normalized;
  else delete updated.email;
  await persist(updated, { requireFirestore: useFs() });
  return { ok: true };
}

export async function createAccount(input: {
  id: string;
  role: UserRole;
  fullName: string;
  section?: Section;
  email?: string;
}): Promise<AccountRecord> {
  const existing = await findAccount(input.id);
  if (existing) {
    if (
      existing.fullName !== input.fullName ||
      existing.role !== input.role ||
      existing.section !== input.section ||
      (input.email && existing.email !== normalizeEmail(input.email))
    ) {
      const updated: AccountRecord = {
        ...existing,
        fullName: input.fullName || existing.fullName,
        role: input.role,
        section: input.section ?? existing.section,
        email: input.email ? normalizeEmail(input.email) : existing.email,
      };
      await persist(updated, { requireFirestore: useFs() });
      return updated;
    }
    return existing;
  }
  const { hash, salt } = await hashPassword(DEFAULT_TEMP);
  const rec: AccountRecord = {
    id: input.id,
    role: input.role,
    fullName: input.fullName,
    status: 'active',
    section: input.section,
    email: input.email ? normalizeEmail(input.email) : undefined,
    passwordHash: hash,
    salt,
    mustChangePassword: true,
    grantedPowers: [],
  };
  await persist(rec, { requireFirestore: useFs() });
  return rec;
}

export async function ensureAccount(input: {
  id: string;
  role: UserRole;
  fullName: string;
  section?: Section;
  email?: string;
  forceReset?: boolean;
  syncProfile?: boolean;
}): Promise<{ account: AccountRecord; created: boolean; tempPassword: string }> {
  const existing = await findAccount(input.id);
  if (existing && !input.forceReset) {
    const shouldSync =
      input.syncProfile !== false &&
      ((input.fullName && input.fullName !== existing.fullName) ||
        (input.role && input.role !== existing.role) ||
        (input.section && input.section !== existing.section) ||
        (input.email && normalizeEmail(input.email) !== existing.email));
    if (shouldSync) {
      const updated: AccountRecord = {
        ...existing,
        fullName: input.fullName || existing.fullName,
        role: input.role || existing.role,
        section: input.section ?? existing.section,
        email: input.email ? normalizeEmail(input.email) : existing.email,
      };
      await persist(updated, { requireFirestore: useFs() });
      return { account: updated, created: false, tempPassword: DEFAULT_TEMP };
    }
    return { account: existing, created: false, tempPassword: DEFAULT_TEMP };
  }
  if (existing && input.forceReset) {
    const reset = await resetPassword(input.id);
    const acc = await findAccount(input.id);
    return {
      account: acc || existing,
      created: false,
      tempPassword: reset.tempPassword || DEFAULT_TEMP,
    };
  }
  const account = await createAccount(input);
  return { account, created: true, tempPassword: DEFAULT_TEMP };
}

export async function seedFirestoreUsers(): Promise<{ seeded: boolean; count: number; backend: string }> {
  if (!useFs()) return { seeded: false, count: 0, backend: 'memory' };
  try {
    const seed = await buildSeed();
    const result = await fsSeedUsersIfEmpty(seed);
    return { ...result, backend: 'firestore' };
  } catch (e) {
    console.error('[account-store] seed failed', e);
    return { seeded: false, count: 0, backend: 'memory' };
  }
}

export const TEMP_PASSWORD = DEFAULT_TEMP;
