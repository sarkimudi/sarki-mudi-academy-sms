/**
 * Firebase Admin SDK (server only).
 * Set FIREBASE_SERVICE_ACCOUNT_JSON to the full service account JSON.
 * Never commit the key file to GitHub.
 */

import { getApps, initializeApp, cert, type App } from 'firebase-admin/app';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';

let _app: App | null = null;
let _db: Firestore | null = null;
let _initError: string | null = null;
let _tried = false;

function parseServiceAccount(): object | null {
  let raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw || !raw.trim()) return null;
  raw = raw.trim();
  // Strip wrapping quotes if pasted with them
  if ((raw.startsWith('"') && raw.endsWith('"')) || (raw.startsWith("'") && raw.endsWith("'"))) {
    raw = raw.slice(1, -1);
  }
  try {
    let parsed: unknown = JSON.parse(raw);
    // Double-encoded string
    if (typeof parsed === 'string') {
      parsed = JSON.parse(parsed);
    }
    if (!parsed || typeof parsed !== 'object') {
      _initError = 'FIREBASE_SERVICE_ACCOUNT_JSON is not a JSON object';
      return null;
    }
    const obj = parsed as Record<string, unknown>;
    if (typeof obj.private_key === 'string') {
      obj.private_key = obj.private_key.replace(/\\n/g, '\n');
    }
    if (!obj.client_email || !obj.private_key) {
      _initError = 'Service account JSON missing client_email or private_key';
      return null;
    }
    return obj;
  } catch (e) {
    _initError =
      e instanceof Error
        ? `Invalid FIREBASE_SERVICE_ACCOUNT_JSON: ${e.message}`
        : 'FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON';
    return null;
  }
}

export function isAdminConfigured(): boolean {
  return Boolean(process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim());
}

export function getAdminApp(): App | null {
  if (_app) return _app;
  if (_tried && !_app) return null;
  _tried = true;
  if (!isAdminConfigured()) return null;
  try {
    if (getApps().length) {
      _app = getApps()[0]!;
      return _app;
    }
    const sa = parseServiceAccount();
    if (!sa) return null;
    _app = initializeApp({
      credential: cert(sa as Parameters<typeof cert>[0]),
      projectId:
        (sa as { project_id?: string }).project_id ||
        process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    });
    return _app;
  } catch (e) {
    _initError = e instanceof Error ? e.message : 'Firebase Admin init failed';
    console.error('[firebase-admin]', _initError);
    return null;
  }
}

export function getAdminDb(): Firestore | null {
  if (_db) return _db;
  const app = getAdminApp();
  if (!app) return null;
  try {
    _db = getFirestore(app);
    return _db;
  } catch (e) {
    _initError = e instanceof Error ? e.message : 'Firestore init failed';
    return null;
  }
}

export function getAdminInitError(): string | null {
  return _initError;
}

/** True only when Admin actually initialized (not just env present). */
export function isFirestoreReady(): boolean {
  return Boolean(getAdminDb());
}

export function dataBackend(): 'firestore' | 'memory' {
  return isFirestoreReady() ? 'firestore' : 'memory';
}
