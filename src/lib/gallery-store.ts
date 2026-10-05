/**
 * Homepage gallery images.
 * Firestore collection school_gallery when available; memory fallback otherwise.
 */

import { getAdminDb, isFirestoreReady, dataBackend } from '@/lib/firebase-admin';

export type GalleryItem = {
  id: string;
  title: string;
  caption?: string;
  url: string;
  order: number;
  updatedAt: string;
};

const COLLECTION = 'school_gallery';
let memory: GalleryItem[] = [];

function sanitize(item: GalleryItem): GalleryItem {
  return {
    id: String(item.id),
    title: String(item.title || '').slice(0, 80),
    caption: item.caption ? String(item.caption).slice(0, 120) : '',
    url: String(item.url || ''),
    order: Number(item.order) || 0,
    updatedAt: item.updatedAt || new Date().toISOString(),
  };
}

export async function listGallery(): Promise<GalleryItem[]> {
  if (isFirestoreReady()) {
    try {
      const db = getAdminDb()!;
      const snap = await db.collection(COLLECTION).limit(24).get();
      const items = snap.docs.map((d) => {
        const data = d.data() as Partial<GalleryItem>;
        return sanitize({
          id: data.id || d.id,
          title: data.title || '',
          caption: data.caption || '',
          url: data.url || '',
          order: data.order ?? 0,
          updatedAt: data.updatedAt || '',
        });
      });
      items.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
      memory = items;
      return items;
    } catch (e) {
      console.error('[gallery list]', e);
    }
  }
  return [...memory].sort((a, b) => a.order - b.order);
}

export async function upsertGalleryItem(item: GalleryItem): Promise<GalleryItem> {
  const payload = sanitize({ ...item, updatedAt: new Date().toISOString() });
  if (isFirestoreReady()) {
    try {
      const db = getAdminDb()!;
      await db.collection(COLLECTION).doc(payload.id).set(payload, { merge: true });
    } catch (e) {
      console.error('[gallery upsert]', e);
      throw e;
    }
  }
  const idx = memory.findIndex((x) => x.id === payload.id);
  if (idx >= 0) memory[idx] = payload;
  else memory.push(payload);
  return payload;
}

export async function deleteGalleryItem(id: string): Promise<void> {
  if (isFirestoreReady()) {
    try {
      const db = getAdminDb()!;
      await db.collection(COLLECTION).doc(id).delete();
    } catch (e) {
      console.error('[gallery delete]', e);
      throw e;
    }
  }
  memory = memory.filter((x) => x.id !== id);
}

/** Remove all gallery photos so homepage falls back to default icon tiles */
export async function clearAllGallery(): Promise<{ removed: number }> {
  const items = await listGallery();
  if (isFirestoreReady()) {
    try {
      const db = getAdminDb()!;
      const snap = await db.collection(COLLECTION).limit(50).get();
      let batch = db.batch();
      let ops = 0;
      for (const d of snap.docs) {
        batch.delete(d.ref);
        ops++;
        if (ops >= 400) {
          await batch.commit();
          batch = db.batch();
          ops = 0;
        }
      }
      if (ops > 0) await batch.commit();
    } catch (e) {
      console.error('[gallery clearAll]', e);
      throw e;
    }
  }
  const removed = items.length || memory.length;
  memory = [];
  return { removed };
}

export function galleryBackend() {
  return dataBackend();
}
