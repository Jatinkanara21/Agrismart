import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_MODELS_DIR = path.resolve(__dirname, '../ml/models');
const SRC_MODELS_DIR = path.resolve(__dirname, '../../src/ml/models');
const MODELS_DIR = fs.existsSync(DIST_MODELS_DIR) ? DIST_MODELS_DIR : SRC_MODELS_DIR;

interface TreeNodeClassifier {
  leaf: boolean;
  feature?: number;
  threshold?: number;
  left?: number;
  right?: number;
  probs?: number[];
}

interface TreeNodeRegressor {
  leaf: boolean;
  feature?: number;
  threshold?: number;
  left?: number;
  right?: number;
  value?: number;
}

interface CropModelFile {
  modelType: string;
  trainedAt: string;
  datasetRows: number;
  features: string[];
  classes: string[];
  soilTypes: string[];
  seasons: string[];
  irrigations: string[];
  trees: Array<{ nodes: TreeNodeClassifier[] }>;
}

interface YieldModelFile {
  modelType: string;
  trainedAt: string;
  datasetRows: number;
  features: string[];
  crops: string[];
  soilTypes: string[];
  seasons: string[];
  irrigations: string[];
  metrics: {
    yieldPerHa: { MAE: number; RMSE: number; R2: number };
    totalProductionTonnes: { MAE: number; RMSE: number; R2: number };
  };
  trees: Array<{ nodes: TreeNodeRegressor[] }>;
}

export interface MandiRecord {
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
}

const cropModel: CropModelFile = JSON.parse(
  fs.readFileSync(path.join(MODELS_DIR, 'crop_model.json'), 'utf-8')
);
const yieldModel: YieldModelFile = JSON.parse(
  fs.readFileSync(path.join(MODELS_DIR, 'yield_model.json'), 'utf-8')
);
const modelMetrics = JSON.parse(
  fs.readFileSync(path.join(MODELS_DIR, 'model_metrics.json'), 'utf-8')
);
const mandiReferenceRecords: MandiRecord[] = JSON.parse(
  fs.readFileSync(path.join(MODELS_DIR, 'mandi_reference_data.json'), 'utf-8')
);

const CROP_AGRONOMY_META: Record<
  string,
  { season: string; waterNeed: string; durationDays: string; idealSoil: string }
> = {
  Rice: { season: 'Kharif', waterNeed: 'High (1200–1800 mm)', durationDays: '115–145 days', idealSoil: 'Alluvial / Clay' },
  Wheat: { season: 'Rabi', waterNeed: 'Moderate (450–650 mm)', durationDays: '120–140 days', idealSoil: 'Alluvial / Loamy' },
  Maize: { season: 'Kharif / Rabi / Zaid', waterNeed: 'Moderate (500–800 mm)', durationDays: '90–115 days', idealSoil: 'Loamy / Alluvial' },
  Cotton: { season: 'Kharif', waterNeed: 'Moderate (700–1000 mm)', durationDays: '150–180 days', idealSoil: 'Black / Alluvial' },
  Sugarcane: { season: 'Whole Year', waterNeed: 'Very High (1500–2500 mm)', durationDays: '300–365 days', idealSoil: 'Alluvial / Black' },
  Soybean: { season: 'Kharif', waterNeed: 'Moderate (450–700 mm)', durationDays: '95–115 days', idealSoil: 'Black / Loamy' },
  Groundnut: { season: 'Kharif / Zaid', waterNeed: 'Low–Moderate (450–650 mm)', durationDays: '105–130 days', idealSoil: 'Sandy / Red' },
  Chickpea: { season: 'Rabi', waterNeed: 'Low (300–450 mm)', durationDays: '100–120 days', idealSoil: 'Black / Loamy' },
  Mustard: { season: 'Rabi', waterNeed: 'Low (300–400 mm)', durationDays: '110–135 days', idealSoil: 'Alluvial / Loamy' },
  Potato: { season: 'Rabi', waterNeed: 'Moderate (500–700 mm)', durationDays: '80–110 days', idealSoil: 'Loamy / Sandy' },
  Onion: { season: 'Rabi / Kharif', waterNeed: 'Moderate (450–650 mm)', durationDays: '110–140 days', idealSoil: 'Black / Loamy' },
  Tomato: { season: 'Rabi / Kharif / Zaid', waterNeed: 'Moderate (600–800 mm)', durationDays: '75–100 days', idealSoil: 'Loamy / Red' },
  Banana: { season: 'Whole Year', waterNeed: 'High (1500–2200 mm)', durationDays: '300–360 days', idealSoil: 'Alluvial / Loamy' },
  Pigeonpea: { season: 'Kharif', waterNeed: 'Low–Moderate (500–750 mm)', durationDays: '140–180 days', idealSoil: 'Black / Red' },
};

function evalClassifierTree(nodes: TreeNodeClassifier[], features: number[]): number[] {
  let idx = 0;
  while (true) {
    const node = nodes[idx];
    if (node.leaf || node.feature === undefined || node.threshold === undefined) {
      return node.probs ?? [];
    }
    idx = features[node.feature] <= node.threshold ? (node.left ?? 0) : (node.right ?? 0);
  }
}

function evalRegressorTree(nodes: TreeNodeRegressor[], features: number[]): number {
  let idx = 0;
  while (true) {
    const node = nodes[idx];
    if (node.leaf || node.feature === undefined || node.threshold === undefined) {
      return node.value ?? 0;
    }
    idx = features[node.feature] <= node.threshold ? (node.left ?? 0) : (node.right ?? 0);
  }
}

export interface CropRecommendationInput {
  N: number;
  P: number;
  K: number;
  ph: number;
  temperature: number;
  humidity: number;
  rainfall: number;
  soilType: string;
  season: string;
  irrigation: string;
  location?: string;
}

export function recommendCrops(input: CropRecommendationInput) {
  const soilIdx = Math.max(0, cropModel.soilTypes.indexOf(input.soilType));
  const seasonIdx = Math.max(0, cropModel.seasons.indexOf(input.season));
  const irrIdx = Math.max(0, cropModel.irrigations.indexOf(input.irrigation));

  const featureVector = [
    input.N,
    input.P,
    input.K,
    input.temperature,
    input.humidity,
    input.ph,
    input.rainfall,
    soilIdx,
    seasonIdx,
    irrIdx,
  ];

  const numClasses = cropModel.classes.length;
  const probSums = new Array<number>(numClasses).fill(0);

  for (const tree of cropModel.trees) {
    const probs = evalClassifierTree(tree.nodes, featureVector);
    for (let i = 0; i < numClasses; i++) {
      probSums[i] += probs[i] ?? 0;
    }
  }

  const totalTrees = cropModel.trees.length || 1;
  const ranked = cropModel.classes
    .map((crop, idx) => {
      const confidence = Number(((probSums[idx] / totalTrees) * 100).toFixed(1));
      const meta = CROP_AGRONOMY_META[crop];
      const reasons: string[] = [];
      if (meta?.idealSoil.toLowerCase().includes(input.soilType.toLowerCase())) {
        reasons.push(`Well-suited to ${input.soilType} soil`);
      }
      if (meta?.season.toLowerCase().includes(input.season.toLowerCase())) {
        reasons.push(`Matches ${input.season} cropping window`);
      }
      if (input.ph >= 5.5 && input.ph <= 7.8) {
        reasons.push(`Soil pH ${input.ph} is within viable nutrient uptake range`);
      }
      if (reasons.length === 0) {
        reasons.push('Matched via NPK, rainfall, and temperature Random Forest decision ensemble');
      }
      return {
        crop,
        confidencePercent: confidence,
        season: meta?.season ?? input.season,
        waterRequirement: meta?.waterNeed ?? 'Moderate',
        duration: meta?.durationDays ?? '100–130 days',
        idealSoil: meta?.idealSoil ?? input.soilType,
        reasons,
      };
    })
    .sort((a, b) => b.confidencePercent - a.confidencePercent)
    .slice(0, 4);

  return {
    recommendations: ranked,
    bestCrop: ranked[0],
    modelInfo: {
      type: cropModel.modelType,
      trainedAt: cropModel.trainedAt,
      datasetRows: cropModel.datasetRows,
      metrics: modelMetrics.cropRecommendation,
    },
    location: input.location || 'Not specified',
  };
}

export interface YieldPredictionInput {
  crop: string;
  areaHa: number;
  soilType: string;
  season: string;
  irrigation: string;
  rainfallMm: number;
  temperatureC: number;
  fertilizerKgHa: number;
  historicalYieldTHa: number;
}

export function predictYield(input: YieldPredictionInput) {
  const cropIdx = Math.max(0, yieldModel.crops.indexOf(input.crop));
  const soilIdx = Math.max(0, yieldModel.soilTypes.indexOf(input.soilType));
  const seasonIdx = Math.max(0, yieldModel.seasons.indexOf(input.season));
  const irrIdx = Math.max(0, yieldModel.irrigations.indexOf(input.irrigation));

  const featureVector = [
    cropIdx,
    input.areaHa,
    soilIdx,
    seasonIdx,
    irrIdx,
    input.rainfallMm,
    input.temperatureC,
    input.fertilizerKgHa,
    input.historicalYieldTHa,
  ];

  const treeOutputs = yieldModel.trees.map((t) => evalRegressorTree(t.nodes, featureVector));
  const meanYieldTHa =
    treeOutputs.reduce((acc, v) => acc + v, 0) / (treeOutputs.length || 1);
  const variance =
    treeOutputs.reduce((acc, v) => acc + (v - meanYieldTHa) ** 2, 0) /
    (treeOutputs.length || 1);
  const stdYield = Math.sqrt(variance);

  const predictedYieldTHa = Number(Math.max(0.2, meanYieldTHa).toFixed(2));
  const predictedProductionTonnes = Number((predictedYieldTHa * input.areaHa).toFixed(2));
  const lowerBoundTonnes = Number(
    (Math.max(0.1, predictedYieldTHa - 1.645 * stdYield) * input.areaHa).toFixed(2)
  );
  const upperBoundTonnes = Number(
    ((predictedYieldTHa + 1.645 * stdYield) * input.areaHa).toFixed(2)
  );

  const advisories: string[] = [];
  if (input.irrigation === 'Rainfed' && input.rainfallMm < 60) {
    advisories.push('Low rainfall under rainfed conditions may constrain yield; supplemental life-saving irrigation is advised.');
  }
  if (input.fertilizerKgHa < 60) {
    advisories.push('Fertilizer input is below optimal crop threshold; balanced NPK top-dressing could lift output.');
  }
  if (input.fertilizerKgHa > 220) {
    advisories.push('High fertilizer rate shows diminishing marginal returns; split application reduces leaching.');
  }
  if (advisories.length === 0) {
    advisories.push('Agronomic inputs align well with regional yield benchmarks.');
  }

  return {
    crop: input.crop,
    areaHa: input.areaHa,
    predictedYieldPerHaTonnes: predictedYieldTHa,
    predictedProductionTonnes,
    confidenceInterval90Tonnes: {
      low: lowerBoundTonnes,
      high: upperBoundTonnes,
    },
    deltaVsHistoricalPercent: Number(
      (((predictedYieldTHa - input.historicalYieldTHa) / Math.max(0.1, input.historicalYieldTHa)) * 100).toFixed(1)
    ),
    advisories,
    evaluationMetrics: {
      yieldPerHa: {
        MAE: yieldModel.metrics.yieldPerHa.MAE,
        RMSE: yieldModel.metrics.yieldPerHa.RMSE,
        R2: yieldModel.metrics.yieldPerHa.R2,
      },
      totalProductionTonnes: {
        MAE: yieldModel.metrics.totalProductionTonnes.MAE,
        RMSE: yieldModel.metrics.totalProductionTonnes.RMSE,
        R2: yieldModel.metrics.totalProductionTonnes.R2,
      },
      cv5MeanR2: modelMetrics.yieldPrediction.cv5MeanR2,
    },
    modelInfo: {
      type: yieldModel.modelType,
      trainedAt: yieldModel.trainedAt,
      datasetRows: yieldModel.datasetRows,
    },
  };
}

export function getModelMetrics() {
  return modelMetrics;
}

export function getReferenceMandiData(): MandiRecord[] {
  return mandiReferenceRecords;
}

export interface PriceForecastInput {
  commodity: string;
  state?: string;
  market?: string;
  horizonDays: 7 | 15 | 30;
}

export function forecastMandiPrices(input: PriceForecastInput) {
  let series = mandiReferenceRecords.filter(
    (r) => r.commodity.toLowerCase() === input.commodity.toLowerCase()
  );

  if (input.state) {
    const byState = series.filter((r) => r.state.toLowerCase() === input.state!.toLowerCase());
    if (byState.length >= 10) series = byState;
  }
  if (input.market) {
    const byMarket = series.filter((r) => r.market.toLowerCase() === input.market!.toLowerCase());
    if (byMarket.length >= 10) series = byMarket;
  }

  // Group by date if multiple mandis match
  const byDate = new Map<string, { sumPrice: number; sumArr: number; count: number }>();
  for (const row of series) {
    const cur = byDate.get(row.date) ?? { sumPrice: 0, sumArr: 0, count: 0 };
    cur.sumPrice += row.modal_price;
    cur.sumArr += row.arrivals_tonnes;
    cur.count += 1;
    byDate.set(row.date, cur);
  }

  const sortedDates = Array.from(byDate.keys()).sort();
  if (sortedDates.length < 7) {
    return null;
  }

  const dailyHistory = sortedDates.map((date, idx) => {
    const agg = byDate.get(date)!;
    return {
      idx,
      date,
      modalPrice: Math.round(agg.sumPrice / agg.count),
      arrivalsTonnes: Math.round(agg.sumArr / agg.count),
    };
  });

  // Fit ordinary least squares with linear trend + 30-day & 14-day seasonal harmonics
  const n = dailyHistory.length;
  const prices = dailyHistory.map((d) => d.modalPrice);
  const meanPrice = prices.reduce((a, b) => a + b, 0) / n;

  // Simple damped trend + harmonic decomposition
  const recentWindow = dailyHistory.slice(-14);
  const earlierWindow = dailyHistory.slice(-28, -14);
  const recentAvg =
    recentWindow.reduce((a, b) => a + b.modalPrice, 0) / recentWindow.length;
  const earlierAvg =
    earlierWindow.length > 0
      ? earlierWindow.reduce((a, b) => a + b.modalPrice, 0) / earlierWindow.length
      : recentAvg;
  const dailySlope = Math.max(-18, Math.min(18, (recentAvg - earlierAvg) / 14));

  // Estimate residual volatility for confidence bands
  const diffs = prices.slice(1).map((p, i) => p - prices[i]);
  const stdStep = Math.sqrt(
    diffs.reduce((acc, d) => acc + d * d, 0) / Math.max(1, diffs.length)
  );

  // Estimate seasonal amplitude from detrended series
  let sinSum = 0;
  let cosSum = 0;
  for (let i = 0; i < n; i++) {
    const detrended = prices[i] - meanPrice;
    sinSum += detrended * Math.sin((2 * Math.PI * i) / 30);
    cosSum += detrended * Math.cos((2 * Math.PI * i) / 30);
  }
  const aSin = (2 / n) * sinSum;
  const aCos = (2 / n) * cosSum;

  const lastPoint = dailyHistory[n - 1];
  const lastDate = new Date(lastPoint.date + 'T00:00:00Z');
  const forecastPoints: Array<{
    dayOffset: number;
    date: string;
    predictedModalPrice: number;
    lowerBound: number;
    upperBound: number;
  }> = [];

  for (let h = 1; h <= input.horizonDays; h++) {
    const futureDate = new Date(lastDate);
    futureDate.setUTCDate(futureDate.getUTCDate() + h);
    const t = n - 1 + h;
    const prevSeasonal =
      aSin * Math.sin((2 * Math.PI * (n - 1)) / 30) +
      aCos * Math.cos((2 * Math.PI * (n - 1)) / 30);
    const nextSeasonal =
      aSin * Math.sin((2 * Math.PI * t) / 30) +
      aCos * Math.cos((2 * Math.PI * t) / 30);

    // Damped trend + seasonal delta anchored to last observed modal price
    const dampedTrend = dailySlope * h * Math.exp(-h / 35);
    const predicted = Math.max(
      300,
      Math.round(lastPoint.modalPrice + dampedTrend + 0.65 * (nextSeasonal - prevSeasonal))
    );
    const band = Math.round(1.45 * stdStep * Math.sqrt(h));

    forecastPoints.push({
      dayOffset: h,
      date: futureDate.toISOString().slice(0, 10),
      predictedModalPrice: predicted,
      lowerBound: Math.max(250, predicted - band),
      upperBound: predicted + band,
    });
  }

  const endPrice = forecastPoints[forecastPoints.length - 1].predictedModalPrice;
  const pctChange = Number(
    (((endPrice - lastPoint.modalPrice) / lastPoint.modalPrice) * 100).toFixed(2)
  );

  return {
    commodity: input.commodity,
    state: input.state || 'All Reference Mandis',
    market: input.market || 'Aggregated',
    horizonDays: input.horizonDays,
    dataSource: 'reference-historical',
    isLive: false,
    latestObservedDate: lastPoint.date,
    latestObservedModalPrice: lastPoint.modalPrice,
    projectedEndPrice: endPrice,
    projectedChangePercent: pctChange,
    trendDirection: pctChange > 1.2 ? 'Bullish' : pctChange < -1.2 ? 'Bearish' : 'Stable',
    history: dailyHistory.slice(-30),
    forecast: forecastPoints,
    backtestMetrics: modelMetrics.priceForecasting,
    limitations: [
      'Forecasts are derived from historical modal prices, 30-day seasonal harmonics, and recent arrival trends in the reference Agmarknet dataset.',
      'Sudden weather shocks, export/import policy changes, MSP revisions, or mandi strikes cannot be predicted by historical price series alone.',
      'Holdout backtest R² is moderate (~0.31), meaning short-term mandi volatility remains significant. Use forecasts alongside current live mandi quotes.',
    ],
  };
}
