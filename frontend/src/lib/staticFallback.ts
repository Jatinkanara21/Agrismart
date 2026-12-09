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

interface TreeNode {
  leaf: boolean;
  feature?: number;
  threshold?: number;
  left?: number;
  right?: number;
  probs?: number[];
  value?: number;
}

const modelCache = new Map<string, unknown>();

async function loadPublicJson<T>(filename: string): Promise<T> {
  if (modelCache.has(filename)) return modelCache.get(filename) as T;
  const base = import.meta.env.BASE_URL || '/';
  const resp = await fetch(`${base}models/${filename}`);
  if (!resp.ok) throw new Error(`Failed to load ${filename}`);
  const data = (await resp.json()) as T;
  modelCache.set(filename, data);
  return data;
}

function evalTree(nodes: TreeNode[], features: number[]): TreeNode {
  let idx = 0;
  while (true) {
    const node = nodes[idx];
    if (node.leaf || node.feature === undefined || node.threshold === undefined) return node;
    idx = features[node.feature] <= node.threshold ? (node.left ?? 0) : (node.right ?? 0);
  }
}

async function logHistoryToFirestore(
  type: 'crop' | 'yield' | 'disease' | 'price',
  title: string,
  summary: string,
  input: Record<string, unknown>,
  output: Record<string, unknown>
) {
  if (!isFirebaseClientConfigured || !db || !auth?.currentUser) return;
  try {
    const id = `hist-${crypto.randomUUID()}`;
    await setDoc(doc(db, 'prediction_history', id), {
      id,
      userId: auth.currentUser.uid,
      type,
      title,
      summary,
      input,
      output,
      createdAt: new Date().toISOString(),
    });
  } catch {
    // Non-blocking history save
  }
}

export async function handleStaticHostFallback(
  path: string,
  options: RequestInit
): Promise<unknown | null> {
  const method = (options.method || 'GET').toUpperCase();
  const cleanPath = path.split('?')[0];
  const body = options.body && typeof options.body === 'string' ? JSON.parse(options.body) : {};

  if (cleanPath === '/weather') {
    const urlObj = new URL(path, 'http://localhost');
    const city = urlObj.searchParams.get('city') || 'Ahmedabad';
    const presets: Record<string, { name: string; admin1: string; latitude: number; longitude: number }> = {
      ahmedabad: { name: 'Ahmedabad', admin1: 'Gujarat', latitude: 23.0225, longitude: 72.5714 },
      nashik: { name: 'Nashik', admin1: 'Maharashtra', latitude: 19.9975, longitude: 73.7898 },
      indore: { name: 'Indore', admin1: 'Madhya Pradesh', latitude: 22.7196, longitude: 75.8577 },
      karnal: { name: 'Karnal', admin1: 'Haryana', latitude: 29.6857, longitude: 76.9905 },
      ludhiana: { name: 'Ludhiana', admin1: 'Punjab', latitude: 30.901, longitude: 75.8573 },
      bengaluru: { name: 'Bengaluru', admin1: 'Karnataka', latitude: 12.9716, longitude: 77.5946 },
    };
    let loc = presets[city.trim().toLowerCase()];
    if (!loc) {
      const geoResp = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
      );
      const geoJson = (await geoResp.json()) as {
        results?: Array<{ name: string; admin1?: string; latitude: number; longitude: number }>;
      };
      const found = geoJson.results?.[0];
      loc = found
        ? { name: found.name, admin1: found.admin1 || '', latitude: found.latitude, longitude: found.longitude }
        : presets.ahmedabad;
    }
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

  if (cleanPath === '/ml/crop-recommend' && method === 'POST') {
    const [model, metrics] = await Promise.all([
      loadPublicJson<{
        modelType: string;
        trainedAt: string;
        datasetRows: number;
        classes: string[];
        soilTypes: string[];
        seasons: string[];
        irrigations: string[];
        trees: Array<{ nodes: TreeNode[] }>;
      }>('crop_model.json'),
      loadPublicJson<{ cropRecommendation: Record<string, unknown> }>('model_metrics.json'),
    ]);

    const fv = [
      Number(body.N),
      Number(body.P),
      Number(body.K),
      Number(body.temperature),
      Number(body.humidity),
      Number(body.ph),
      Number(body.rainfall),
      Math.max(0, model.soilTypes.indexOf(body.soilType)),
      Math.max(0, model.seasons.indexOf(body.season)),
      Math.max(0, model.irrigations.indexOf(body.irrigation)),
    ];
    const sums = new Array<number>(model.classes.length).fill(0);
    for (const t of model.trees) {
      const probs = evalTree(t.nodes, fv).probs || [];
      for (let i = 0; i < sums.length; i++) sums[i] += probs[i] || 0;
    }
    const recs = model.classes
      .map((crop, idx) => ({
        crop,
        confidencePercent: Number(((sums[idx] / model.trees.length) * 100).toFixed(1)),
        season: String(body.season),
        waterRequirement: 'Matched to crop profile',
        duration: '90–150 days',
        idealSoil: String(body.soilType),
        reasons: [`Matched via trained RandomForest ensemble (${model.datasetRows} samples)`],
      }))
      .sort((a, b) => b.confidencePercent - a.confidencePercent)
      .slice(0, 4);

    await logHistoryToFirestore(
      'crop',
      `Crop Recommendation: ${recs[0].crop}`,
      `Top match ${recs[0].crop} (${recs[0].confidencePercent}% confidence)`,
      body,
      { bestCrop: recs[0].crop, confidencePercent: recs[0].confidencePercent }
    );

    return {
      recommendations: recs,
      bestCrop: recs[0],
      modelInfo: {
        type: model.modelType,
        trainedAt: model.trainedAt,
        datasetRows: model.datasetRows,
        metrics: metrics.cropRecommendation,
      },
      location: body.location || 'Not specified',
    };
  }

  if (cleanPath === '/ml/yield-predict' && method === 'POST') {
    const [model, metrics] = await Promise.all([
      loadPublicJson<{
        modelType: string;
        trainedAt: string;
        datasetRows: number;
        crops: string[];
        soilTypes: string[];
        seasons: string[];
        irrigations: string[];
        metrics: {
          yieldPerHa: { MAE: number; RMSE: number; R2: number };
          totalProductionTonnes: { MAE: number; RMSE: number; R2: number };
        };
        trees: Array<{ nodes: TreeNode[] }>;
      }>('yield_model.json'),
      loadPublicJson<{ yieldPrediction: { cv5MeanR2: number } }>('model_metrics.json'),
    ]);

    const areaHa = Number(body.areaHa) || 1;
    const hist = Number(body.historicalYieldTHa) || 3;
    const fv = [
      Math.max(0, model.crops.indexOf(body.crop)),
      areaHa,
      Math.max(0, model.soilTypes.indexOf(body.soilType)),
      Math.max(0, model.seasons.indexOf(body.season)),
      Math.max(0, model.irrigations.indexOf(body.irrigation)),
      Number(body.rainfallMm),
      Number(body.temperatureC),
      Number(body.fertilizerKgHa),
      hist,
    ];
    const outs = model.trees.map((t) => evalTree(t.nodes, fv).value || 0);
    const mean = outs.reduce((a, b) => a + b, 0) / (outs.length || 1);
    const std = Math.sqrt(outs.reduce((a, b) => a + (b - mean) ** 2, 0) / (outs.length || 1));
    const predTHa = Number(Math.max(0.2, mean).toFixed(2));
    const predProd = Number((predTHa * areaHa).toFixed(2));

    await logHistoryToFirestore(
      'yield',
      `Yield Prediction: ${body.crop} (${predProd} t)`,
      `${predTHa} t/ha across ${areaHa} ha`,
      body,
      { predictedProductionTonnes: predProd, predictedYieldPerHaTonnes: predTHa }
    );

    return {
      crop: body.crop,
      areaHa,
      predictedYieldPerHaTonnes: predTHa,
      predictedProductionTonnes: predProd,
      confidenceInterval90Tonnes: {
        low: Number((Math.max(0.1, predTHa - 1.645 * std) * areaHa).toFixed(2)),
        high: Number(((predTHa + 1.645 * std) * areaHa).toFixed(2)),
      },
      deltaVsHistoricalPercent: Number((((predTHa - hist) / Math.max(0.1, hist)) * 100).toFixed(1)),
      advisories: ['Computed using trained RandomForestRegressor ensemble.'],
      evaluationMetrics: {
        ...model.metrics,
        cv5MeanR2: metrics.yieldPrediction.cv5MeanR2,
      },
      modelInfo: { type: model.modelType, trainedAt: model.trainedAt, datasetRows: model.datasetRows },
    };
  }

  if (cleanPath === '/mandi/filters') {
    const data = await loadPublicJson<Array<{ commodity: string; state: string; district: string; market: string }>>(
      'mandi_reference_data.json'
    );
    return {
      commodities: Array.from(new Set(data.map((d) => d.commodity))).sort(),
      states: Array.from(new Set(data.map((d) => d.state))).sort(),
      districts: Array.from(new Set(data.map((d) => d.district))).sort(),
      markets: Array.from(new Set(data.map((d) => d.market))).sort(),
    };
  }

  if (cleanPath === '/mandi/prices') {
    const urlObj = new URL(path, 'http://localhost');
    const commodity = urlObj.searchParams.get('commodity') || '';
    const state = urlObj.searchParams.get('state') || '';
    const district = urlObj.searchParams.get('district') || '';
    const market = urlObj.searchParams.get('market') || '';

    const refData = await loadPublicJson<
      Array<{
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
      }>
    >('mandi_reference_data.json');

    let custom: typeof refData = [];
    if (isFirebaseClientConfigured && db && auth?.currentUser) {
      const snap = await getDocs(collection(db, 'market_records')).catch(() => null);
      if (snap) custom = snap.docs.map((d) => d.data() as (typeof refData)[number]);
    }

    const latestMap = new Map<string, (typeof refData)[number]>();
    for (const r of [...custom, ...refData]) {
      if (commodity && r.commodity.toLowerCase() !== commodity.toLowerCase()) continue;
      if (state && r.state.toLowerCase() !== state.toLowerCase()) continue;
      if (district && r.district.toLowerCase() !== district.toLowerCase()) continue;
      if (market && r.market.toLowerCase() !== market.toLowerCase()) continue;
      const k = `${r.state}|${r.district}|${r.market}|${r.commodity}`;
      const prev = latestMap.get(k);
      if (!prev || r.date > prev.date) latestMap.set(k, r);
    }
    const records = Array.from(latestMap.values()).sort((a, b) => b.date.localeCompare(a.date));
    return {
      dataSource: 'reference-historical',
      isLive: false,
      sourceUrl: 'https://agmarknet.gov.in',
      notice:
        'Loaded curated Agmarknet-schema reference & Firestore market records. Deploy backend via render.yaml with DATA_GOV_IN_API_KEY for live Agmarknet feeds.',
      total: records.length,
      records,
    };
  }

  if (cleanPath === '/ml/price-forecast' && method === 'POST') {
    const [refData, metrics] = await Promise.all([
      loadPublicJson<Array<{ date: string; commodity: string; modal_price: number }>>(
        'mandi_reference_data.json'
      ),
      loadPublicJson<{ priceForecasting: Record<string, unknown> }>('model_metrics.json'),
    ]);
    const series = refData.filter(
      (r) => r.commodity.toLowerCase() === String(body.commodity || '').toLowerCase()
    );
    const byDate = new Map<string, { sum: number; count: number }>();
    for (const r of series) {
      const cur = byDate.get(r.date) || { sum: 0, count: 0 };
      cur.sum += r.modal_price;
      cur.count += 1;
      byDate.set(r.date, cur);
    }
    const dates = Array.from(byDate.keys()).sort();
    const daily = dates.map((d) => ({
      date: d,
      modalPrice: Math.round(byDate.get(d)!.sum / byDate.get(d)!.count),
    }));
    const horizon = Number(body.horizonDays) || 15;
    const last = daily[daily.length - 1];
    const recent = daily.slice(-14).reduce((a, b) => a + b.modalPrice, 0) / Math.min(14, daily.length);
    const earlier = daily.slice(-28, -14);
    const earlierAvg =
      earlier.length > 0 ? earlier.reduce((a, b) => a + b.modalPrice, 0) / earlier.length : recent;
    const slope = Math.max(-18, Math.min(18, (recent - earlierAvg) / 14));
    const lastDate = new Date(last.date + 'T00:00:00Z');
    const forecast = Array.from({ length: horizon }, (_, idx) => {
      const h = idx + 1;
      const dt = new Date(lastDate);
      dt.setUTCDate(dt.getUTCDate() + h);
      const pred = Math.max(300, Math.round(last.modalPrice + slope * h * Math.exp(-h / 35)));
      const band = Math.round(45 * Math.sqrt(h));
      return {
        dayOffset: h,
        date: dt.toISOString().slice(0, 10),
        predictedModalPrice: pred,
        lowerBound: Math.max(250, pred - band),
        upperBound: pred + band,
      };
    });
    const endPrice = forecast[forecast.length - 1].predictedModalPrice;
    const pct = Number((((endPrice - last.modalPrice) / last.modalPrice) * 100).toFixed(2));
    return {
      commodity: body.commodity,
      state: 'All Reference Mandis',
      market: 'Aggregated',
      horizonDays: horizon,
      dataSource: 'reference-historical',
      isLive: false,
      latestObservedDate: last.date,
      latestObservedModalPrice: last.modalPrice,
      projectedEndPrice: endPrice,
      projectedChangePercent: pct,
      trendDirection: pct > 1.2 ? 'Bullish' : pct < -1.2 ? 'Bearish' : 'Stable',
      history: daily.slice(-30),
      forecast,
      backtestMetrics: metrics.priceForecasting,
      limitations: [
        'Forecast derived from reference historical modal prices and damped recent trend.',
        'Sudden weather shocks or policy changes cannot be predicted from price history alone.',
      ],
    };
  }

  if (cleanPath === '/disease/analyze' && method === 'POST') {
    return {
      isLiveVisionModel: false,
      modelUsed: 'llama3.2-vision (backend required)',
      status: 'fallback_guidance',
      notice:
        'GitHub Pages is static-only and cannot protect OLLAMA_API_KEY. Deploy the backend via render.yaml (with OLLAMA_API_KEY) and set VITE_API_BASE_URL for live vision diagnosis.',
      diagnosis: {
        diseaseName: 'Vision Analysis Unavailable on Static Host',
        confidenceLabel: 'Unverified — Fallback Checklist',
        severity: 'Unknown',
        symptomsExplained: [
          body.symptomsNotes
            ? `Reported symptoms: "${body.symptomsNotes}"`
            : 'Live image vision requires the Express backend proxy.',
        ],
        recommendedTreatments: [
          'Inspect upper and lower leaf surfaces and remove severely blighted leaves.',
          'Consult local KVK before spraying systemic fungicides.',
        ],
        preventiveMeasures: ['Maintain spacing and avoid overhead irrigation late in the evening.'],
      },
    };
  }

  if (cleanPath === '/agribot/chat' && method === 'POST') {
    return {
      reply:
        'ℹ️ **AgriBot Fallback Mode (Static Host)**\n\nGitHub Pages hosts static frontend files only and cannot securely store `OLLAMA_API_KEY`. Deploy the backend via `render.yaml` and set `VITE_API_BASE_URL` for live Ollama Cloud chat, or run locally at `http://localhost:5000`.',
      modelUsed: 'static-host fallback',
      isLiveAI: false,
    };
  }

  if (!isFirebaseClientConfigured || !db || !auth?.currentUser) {
    return null;
  }

  const uid = auth.currentUser.uid;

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

  return null;
}
