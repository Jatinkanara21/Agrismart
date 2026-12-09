import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { dataStore } from '../services/dataStore.js';

export const farmerRouter = Router();
farmerRouter.use(requireAuth);

farmerRouter.get('/profile', async (req, res, next) => {
  try {
    const user = req.user!;
    let profile = await dataStore.getUser(user.uid);
    if (!profile) {
      const now = new Date().toISOString();
      profile = await dataStore.upsertUser({
        uid: user.uid,
        email: user.email,
        name: user.name,
        role: user.role,
        status: 'active',
        createdAt: now,
        updatedAt: now,
      });
    }
    res.json({ profile, authMode: user.authMode });
  } catch (err) {
    next(err);
  }
});

farmerRouter.put('/profile', async (req, res, next) => {
  try {
    const schema = z.object({
      name: z.string().trim().min(1).max(100),
      phone: z.string().trim().max(30).optional(),
      state: z.string().trim().max(60).optional(),
      district: z.string().trim().max(60).optional(),
      village: z.string().trim().max(80).optional(),
      preferredLanguage: z.string().trim().max(30).optional(),
      primaryCrops: z.array(z.string().trim().max(40)).max(20).optional(),
      totalLandHa: z.coerce.number().min(0).max(50000).optional(),
    });
    const body = schema.parse(req.body);
    const user = req.user!;
    const existing = await dataStore.getUser(user.uid);
    const now = new Date().toISOString();

    // Note: role cannot be escalated from profile update; preserved from server authority
    const updated = await dataStore.upsertUser({
      uid: user.uid,
      email: user.email,
      name: body.name,
      role: user.role,
      phone: body.phone,
      state: body.state,
      district: body.district,
      village: body.village,
      preferredLanguage: body.preferredLanguage,
      primaryCrops: body.primaryCrops,
      totalLandHa: body.totalLandHa,
      status: existing?.status || 'active',
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    });
    res.json({ profile: updated });
  } catch (err) {
    next(err);
  }
});

farmerRouter.get('/history', async (req, res, next) => {
  try {
    const items = await dataStore.listHistory(req.user!.uid);
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

const cropSchema = z.object({
  id: z.string().trim().min(1).max(60).optional(),
  name: z.string().trim().min(1).max(60),
  variety: z.string().trim().max(60).optional(),
  season: z.string().trim().min(1).max(30),
  areaHa: z.coerce.number().min(0.01).max(10000),
  plantingDate: z.string().trim().min(4).max(25),
  expectedHarvestDate: z.string().trim().min(4).max(25),
  irrigationType: z.string().trim().min(1).max(30),
  fertilizerPlan: z.string().trim().max(200).optional(),
  status: z.enum(['active', 'harvested', 'planned']).default('active'),
});

const expenseSchema = z.object({
  id: z.string().trim().min(1).max(60).optional(),
  category: z.enum(['Seeds', 'Fertilizer', 'Irrigation', 'Labor', 'Equipment', 'Pesticide', 'Other']),
  amountInr: z.coerce.number().min(0).max(100_000_000),
  date: z.string().trim().min(4).max(25),
  notes: z.string().trim().max(250).optional(),
});

const farmSchema = z.object({
  name: z.string().trim().min(1).max(100),
  location: z.string().trim().min(1).max(120),
  state: z.string().trim().min(1).max(60),
  district: z.string().trim().min(1).max(60),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  areaHa: z.coerce.number().min(0.05).max(50000),
  soilType: z.string().trim().min(1).max(40),
  soilPh: z.coerce.number().min(3).max(10).optional(),
  nitrogen: z.coerce.number().min(0).max(400).optional(),
  phosphorus: z.coerce.number().min(0).max(400).optional(),
  potassium: z.coerce.number().min(0).max(400).optional(),
  irrigationSource: z.string().trim().min(1).max(40),
  crops: z.array(cropSchema).max(50).default([]),
  expenses: z.array(expenseSchema).max(200).default([]),
});

farmerRouter.get('/farms', async (req, res, next) => {
  try {
    const farms = await dataStore.listFarms(req.user!.uid);
    res.json({ farms });
  } catch (err) {
    next(err);
  }
});

farmerRouter.post('/farms', async (req, res, next) => {
  try {
    const body = farmSchema.parse(req.body);
    const now = new Date().toISOString();
    const farm = await dataStore.saveFarm({
      id: `farm-${crypto.randomUUID()}`,
      userId: req.user!.uid,
      ...body,
      crops: body.crops.map((c) => ({ ...c, id: c.id || `crop-${crypto.randomUUID()}` })),
      expenses: body.expenses.map((e) => ({ ...e, id: e.id || `exp-${crypto.randomUUID()}` })),
      createdAt: now,
      updatedAt: now,
    });
    res.status(201).json({ farm });
  } catch (err) {
    next(err);
  }
});

farmerRouter.put('/farms/:id', async (req, res, next) => {
  try {
    const existing = await dataStore.getFarm(req.params.id);
    if (!existing) throw new AppError('Farm not found', 404, 'FARM_NOT_FOUND');
    if (existing.userId !== req.user!.uid && req.user!.role !== 'admin') {
      throw new AppError('You do not own this farm', 403, 'FORBIDDEN');
    }
    const body = farmSchema.parse(req.body);
    const updated = await dataStore.saveFarm({
      ...existing,
      ...body,
      crops: body.crops.map((c) => ({ ...c, id: c.id || `crop-${crypto.randomUUID()}` })),
      expenses: body.expenses.map((e) => ({ ...e, id: e.id || `exp-${crypto.randomUUID()}` })),
      updatedAt: new Date().toISOString(),
    });
    res.json({ farm: updated });
  } catch (err) {
    next(err);
  }
});

farmerRouter.delete('/farms/:id', async (req, res, next) => {
  try {
    const existing = await dataStore.getFarm(req.params.id);
    if (!existing) throw new AppError('Farm not found', 404, 'FARM_NOT_FOUND');
    if (existing.userId !== req.user!.uid && req.user!.role !== 'admin') {
      throw new AppError('You do not own this farm', 403, 'FORBIDDEN');
    }
    await dataStore.deleteFarm(existing.id);
    res.json({ deleted: true, id: existing.id });
  } catch (err) {
    next(err);
  }
});

farmerRouter.get('/notifications', async (req, res, next) => {
  try {
    const notifications = await dataStore.listNotifications(req.user!.uid);
    res.json({ notifications });
  } catch (err) {
    next(err);
  }
});

farmerRouter.post('/notifications', async (req, res, next) => {
  try {
    const schema = z.object({
      category: z.enum(['weather', 'irrigation', 'fertilizer', 'harvest', 'market']),
      severity: z.enum(['info', 'warning', 'urgent']).default('info'),
      title: z.string().trim().min(1).max(120),
      message: z.string().trim().min(1).max(500),
      dueDate: z.string().trim().max(30).optional(),
    });
    const body = schema.parse(req.body);
    const item = await dataStore.saveNotification({
      id: `notif-${crypto.randomUUID()}`,
      userId: req.user!.uid,
      ...body,
      read: false,
      createdAt: new Date().toISOString(),
    });
    res.status(201).json({ notification: item });
  } catch (err) {
    next(err);
  }
});

farmerRouter.patch('/notifications/:id/read', async (req, res, next) => {
  try {
    const existing = await dataStore.getNotification(req.params.id);
    if (!existing) throw new AppError('Notification not found', 404, 'NOT_FOUND');
    if (existing.userId !== req.user!.uid) throw new AppError('Forbidden', 403, 'FORBIDDEN');
    const updated = await dataStore.saveNotification({ ...existing, read: true });
    res.json({ notification: updated });
  } catch (err) {
    next(err);
  }
});

farmerRouter.delete('/notifications/:id', async (req, res, next) => {
  try {
    const existing = await dataStore.getNotification(req.params.id);
    if (!existing) throw new AppError('Notification not found', 404, 'NOT_FOUND');
    if (existing.userId !== req.user!.uid) throw new AppError('Forbidden', 403, 'FORBIDDEN');
    await dataStore.deleteNotification(existing.id);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});
