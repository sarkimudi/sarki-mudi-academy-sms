/**
 * Feedback inbox — Firestore when configured, otherwise in-memory (dev only).
 * On Vercel, memory is not shared between serverless instances, so Firestore is required
 * for public submissions to appear for SMA / PPT.
 */

import type { RequestSubmission, RequestType, RequestStatus } from '@/types';
import { getAdminDb, isFirestoreReady } from '@/lib/firebase-admin';

const COLLECTION = 'feedback';

let memory: RequestSubmission[] = [
  {
    id: 'req-demo-1',
    type: 'suggestion',
    title: 'Example: Extra Quran session',
    message: 'Parents suggested an extra weekend Quran revision class.',
    isAnonymous: false,
    senderId: 'SMA/PRT/0001',
    senderName: 'Demo Parent',
    status: 'new',
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
];

function fromDoc(id: string, data: FirebaseFirestore.DocumentData): RequestSubmission {
  return {
    id,
    type: (data.type as RequestType) || 'suggestion',
    title: String(data.title || ''),
    message: String(data.message || ''),
    isAnonymous: !!data.isAnonymous,
    senderId: data.senderId,
    senderName: data.senderName,
    senderContact: data.senderContact,
    status: (data.status as RequestStatus) || 'new',
    response: data.response,
    respondedBy: data.respondedBy,
    respondedAt: data.respondedAt,
    createdAt: data.createdAt || new Date().toISOString(),
  };
}

export async function getRequests(filter?: { senderId?: string }): Promise<RequestSubmission[]> {
  if (isFirestoreReady()) {
    try {
      const db = getAdminDb()!;
      let q: FirebaseFirestore.Query = db.collection(COLLECTION).orderBy('createdAt', 'desc').limit(200);
      if (filter?.senderId) {
        q = db
          .collection(COLLECTION)
          .where('senderId', '==', filter.senderId)
          .orderBy('createdAt', 'desc')
          .limit(100);
      }
      const snap = await q.get();
      return snap.docs.map((d) => fromDoc(d.id, d.data()));
    } catch (e) {
      console.error('[requests-store get]', e);
      // fall through to memory
    }
  }

  let list = [...memory];
  if (filter?.senderId) list = list.filter((r) => r.senderId === filter.senderId);
  return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function addRequest(data: {
  type?: RequestType;
  title: string;
  message: string;
  isAnonymous?: boolean;
  senderId?: string;
  senderName?: string;
  senderContact?: string;
}): Promise<RequestSubmission> {
  const now = new Date().toISOString();
  const payload = {
    type: (data.type as RequestType) || 'suggestion',
    title: String(data.title).slice(0, 200),
    message: String(data.message).slice(0, 5000),
    isAnonymous: !!data.isAnonymous,
    senderId: data.isAnonymous ? null : data.senderId || null,
    senderName: data.isAnonymous ? null : data.senderName || null,
    senderContact: data.senderContact || null,
    status: 'new' as RequestStatus,
    createdAt: now,
  };

  if (isFirestoreReady()) {
    try {
      const db = getAdminDb()!;
      const ref = await db.collection(COLLECTION).add(payload);
      return fromDoc(ref.id, payload);
    } catch (e) {
      console.error('[requests-store add]', e);
      // fall through
    }
  }

  const r: RequestSubmission = {
    id: `req-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type: payload.type,
    title: payload.title,
    message: payload.message,
    isAnonymous: payload.isAnonymous,
    senderId: payload.senderId || undefined,
    senderName: payload.senderName || undefined,
    senderContact: payload.senderContact || undefined,
    status: 'new',
    createdAt: now,
  };
  memory = [r, ...memory];
  return r;
}

export async function respondToRequest(
  id: string,
  response: string,
  respondedBy: string
): Promise<RequestSubmission | null> {
  const respondedAt = new Date().toISOString();
  const responseText = String(response).slice(0, 5000);

  if (isFirestoreReady()) {
    try {
      const db = getAdminDb()!;
      const ref = db.collection(COLLECTION).doc(id);
      const snap = await ref.get();
      if (!snap.exists) return null;
      await ref.update({
        response: responseText,
        respondedBy,
        respondedAt,
        status: 'responded',
      });
      return fromDoc(id, { ...snap.data(), response: responseText, respondedBy, respondedAt, status: 'responded' });
    } catch (e) {
      console.error('[requests-store respond]', e);
    }
  }

  const r = memory.find((x) => x.id === id);
  if (!r) return null;
  r.response = responseText;
  r.respondedBy = respondedBy;
  r.respondedAt = respondedAt;
  r.status = 'responded';
  return r;
}
