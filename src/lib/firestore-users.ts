/**
 * Firestore users collection helpers.
 * Doc IDs encode "/" as "__" (e.g. SMA/HM/C → SMA__HM__C).
 * Never writes undefined field values (Firestore rejects them).
 */
import { getAdminDb, isFirestoreReady } from '@/lib/firebase-admin';
import type { AccountRecord } from '@/lib/account-store';

export function encodeUserDocId(id: string): string {
  return id.replace(/\//g, '__');
}

export function decodeUserDocId(docId: string): string {
  return docId.replace(/__/g, '/');
}

/** Plain object safe for Firestore set/update — no undefined values */
export function sanitizeAccountForFirestore(acc: AccountRecord): Record<string, unknown> {
  const out: Record<string, unknown> = {
    id: acc.id,
    role: acc.role,
    fullName: acc.fullName,
    status: acc.status,
    passwordHash: acc.passwordHash,
    salt: acc.salt,
    mustChangePassword: !!acc.mustChangePassword,
    grantedPowers: Array.isArray(acc.grantedPowers) ? acc.grantedPowers : [],
  };
  if (acc.section) out.section = acc.section;
  if (acc.passwordChangedAt) out.passwordChangedAt = acc.passwordChangedAt;
  if (acc.email) out.email = String(acc.email).trim().toLowerCase();
  return out;
}

function docToAccount(id: string, data: Record<string, any> | undefined): AccountRecord | null {
  if (!data) return null;
  const rec: AccountRecord = {
    id: (data.id as string) || id,
    role: data.role,
    fullName: data.fullName,
    status: data.status || 'active',
    passwordHash: data.passwordHash,
    salt: data.salt || '',
    mustChangePassword: !!data.mustChangePassword,
    grantedPowers: Array.isArray(data.grantedPowers) ? data.grantedPowers : [],
  };
  if (data.section) rec.section = data.section;
  if (data.passwordChangedAt) rec.passwordChangedAt = data.passwordChangedAt;
  if (data.email) rec.email = String(data.email).trim().toLowerCase();
  return rec;
}

export async function fsGetUser(id: string): Promise<AccountRecord | null> {
  const db = getAdminDb();
  if (!db) return null;
  const snap = await db.collection('users').doc(encodeUserDocId(id)).get();
  if (!snap.exists) return null;
  return docToAccount(id, snap.data() as Record<string, any> | undefined);
}

export async function fsListUsers(): Promise<AccountRecord[]> {
  const db = getAdminDb();
  if (!db) return [];
  const snap = await db.collection('users').get();
  const list: AccountRecord[] = [];
  snap.forEach((doc) => {
    const id = decodeUserDocId(doc.id);
    const rec = docToAccount(id, doc.data() as Record<string, any> | undefined);
    if (rec) list.push(rec);
  });
  return list;
}

export async function fsFindUserByEmail(email: string): Promise<AccountRecord | null> {
  const db = getAdminDb();
  if (!db) return null;
  const normalized = email.trim().toLowerCase();
  if (!normalized) return null;
  try {
    const snap = await db.collection('users').where('email', '==', normalized).limit(5).get();
    if (!snap.empty) {
      const doc = snap.docs[0];
      return docToAccount(decodeUserDocId(doc.id), doc.data() as Record<string, any>);
    }
  } catch (e) {
    // Missing index or field — fall through to full scan
    console.warn('[fsFindUserByEmail] query failed, scanning', e);
  }
  const all = await fsListUsers();
  return all.find((a) => a.email && a.email.toLowerCase() === normalized) || null;
}

export async function fsSaveUser(acc: AccountRecord): Promise<void> {
  const db = getAdminDb();
  if (!db) throw new Error('Firestore is not ready');
  const data = sanitizeAccountForFirestore(acc);
  await db.collection('users').doc(encodeUserDocId(acc.id)).set(data, { merge: true });
}

export async function fsDeleteUser(id: string): Promise<void> {
  const db = getAdminDb();
  if (!db) throw new Error('Firestore is not ready');
  await db.collection('users').doc(encodeUserDocId(id)).delete();
}

/** @deprecated alias used by older imports */
export async function persistAccount(acc: AccountRecord): Promise<void> {
  if (!isFirestoreReady()) return;
  await fsSaveUser(acc);
}

export async function fsSeedUsersIfEmpty(
  seed: Record<string, AccountRecord>
): Promise<{ seeded: boolean; count: number }> {
  const db = getAdminDb();
  if (!db) return { seeded: false, count: 0 };
  const existing = await db.collection('users').limit(1).get();
  if (!existing.empty) return { seeded: false, count: 0 };
  const batch = db.batch();
  let count = 0;
  for (const acc of Object.values(seed)) {
    const ref = db.collection('users').doc(encodeUserDocId(acc.id));
    batch.set(ref, sanitizeAccountForFirestore(acc), { merge: true });
    count += 1;
  }
  await batch.commit();
  return { seeded: true, count };
}
