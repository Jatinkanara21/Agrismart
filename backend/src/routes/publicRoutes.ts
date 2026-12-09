import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { isFirebaseConfigured } from '../config/firebase.js';
import { GOVERNMENT_SCHEMES } from '../data/schemes.js';
import { getMandiFilterOptions, queryMandiPrices } from '../services/mandiService.js';
import { getModelMetrics } from '../services/mlEngine.js';
import { fetchOpenMeteoWeather, geocodeLocation } from '../services/weatherService.js';

export const publicRouter = Router();

publicRouter.get('/health', (_req, res) => {
  const metrics = getModelMetrics();
  res.json({
    status: 'ok',
    service: 'AgriSmart Backend API',
    timestamp: new Date().toISOString(),
    environment: env.nodeEnv,
    integrations: {
      firebaseAdmin: isFirebaseConfigured,
      openMeteoWeather: true,
      dataGovInMandi: Boolean(env.dataGovInApiKey),
      ollamaCloudAI: Boolean(env.ollamaApiKey),
      geminiAI: Boolean(env.geminiApiKey),
      groqAI: Boolean(env.groqApiKey),
      ollamaTextModel: env.ollamaTextModel,
      ollamaVisionModel: env.ollamaVisionModel,
    },
    mlModelsLoaded: {
      cropRecommendation: Boolean(metrics?.cropRecommendation),
      yieldPrediction: Boolean(metrics?.yieldPrediction),
      priceForecasting: Boolean(metrics?.priceForecasting),
    },
  });
});

publicRouter.get('/weather', async (req, res, next) => {
  try {
    const schema = z.object({
      city: z.string().trim().min(1).max(80).optional(),
      lat: z.coerce.number().min(-90).max(90).optional(),
      lon: z.coerce.number().min(-180).max(180).optional(),
    });
    const parsed = schema.parse(req.query);

    let lat = parsed.lat ?? 23.0225; // Default: Ahmedabad / Gujarat agricultural belt
    let lon = parsed.lon ?? 72.5714;
    let locationName = parsed.city || 'Ahmedabad';
    let state: string | undefined = 'Gujarat';

    if (parsed.city) {
      const geo = await geocodeLocation(parsed.city);
      if (geo) {
        lat = geo.latitude;
        lon = geo.longitude;
        locationName = geo.name;
        state = geo.state;
      }
    } else if (parsed.lat !== undefined && parsed.lon !== undefined) {
      locationName = `${lat.toFixed(2)}°N, ${lon.toFixed(2)}°E`;
      state = undefined;
    }

    const weather = await fetchOpenMeteoWeather({
      latitude: lat,
      longitude: lon,
      locationName,
      state,
    });
    res.json(weather);
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/mandi/filters', (_req, res) => {
  res.json(getMandiFilterOptions());
});

publicRouter.get('/mandi/prices', async (req, res, next) => {
  try {
    const schema = z.object({
      commodity: z.string().trim().max(60).optional(),
      state: z.string().trim().max(60).optional(),
      district: z.string().trim().max(60).optional(),
      market: z.string().trim().max(80).optional(),
      limit: z.coerce.number().int().min(1).max(200).optional(),
    });
    const query = schema.parse(req.query);
    const result = await queryMandiPrices(query);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/schemes', (req, res) => {
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

  const filtered = GOVERNMENT_SCHEMES.filter((s) => {
    if (category && category !== 'All' && s.category !== category) return false;
    if (
      q &&
      !`${s.name} ${s.shortName} ${s.benefitSummary} ${s.ministry}`
        .toLowerCase()
        .includes(q)
    ) {
      return false;
    }
    return true;
  });

  res.json({
    total: filtered.length,
    categories: Array.from(new Set(GOVERNMENT_SCHEMES.map((s) => s.category))),
    schemes: filtered,
  });
});

publicRouter.get('/ml/metrics', (_req, res) => {
  res.json(getModelMetrics());
});
