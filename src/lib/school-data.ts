/**
 * Permanent school records in Firestore when Admin is configured.
 * Falls back to in-memory only if Firestore is unavailable.
 *
 * Document IDs encode "/" as "__" (SMA/STF/0001 → SMA__STF__0001).
 * Undefined fields are stripped (Firestore rejects them).
 *
 * SAFETY:
 * - saveList will NOT delete all existing documents when items is empty.
 * - expenses & payments never bulk-delete missing IDs (append/merge only).
 * - listDocuments never uses orderBy on optional fields (docs without the
 *   field are silently excluded by Firestore — that hid real expenses).
 */

import { getAdminDb, isFirestoreReady, dataBackend } from '@/lib/firebase-admin';

export type SchoolResource =
  | 'students'
  | 'classes'
  | 'fees'
  | 'settings'
  | 'expenses'
  | 'payments'
  | 'teachers'
  | 'staff'
  | 'results'
  | 'staff_attendance'
  | 'duty'
  | 'duty_settings'
  | 'subjects'
  | 'timetable'
  | 'announcements'
  | 'student_attendance';

export type ListResource =
  | 'students'
  | 'classes'
  | 'expenses'
  | 'payments'
  | 'teachers'
  | 'staff'
  | 'results'
  | 'staff_attendance'
  | 'duty'
  | 'subjects'
  | 'timetable'
  | 'announcements'
  | 'student_attendance';
export type SingletonResource = 'fees' | 'settings' | 'duty_settings';

const COLLECTION: Record<SchoolResource, string> = {
  students: 'school_students',
  classes: 'school_classes',
  fees: 'school_fees',
  settings: 'school_settings',
  expenses: 'school_expenses',
  payments: 'school_payments',
  teachers: 'school_teachers',
  staff: 'school_staff',
  results: 'school_results',
  staff_attendance: 'school_staff_attendance',
  duty: 'school_duty',
  duty_settings: 'school_duty_settings',
  subjects: 'school_subjects',
  timetable: 'school_timetable',
  announcements: 'school_announcements',
  student_attendance: 'school_student_attendance',
};

const SINGLE_DOC: Partial<Record<SchoolResource, string>> = {
  fees: 'current',
  settings: 'current',
  duty_settings: 'current',
};

const LIST_RESOURCES: ListResource[] = [
  'students',
  'classes',
  'expenses',
  'payments',
  'teachers',
  'staff',
  'results',
  'staff_attendance',
  'duty',
  'subjects',
  'timetable',
  'announcements',
  'student_attendance',
];
const SINGLE_RESOURCES: SingletonResource[] = ['fees', 'settings', 'duty_settings'];

/** Money collections — never delete rows just because they were missing from a bulk payload */
const APPEND_ONLY: Set<ListResource> = new Set(['expenses', 'payments']);

const memory: Record<string, unknown> = {
  students: null,
  classes: null,
  fees: null,
  settings: null,
  expenses: null,
  payments: null,
  teachers: null,
  staff: null,
  results: null,
  staff_attendance: null,
  duty: null,
  duty_settings: null,
  subjects: null,
  timetable: null,
  announcements: null,
  student_attendance: null,
};

export function encodeDocId(id: string): string {
  return String(id).replace(/\//g, '__');
}

export function decodeDocId(id: string): string {
  return String(id).replace(/__/g, '/');
}

function sanitize(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined) continue;
    if (v !== null && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date)) {
      out[k] = sanitize(v as Record<string, unknown>);
    } else {
      out[k] = v;
    }
  }
  return out;
}

function sortKey(item: Record<string, unknown>): string {
  return String(item.updatedAt || item.createdAt || item.date || item.id || '');
}

export function getDataBackend() {
  return dataBackend();
}

export function isListResource(r: string): r is ListResource {
  return LIST_RESOURCES.includes(r as ListResource);
}

export function isSingletonResource(r: string): r is SingletonResource {
  return SINGLE_RESOURCES.includes(r as SingletonResource);
}

/** 1 Firestore read via aggregation — prefer this for dashboard cards. */
export async function countDocuments(resource: ListResource): Promise<number> {
  if (isFirestoreReady()) {
    try {
      const db = getAdminDb()!;
      const snap = await db.collection(COLLECTION[resource]).count().get();
      return Number(snap.data().count || 0);
    } catch (e) {
      console.error(`[school-data count ${resource}]`, e);
    }
  }
  const mem = memory[resource];
  if (Array.isArray(mem)) return mem.length;
  return 0;
}

export async function listDocuments(resource: ListResource): Promise<Record<string, unknown>[]> {
  if (isFirestoreReady()) {
    try {
      const db = getAdminDb()!;
      // IMPORTANT: do NOT orderBy optional fields like updatedAt.
      const snap = await db.collection(COLLECTION[resource]).limit(2000).get();
      const items = snap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        const id = (data.id as string) || decodeDocId(d.id);
        return { ...data, id };
      });
      items.sort((a, b) => sortKey(b).localeCompare(sortKey(a)));
      return items;
    } catch (e) {
      console.error(`[school-data list ${resource}]`, e);
    }
  }
  const mem = memory[resource];
  if (Array.isArray(mem)) {
    const items = [...(mem as Record<string, unknown>[])];
    items.sort((a, b) => sortKey(b).localeCompare(sortKey(a)));
    return items;
  }
  return [];
}

export async function getDocument(
  resource: ListResource,
  id: string
): Promise<Record<string, unknown> | null> {
  if (isFirestoreReady()) {
    try {
      const db = getAdminDb()!;
      const snap = await db.collection(COLLECTION[resource]).doc(encodeDocId(id)).get();
      if (!snap.exists) return null;
      const data = snap.data() as Record<string, unknown>;
      return { ...data, id: (data.id as string) || id };
    } catch (e) {
      console.error(`[school-data get ${resource}]`, e);
    }
  }
  const mem = memory[resource];
  if (Array.isArray(mem)) {
    return (mem as { id: string }[]).find((x) => x.id === id) || null;
  }
  return null;
}

export async function saveList(
  resource: ListResource,
  items: Record<string, unknown>[],
  opts: { allowEmpty?: boolean } = {}
): Promise<{ ok: true; count: number; backend: string }> {
  if (!opts.allowEmpty && items.length === 0) {
    const existing = await listDocuments(resource);
    if (existing.length > 0) {
      console.error(
        `[school-data saveList] BLOCKED empty overwrite of ${resource} (${existing.length} existing)`
      );
      throw new Error(
        `Refused to clear ${resource}: ${existing.length} record(s) still exist. Use delete per record if needed.`
      );
    }
  }

  if (APPEND_ONLY.has(resource)) {
    console.warn(`[school-data saveList] ${resource} redirected to upsertList (no bulk delete)`);
    return upsertList(resource, items);
  }

  const now = new Date().toISOString();
  const normalized = items.map((item) => {
    const rawId = String(
      item.id || item.staffId || item.admissionNumber || `id-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    );
    return sanitize({ ...item, id: rawId, updatedAt: now });
  });

  if (isFirestoreReady()) {
    try {
      const db = getAdminDb()!;
      const col = db.collection(COLLECTION[resource]);
      const existing = await col.get();
      const keep = new Set(normalized.map((x) => encodeDocId(String(x.id))));

      let batch = db.batch();
      let ops = 0;
      const commit = async () => {
        if (ops > 0) {
          await batch.commit();
          batch = db.batch();
          ops = 0;
        }
      };

      for (const d of existing.docs) {
        if (!keep.has(d.id)) {
          batch.delete(d.ref);
          ops++;
          if (ops >= 400) await commit();
        }
      }
      for (const item of normalized) {
        batch.set(col.doc(encodeDocId(String(item.id))), item, { merge: true });
        ops++;
        if (ops >= 400) await commit();
      }
      await commit();
      memory[resource] = normalized;
      return { ok: true, count: normalized.length, backend: 'firestore' };
    } catch (e) {
      console.error(`[school-data saveList ${resource}]`, e);
      memory[resource] = normalized;
      throw e;
    }
  }

  memory[resource] = normalized;
  return { ok: true, count: normalized.length, backend: 'memory' };
}

export async function upsertList(
  resource: ListResource,
  items: Record<string, unknown>[]
): Promise<{ ok: true; count: number; backend: string }> {
  const now = new Date().toISOString();
  const normalized = items.map((item) => {
    const rawId = String(
      item.id || item.staffId || item.admissionNumber || `id-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    );
    return sanitize({ ...item, id: rawId, updatedAt: now });
  });

  if (isFirestoreReady()) {
    try {
      const db = getAdminDb()!;
      const col = db.collection(COLLECTION[resource]);
      let batch = db.batch();
      let ops = 0;
      const commit = async () => {
        if (ops > 0) {
          await batch.commit();
          batch = db.batch();
          ops = 0;
        }
      };
      for (const item of normalized) {
        batch.set(col.doc(encodeDocId(String(item.id))), item, { merge: true });
        ops++;
        if (ops >= 400) await commit();
      }
      await commit();

      const existing = (memory[resource] as Record<string, unknown>[] | null) || [];
      const byId = new Map(existing.map((x) => [String(x.id), x]));
      for (const item of normalized) byId.set(String(item.id), item);
      memory[resource] = Array.from(byId.values());
      return { ok: true, count: normalized.length, backend: 'firestore' };
    } catch (e) {
      console.error(`[school-data upsertList ${resource}]`, e);
      throw e;
    }
  }

  const existing = (memory[resource] as Record<string, unknown>[] | null) || [];
  const byId = new Map(existing.map((x) => [String(x.id), x]));
  for (const item of normalized) byId.set(String(item.id), item);
  memory[resource] = Array.from(byId.values());
  return { ok: true, count: normalized.length, backend: 'memory' };
}

export async function addDocument(
  resource: ListResource,
  item: Record<string, unknown>
): Promise<{ ok: true; item: Record<string, unknown>; backend: string }> {
  const now = new Date().toISOString();
  const id = String(item.id || item.staffId || `id-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
  const payload = sanitize({ ...item, id, updatedAt: now, createdAt: item.createdAt || now });

  if (isFirestoreReady()) {
    try {
      const db = getAdminDb()!;
      await db.collection(COLLECTION[resource]).doc(encodeDocId(id)).set(payload, { merge: true });
      const mem = (memory[resource] as Record<string, unknown>[] | null) || [];
      memory[resource] = [payload, ...mem.filter((x) => String(x.id) !== id)];
      return { ok: true, item: payload, backend: 'firestore' };
    } catch (e) {
      console.error(`[school-data addDocument ${resource}]`, e);
      throw e;
    }
  }

  const mem = (memory[resource] as Record<string, unknown>[] | null) || [];
  memory[resource] = [payload, ...mem];
  return { ok: true, item: payload, backend: 'memory' };
}

export async function updateDocument(
  resource: ListResource,
  id: string,
  patch: Record<string, unknown>
): Promise<{ ok: true; item: Record<string, unknown>; backend: string }> {
  const now = new Date().toISOString();
  const existing = await getDocument(resource, id);
  if (!existing) throw new Error('Record not found');
  const payload = sanitize({ ...existing, ...patch, id, updatedAt: now, lastEditedAt: now });

  if (isFirestoreReady()) {
    try {
      const db = getAdminDb()!;
      await db.collection(COLLECTION[resource]).doc(encodeDocId(id)).set(payload, { merge: true });
      const mem = (memory[resource] as Record<string, unknown>[] | null) || [];
      memory[resource] = mem.map((x) => (String(x.id) === id ? payload : x));
      return { ok: true, item: payload, backend: 'firestore' };
    } catch (e) {
      console.error(`[school-data updateDocument ${resource}]`, e);
      throw e;
    }
  }

  const mem = (memory[resource] as Record<string, unknown>[] | null) || [];
  memory[resource] = mem.map((x) => (String(x.id) === id ? payload : x));
  if (!mem.find((x) => String(x.id) === id)) memory[resource] = [payload, ...mem];
  return { ok: true, item: payload, backend: 'memory' };
}

export async function deleteDocument(
  resource: ListResource,
  id: string
): Promise<{ ok: true; backend: string }> {
  if (isFirestoreReady()) {
    try {
      const db = getAdminDb()!;
      await db.collection(COLLECTION[resource]).doc(encodeDocId(id)).delete();
      const mem = (memory[resource] as Record<string, unknown>[] | null) || [];
      memory[resource] = mem.filter((x) => String(x.id) !== id);
      return { ok: true, backend: 'firestore' };
    } catch (e) {
      console.error(`[school-data deleteDocument ${resource}]`, e);
      throw e;
    }
  }
  const mem = (memory[resource] as Record<string, unknown>[] | null) || [];
  memory[resource] = mem.filter((x) => String(x.id) !== id);
  return { ok: true, backend: 'memory' };
}

export async function saveSingleton(
  resource: SingletonResource,
  data: Record<string, unknown>
): Promise<{ ok: true; backend: string }> {
  const id = SINGLE_DOC[resource] || 'current';
  const payload = sanitize({ ...data, id, updatedAt: new Date().toISOString() });

  if (isFirestoreReady()) {
    try {
      const db = getAdminDb()!;
      await db.collection(COLLECTION[resource]).doc(id).set(payload, { merge: true });
      memory[resource] = payload;
      return { ok: true, backend: 'firestore' };
    } catch (e) {
      console.error(`[school-data saveSingleton ${resource}]`, e);
      throw e;
    }
  }
  memory[resource] = payload;
  return { ok: true, backend: 'memory' };
}

export async function getSingleton(
  resource: SingletonResource
): Promise<Record<string, unknown> | null> {
  const id = SINGLE_DOC[resource] || 'current';
  if (isFirestoreReady()) {
    try {
      const db = getAdminDb()!;
      const snap = await db.collection(COLLECTION[resource]).doc(id).get();
      if (!snap.exists) return null;
      return { id: snap.id, ...snap.data() };
    } catch (e) {
      console.error(`[school-data getSingleton ${resource}]`, e);
    }
  }
  const mem = memory[resource];
  if (mem && typeof mem === 'object') return mem as Record<string, unknown>;
  return null;
}
