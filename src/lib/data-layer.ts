/**
 * Data access boundary.
 * Today: in-memory stores (demo-store, account-store, duty-store, admissions-store, audit-store, photo-store).
 * Production: when isFirebaseConfigured(), server routes should use Firebase Admin SDK
 * against collections in firestore-schema.ts. Client never talks to Firestore directly
 * for sensitive data (security rules deny all client access).
 */

import { isFirebaseConfigured } from '@/lib/firebase';

export function dataMode(): 'demo_memory' | 'firestore' {
  return isFirebaseConfigured() ? 'firestore' : 'demo_memory';
}

export function assertServerOnly() {
  if (typeof window !== 'undefined') {
    throw new Error('Data layer must run on the server');
  }
}
