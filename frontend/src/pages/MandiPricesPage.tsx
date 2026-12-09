import React, { useCallback, useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { apiRequest } from '../lib/api';
import { Card, ErrorBanner, InfoBanner, LoadingState, ProvenanceBadge } from '../components/ui';

interface MandiRecord {
  date: string;
  state: string;
  district: string;
  market: string;
  commodity: string;
  variety: string;
  min_price: number;
  max_price: number;
  modal_price: number;
  arrivals_tonnes: number;
  unit: string;
}

interface MandiResponse {
  dataSource: string;
  isLive: boolean;
  sourceUrl: string;
  notice: string;
  total: number;
  records: MandiRecord[];
}

interface Filters {
  commodities: string[];
  states: string[];
  districts: string[];
  markets: string[];
}

export const MandiPricesPage: React.FC = () => {
  const [filters, setFilters] = useState<Filters>({
    commodities: [],
    states: [],
    districts: [],
    markets: [],
  });
  const [selected, setSelected] = useState({
    commodity: '',
    state: '',
    district: '',
    market: '',
  });
  const [data, setData] = useState<MandiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<Filters>('/mandi/filters')
      .then(setFilters)
      .catch(() => undefined);
  }, []);

  const fetchPrices = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams();
      if (selected.commodity) qs.set('commodity', selected.commodity);
      if (selected.state) qs.set('state', selected.state);
      if (selected.district) qs.set('district', selected.district);
      if (selected.market) qs.set('market', selected.market);
      const res = await apiRequest<MandiResponse>(`/mandi/prices?${qs.toString()}`);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load mandi records.');
    } finally {
      setLoading(false);
    }
  }, [selected]);

  useEffect(() => {
    fetchPrices();
  }, [fetchPrices]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Mandi Market Intelligence</h1>
          <p className="text-sm text-slate-500">
            Agmarknet & data.gov.in commodity prices by state, district, and mandi (₹/Quintal).
          </p>
        </div>
        {data && (
          <ProvenanceBadge
            type={data.isLive ? 'live' : 'historical'}
            label={data.isLive ? 'Live data.gov.in API' : 'Reference Historical Dataset'}
          />
        )}
      </div>

      {data?.notice && <InfoBanner message={data.notice} />}
      {error && <ErrorBanner message={error} />}

      <Card>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <select
            value={selected.commodity}
            onChange={(e) => setSelected({ ...selected, commodity: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          >
            <option value="">All Commodities</option>
            {filters.commodities.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <select
            value={selected.state}
            onChange={(e) => setSelected({ ...selected, state: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          >
            <option value="">All States</option>
            {filters.states.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <select
            value={selected.district}
            onChange={(e) => setSelected({ ...selected, district: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          >
            <option value="">All Districts</option>
            {filters.districts.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>

          <select
            value={selected.market}
            onChange={(e) => setSelected({ ...selected, market: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          >
            <option value="">All Mandis</option>
            {filters.markets.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setSelected({ commodity: '', state: '', district: '', market: '' })}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            Reset Filters
          </button>
        </div>
      </Card>

      {loading ? (
        <LoadingState message="Loading mandi market records..." />
      ) : (
        data && (
          <>
            {data.records.length > 0 && (
              <Card>
                <h2 className="text-sm font-bold text-slate-900">
                  Min / Modal / Max Price Comparison (₹/Quintal)
                </h2>
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.records.slice(0, 10)}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="market" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="min_price" fill="#94a3b8" name="Min ₹" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="modal_price" fill="#059669" name="Modal ₹" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="max_price" fill="#0ea5e9" name="Max ₹" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            )}

            <Card>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <th className="pb-2">Date</th>
                      <th className="pb-2">Commodity</th>
                      <th className="pb-2">State</th>
                      <th className="pb-2">District</th>
                      <th className="pb-2">Mandi</th>
                      <th className="pb-2 text-right">Min (₹)</th>
                      <th className="pb-2 text-right">Modal (₹)</th>
                      <th className="pb-2 text-right">Max (₹)</th>
                      <th className="pb-2 text-right">Arrivals (t)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.records.map((r, i) => (
                      <tr key={i} className="hover:bg-slate-50">
                        <td className="py-2.5 text-xs text-slate-500">{r.date}</td>
                        <td className="py-2.5 font-semibold text-slate-900">{r.commodity}</td>
                        <td className="py-2.5 text-slate-600">{r.state}</td>
                        <td className="py-2.5 text-slate-600">{r.district}</td>
                        <td className="py-2.5 text-slate-700">{r.market}</td>
                        <td className="py-2.5 text-right text-slate-600">₹{r.min_price}</td>
                        <td className="py-2.5 text-right font-bold text-emerald-700">₹{r.modal_price}</td>
                        <td className="py-2.5 text-right text-slate-600">₹{r.max_price}</td>
                        <td className="py-2.5 text-right text-slate-500">{r.arrivals_tonnes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        )
      )}
    </div>
  );
};
