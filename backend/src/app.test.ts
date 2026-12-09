import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from './app.js';

const app = createApp();

describe('AgriSmart Backend API', () => {
  it('GET /api/health returns service status and ML model flags', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.mlModelsLoaded.cropRecommendation).toBe(true);
    expect(res.body.mlModelsLoaded.yieldPrediction).toBe(true);
    expect(res.body.mlModelsLoaded.priceForecasting).toBe(true);
  });

  it('POST /api/ml/crop-recommend returns ranked Random Forest crops', async () => {
    const res = await request(app).post('/api/ml/crop-recommend').send({
      N: 95,
      P: 45,
      K: 42,
      ph: 6.4,
      temperature: 26,
      humidity: 84,
      rainfall: 210,
      soilType: 'Alluvial',
      season: 'Kharif',
      irrigation: 'Canal',
      location: 'Ludhiana',
    });
    expect(res.status).toBe(200);
    expect(res.body.bestCrop.crop).toBe('Rice');
    expect(res.body.recommendations.length).toBeGreaterThanOrEqual(3);
  });

  it('POST /api/ml/yield-predict returns production tonnes and MAE/RMSE/R2', async () => {
    const res = await request(app).post('/api/ml/yield-predict').send({
      crop: 'Wheat',
      areaHa: 4,
      soilType: 'Alluvial',
      season: 'Rabi',
      irrigation: 'Drip',
      rainfallMm: 70,
      temperatureC: 19,
      fertilizerKgHa: 140,
      historicalYieldTHa: 4.1,
    });
    expect(res.status).toBe(200);
    expect(res.body.predictedProductionTonnes).toBeGreaterThan(8);
    expect(res.body.evaluationMetrics.yieldPerHa.R2).toBeGreaterThan(0.9);
    expect(res.body.evaluationMetrics.yieldPerHa.MAE).toBeGreaterThan(0);
    expect(res.body.evaluationMetrics.yieldPerHa.RMSE).toBeGreaterThan(0);
  });

  it('POST /api/ml/price-forecast returns 15-day forecast with limitations', async () => {
    const res = await request(app).post('/api/ml/price-forecast').send({
      commodity: 'Onion',
      horizonDays: 15,
    });
    expect(res.status).toBe(200);
    expect(res.body.forecast).toHaveLength(15);
    expect(res.body.limitations.length).toBeGreaterThan(0);
    expect(res.body.isLive).toBe(false);
  });

  it('GET /api/mandi/prices returns structured mandi records with provenance', async () => {
    const res = await request(app).get('/api/mandi/prices?commodity=Wheat');
    expect(res.status).toBe(200);
    expect(res.body.records.length).toBeGreaterThan(0);
    expect(res.body.records[0]).toHaveProperty('modal_price');
    expect(res.body).toHaveProperty('dataSource');
  });

  it('GET /api/schemes returns verified Indian government schemes', async () => {
    const res = await request(app).get('/api/schemes');
    expect(res.status).toBe(200);
    expect(res.body.schemes.some((s: { shortName: string }) => s.shortName === 'PM-KISAN')).toBe(true);
  });

  it('Enforces authentication and server-side admin role checks', async () => {
    const unauth = await request(app).get('/api/farms');
    expect(unauth.status).toBe(401);

    const farmerAdmin = await request(app)
      .get('/api/admin/overview')
      .set('x-demo-user-id', 'demo-farmer-001');
    expect(farmerAdmin.status).toBe(403);

    const adminOk = await request(app)
      .get('/api/admin/overview')
      .set('x-demo-user-id', 'demo-admin-001');
    expect(adminOk.status).toBe(200);
    expect(adminOk.body.analytics.totalUsers).toBeGreaterThanOrEqual(2);
  });

  it('Rejects invalid crop input with 400 validation error', async () => {
    const res = await request(app).post('/api/ml/crop-recommend').send({ N: -50 });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Validation Error');
  });

  it('POST /api/disease/analyze handles missing optional cropName/symptomsNotes', async () => {
    const res = await request(app)
      .post('/api/disease/analyze')
      .set('x-demo-user-id', 'demo-farmer-001')
      .send({
        imageBase64: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      });
    expect(res.status).toBe(200);
    expect(res.body.diagnosis).toHaveProperty('diseaseName');
  });
});
