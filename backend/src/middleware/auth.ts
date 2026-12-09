import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';
import { firebaseAuth, firestoreDb, isFirebaseConfigured } from '../config/firebase.js';
import { dataStore } from '../services/dataStore.js';

export type UserRole = 'farmer' | 'admin';

export interface AuthenticatedUser {
  uid: string;
  email: string;
  name: string;
  role: UserRole;
  authMode: 'firebase' | 'local-demo';
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

async function resolveRole(uid: string, email: string, tokenRole?: unknown): Promise<UserRole> {
  if (tokenRole === 'admin') return 'admin';
  if (email && env.adminEmails.includes(email.toLowerCase())) return 'admin';

  if (firestoreDb) {
    const snap = await firestoreDb.collection('users').doc(uid).get();
    const data = snap.data();
    if (data?.role === 'admin') return 'admin';
  }

  const stored = await dataStore.getUser(uid);
  if (stored?.role === 'admin') return 'admin';

  return 'farmer';
}

export async function authenticateOptional(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (token && firebaseAuth) {
    try {
      const decoded = await firebaseAuth.verifyIdToken(token);
      const email = decoded.email || '';
      const role = await resolveRole(decoded.uid, email, decoded.role);
      req.user = {
        uid: decoded.uid,
        email,
        name: (decoded.name as string | undefined) || email.split('@')[0] || 'Farmer',
        role,
        authMode: 'firebase',
      };
      next();
      return;
    } catch {
      // Invalid Firebase token -> treat as unauthenticated
      next();
      return;
    }
  }

  // Local unconfigured development fallback (disabled when Firebase Admin is configured or in production)
  if (!isFirebaseConfigured && env.nodeEnv !== 'production') {
    const demoUid = req.header('x-demo-user-id');
    const demoEmail = req.header('x-demo-user-email') || '';
    const demoName = req.header('x-demo-user-name') || 'Demo Farmer';
    const demoRoleHeader = req.header('x-demo-user-role');

    if (demoUid) {
      const stored = await dataStore.getUser(demoUid);
      const role: UserRole =
        stored?.role === 'admin' ||
        (demoRoleHeader === 'admin' && env.adminEmails.includes(demoEmail.toLowerCase())) ||
        demoUid === 'demo-admin-001'
          ? 'admin'
          : 'farmer';

      req.user = {
        uid: demoUid,
        email: demoEmail || `${demoUid}@agrismart.local`,
        name: stored?.name || demoName,
        role,
        authMode: 'local-demo',
      };
    }
  }

  next();
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({
      error: 'Authentication required',
      message: 'Please sign in to access this resource.',
    });
    return;
  }
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  if (req.user.role !== 'admin') {
    res.status(403).json({
      error: 'Forbidden',
      message: 'Administrator privileges verified on server are required for this action.',
    });
    return;
  }
  next();
}
