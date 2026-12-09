import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { AppError } from '../middleware/errorHandler.js';
import { dataStore } from '../services/dataStore.js';
import {
  forecastMandiPrices,
  predictYield,
  recommendCrops,
} from '../services/mlEngine.js';
import { analyzePlantDisease, chatWithAgriBot } from '../services/ollamaService.js';

export const mlAndAiRouter = Router();

mlAndAiRouter.post('/ml/crop-recommend', async (req, res, next) => {
  try {
    const schema = z.object({
      N: z.coerce.number().min(0).max(300),
      P: z.coerce.number().min(0).max(300),
      K: z.coerce.number().min(0).max(350),
      ph: z.coerce.number().min(3.0).max(10.0),
      temperature: z.coerce.number().min(-5).max(55),
      humidity: z.coerce.number().min(5).max(100),
      rainfall: z.coerce.number().min(0).max(1000),
      soilType: z.enum(['Alluvial', 'Black', 'Red', 'Laterite', 'Loamy', 'Sandy', 'Clay']),
      season: z.enum(['Kharif', 'Rabi', 'Zaid', 'Whole Year']),
      irrigation: z.enum(['Rainfed', 'Canal', 'Drip', 'Sprinkler', 'Tubewell']),
      location: z.string().trim().max(100).optional(),
    });
    const input = schema.parse(req.body);
    const result = recommendCrops(input);

    if (req.user) {
      await dataStore.addHistory({
        id: `hist-${crypto.randomUUID()}`,
        userId: req.user.uid,
        type: 'crop',
        title: `Crop Recommendation: ${result.bestCrop.crop}`,
        summary: `Top match ${result.bestCrop.crop} (${result.bestCrop.confidencePercent}% confidence) for ${input.soilType} soil, ${input.season} season`,
        input,
        output: {
          bestCrop: result.bestCrop.crop,
          confidencePercent: result.bestCrop.confidencePercent,
          top3: result.recommendations.slice(0, 3).map((r) => r.crop),
        },
        createdAt: new Date().toISOString(),
      }).catch((e) => console.warn('[History] save skipped:', e));
    }

    res.json(result);
  } catch (err) {
    next(err);
  }
});

mlAndAiRouter.post('/ml/yield-predict', async (req, res, next) => {
  try {
    const schema = z.object({
      crop: z.string().trim().min(2).max(50),
      areaHa: z.coerce.number().min(0.1).max(10000),
      soilType: z.enum(['Alluvial', 'Black', 'Red', 'Laterite', 'Loamy', 'Sandy', 'Clay']),
      season: z.enum(['Kharif', 'Rabi', 'Zaid', 'Whole Year']),
      irrigation: z.enum(['Rainfed', 'Canal', 'Drip', 'Sprinkler', 'Tubewell']),
      rainfallMm: z.coerce.number().min(0).max(1000),
      temperatureC: z.coerce.number().min(-5).max(55),
      fertilizerKgHa: z.coerce.number().min(0).max(600),
      historicalYieldTHa: z.coerce.number().min(0.1).max(200),
    });
    const input = schema.parse(req.body);
    const result = predictYield(input);

    if (req.user) {
      await dataStore.addHistory({
        id: `hist-${crypto.randomUUID()}`,
        userId: req.user.uid,
        type: 'yield',
        title: `Yield Prediction: ${input.crop} (${result.predictedProductionTonnes} t)`,
        summary: `${result.predictedYieldPerHaTonnes} t/ha across ${input.areaHa} ha (Model R²=${result.evaluationMetrics.yieldPerHa.R2})`,
        input,
        output: {
          predictedProductionTonnes: result.predictedProductionTonnes,
          predictedYieldPerHaTonnes: result.predictedYieldPerHaTonnes,
        },
        createdAt: new Date().toISOString(),
      }).catch((e) => console.warn('[History] save skipped:', e));
    }

    res.json(result);
  } catch (err) {
    next(err);
  }
});

mlAndAiRouter.post('/ml/price-forecast', async (req, res, next) => {
  try {
    const schema = z.object({
      commodity: z.string().trim().min(2).max(60),
      state: z.string().trim().max(60).optional(),
      market: z.string().trim().max(80).optional(),
      horizonDays: z.union([z.literal(7), z.literal(15), z.literal(30)]).default(15),
    });
    const input = schema.parse(req.body);
    const result = forecastMandiPrices(input);
    if (!result) {
      throw new AppError(
        `Insufficient historical price data for commodity "${input.commodity}".`,
        404,
        'COMMODITY_NOT_FOUND'
      );
    }

    if (req.user) {
      await dataStore.addHistory({
        id: `hist-${crypto.randomUUID()}`,
        userId: req.user.uid,
        type: 'price',
        title: `Price Forecast (${input.horizonDays}d): ${input.commodity}`,
        summary: `₹${result.latestObservedModalPrice} -> ₹${result.projectedEndPrice}/qtl (${result.trendDirection})`,
        input,
        output: {
          projectedEndPrice: result.projectedEndPrice,
          projectedChangePercent: result.projectedChangePercent,
          trendDirection: result.trendDirection,
        },
        createdAt: new Date().toISOString(),
      }).catch((e) => console.warn('[History] save skipped:', e));
    }

    res.json(result);
  } catch (err) {
    next(err);
  }
});

mlAndAiRouter.post('/disease/analyze', async (req, res, next) => {
  try {
    const schema = z.object({
      imageBase64: z.string().min(20).max(10_000_000),
      cropName: z.string().trim().max(60).optional(),
      symptomsNotes: z.string().trim().max(500).optional(),
    });
    const input = schema.parse(req.body);
    const result = await analyzePlantDisease(input);

    if (req.user) {
      await dataStore.addHistory({
        id: `hist-${crypto.randomUUID()}`,
        userId: req.user.uid,
        type: 'disease',
        title: `Disease Scan: ${result.diagnosis.diseaseName}`,
        summary: `Crop: ${input.cropName || 'Unspecified'} | Severity: ${result.diagnosis.severity}`,
        input: {
          cropName: input.cropName || 'Unspecified',
          symptomsNotes: input.symptomsNotes || '',
        },
        output: {
          diseaseName: result.diagnosis.diseaseName,
          severity: result.diagnosis.severity,
          isLiveVisionModel: result.isLiveVisionModel,
        },
        createdAt: new Date().toISOString(),
      }).catch((e) => console.warn('[History] save skipped:', e));
    }

    res.json(result);
  } catch (err) {
    next(err);
  }
});

mlAndAiRouter.post('/agribot/chat', async (req, res, next) => {
  try {
    const schema = z.object({
      messages: z
        .array(
          z.object({
            role: z.enum(['user', 'assistant']),
            content: z.string().trim().min(1).max(4000),
            imageBase64: z.string().max(10_000_000).optional(),
          })
        )
        .min(1)
        .max(20),
    });
    const { messages } = schema.parse(req.body);
    const result = await chatWithAgriBot(messages);
    res.json(result);
  } catch (err) {
    next(err);
  }
});
