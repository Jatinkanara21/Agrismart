import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { firebaseAuth, isFirebaseConfigured } from '../config/firebase.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { dataStore } from '../services/dataStore.js';
import { getModelMetrics } from '../services/mlEngine.js';

export const adminRouter = Router();
adminRouter.use(requireAuth, requireAdmin);

adminRouter.get('/overview', async (_req, res, next) => {
  try {
    const [users, farms, history, customMandi] = await Promise.all([
      dataStore.listUsers(),
      dataStore.listAllFarms(),
      dataStore.listAllHistory(),
      dataStore.listCustomMandiRecords(),
    ]);

    const totalLandHa = farms.reduce((acc, f) => acc + (f.areaHa || 0), 0);
    const totalActiveCrops = farms.reduce(
      (acc, f) => acc + f.crops.filter((c) => c.status === 'active').length,
      0
    );

    const historyByType = history.reduce<Record<string, number>>((acc, h) => {
      acc[h.type] = (acc[h.type] || 0) + 1;
      return acc;
    }, {});

    res.json({
      analytics: {
        totalUsers: users.length,
        totalAdmins: users.filter((u) => u.role === 'admin').length,
        totalFarms: farms.length,
        totalLandHa: Number(totalLandHa.toFixed(2)),
        totalActiveCrops,
        totalPredictionsRun: history.length,
        predictionsByType: historyByType,
        customMandiRecordsCount: customMandi.length,
      },
      integrations: {
        firebaseAdmin: isFirebaseConfigured,
        openMeteoWeather: true,
        dataGovInMandi: Boolean(env.dataGovInApiKey),
        ollamaCloudAI: Boolean(env.ollamaApiKey),
      },
      mlModels: getModelMetrics(),
      systemHealth: {
        uptimeSeconds: Math.round(process.uptime()),
        memoryMb: Math.round(process.memoryUsage().rss / (1024 * 1024)),
        nodeVersion: process.version,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/users', async (_req, res, next) => {
  try {
    const users = await dataStore.listUsers();
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/users/:uid', async (req, res, next) => {
  try {
    const schema = z.object({
      role: z.enum(['farmer', 'admin']).optional(),
      status: z.enum(['active', 'suspended']).optional(),
    });
    const body = schema.parse(req.body);
    const existing = await dataStore.getUser(req.params.uid);
    if (!existing) throw new AppError('User not found', 404, 'USER_NOT_FOUND');

    const updated = await dataStore.upsertUser({
      ...existing,
      ...(body.role ? { role: body.role } : {}),
      ...(body.status ? { status: body.status } : {}),
      updatedAt: new Date().toISOString(),
    });

    if (body.role && firebaseAuth) {
      await firebaseAuth.setCustomUserClaims(updated.uid, { role: updated.role });
    }

    res.json({ user: updated });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/mandi-records', async (req, res, next) => {
  try {
    const schema = z.object({
      date: z.string().trim().min(8).max(20),
      state: z.string().trim().min(2).max(60),
      district: z.string().trim().min(2).max(60),
      market: z.string().trim().min(2).max(80),
      commodity: z.string().trim().min(2).max(60),
      variety: z.string().trim().max(40).default('FAQ'),
      min_price: z.coerce.number().min(100).max(200000),
      max_price: z.coerce.number().min(100).max(200000),
      modal_price: z.coerce.number().min(100).max(200000),
      arrivals_tonnes: z.coerce.number().min(0).max(100000).default(100),
    });
    const body = schema.parse(req.body);
    const created = await dataStore.addCustomMandiRecord({
      id: `mandi-${crypto.randomUUID()}`,
      ...body,
      unit: 'INR/Quintal',
      addedBy: req.user!.email,
    });
    res.status(201).json({ record: created });
  } catch (err) {
    next(err);
  }
});
