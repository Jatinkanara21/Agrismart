import React, { useEffect, useState } from 'react';
import { CloudRain, CloudSun, Droplets, Search, Wind } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiRequest } from '../lib/api';
import { Card, ErrorBanner, LoadingState, ProvenanceBadge, StatCard } from '../components/ui';

interface WeatherData {
  location: { name: string; state?: string; latitude: number; longitude: number; timezone: string };
  isLive: boolean;
  fetchedAt: string;
  current: {
    temperatureC: number;
    apparentTemperatureC: number;
    humidityPercent: number;
    precipitationMm: number;
    windSpeedKmh: number;
    condition: string;
  };
  hourly24h: Array<{
    time: string;
    temperatureC: number;
    humidityPercent: number;
    precipitationProbability: number;
  }>;
  daily7d: Array<{
    date: string;
    tempMaxC: number;
    tempMinC: number;
    precipitationSumMm: number;
    precipitationProbabilityMax: number;
    windSpeedMaxKmh: number;
    et0EvapotranspirationMm: number;
    condition: string;
  }>;
  agriculturalAlerts: Array<{ severity: 'info' | 'warning' | 'urgent'; title: string; recommendation: string }>;
}

const PRESET_CITIES = ['Ahmedabad', 'Nashik', 'Indore', 'Karnal', 'Ludhiana', 'Bengaluru'];

export const WeatherPage: React.FC = () => {
  const [city, setCity] = useState('Ahmedabad');
  const [searchInput, setSearchInput] = useState('Ahmedabad');
  const [data, setData] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    apiRequest<WeatherData>(`/weather?city=${encodeURIComponent(city)}`)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Weather fetch failed.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [city]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) setCity(searchInput.trim());
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Agricultural Weather & Alerts</h1>
          <p className="text-sm text-slate-500">
            Live Open-Meteo current conditions, 24h hourly curve, 7-day forecast, ET0, and field advisories.
          </p>
        </div>
        <ProvenanceBadge type="live" label="Open-Meteo Live API" />
      </div>

      <Card>
        <form onSubmit={handleSearch} className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search Indian city or district (e.g., Nashik, Karnal, Jaipur)..."
              className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Check Weather
          </button>
          <div className="flex flex-wrap gap-1.5">
            {PRESET_CITIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  setSearchInput(c);
                  setCity(c);
                }}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                  city.toLowerCase() === c.toLowerCase()
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-emerald-50'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </form>
      </Card>

      {error && <ErrorBanner message={error} />}
      {loading && <LoadingState message="Fetching live Open-Meteo telemetry..." />}

      {!loading && data && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label={`Temperature (${data.location.name})`}
              value={`${data.current.temperatureC}°C`}
              sublabel={`Feels like ${data.current.apparentTemperatureC}°C • ${data.current.condition}`}
              icon={<CloudSun className="h-5 w-5" />}
            />
            <StatCard
              label="Relative Humidity"
              value={`${data.current.humidityPercent}%`}
              sublabel="Foliar disease moisture index"
              icon={<Droplets className="h-5 w-5" />}
              accent="sky"
            />
            <StatCard
              label="Current Rainfall"
              value={`${data.current.precipitationMm} mm`}
              sublabel={`7-day sum: ${data.daily7d.reduce((a, d) => a + d.precipitationSumMm, 0).toFixed(1)} mm`}
              icon={<CloudRain className="h-5 w-5" />}
              accent="sky"
            />
            <StatCard
              label="Wind Speed"
              value={`${data.current.windSpeedKmh} km/h`}
              sublabel={data.current.windSpeedKmh <= 14 ? 'Safe for spraying' : 'High drift risk'}
              icon={<Wind className="h-5 w-5" />}
              accent="amber"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <h2 className="text-base font-bold text-slate-900">Next 24 Hours Temperature (°C)</h2>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={data.hourly24h.map((h) => ({
                      hour: h.time.slice(11, 16),
                      temp: h.temperatureC,
                      rainProb: h.precipitationProbability,
                    }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="hour" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="temp"
                      stroke="#059669"
                      fill="#a7f3d0"
                      name="Temp (°C)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="lg:col-span-5">
              <h2 className="text-base font-bold text-slate-900">Agricultural Field Alerts</h2>
              <div className="mt-4 space-y-3">
                {data.agriculturalAlerts.map((a, i) => (
                  <div
                    key={i}
                    className={`rounded-xl border p-3.5 text-sm ${
                      a.severity === 'urgent'
                        ? 'border-rose-200 bg-rose-50 text-rose-900'
                        : a.severity === 'warning'
                        ? 'border-amber-200 bg-amber-50 text-amber-900'
                        : 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    }`}
                  >
                    <p className="font-bold">{a.title}</p>
                    <p className="mt-1 text-xs opacity-90">{a.recommendation}</p>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <Card>
            <h2 className="text-base font-bold text-slate-900">7-Day Agronomic Forecast</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
              {data.daily7d.map((d) => (
                <div
                  key={d.date}
                  className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-center"
                >
                  <p className="text-xs font-bold text-slate-800">{d.date}</p>
                  <p className="mt-1 text-xs text-emerald-700">{d.condition}</p>
                  <p className="mt-2 text-sm font-extrabold text-slate-900">
                    {d.tempMaxC}° / {d.tempMinC}°
                  </p>
                  <p className="mt-1 text-[11px] text-slate-600">
                    Rain: {d.precipitationSumMm} mm ({d.precipitationProbabilityMax}%)
                  </p>
                  <p className="text-[11px] text-slate-500">ET0: {d.et0EvapotranspirationMm} mm</p>
                </div>
              ))}
            </div>
          </Card>
        </>
      )}
    </div>
  );
};
