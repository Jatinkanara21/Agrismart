import React, { useEffect, useState } from 'react';
import { History, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { Card, ErrorBanner, InfoBanner, LoadingState } from '../components/ui';

interface HistoryItem {
  id: string;
  type: 'crop' | 'yield' | 'disease' | 'price';
  title: string;
  summary: string;
  createdAt: string;
}

export const ProfilePage: React.FC = () => {
  const { user, refreshProfile } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    state: user?.state || '',
    district: user?.district || '',
    village: user?.village || '',
    totalLandHa: user?.totalLandHa ?? 0,
  });
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || '',
        phone: user.phone || '',
        state: user.state || '',
        district: user.district || '',
        village: user.village || '',
        totalLandHa: user.totalLandHa ?? 0,
      });
    }
  }, [user]);

  useEffect(() => {
    apiRequest<{ items: HistoryItem[] }>('/history')
      .then((res) => setHistory(res.items))
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    setError('');
    try {
      await apiRequest('/profile', {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      await refreshProfile();
      setMsg('Farmer profile updated successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Farmer Profile & Analysis History</h1>
        <p className="text-sm text-slate-500">
          Update personal and farm details and review past crop, yield, disease, and price analyses.
        </p>
      </div>

      {error && <ErrorBanner message={error} />}
      {msg && <InfoBanner message={msg} variant="success" />}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <User className="h-5 w-5 text-emerald-600" /> Personal & Location Info
          </h2>
          <form onSubmit={handleSave} className="mt-4 space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Full Name</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Phone</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">State</label>
                <input
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">District</label>
                <input
                  value={form.district}
                  onChange={(e) => setForm({ ...form, district: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Village</label>
                <input
                  value={form.village}
                  onChange={(e) => setForm({ ...form, village: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Total Land (ha)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={form.totalLandHa}
                  onChange={(e) => setForm({ ...form, totalLandHa: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </form>
        </Card>

        <Card className="lg:col-span-7">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <History className="h-5 w-5 text-emerald-600" /> Prediction & Analysis History
          </h2>
          {loading ? (
            <LoadingState />
          ) : history.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              No analyses recorded yet. Run Crop Advisor, Yield Prediction, Disease Scan, or Price AI to populate your history.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {history.map((h) => (
                <div key={h.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-slate-900">{h.title}</p>
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-800">
                      {h.type}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{h.summary}</p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {new Date(h.createdAt).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
