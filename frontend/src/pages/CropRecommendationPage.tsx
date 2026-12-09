import React, { useState } from 'react';
import { CloudSun, Sprout } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { apiRequest } from '../lib/api';
import { Card, ErrorBanner, ProvenanceBadge } from '../components/ui';

interface CropRecResponse {
  bestCrop: {
    crop: string;
    confidencePercent: number;
    season: string;
    waterRequirement: string;
    duration: string;
    idealSoil: string;
    reasons: string[];
  };
  recommendations: Array<{
    crop: string;
    confidencePercent: number;
    season: string;
    waterRequirement: string;
    duration: string;
    reasons: string[];
  }>;
  modelInfo: {
    type: string;
    datasetRows: number;
    metrics: { testAccuracy: number; macroF1: number; cv5MeanAccuracy: number };
  };
}

export const CropRecommendationPage: React.FC = () => {
  const [form, setForm] = useState({
    N: 85,
    P: 45,
    K: 40,
    ph: 6.7,
    temperature: 24,
    humidity: 68,
    rainfall: 90,
    soilType: 'Alluvial',
    season: 'Rabi',
    irrigation: 'Drip',
    location: 'Mehsana, Gujarat',
  });
  const [result, setResult] = useState<CropRecResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [weatherBusy, setWeatherBusy] = useState(false);
  const [error, setError] = useState('');

  const fillLiveWeather = async () => {
    setWeatherBusy(true);
    setError('');
    try {
      const city = form.location.split(',')[0].trim() || 'Ahmedabad';
      const w = await apiRequest<{
        current: { temperatureC: number; humidityPercent: number };
        daily7d: Array<{ precipitationSumMm: number }>;
      }>(`/weather?city=${encodeURIComponent(city)}`);
      const weekRain = w.daily7d.reduce((a, d) => a + d.precipitationSumMm, 0);
      setForm((prev) => ({
        ...prev,
        temperature: Math.round(w.current.temperatureC),
        humidity: Math.round(w.current.humidityPercent),
        rainfall: Math.max(25, Math.round(weekRain * 4)),
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch live weather.');
    } finally {
      setWeatherBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<CropRecResponse>('/ml/crop-recommend', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Prediction failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">ML Crop Recommendation</h1>
          <p className="text-sm text-slate-500">
            Analyze soil NPK, pH, climate, season, and irrigation using our trained Random Forest model.
          </p>
        </div>
        <ProvenanceBadge type="predicted" label="Scikit-Learn RandomForest" />
      </div>

      {error && <ErrorBanner message={error} />}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Soil & Climate Parameters</h2>
              <button
                type="button"
                onClick={fillLiveWeather}
                disabled={weatherBusy}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
              >
                <CloudSun className="h-3.5 w-3.5" />
                {weatherBusy ? 'Fetching...' : 'Auto-fill Weather'}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {(['N', 'P', 'K'] as const).map((k) => (
                <div key={k}>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {k} (kg/ha)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={300}
                    value={form[k]}
                    onChange={(e) => setForm({ ...form, [k]: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Soil pH</label>
                <input
                  type="number"
                  step="0.1"
                  min={3}
                  max={10}
                  value={form.ph}
                  onChange={(e) => setForm({ ...form, ph: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Temperature (°C)
                </label>
                <input
                  type="number"
                  value={form.temperature}
                  onChange={(e) => setForm({ ...form, temperature: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Humidity (%)
                </label>
                <input
                  type="number"
                  value={form.humidity}
                  onChange={(e) => setForm({ ...form, humidity: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Rainfall (mm)
                </label>
                <input
                  type="number"
                  value={form.rainfall}
                  onChange={(e) => setForm({ ...form, rainfall: Number(e.target.value) })}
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
                  className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm"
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
                  className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm"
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
                  className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm"
                >
                  {['Drip', 'Canal', 'Sprinkler', 'Tubewell', 'Rainfed'].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Location</label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {loading ? 'Running Random Forest...' : 'Recommend Suitable Crops'}
            </button>
          </form>
        </Card>

        <div className="space-y-6 lg:col-span-7">
          {result ? (
            <>
              <Card className="border-emerald-300 bg-gradient-to-br from-emerald-50 to-white">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sprout className="h-6 w-6 text-emerald-700" />
                    <h2 className="text-xl font-extrabold text-emerald-950">
                      Top Match: {result.bestCrop.crop}
                    </h2>
                  </div>
                  <span className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white">
                    {result.bestCrop.confidencePercent}% Confidence
                  </span>
                </div>
                <div className="mt-3 grid gap-2 text-xs text-slate-700 sm:grid-cols-3">
                  <p><strong>Season:</strong> {result.bestCrop.season}</p>
                  <p><strong>Water:</strong> {result.bestCrop.waterRequirement}</p>
                  <p><strong>Duration:</strong> {result.bestCrop.duration}</p>
                </div>
                <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-slate-700">
                  {result.bestCrop.reasons.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </Card>

              <Card>
                <h3 className="text-sm font-bold text-slate-900">Ranked Crop Confidence (%)</h3>
                <div className="mt-4 h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={result.recommendations}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="crop" tick={{ fontSize: 12 }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="confidencePercent" fill="#059669" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <p className="mt-3 text-xs text-slate-500">
                  Model: {result.modelInfo.type} • Trained on {result.modelInfo.datasetRows} samples • Holdout Accuracy:{' '}
                  {(result.modelInfo.metrics.testAccuracy * 100).toFixed(1)}% (5-fold CV:{' '}
                  {(result.modelInfo.metrics.cv5MeanAccuracy * 100).toFixed(1)}%)
                </p>
              </Card>
            </>
          ) : (
            <Card className="flex h-full min-h-[320px] flex-col items-center justify-center text-center">
              <Sprout className="h-10 w-10 text-emerald-500" />
              <p className="mt-3 text-base font-bold text-slate-800">Ready to Analyze Soil & Weather</p>
              <p className="mt-1 max-w-sm text-sm text-slate-500">
                Enter your soil test NPK values and climate parameters on the left, or click Auto-fill Weather, then run the recommendation.
              </p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};
