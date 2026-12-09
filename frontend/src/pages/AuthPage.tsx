import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Leaf, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ErrorBanner, InfoBanner } from '../components/ui';

export const AuthPage: React.FC = () => {
  const {
    loginWithEmail,
    registerWithEmail,
    loginWithGoogle,
    loginWithGoogleRedirect,
    resetPassword,
    loginDemo,
    firebaseConfigured,
  } = useAuth();

  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setBusy(true);
    try {
      if (mode === 'login') {
        await loginWithEmail(email, password);
        navigate('/dashboard');
      } else if (mode === 'register') {
        await registerWithEmail(name, email, password);
        navigate('/dashboard');
      } else {
        await resetPassword(email);
        setMessage('Password reset email sent. Check your inbox.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setBusy(true);
    try {
      await loginWithGoogle();
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleDemo = async (role: 'farmer' | 'admin') => {
    setError('');
    setBusy(true);
    try {
      await loginDemo(role);
      navigate(role === 'admin' ? '/admin' : '/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-emerald-50 via-white to-emerald-50/40 p-4">
      <div className="w-full max-w-md rounded-2xl border border-emerald-100 bg-white p-7 shadow-lg">
        <div className="flex items-center justify-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <Leaf className="h-5 w-5" />
          </div>
          <span className="text-2xl font-extrabold text-emerald-950">AgriSmart</span>
        </div>

        <div className="mt-6 flex rounded-xl bg-slate-100 p-1 text-sm font-medium">
          {(['login', 'register', 'reset'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setError('');
                setMessage('');
              }}
              className={`flex-1 rounded-lg py-1.5 capitalize transition ${
                mode === m ? 'bg-white text-emerald-800 shadow-xs' : 'text-slate-600'
              }`}
            >
              {m === 'reset' ? 'Reset' : m}
            </button>
          ))}
        </div>

        <div className="mt-4 space-y-3">
          {error && <ErrorBanner message={error} />}
          {message && <InfoBanner message={message} variant="success" />}
          {!firebaseConfigured && (
            <InfoBanner message="Firebase Web SDK keys (VITE_FIREBASE_*) are not configured in .env. You can sign in instantly using Local Demo Auth below, or configure Firebase in .env." />
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === 'register' && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Full Name</label>
              <div className="relative">
                <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Rajesh Patel"
                  className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-emerald-500 focus:outline-hidden"
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="farmer@example.com"
                className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-emerald-500 focus:outline-hidden"
              />
            </div>
          </div>

          {mode !== 'reset' && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-emerald-500 focus:outline-hidden"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {busy
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In with Firebase'
              : mode === 'register'
              ? 'Create Farmer Account'
              : 'Send Password Reset Email'}
          </button>
        </form>

        {firebaseConfigured && mode !== 'reset' && (
          <div className="mt-3 space-y-2">
            <button
              type="button"
              disabled={busy}
              onClick={handleGoogle}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Continue with Google
            </button>
            {error.includes('popup') && (
              <button
                type="button"
                disabled={busy}
                onClick={() => loginWithGoogleRedirect().catch((e) => setError(e instanceof Error ? e.message : 'Redirect failed'))}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
              >
                Popup blocked? Use Google Redirect Sign-In
              </button>
            )}
          </div>
        )}

        {!firebaseConfigured && (
          <div className="mt-6 border-t border-slate-100 pt-5">
            <p className="mb-2.5 text-center text-xs font-semibold uppercase tracking-wider text-slate-500">
              Local Demo Access (Unconfigured Firebase Fallback)
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={() => handleDemo('farmer')}
                className="rounded-xl border border-emerald-200 bg-emerald-50 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
              >
                Demo Farmer
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleDemo('admin')}
                className="flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100"
              >
                <ShieldCheck className="h-3.5 w-3.5" /> Demo Admin
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
