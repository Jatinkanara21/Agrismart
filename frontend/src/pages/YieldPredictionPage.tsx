import React, { useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { Card, ErrorBanner, ProvenanceBadge } from '../components/ui';

const CROPS = [
  'Banana', 'Chickpea', 'Cotton', 'Groundnut', 'Maize', 'Mustard',
  'Onion', 'Pigeonpea', 'Potato', 'Rice', 'Soybean', 'Sugarcane', 'Tomato', 'Wheat',
];

interface YieldResult {
  crop: string;
  areaHa: number;
  predictedYieldPerHaTonnes: number;
  predictedProductionTonnes: number;
  confidenceInterval90Tonnes: { low: number; high: number };
  deltaVsHistoricalPercent: number;
  advisories: string[];
  evaluationMetrics: {
    yieldPerHa: { MAE: number; RMSE: number; R2: number };
    totalProductionTonnes: { MAE: number; RMSE: number; R2: number };
    cv5MeanR2: number;
  };
  modelInfo: { type: string; datasetRows: number };
}

export const YieldPredictionPage: React.FC = () => {
  const [form, setForm] = useState({
    crop: 'Wheat',
    areaHa: 4,
    soilType: 'Alluvial',
    season: 'Rabi',
    irrigation: 'Drip',
    rainfallMm: 70,
    temperatureC: 19,
    fertilizerKgHa: 135,
    historicalYieldTHa: 3.9,
  });
  const [result, setResult] = useState<YieldResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<YieldResult>('/ml/yield-predict', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Yield prediction failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">ML Crop Yield Prediction</h1>
          <p className="text-sm text-slate-500">
            Predict total production and yield/ha using RandomForestRegressor evaluated with MAE, RMSE & R².
          </p>
        </div>
        <ProvenanceBadge type="predicted" label="RandomForestRegressor" />
      </div>

      {error && <ErrorBanner message={error} />}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Crop</label>
                <select
                  value={form.crop}
                  onChange={(e) => setForm({ ...form, crop: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  {CROPS.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Cultivated Area (ha)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min={0.1}
                  value={form.areaHa}
                  onChange={(e) => setForm({ ...form, areaHa: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Soil Type</label>
                <select
                  value={form.soilType}
                  onChange={(e) => setForm({ ...form, soilType: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-2 py-2 text-sm"
                >
                  {['Alluvial', 'Black', 'Red', 'Laterite', 'Loamy', 'Sandy', 'Clay'].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Season</label>
                <select
                  value={form.season}
                  onChange={(e) => setForm({ ...form, season: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-2 py-2 text-sm"
                >
                  {['Kharif', 'Rabi', 'Zaid', 'Whole Year'].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Irrigation</label>
                <select
                  value={form.irrigation}
                  onChange={(e) => setForm({ ...form, irrigation: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-2 py-2 text-sm"
                >
                  {['Drip', 'Canal', 'Sprinkler', 'Tubewell', 'Rainfed'].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Rainfall (mm)
                </label>
                <input
                  type="number"
                  value={form.rainfallMm}
                  onChange={(e) => setForm({ ...form, rainfallMm: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Temperature (°C)
                </label>
                <input
                  type="number"
                  value={form.temperatureC}
                  onChange={(e) => setForm({ ...form, temperatureC: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Fertilizer (kg/ha)
                </label>
                <input
                  type="number"
                  value={form.fertilizerKgHa}
                  onChange={(e) => setForm({ ...form, fertilizerKgHa: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Historical Yield (t/ha)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={form.historicalYieldTHa}
                  onChange={(e) => setForm({ ...form, historicalYieldTHa: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {loading ? 'Predicting Yield...' : 'Predict Crop Yield'}
            </button>
          </form>
        </Card>

        <div className="space-y-6 lg:col-span-7">
          {result ? (
            <>
              <Card className="border-emerald-300 bg-gradient-to-br from-emerald-50 to-white">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-semibold uppercase text-emerald-800">
                      Predicted Total Production
                    </p>
                    <p className="mt-1 text-3xl font-extrabold text-slate-900">
                      {result.predictedProductionTonnes} tonnes
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      90% Interval: {result.confidenceInterval90Tonnes.low} –{' '}
                      {result.confidenceInterval90Tonnes.high} tonnes
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase text-emerald-800">
                      Expected Productivity
                    </p>
                    <p className="mt-1 text-3xl font-extrabold text-emerald-700">
                      {result.predictedYieldPerHaTonnes} t/ha
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      {result.deltaVsHistoricalPercent >= 0 ? '+' : ''}
                      {result.deltaVsHistoricalPercent}% vs historical baseline
                    </p>
                  </div>
                </div>
                <ul className="mt-4 list-disc space-y-1 pl-5 text-xs text-slate-700">
                  {result.advisories.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </Card>

              <Card>
                <h3 className="text-sm font-bold text-slate-900">
                  Model Evaluation Metrics (Holdout Test & 5-Fold CV)
                </h3>
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">Yield MAE</p>
                    <p className="text-lg font-bold text-slate-900">
                      {result.evaluationMetrics.yieldPerHa.MAE} t/ha
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">Yield RMSE</p>
                    <p className="text-lg font-bold text-slate-900">
                      {result.evaluationMetrics.yieldPerHa.RMSE} t/ha
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">Test R²</p>
                    <p className="text-lg font-bold text-emerald-700">
                      {result.evaluationMetrics.yieldPerHa.R2}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">5-Fold CV R²</p>
                    <p className="text-lg font-bold text-emerald-700">
                      {result.evaluationMetrics.cv5MeanR2}
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-xs text-slate-500">
                  Total Production Evaluation: MAE={result.evaluationMetrics.totalProductionTonnes.MAE} t,
                  RMSE={result.evaluationMetrics.totalProductionTonnes.RMSE} t, R²=
                  {result.evaluationMetrics.totalProductionTonnes.R2} ({result.modelInfo.datasetRows}{' '}
                  training samples).
                </p>
              </Card>
            </>
          ) : (
            <Card className="flex h-full min-h-[320px] flex-col items-center justify-center text-center">
              <TrendingUp className="h-10 w-10 text-emerald-500" />
              <p className="mt-3 text-base font-bold text-slate-800">Estimate Harvest Production</p>
              <p className="mt-1 max-w-sm text-sm text-slate-500">
                Provide your crop, area, fertilizer rate, and historical yield to forecast total production with MAE, RMSE, and R² transparency.
              </p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};
