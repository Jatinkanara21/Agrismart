import { auth, isFirebaseClientConfigured } from './firebase';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');
export const DEMO_SESSION_KEY = 'agrismart_demo_session';

export interface DemoSession {
  uid: string;
  email: string;
  name: string;
  role: 'farmer' | 'admin';
}

export function getDemoSession(): DemoSession | null {
  try {
    const raw = localStorage.getItem(DEMO_SESSION_KEY);
    return raw ? (JSON.parse(raw) as DemoSession) : null;
  } catch {
    return null;
  }
}

async function buildAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {};
  if (isFirebaseClientConfigured && auth?.currentUser) {
    const token = await auth.currentUser.getIdToken();
    headers['Authorization'] = `Bearer ${token}`;
  } else {
    const demo = getDemoSession();
    if (demo) {
      headers['x-demo-user-id'] = demo.uid;
      headers['x-demo-user-email'] = demo.email;
      headers['x-demo-user-name'] = demo.name;
      headers['x-demo-user-role'] = demo.role;
    }
  }
  return headers;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const authHeaders = await buildAuthHeaders();
  const isFormData = options.body instanceof FormData;

  const resp = await fetch(`${API_BASE}${path.startsWith('/') ? path : `/${path}`}`, {
    ...options,
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...authHeaders,
      ...(options.headers as Record<string, string> | undefined),
    },
  });

  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const msg =
      (data as { message?: string; error?: string }).message ||
      (data as { error?: string }).error ||
      `Request failed with status ${resp.status}`;
    throw new Error(msg);
  }
  return data as T;
}
