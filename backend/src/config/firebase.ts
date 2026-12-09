import admin from 'firebase-admin';
import { env } from './env.js';

let firebaseApp: admin.app.App | null = null;

function initFirebaseAdmin(): admin.app.App | null {
  if (admin.apps.length > 0) {
    return admin.apps[0] ?? null;
  }

  try {
    if (env.firebaseServiceAccountJson) {
      const parsed = JSON.parse(env.firebaseServiceAccountJson) as admin.ServiceAccount;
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
