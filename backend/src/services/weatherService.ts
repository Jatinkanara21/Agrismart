export interface WeatherAlert {
  severity: 'info' | 'warning' | 'urgent';
  title: string;
  recommendation: string;
}

export interface WeatherResponse {
  location: {
    name: string;
    state?: string;
    latitude: number;
    longitude: number;
    timezone: string;
  };
  dataSource: 'open-meteo-live';
  isLive: true;
  fetchedAt: string;
  current: {
    temperatureC: number;
    apparentTemperatureC: number;
    humidityPercent: number;
    precipitationMm: number;
    windSpeedKmh: number;
    weatherCode: number;
    condition: string;
  };
  hourly24h: Array<{
    time: string;
    temperatureC: number;
    humidityPercent: number;
    precipitationProbability: number;
    precipitationMm: number;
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
  agriculturalAlerts: WeatherAlert[];
}

function describeWeatherCode(code: number): string {
  if (code === 0) return 'Clear Sky';
  if (code <= 3) return 'Partly Cloudy';
  if (code === 45 || code === 48) return 'Fog / Mist';
  if (code >= 51 && code <= 57) return 'Drizzle';
  if (code >= 61 && code <= 67) return 'Rain';
  if (code >= 71 && code <= 77) return 'Snow / Sleet';
  if (code >= 80 && code <= 82) return 'Rain Showers';
  if (code >= 95) return 'Thunderstorm';
  return 'Variable Conditions';
}

function buildAgriAlerts(
  currentTemp: number,
  humidity: number,
  windKmh: number,
  next3DaysRainMm: number,
  minNext7d: number,
  maxNext7d: number
): WeatherAlert[] {
  const alerts: WeatherAlert[] = [];

  if (maxNext7d >= 40 || currentTemp >= 39) {
    alerts.push({
      severity: 'urgent',
      title: 'Heat Stress Alert',
      recommendation: 'Schedule light irrigation during early morning or evening; apply organic mulch to conserve root-zone moisture.',
    });
  }
  if (minNext7d <= 4) {
    alerts.push({
      severity: 'urgent',
      title: 'Frost Risk Advisory',
      recommendation: 'Protect sensitive vegetable seedlings and Rabi crops with light evening irrigation or low-tunnel covers.',
    });
  }
  if (next3DaysRainMm >= 40) {
    alerts.push({
      severity: 'warning',
      title: 'Heavy Rainfall & Waterlogging Risk',
      recommendation: `Expected ~${next3DaysRainMm.toFixed(1)} mm rain over next 72 hours. Clear field drainage channels and delay fertilizer spraying.`,
    });
  }
  if (humidity >= 82 && currentTemp >= 20 && currentTemp <= 32) {
    alerts.push({
      severity: 'warning',
      title: 'High Fungal Disease Pressure',
      recommendation: 'Warm and humid conditions favor blight, rust, and mildew. Inspect lower canopy leaves closely.',
    });
  }
  if (windKmh <= 14 && next3DaysRainMm < 5) {
    alerts.push({
      severity: 'info',
      title: 'Favorable Spraying Window',
      recommendation: 'Low wind and dry conditions expected; suitable for foliar nutrient or bio-pesticide application.',
    });
  }

  if (alerts.length === 0) {
    alerts.push({
      severity: 'info',
      title: 'Normal Field Conditions',
      recommendation: 'Weather parameters are within normal agronomic thresholds for scheduled field operations.',
    });
  }

  return alerts;
}

const PRESET_COORDS: Record<string, { name: string; state: string; latitude: number; longitude: number }> = {
  ahmedabad: { name: 'Ahmedabad', state: 'Gujarat', latitude: 23.0225, longitude: 72.5714 },
  nashik: { name: 'Nashik', state: 'Maharashtra', latitude: 19.9975, longitude: 73.7898 },
  indore: { name: 'Indore', state: 'Madhya Pradesh', latitude: 22.7196, longitude: 75.8577 },
  karnal: { name: 'Karnal', state: 'Haryana', latitude: 29.6857, longitude: 76.9905 },
  ludhiana: { name: 'Ludhiana', state: 'Punjab', latitude: 30.901, longitude: 75.8573 },
  bengaluru: { name: 'Bengaluru', state: 'Karnataka', latitude: 12.9716, longitude: 77.5946 },
  unjha: { name: 'Unjha', state: 'Gujarat', latitude: 23.8037, longitude: 72.3916 },
  mehsana: { name: 'Mehsana', state: 'Gujarat', latitude: 23.588, longitude: 72.3693 },
  jaipur: { name: 'Jaipur', state: 'Rajasthan', latitude: 26.9124, longitude: 75.7873 },
  delhi: { name: 'Delhi', state: 'Delhi', latitude: 28.6139, longitude: 77.209 },
  pune: { name: 'Pune', state: 'Maharashtra', latitude: 18.5204, longitude: 73.8567 },
  rajkot: { name: 'Rajkot', state: 'Gujarat', latitude: 22.3039, longitude: 70.8022 },
  patna: { name: 'Patna', state: 'Bihar', latitude: 25.5941, longitude: 85.1376 },
};

const weatherCache = new Map<string, { expiresAt: number; data: WeatherResponse }>();

export async function geocodeLocation(query: string): Promise<{
  name: string;
  state?: string;
  latitude: number;
  longitude: number;
} | null> {
  const preset = PRESET_COORDS[query.trim().toLowerCase()];
  if (preset) return preset;

  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      query
    )}&count=5&language=en&format=json`;
    const resp = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      results?: Array<{
        name: string;
        admin1?: string;
        country_code?: string;
        latitude: number;
        longitude: number;
      }>;
    };
    const results = data.results || [];
    if (results.length === 0) return null;
    const indiaMatch = results.find((r) => r.country_code === 'IN') || results[0];
    return {
      name: indiaMatch.name,
      state: indiaMatch.admin1,
      latitude: indiaMatch.latitude,
      longitude: indiaMatch.longitude,
    };
  } catch {
    return null;
  }
}

export async function fetchOpenMeteoWeather(params: {
  latitude: number;
  longitude: number;
  locationName?: string;
  state?: string;
}): Promise<WeatherResponse> {
  const cacheKey = `${params.latitude.toFixed(2)},${params.longitude.toFixed(2)}`;
  const cached = weatherCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', String(params.latitude));
  url.searchParams.set('longitude', String(params.longitude));
  url.searchParams.set(
    'current',
    'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m'
  );
  url.searchParams.set(
    'hourly',
    'temperature_2m,relative_humidity_2m,precipitation_probability,precipitation'
  );
  url.searchParams.set(
    'daily',
    'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,et0_fao_evapotranspiration'
  );
  url.searchParams.set('forecast_days', '7');
  url.searchParams.set('timezone', 'auto');

  const resp = await fetch(url.toString(), { signal: AbortSignal.timeout(10000) });
  if (!resp.ok) {
    throw new Error(`Open-Meteo returned HTTP ${resp.status}`);
  }

  const raw = (await resp.json()) as {
    timezone: string;
    current: {
      temperature_2m: number;
      relative_humidity_2m: number;
      apparent_temperature: number;
      precipitation: number;
      weather_code: number;
      wind_speed_10m: number;
    };
    hourly: {
      time: string[];
      temperature_2m: number[];
      relative_humidity_2m: number[];
      precipitation_probability: number[];
      precipitation: number[];
    };
    daily: {
      time: string[];
      weather_code: number[];
      temperature_2m_max: number[];
      temperature_2m_min: number[];
      precipitation_sum: number[];
      precipitation_probability_max: number[];
      wind_speed_10m_max: number[];
      et0_fao_evapotranspiration: number[];
    };
  };

  const hourly24h = raw.hourly.time.slice(0, 24).map((t, i) => ({
    time: t,
    temperatureC: raw.hourly.temperature_2m[i],
    humidityPercent: raw.hourly.relative_humidity_2m[i],
    precipitationProbability: raw.hourly.precipitation_probability[i] ?? 0,
    precipitationMm: raw.hourly.precipitation[i] ?? 0,
  }));

  const daily7d = raw.daily.time.map((date, i) => ({
    date,
    tempMaxC: raw.daily.temperature_2m_max[i],
    tempMinC: raw.daily.temperature_2m_min[i],
    precipitationSumMm: raw.daily.precipitation_sum[i] ?? 0,
    precipitationProbabilityMax: raw.daily.precipitation_probability_max[i] ?? 0,
    windSpeedMaxKmh: raw.daily.wind_speed_10m_max[i] ?? 0,
    et0EvapotranspirationMm: raw.daily.et0_fao_evapotranspiration[i] ?? 0,
    condition: describeWeatherCode(raw.daily.weather_code[i] ?? 0),
  }));

  const next3DaysRain = daily7d
    .slice(0, 3)
    .reduce((acc, d) => acc + d.precipitationSumMm, 0);
  const min7d = Math.min(...daily7d.map((d) => d.tempMinC));
  const max7d = Math.max(...daily7d.map((d) => d.tempMaxC));

  const result: WeatherResponse = {
    location: {
      name: params.locationName || `${params.latitude.toFixed(2)}, ${params.longitude.toFixed(2)}`,
      state: params.state,
      latitude: params.latitude,
      longitude: params.longitude,
      timezone: raw.timezone || 'Asia/Kolkata',
    },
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
      condition: describeWeatherCode(raw.current.weather_code),
    },
    hourly24h,
    daily7d,
    agriculturalAlerts: buildAgriAlerts(
      raw.current.temperature_2m,
      raw.current.relative_humidity_2m,
      raw.current.wind_speed_10m,
      next3DaysRain,
      min7d,
      max7d
    ),
  };

  weatherCache.set(cacheKey, { expiresAt: Date.now() + 10 * 60 * 1000, data: result });
  return result;
}
