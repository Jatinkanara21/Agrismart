import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut as fbSignOut,
  updateProfile,
} from 'firebase/auth';
import { apiRequest, DEMO_SESSION_KEY, getDemoSession, type DemoSession } from '../lib/api';
import { auth, googleProvider, isFirebaseClientConfigured } from '../lib/firebase';

export interface UserProfile {
  uid: string;
  email: string;
  name: string;
  role: 'farmer' | 'admin';
  phone?: string;
  state?: string;
  district?: string;
  village?: string;
  preferredLanguage?: string;
  primaryCrops?: string[];
  totalLandHa?: number;
  status?: 'active' | 'suspended';
}

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  authMode: 'firebase' | 'local-demo';
  firebaseConfigured: boolean;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  loginWithGoogleRedirect: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  loginDemo: (role: 'farmer' | 'admin') => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const syncServerProfile = useCallback(async () => {
    try {
      const res = await apiRequest<{ profile: UserProfile }>('/profile');
      setUser(res.profile);
    } catch {
      if (isFirebaseClientConfigured && auth?.currentUser) {
        const fbUser = auth.currentUser;
        setUser({
          uid: fbUser.uid,
          email: fbUser.email || '',
          name: fbUser.displayName || fbUser.email?.split('@')[0] || 'Farmer',
          role: 'farmer',
          status: 'active',
        });
        return;
      }
      const demo = getDemoSession();
      if (demo) {
        setUser({
          uid: demo.uid,
          email: demo.email,
          name: demo.name,
          role: demo.role,
          status: 'active',
        });
        return;
      }
      setUser(null);
    }
  }, []);

  useEffect(() => {
    if (isFirebaseClientConfigured && auth) {
      getRedirectResult(auth).catch(() => undefined);
      const unsub = onAuthStateChanged(auth, async (fbUser) => {
        if (fbUser) {
          await syncServerProfile();
        } else {
          setUser(null);
        }
        setLoading(false);
      });
      return () => unsub();
    } else {
      const demo = getDemoSession();
      if (demo) {
        syncServerProfile().finally(() => setLoading(false));
      } else {
        setLoading(false);
      }
    }
  }, [syncServerProfile]);

  const loginWithEmail = async (email: string, password: string) => {
    if (!auth) throw new Error('Firebase Auth is not configured in .env. Use Local Demo Sign-In or add VITE_FIREBASE_* keys.');
    await signInWithEmailAndPassword(auth, email, password);
    await syncServerProfile();
  };

  const registerWithEmail = async (name: string, email: string, password: string) => {
    if (!auth) throw new Error('Firebase Auth is not configured in .env.');
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName: name });
    await syncServerProfile();
  };

  const loginWithGoogle = async () => {
    if (!auth || !googleProvider) throw new Error('Firebase Google Auth is not configured in .env.');
    try {
      await signInWithPopup(auth, googleProvider);
      await syncServerProfile();
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        await signInWithRedirect(auth, googleProvider);
        return;
      }
      throw err;
    }
  };

  const loginWithGoogleRedirect = async () => {
    if (!auth || !googleProvider) throw new Error('Firebase Google Auth is not configured in .env.');
    await signInWithRedirect(auth, googleProvider);
  };

  const resetPassword = async (email: string) => {
    if (!auth) throw new Error('Firebase Auth is not configured in .env.');
    await sendPasswordResetEmail(auth, email);
  };

  const loginDemo = async (role: 'farmer' | 'admin') => {
    const session: DemoSession =
      role === 'admin'
        ? {
            uid: 'demo-admin-001',
            email: 'admin@agrismart.local',
            name: 'AgriSmart Admin',
            role: 'admin',
          }
        : {
            uid: 'demo-farmer-001',
            email: 'farmer@agrismart.local',
            name: 'Rajesh Patel',
            role: 'farmer',
          };
    localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(session));
    await syncServerProfile();
  };

  const logout = async () => {
    if (isFirebaseClientConfigured && auth) {
      await fbSignOut(auth);
    }
    localStorage.removeItem(DEMO_SESSION_KEY);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        authMode: isFirebaseClientConfigured ? 'firebase' : 'local-demo',
        firebaseConfigured: isFirebaseClientConfigured,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        loginWithGoogleRedirect,
        resetPassword,
        loginDemo,
        logout,
        refreshProfile: syncServerProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
