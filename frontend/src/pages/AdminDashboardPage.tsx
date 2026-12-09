import React, { useCallback, useEffect, useState } from 'react';
import { Activity, Cpu, Database, ShieldCheck, Users } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { Card, ErrorBanner, InfoBanner, LoadingState, StatCard } from '../components/ui';

interface AdminOverview {
  analytics: {
    totalUsers: number;
    totalAdmins: number;
    totalFarms: number;
    totalLandHa: number;
    totalActiveCrops: number;
    totalPredictionsRun: number;
    customMandiRecordsCount: number;
  };
  integrations: {
    firebaseAdmin: boolean;
    openMeteoWeather: boolean;
    dataGovInMandi: boolean;
    ollamaCloudAI: boolean;
  };
  mlModels: {
    cropRecommendation: { testAccuracy: number; macroF1: number; datasetRows: number };
    yieldPrediction: { MAE: number; RMSE: number; R2: number; datasetRows: number };
    priceForecasting: { meanHoldoutMAE_INR: number; meanHoldoutRMSE_INR: number; meanHoldoutR2: number };
  };
  systemHealth: {
    uptimeSeconds: number;
    memoryMb: number;
    nodeVersion: string;
  };
}

interface AdminUser {
  uid: string;
  email: string;
  name: string;
  role: 'farmer' | 'admin';
  status: 'active' | 'suspended';
}

export const AdminDashboardPage: React.FC = () => {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [mandiForm, setMandiForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    state: 'Gujarat',
    district: 'Mehsana',
    market: 'Unjha',
    commodity: 'Mustard',
    min_price: 5450,
    max_price: 5900,
    modal_price: 5700,
    arrivals_tonnes: 420,
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [ov, us] = await Promise.all([
        apiRequest<AdminOverview>('/admin/overview'),
        apiRequest<{ users: AdminUser[] }>('/admin/users'),
      ]);
      setOverview(ov);
      setUsers(us.users);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin console.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggleRole = async (u: AdminUser) => {
    const nextRole = u.role === 'admin' ? 'farmer' : 'admin';
    await apiRequest(`/admin/users/${u.uid}`, {
      method: 'PATCH',
      body: JSON.stringify({ role: nextRole }),
    });
    setMsg(`Updated ${u.email} role to ${nextRole}.`);
    await load();
  };

  const addMandi = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/admin/mandi-records', {
      method: 'POST',
      body: JSON.stringify(mandiForm),
    });
    setMsg(`Added mandi record for ${mandiForm.commodity} at ${mandiForm.market}.`);
    await load();
  };

  if (loading) return <LoadingState message="Verifying admin privileges & loading telemetry..." />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
            <ShieldCheck className="h-6 w-6 text-emerald-700" /> Admin Control Center
          </h1>
          <p className="text-sm text-slate-500">
            Server-verified administrator console for users, datasets, integrations, ML models & system health.
          </p>
        </div>
      </div>

      {error && <ErrorBanner message={error} />}
      {msg && <InfoBanner message={msg} variant="success" />}

      {overview && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Registered Users"
              value={overview.analytics.totalUsers}
              sublabel={`${overview.analytics.totalAdmins} admin(s)`}
              icon={<Users className="h-5 w-5" />}
            />
            <StatCard
              label="Farms & Cultivated Land"
              value={`${overview.analytics.totalLandHa} ha`}
              sublabel={`${overview.analytics.totalFarms} farms • ${overview.analytics.totalActiveCrops} crops`}
              icon={<Database className="h-5 w-5" />}
            />
            <StatCard
              label="AI Predictions Logged"
              value={overview.analytics.totalPredictionsRun}
              sublabel="Crop, Yield, Disease & Price"
              icon={<Cpu className="h-5 w-5" />}
              accent="sky"
            />
            <StatCard
              label="API Memory & Uptime"
              value={`${overview.systemHealth.memoryMb} MB`}
              sublabel={`Uptime: ${overview.systemHealth.uptimeSeconds}s (${overview.systemHealth.nodeVersion})`}
              icon={<Activity className="h-5 w-5" />}
              accent="amber"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <h2 className="text-base font-bold text-slate-900">External Integration Status</h2>
              <div className="mt-4 space-y-2.5 text-sm">
                {[
                  ['Open-Meteo Weather API', overview.integrations.openMeteoWeather],
                  ['Firebase Admin SDK & Firestore', overview.integrations.firebaseAdmin],
                  ['data.gov.in / Agmarknet API Key', overview.integrations.dataGovInMandi],
                  ['Ollama Cloud (llama3.2 + vision)', overview.integrations.ollamaCloudAI],
                ].map(([label, ok]) => (
                  <div
                    key={String(label)}
                    className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5"
                  >
                    <span className="font-medium text-slate-800">{String(label)}</span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        ok ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {ok ? 'Connected' : 'Fallback / Env Needed'}
                    </span>
                  </div>
                ))}
              </div>
            </Card>

            <Card>
              <h2 className="text-base font-bold text-slate-900">Trained ML Model Evaluation</h2>
              <div className="mt-4 space-y-3 text-xs">
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="font-bold text-slate-900">Crop Recommendation (RandomForestClassifier)</p>
                  <p className="mt-1 text-slate-600">
                    Rows: {overview.mlModels.cropRecommendation.datasetRows} • Accuracy:{' '}
                    {(overview.mlModels.cropRecommendation.testAccuracy * 100).toFixed(1)}% • Macro F1:{' '}
                    {overview.mlModels.cropRecommendation.macroF1}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="font-bold text-slate-900">Yield Prediction (RandomForestRegressor)</p>
                  <p className="mt-1 text-slate-600">
                    Rows: {overview.mlModels.yieldPrediction.datasetRows} • MAE:{' '}
                    {overview.mlModels.yieldPrediction.MAE} t/ha • RMSE:{' '}
                    {overview.mlModels.yieldPrediction.RMSE} t/ha • R²: {overview.mlModels.yieldPrediction.R2}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="font-bold text-slate-900">Price Forecast Backtest (15-day holdout)</p>
                  <p className="mt-1 text-slate-600">
                    MAE: ₹{overview.mlModels.priceForecasting.meanHoldoutMAE_INR} • RMSE: ₹
                    {overview.mlModels.priceForecasting.meanHoldoutRMSE_INR} • R²:{' '}
                    {overview.mlModels.priceForecasting.meanHoldoutR2}
                  </p>
                </div>
              </div>
            </Card>
          </div>
        </>
      )}

      <Card>
        <h2 className="text-base font-bold text-slate-900">Manage Users & Roles</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="pb-2">Name</th>
                <th className="pb-2">Email</th>
                <th className="pb-2">Role</th>
                <th className="pb-2">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.uid}>
                  <td className="py-2.5 font-semibold text-slate-900">{u.name}</td>
                  <td className="py-2.5 text-slate-600">{u.email}</td>
                  <td className="py-2.5">
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold uppercase text-emerald-800">
                      {u.role}
                    </span>
                  </td>
                  <td className="py-2.5">
                    <button
                      type="button"
                      onClick={() => toggleRole(u)}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Switch to {u.role === 'admin' ? 'farmer' : 'admin'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <h2 className="text-base font-bold text-slate-900">Add Verified Mandi Record</h2>
        <form onSubmit={addMandi} className="mt-4 grid gap-3 sm:grid-cols-5">
          <input
            type="date"
            value={mandiForm.date}
            onChange={(e) => setMandiForm({ ...mandiForm, date: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            placeholder="Commodity"
            value={mandiForm.commodity}
            onChange={(e) => setMandiForm({ ...mandiForm, commodity: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            placeholder="Mandi"
            value={mandiForm.market}
            onChange={(e) => setMandiForm({ ...mandiForm, market: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            type="number"
            placeholder="Modal ₹/qtl"
            value={mandiForm.modal_price}
            onChange={(e) => setMandiForm({ ...mandiForm, modal_price: Number(e.target.value) })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Publish Record
          </button>
        </form>
      </Card>
    </div>
  );
};
