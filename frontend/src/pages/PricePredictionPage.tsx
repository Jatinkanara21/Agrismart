import React, { useEffect, useState } from 'react';
import { AlertTriangle, TrendingUp } from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiRequest } from '../lib/api';
import { Card, ErrorBanner, LoadingState, ProvenanceBadge } from '../components/ui';

interface ForecastResponse {
  commodity: string;
  state: string;
  horizonDays: number;
  isLive: boolean;
  latestObservedDate: string;
  latestObservedModalPrice: number;
  projectedEndPrice: number;
  projectedChangePercent: number;
  trendDirection: 'Bullish' | 'Bearish' | 'Stable';
  history: Array<{ date: string; modalPrice: number }>;
  forecast: Array<{
    date: string;
    predictedModalPrice: number;
    lowerBound: number;
    upperBound: number;
  }>;
  backtestMetrics: {
    meanHoldoutMAE_INR: number;
    meanHoldoutRMSE_INR: number;
    meanHoldoutR2: number;
  };
  limitations: string[];
}

const COMMODITIES = [
  'Onion', 'Wheat', 'Rice', 'Tomato', 'Potato', 'Cotton', 'Soybean', 'Mustard', 'Chickpea', 'Maize',
];

export const PricePredictionPage: React.FC = () => {
  const [commodity, setCommodity] = useState('Onion');
  const [horizonDays, setHorizonDays] = useState<7 | 15 | 30>(15);
  const [data, setData] = useState<ForecastResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    apiRequest<ForecastResponse>('/ml/price-forecast', {
      method: 'POST',
      body: JSON.stringify({ commodity, horizonDays }),
    })
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Forecast failed.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [commodity, horizonDays]);

  const chartData = data
    ? [
        ...data.history.map((h) => ({
          date: h.date.slice(5),
          observed: h.modalPrice,
        })),
        ...data.forecast.map((f) => ({
          date: f.date.slice(5),
          predicted: f.predictedModalPrice,
          lower: f.lowerBound,
          upper: f.upperBound,
        })),
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">AI Mandi Price Prediction</h1>
          <p className="text-sm text-slate-500">
            7-day, 15-day, and 30-day seasonal & arrival-trend forecasts with explicit model limitations.
          </p>
        </div>
        <ProvenanceBadge type="predicted" label="Seasonal Harmonic + Trend Model" />
      </div>

      <Card>
        <div className="flex flex-wrap items-center gap-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Commodity</label>
            <select
              value={commodity}
              onChange={(e) => setCommodity(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              {COMMODITIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Forecast Horizon</label>
            <div className="flex gap-2">
              {([7, 15, 30] as const).map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setHorizonDays(h)}
                  className={`rounded-xl px-4 py-2 text-sm font-semibold ${
                    horizonDays === h
                      ? 'bg-emerald-600 text-white'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-emerald-50'
                  }`}
                >
                  {h} Days
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {error && <ErrorBanner message={error} />}
      {loading && <LoadingState message="Computing seasonal price forecast..." />}

      {!loading && data && (
        <>
          <div className="grid gap-4 sm:grid-cols-4">
            <Card>
              <p className="text-xs font-semibold uppercase text-slate-500">Latest Observed</p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">
                ₹{data.latestObservedModalPrice}/qtl
              </p>
              <p className="text-xs text-slate-500">{data.latestObservedDate}</p>
            </Card>
            <Card>
              <p className="text-xs font-semibold uppercase text-slate-500">
                {data.horizonDays}-Day Target
              </p>
              <p className="mt-1 text-2xl font-extrabold text-emerald-700">
                ₹{data.projectedEndPrice}/qtl
              </p>
              <p className="text-xs text-slate-500">
                {data.projectedChangePercent >= 0 ? '+' : ''}
                {data.projectedChangePercent}% ({data.trendDirection})
              </p>
            </Card>
            <Card>
              <p className="text-xs font-semibold uppercase text-slate-500">Holdout Backtest MAE</p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">
                ₹{data.backtestMetrics.meanHoldoutMAE_INR}
              </p>
              <p className="text-xs text-slate-500">RMSE: ₹{data.backtestMetrics.meanHoldoutRMSE_INR}</p>
            </Card>
            <Card>
              <p className="text-xs font-semibold uppercase text-slate-500">Backtest R²</p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">
                {data.backtestMetrics.meanHoldoutR2}
              </p>
              <p className="text-xs text-slate-500">15-day out-of-sample</p>
            </Card>
          </div>

          <Card>
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <TrendingUp className="h-5 w-5 text-emerald-600" />
              {data.commodity}: Historical Modal Price & {data.horizonDays}-Day Forecast (₹/Quintal)
            </h2>
            <div className="mt-4 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} domain={['auto', 'auto']} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="observed" stroke="#0f172a" strokeWidth={2} name="Observed (₹)" dot={false} />
                  <Line type="monotone" dataKey="predicted" stroke="#059669" strokeWidth={2.5} name="Forecast (₹)" dot={false} />
                  <Line type="monotone" dataKey="upper" stroke="#94a3b8" strokeDasharray="4 4" name="Upper Band" dot={false} />
                  <Line type="monotone" dataKey="lower" stroke="#94a3b8" strokeDasharray="4 4" name="Lower Band" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="border-amber-200 bg-amber-50/70">
            <h3 className="flex items-center gap-2 text-sm font-bold text-amber-900">
              <AlertTriangle className="h-4 w-4 text-amber-700" /> Transparent Model Limitations
            </h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-amber-900">
              {data.limitations.map((l, i) => (
                <li key={i}>{l}</li>
              ))}
            </ul>
          </Card>
        </>
      )}
    </div>
  );
};
