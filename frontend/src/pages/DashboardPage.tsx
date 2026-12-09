import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  CloudSun,
  IndianRupee,
  Microscope,
  Sprout,
  Tractor,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import {
  Card,
  ErrorBanner,
  LoadingState,
  ProvenanceBadge,
  StatCard,
} from '../components/ui';

interface Farm {
  id: string;
  name: string;
  location: string;
  areaHa: number;
  soilType: string;
  crops: Array<{ id: string; name: string; season: string; areaHa: number; status: string; expectedHarvestDate: string }>;
  expenses: Array<{ amountInr: number }>;
}

interface NotificationItem {
  id: string;
  category: string;
  severity: 'info' | 'warning' | 'urgent';
  title: string;
  message: string;
  read: boolean;
}

interface WeatherSummary {
  location: { name: string; state?: string };
  isLive: boolean;
  current: { temperatureC: number; humidityPercent: number; condition: string; windSpeedKmh: number };
  agriculturalAlerts: Array<{ severity: string; title: string; recommendation: string }>;
}

interface MandiSummary {
  isLive: boolean;
  records: Array<{ market: string; state: string; commodity: string; modal_price: number; date: string }>;
}

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [farms, setFarms] = useState<Farm[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [weather, setWeather] = useState<WeatherSummary | null>(null);
  const [mandi, setMandi] = useState<MandiSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [fRes, nRes, wRes, mRes] = await Promise.all([
          apiRequest<{ farms: Farm[] }>('/farms'),
          apiRequest<{ notifications: NotificationItem[] }>('/notifications'),
          apiRequest<WeatherSummary>(`/weather?city=${encodeURIComponent(user?.district || 'Ahmedabad')}`).catch(() => null),
          apiRequest<MandiSummary>('/mandi/prices?limit=5').catch(() => null),
        ]);
        if (!active) return;
        setFarms(fRes.farms);
        setNotifications(nRes.notifications);
        setWeather(wRes);
        setMandi(mRes);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load dashboard.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [user?.district]);

  if (loading) return <LoadingState message="Loading your personalized farm dashboard..." />;

  const totalArea = farms.reduce((acc, f) => acc + f.areaHa, 0);
  const activeCrops = farms.flatMap((f) => f.crops.filter((c) => c.status === 'active'));
  const totalExpenses = farms.reduce(
    (acc, f) => acc + f.expenses.reduce((s, e) => s + e.amountInr, 0),
    0
  );
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Welcome back, {user?.name || 'Farmer'}
          </h1>
          <p className="text-sm text-slate-500">
            {user?.district ? `${user.district}, ${user.state || 'India'}` : 'Precision Farming Overview'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/crop-recommendation"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <Sprout className="h-4 w-4" /> Crop Advisor
          </Link>
          <Link
            to="/disease-detection"
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-4 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
          >
            <Microscope className="h-4 w-4" /> Scan Plant
          </Link>
        </div>
      </div>

      {error && <ErrorBanner message={error} />}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Land"
          value={`${totalArea.toFixed(1)} ha`}
          sublabel={`${farms.length} registered farm(s)`}
          icon={<Tractor className="h-5 w-5" />}
        />
        <StatCard
          label="Active Crops"
          value={activeCrops.length}
          sublabel={activeCrops.slice(0, 2).map((c) => c.name).join(', ') || 'No active crops'}
          icon={<Sprout className="h-5 w-5" />}
        />
        <StatCard
          label="Season Expenses"
          value={`₹${totalExpenses.toLocaleString('en-IN')}`}
          sublabel="Seeds, fertilizer & inputs"
          icon={<IndianRupee className="h-5 w-5" />}
          accent="amber"
        />
        <StatCard
          label="Pending Alerts"
          value={unreadCount}
          sublabel="Irrigation, weather & market"
          icon={<Bell className="h-5 w-5" />}
          accent="sky"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Live Weather Card */}
        <Card className="lg:col-span-1">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <CloudSun className="h-5 w-5 text-emerald-600" /> Field Weather
            </h2>
            {weather && <ProvenanceBadge type="live" label="Open-Meteo Live" />}
          </div>
          {weather ? (
            <div className="mt-4 space-y-3">
              <div className="flex items-baseline justify-between">
                <div>
                  <p className="text-3xl font-extrabold text-slate-900">
                    {weather.current.temperatureC}°C
                  </p>
                  <p className="text-xs font-medium text-slate-500">
                    {weather.location.name} • {weather.current.condition}
                  </p>
                </div>
                <div className="text-right text-xs text-slate-600">
                  <p>Humidity: {weather.current.humidityPercent}%</p>
                  <p>Wind: {weather.current.windSpeedKmh} km/h</p>
                </div>
              </div>
              {weather.agriculturalAlerts[0] && (
                <div className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900">
                  <p className="font-semibold">{weather.agriculturalAlerts[0].title}</p>
                  <p className="mt-0.5 text-emerald-800">
                    {weather.agriculturalAlerts[0].recommendation}
                  </p>
                </div>
              )}
              <Link
                to="/weather"
                className="block text-xs font-semibold text-emerald-700 hover:underline"
              >
                View 7-day forecast & alerts →
              </Link>
            </div>
          ) : (
            <p className="mt-4 text-sm text-slate-500">Live weather temporarily unreachable.</p>
          )}
        </Card>

        {/* Market Snapshot */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <TrendingUp className="h-5 w-5 text-emerald-600" /> Mandi Market Highlights
            </h2>
            {mandi && (
              <ProvenanceBadge
                type={mandi.isLive ? 'live' : 'historical'}
                label={mandi.isLive ? 'Live Agmarknet' : 'Reference Dataset'}
              />
            )}
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase text-slate-500">
                  <th className="pb-2">Commodity</th>
                  <th className="pb-2">Mandi</th>
                  <th className="pb-2">State</th>
                  <th className="pb-2 text-right">Modal (₹/qtl)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(mandi?.records || []).slice(0, 5).map((r, i) => (
                  <tr key={i} className="hover:bg-slate-50">
                    <td className="py-2 font-semibold text-slate-900">{r.commodity}</td>
                    <td className="py-2 text-slate-600">{r.market}</td>
                    <td className="py-2 text-slate-500">{r.state}</td>
                    <td className="py-2 text-right font-bold text-emerald-700">
                      ₹{r.modal_price.toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex gap-4 text-xs font-semibold text-emerald-700">
            <Link to="/mandi-prices" className="hover:underline">
              Explore all mandi prices →
            </Link>
            <Link to="/price-prediction" className="hover:underline">
              Open 7/15/30-day Price AI →
            </Link>
          </div>
        </Card>
      </div>

      {/* Active Crops & Notifications */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Active Crops on Your Farms</h2>
            <Link to="/farms" className="text-xs font-semibold text-emerald-700 hover:underline">
              Manage Farms →
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {activeCrops.length === 0 ? (
              <p className="text-sm text-slate-500">No active crops recorded yet.</p>
            ) : (
              activeCrops.map((crop) => (
                <div
                  key={crop.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{crop.name}</p>
                    <p className="text-xs text-slate-500">
                      {crop.season} • {crop.areaHa} ha • Harvest ~{crop.expectedHarvestDate}
                    </p>
                  </div>
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                    {crop.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Recent Notifications & Reminders</h2>
            <Link
              to="/notifications"
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              View All →
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {notifications.slice(0, 4).map((n) => (
              <div
                key={n.id}
                className="rounded-xl border border-slate-100 bg-slate-50 p-3"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800">
                    {n.category}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600">{n.message}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};
