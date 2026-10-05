/**
 * One-time recovery codes for Super Admin (SMA) password reset via email.
 * Codes expire in 15 minutes; stored hashed in Firestore when available.
 */

import { createHash, randomInt } from 'crypto';
import { getAdminDb, isFirestoreReady } from '@/lib/firebase-admin';
import { hashPassword } from '@/lib/auth';
import { findAccount } from '@/lib/account-store';
import type { AccountRecord } from '@/lib/account-store';

const ACCOUNT_ID = 'SMA';
const TTL_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;

type TokenDoc = {
  accountId: string;
  codeHash: string;
  expiresAt: string;
  attempts: number;
  createdAt: string;
};

const memTokens = new Map<string, TokenDoc>();
const rateBucket = new Map<string, number[]>();

function hashCode(code: string): string {
  return createHash('sha256').update(code).digest('hex');
}

function generateCode(): string {
  return String(randomInt(100000, 999999));
}

/** Simple rate limit: max 3 requests per email per 15 minutes */
export function allowRecoveryRequest(email: string): boolean {
  const key = email.trim().toLowerCase();
  const now = Date.now();
  const windowMs = TTL_MS;
  const prev = (rateBucket.get(key) || []).filter((t) => now - t < windowMs);
  if (prev.length >= 3) {
    rateBucket.set(key, prev);
    return false;
  }
  prev.push(now);
  rateBucket.set(key, prev);
  return true;
}

async function saveToken(doc: TokenDoc): Promise<void> {
  memTokens.set(doc.accountId, doc);
  if (!isFirestoreReady()) return;
  const db = getAdminDb();
  if (!db) return;
  await db.collection('recovery_tokens').doc(doc.accountId).set(doc, { merge: true });
}

async function loadToken(accountId: string): Promise<TokenDoc | null> {
  if (isFirestoreReady()) {
    try {
      const db = getAdminDb();
      if (db) {
        const snap = await db.collection('recovery_tokens').doc(accountId).get();
        if (snap.exists) return snap.data() as TokenDoc;
      }
    } catch (e) {
      console.error('[recovery] load token failed', e);
    }
  }
  return memTokens.get(accountId) || null;
}

async function clearToken(accountId: string): Promise<void> {
  memTokens.delete(accountId);
  if (!isFirestoreReady()) return;
  try {
    const db = getAdminDb();
    if (db) await db.collection('recovery_tokens').doc(accountId).delete();
  } catch {
    /* ignore */
  }
}

export async function createRecoveryCode(): Promise<{ code: string; expiresAt: string }> {
  const code = generateCode();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + TTL_MS).toISOString();
  const doc: TokenDoc = {
    accountId: ACCOUNT_ID,
    codeHash: hashCode(code),
    expiresAt,
    attempts: 0,
    createdAt: now.toISOString(),
  };
  await saveToken(doc);
  return { code, expiresAt };
}

export async function verifyRecoveryCode(code: string): Promise<{ ok: boolean; error?: string }> {
  const doc = await loadToken(ACCOUNT_ID);
  if (!doc) return { ok: false, error: 'No recovery request found. Request a new code.' };
  if (new Date(doc.expiresAt).getTime() < Date.now()) {
    await clearToken(ACCOUNT_ID);
    return { ok: false, error: 'Code expired. Request a new one.' };
  }
  if (doc.attempts >= MAX_ATTEMPTS) {
    await clearToken(ACCOUNT_ID);
    return { ok: false, error: 'Too many attempts. Request a new code.' };
  }
  const match = hashCode(String(code).trim()) === doc.codeHash;
  if (!match) {
    doc.attempts += 1;
    await saveToken(doc);
    return { ok: false, error: 'Invalid code' };
  }
  return { ok: true };
}

export async function setSuperAdminPassword(
  newPassword: string
): Promise<{ ok: boolean; error?: string }> {
  if (!newPassword || newPassword.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters' };
  }
  const acc = await findAccount(ACCOUNT_ID);
  if (!acc) return { ok: false, error: 'Super Admin account not found' };

  const { hash, salt } = await hashPassword(newPassword);
  const updated: AccountRecord = {
    ...acc,
    passwordHash: hash,
    salt,
    mustChangePassword: false,
    passwordChangedAt: new Date().toISOString(),
  };

  // Persist via account-store path — re-use fsSaveUser through dynamic import to avoid cycles
  const { fsSaveUser } = await import('@/lib/firestore-users');
  const { isFirestoreReady: ready } = await import('@/lib/firebase-admin');
  if (ready()) {
    try {
      await fsSaveUser(updated);
    } catch (e) {
      console.error('[recovery] save password failed', e);
      return { ok: false, error: 'Could not save password permanently' };
    }
  } else {
    return { ok: false, error: 'Firestore not ready' };
  }

  await clearToken(ACCOUNT_ID);
  return { ok: true };
}

export const SUPER_ADMIN_ID = ACCOUNT_ID;
