import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, isFirebaseClientConfigured } from './firebase';

const STATIC_SCHEMES = [
  {
    id: 'pm-kisan',
    name: 'Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)',
    shortName: 'PM-KISAN',
    ministry: 'Ministry of Agriculture & Farmers Welfare',
    category: 'Income Support',
    benefitSummary: 'Direct income support of ₹6,000 per year in three equal installments of ₹2,000 directly to bank accounts.',
    eligibility: ['Landholding farmer families with cultivable landholding.', 'Mandatory Aadhaar e-KYC and land seeding.'],
    documentsRequired: ['Aadhaar Card', 'Land Records', 'Bank Passbook'],
    officialUrl: 'https://pmkisan.gov.in/',
    sourceLabel: 'pmkisan.gov.in',
    lastVerified: '2026-12-01',
  },
  {
    id: 'pmfby',
    name: 'Pradhan Mantri Fasal Bima Yojana (PMFBY)',
    shortName: 'PMFBY',
    ministry: 'Ministry of Agriculture & Farmers Welfare',
    category: 'Crop Insurance',
    benefitSummary: 'Crop insurance against natural calamities, pests, and diseases with capped premiums: 2% Kharif, 1.5% Rabi, 5% commercial/horticulture.',
    eligibility: ['Farmers (including tenant farmers) growing notified crops in notified areas.'],
    documentsRequired: ['Aadhaar Card', 'Land / Tenancy Proof', 'Sowing Certificate'],
    officialUrl: 'https://pmfby.gov.in/',
    sourceLabel: 'pmfby.gov.in',
    lastVerified: '2026-12-01',
  },
  {
    id: 'enam',
    name: 'National Agriculture Market (e-NAM)',
    shortName: 'e-NAM',
    ministry: 'Ministry of Agriculture & Farmers Welfare (SFAC)',
    category: 'Market Access',
    benefitSummary: 'Pan-India electronic trading portal linking APMC mandis for transparent price discovery and direct online settlement.',
    eligibility: ['Farmers registered with an e-NAM integrated APMC mandi.'],
    documentsRequired: ['Aadhaar / Voter ID', 'Bank Account & IFSC'],
    officialUrl: 'https://www.enam.gov.in/',
    sourceLabel: 'enam.gov.in',
    lastVerified: '2026-12-01',
  },
  {
    id: 'shc',
    name: 'Soil Health Card (SHC) Scheme',
    shortName: 'Soil Health Card',
    ministry: 'Department of Agriculture & Farmers Welfare',
    category: 'Soil Health',
    benefitSummary: 'Provides soil nutrient status (N, P, K, S, Zn, pH, EC, OC) and crop-wise fertilizer recommendations every 2 years.',
    eligibility: ['All farmers across India via state agriculture departments or KVKs.'],
    documentsRequired: ['Aadhaar Card', 'Farm Survey Number'],
    officialUrl: 'https://soilhealth.dac.gov.in/',
    sourceLabel: 'soilhealth.dac.gov.in',
    lastVerified: '2026-12-01',
  },
  {
    id: 'kcc',
    name: 'Kisan Credit Card (KCC)',
    shortName: 'Kisan Credit Card',
    ministry: 'Department of Financial Services & Ministry of Agriculture',
    category: 'Credit',
    benefitSummary: 'Short-term crop credit up to ₹3 lakh with interest subvention (effective 4% p.a. on prompt repayment).',
    eligibility: ['Owner-cultivators, tenant farmers, oral lessees, and SHGs/JLGs.'],
    documentsRequired: ['Application Form', 'ID Proof', 'Land / Lease Proof'],
    officialUrl: 'https://www.myscheme.gov.in/schemes/kcc',
    sourceLabel: 'myscheme.gov.in',
    lastVerified: '2026-12-01',
  },
];

export async function handleStaticHostFallback(
  path: string,
  options: RequestInit
): Promise<unknown | null> {
  const method = (options.method || 'GET').toUpperCase();
  const cleanPath = path.split('?')[0];

  if (cleanPath === '/weather') {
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
      location: {
        name: loc.name,
        state: loc.admin1,
        latitude: loc.latitude,
        longitude: loc.longitude,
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
          title: 'Live Open-Meteo Telemetry',
          recommendation: 'Weather loaded directly from Open-Meteo API.',
        },
      ],
    };
  }

  if (cleanPath === '/schemes') {
    const urlObj = new URL(path, 'http://localhost');
    const category = urlObj.searchParams.get('category') || '';
    const q = (urlObj.searchParams.get('q') || '').toLowerCase();
    const schemes = STATIC_SCHEMES.filter((s) => {
      if (category && category !== 'All' && s.category !== category) return false;
      if (q && !`${s.name} ${s.shortName} ${s.benefitSummary}`.toLowerCase().includes(q)) return false;
      return true;
    });
    return {
      total: schemes.length,
      categories: Array.from(new Set(STATIC_SCHEMES.map((s) => s.category))),
      schemes,
    };
  }

  if (!isFirebaseClientConfigured || !db || !auth?.currentUser) {
    return null;
  }

  const uid = auth.currentUser.uid;
  const body = options.body && typeof options.body === 'string' ? JSON.parse(options.body) : {};

  if (cleanPath === '/profile') {
    const userRef = doc(db, 'users', uid);
    if (method === 'GET') {
      const snap = await getDoc(userRef);
      if (snap.exists()) return { profile: snap.data() };
      const now = new Date().toISOString();
      const fresh = {
        uid,
        email: auth.currentUser.email || '',
        name: auth.currentUser.displayName || auth.currentUser.email?.split('@')[0] || 'Farmer',
        role: 'farmer',
        status: 'active',
        createdAt: now,
        updatedAt: now,
      };
      await setDoc(userRef, fresh);
      return { profile: fresh };
    }
    if (method === 'PUT') {
      const updated = { ...body, uid, updatedAt: new Date().toISOString() };
      await updateDoc(userRef, updated);
      const snap = await getDoc(userRef);
      return { profile: snap.data() };
    }
  }

  if (cleanPath === '/farms') {
    if (method === 'GET') {
      const snap = await getDocs(query(collection(db, 'farms'), where('userId', '==', uid)));
      return { farms: snap.docs.map((d) => d.data()) };
    }
    if (method === 'POST') {
      const id = `farm-${crypto.randomUUID()}`;
      const now = new Date().toISOString();
      const farm = { id, userId: uid, ...body, createdAt: now, updatedAt: now };
      await setDoc(doc(db, 'farms', id), farm);
      return { farm };
    }
  }

  if (cleanPath.startsWith('/farms/')) {
    const farmId = cleanPath.replace('/farms/', '');
    const ref = doc(db, 'farms', farmId);
    if (method === 'PUT') {
      const updated = { ...body, id: farmId, userId: uid, updatedAt: new Date().toISOString() };
      await setDoc(ref, updated, { merge: true });
      return { farm: updated };
    }
    if (method === 'DELETE') {
      await deleteDoc(ref);
      return { deleted: true, id: farmId };
    }
  }

  if (cleanPath === '/notifications') {
    if (method === 'GET') {
      const snap = await getDocs(
        query(collection(db, 'notifications'), where('userId', '==', uid))
      );
      const notifications = snap.docs
        .map((d) => d.data() as { createdAt: string })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return { notifications };
    }
    if (method === 'POST') {
      const id = `notif-${crypto.randomUUID()}`;
      const notification = {
        id,
        userId: uid,
        ...body,
        read: false,
        createdAt: new Date().toISOString(),
      };
      await setDoc(doc(db, 'notifications', id), notification);
      return { notification };
    }
  }

  if (cleanPath.startsWith('/notifications/') && cleanPath.endsWith('/read') && method === 'PATCH') {
    const id = cleanPath.slice('/notifications/'.length, -'/read'.length);
    await updateDoc(doc(db, 'notifications', id), { read: true });
    return { updated: true };
  }

  if (cleanPath.startsWith('/notifications/') && method === 'DELETE') {
    const id = cleanPath.replace('/notifications/', '');
    await deleteDoc(doc(db, 'notifications', id));
    return { deleted: true };
  }

  if (cleanPath === '/history' && method === 'GET') {
    const snap = await getDocs(
      query(collection(db, 'prediction_history'), where('userId', '==', uid))
    );
    const items = snap.docs
      .map((d) => d.data() as { createdAt: string })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return { items };
  }

  if (cleanPath === '/mandi/filters') {
    return {
      commodities: ['Mustard', 'Onion', 'Wheat', 'Rice', 'Cotton'],
      states: ['Gujarat', 'Maharashtra', 'Madhya Pradesh', 'Punjab', 'Haryana'],
      districts: ['Mehsana', 'Nashik', 'Indore', 'Karnal', 'Ludhiana'],
      markets: ['Unjha', 'Lasalgaon', 'Indore Mandi', 'Karnal Mandi', 'Khanna Mandi'],
    };
  }

  if (cleanPath === '/mandi/prices') {
    const snap = await getDocs(collection(db, 'market_records'));
    const records = snap.docs.map((d) => d.data());
    return {
      dataSource: 'firestore-curated',
      isLive: false,
      sourceUrl: 'https://agmarknet.gov.in',
      notice:
        'Loaded curated market records from Cloud Firestore. Deploy the backend via render.yaml and set VITE_API_BASE_URL for full Agmarknet/data.gov.in queries.',
      total: records.length,
      records,
    };
  }

  return null;
}
