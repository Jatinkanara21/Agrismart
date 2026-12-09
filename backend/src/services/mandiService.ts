import { env } from '../config/env.js';
import { dataStore } from './dataStore.js';
import { getReferenceMandiData, type MandiRecord } from './mlEngine.js';

export interface MandiQuery {
  commodity?: string;
  state?: string;
  district?: string;
  market?: string;
  limit?: number;
}

interface CacheEntry {
  expiresAt: number;
  records: MandiRecord[];
}

const liveCache = new Map<string, CacheEntry>();

function normalizeAgmarknetRow(row: Record<string, unknown>): MandiRecord | null {
  const commodity = String(row.commodity || '').trim();
  const state = String(row.state || '').trim();
  const market = String(row.market || '').trim();
  if (!commodity || !state || !market) return null;

  const minP = Number(row.min_price) || 0;
  const maxP = Number(row.max_price) || 0;
  const modalP = Number(row.modal_price) || 0;
  if (modalP <= 0) return null;

  return {
    date: String(row.arrival_date || new Date().toISOString().slice(0, 10)),
    state,
    district: String(row.district || '').trim(),
    market,
    commodity,
    variety: String(row.variety || 'FAQ').trim(),
    min_price: minP || modalP,
    max_price: maxP || modalP,
    modal_price: modalP,
    arrivals_tonnes: Number(row.arrivals_in_qtl ? Number(row.arrivals_in_qtl) / 10 : 0),
    unit: 'INR/Quintal',
  };
}

export async function queryMandiPrices(query: MandiQuery) {
  const limit = Math.min(200, Math.max(1, query.limit ?? 50));

  // Attempt live data.gov.in / Agmarknet API when API key is configured
  if (env.dataGovInApiKey) {
    const cacheKey = JSON.stringify(query);
    const cached = liveCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return {
        dataSource: 'live-agmarknet-cached' as const,
        isLive: true,
        sourceUrl: 'https://data.gov.in',
        notice: 'Live Agmarknet records from data.gov.in (15-minute cache).',
        total: cached.records.length,
        records: cached.records.slice(0, limit),
      };
    }

    try {
      const url = new URL(
        `https://api.data.gov.in/resource/${encodeURIComponent(env.dataGovInResourceId)}`
      );
      url.searchParams.set('api-key', env.dataGovInApiKey);
      url.searchParams.set('format', 'json');
      url.searchParams.set('limit', String(limit));
      if (query.state) url.searchParams.set('filters[state]', query.state);
      if (query.district) url.searchParams.set('filters[district]', query.district);
      if (query.market) url.searchParams.set('filters[market]', query.market);
      if (query.commodity) url.searchParams.set('filters[commodity]', query.commodity);

      const resp = await fetch(url.toString(), { signal: AbortSignal.timeout(10000) });
      if (resp.ok) {
        const json = (await resp.json()) as { records?: Array<Record<string, unknown>> };
        const parsed = (json.records || [])
          .map(normalizeAgmarknetRow)
          .filter((r): r is MandiRecord => r !== null);

        if (parsed.length > 0) {
          liveCache.set(cacheKey, {
            expiresAt: Date.now() + 15 * 60 * 1000,
            records: parsed,
          });
          return {
            dataSource: 'live-agmarknet' as const,
            isLive: true,
            sourceUrl: 'https://data.gov.in',
            notice: 'Live Agmarknet market prices fetched from data.gov.in.',
            total: parsed.length,
            records: parsed.slice(0, limit),
          };
        }
      }
    } catch (err) {
      console.warn('[Mandi] Live data.gov.in fetch failed, falling back to reference dataset:', err);
    }
  }

  // Combine admin-curated market records + curated reference historical dataset
  const custom = await dataStore.listCustomMandiRecords().catch(() => []);
  const combined: MandiRecord[] = [...custom, ...getReferenceMandiData()];

  // Keep latest date per mandi+commodity unless full history requested
  const latestMap = new Map<string, MandiRecord>();
  for (const r of combined) {
    if (query.commodity && r.commodity.toLowerCase() !== query.commodity.toLowerCase()) continue;
    if (query.state && r.state.toLowerCase() !== query.state.toLowerCase()) continue;
    if (query.district && r.district.toLowerCase() !== query.district.toLowerCase()) continue;
    if (query.market && r.market.toLowerCase() !== query.market.toLowerCase()) continue;

    const key = `${r.state}|${r.district}|${r.market}|${r.commodity}`;
    const prev = latestMap.get(key);
    if (!prev || r.date > prev.date) {
      latestMap.set(key, r);
    }
  }

  const latestRecords = Array.from(latestMap.values()).sort((a, b) =>
    b.date.localeCompare(a.date)
  );

  return {
    dataSource: 'reference-historical' as const,
    isLive: false,
    sourceUrl: 'https://agmarknet.gov.in',
    notice: env.dataGovInApiKey
      ? 'Live data.gov.in API returned no matching records or was unreachable; displaying curated Agmarknet-schema historical reference data.'
      : 'DATA_GOV_IN_API_KEY is not configured on the backend; displaying curated Agmarknet-schema historical reference dataset (clearly marked as non-live).',
    total: latestRecords.length,
    records: latestRecords.slice(0, limit),
  };
}

export function getMandiFilterOptions() {
  const data = getReferenceMandiData();
  const commodities = Array.from(new Set(data.map((d) => d.commodity))).sort();
  const states = Array.from(new Set(data.map((d) => d.state))).sort();
  const districts = Array.from(new Set(data.map((d) => d.district))).sort();
  const markets = Array.from(new Set(data.map((d) => d.market))).sort();
  return { commodities, states, districts, markets };
}
