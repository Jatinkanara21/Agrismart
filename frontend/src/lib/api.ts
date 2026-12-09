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

  const contentType = resp.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    if (resp.status === 404 && path.startsWith('/weather')) {
      // Static hosting fallback: query public CORS-enabled Open-Meteo directly
      const urlObj = new URL(path, 'http://localhost');
      const city = urlObj.searchParams.get('city') || 'Ahmedabad';
      const geoResp = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
      );
      const geoJson = (await geoResp.json()) as {
        results?: Array<{ name: string; admin1?: string; latitude: number; longitude: number }>;
      };
      const loc = geoJson.results?.[0] || {
        name: 'Ahmedabad',
        admin1: 'Gujarat',
        latitude: 23.0225,
        longitude: 72.5714,
      };
      const wResp = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,precipitation&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,et0_fao_evapotranspiration&forecast_days=7&timezone=auto`
      );
      const raw = await wResp.json();
      return {
        location: { name: loc.name, state: loc.admin1, latitude: loc.latitude, longitude: loc.longitude, timezone: raw.timezone || 'Asia/Kolkata' },
        dataSource: 'open-meteo-live',
        isLive: true,
        fetchedAt: new Date().toISOString(),
        current: {
          temperatureC: raw.current.temperature_2m,
          apparentTemperatureC: raw.current.apparent_temperature,
          humidityPercent: raw.current.relative_humidity_2m,
          precipitationMm: raw.current.precipitation,
          windSpeedKmh: raw.current.wind_speed_10m,
          weatherCode: raw.current.weather_code,
          condition: 'Live Conditions',
        },
        hourly24h: raw.hourly.time.slice(0, 24).map((t: string, i: number) => ({
          time: t,
          temperatureC: raw.hourly.temperature_2m[i],
          humidityPercent: raw.hourly.relative_humidity_2m[i],
          precipitationProbability: raw.hourly.precipitation_probability[i] ?? 0,
          precipitationMm: raw.hourly.precipitation[i] ?? 0,
        })),
        daily7d: raw.daily.time.map((date: string, i: number) => ({
          date,
          tempMaxC: raw.daily.temperature_2m_max[i],
          tempMinC: raw.daily.temperature_2m_min[i],
          precipitationSumMm: raw.daily.precipitation_sum[i] ?? 0,
          precipitationProbabilityMax: raw.daily.precipitation_probability_max[i] ?? 0,
          windSpeedMaxKmh: raw.daily.wind_speed_10m_max[i] ?? 0,
          et0EvapotranspirationMm: raw.daily.et0_fao_evapotranspiration[i] ?? 0,
          condition: 'Forecast',
        })),
        agriculturalAlerts: [
          {
            severity: 'info',
            title: 'Direct Open-Meteo Weather Feed',
            recommendation: 'Weather loaded directly from Open-Meteo. Deploy the backend (render.yaml) and set VITE_API_BASE_URL for full ML, Mandi, and Firestore API features.',
          },
        ],
      } as T;
    }
    throw new Error(
      `Backend API unavailable (${resp.status}) on this static host. Deploy the backend via render.yaml and set VITE_API_BASE_URL in GitHub Variables.`
    );
  }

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
