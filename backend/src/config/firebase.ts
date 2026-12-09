import admin from 'firebase-admin';
import { env } from './env.js';

let firebaseApp: admin.app.App | null = null;

function initFirebaseAdmin(): admin.app.App | null {
  if (admin.apps.length > 0) {
    return admin.apps[0] ?? null;
  }

  try {
    if (env.firebaseServiceAccountJson) {
      let rawJson = env.firebaseServiceAccountJson.trim();
      if (
        (rawJson.startsWith("'") && rawJson.endsWith("'")) ||
        (rawJson.startsWith('"') && rawJson.endsWith('"'))
      ) {
        rawJson = rawJson.slice(1, -1).trim();
      }
      const parsed = JSON.parse(rawJson) as admin.ServiceAccount & { private_key?: string };
      if (typeof parsed.private_key === 'string') {
        parsed.private_key = parsed.private_key.replace(/\\n/g, '\n');
      }
      firebaseApp = admin.initializeApp({
        credential: admin.credential.cert(parsed),
        projectId: env.firebaseProjectId || parsed.projectId,
      });
      return firebaseApp;
    }

    if (process.env.GOOGLE_APPLICATION_CREDENTIALS && env.firebaseProjectId) {
      firebaseApp = admin.initializeApp({
        credential: admin.credential.applicationDefault(),
        projectId: env.firebaseProjectId,
      });
      return firebaseApp;
    }
  } catch (err) {
    console.error('[Firebase] Failed to initialize Firebase Admin SDK:', err);
  }

  return null;
}

const app = initFirebaseAdmin();

export const isFirebaseConfigured = Boolean(app);
export const firebaseAuth = app ? app.auth() : null;
export const firestoreDb = app ? app.firestore() : null;
if (firestoreDb) {
  firestoreDb.settings({ ignoreUndefinedProperties: true });
}
