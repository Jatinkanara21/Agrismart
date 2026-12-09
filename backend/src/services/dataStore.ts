import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { firestoreDb } from '../config/firebase.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STORE_PATH = path.resolve(__dirname, '../../data/runtime-store.json');

export interface UserProfile {
  uid: string;
  email: string;
  name: string;
  role: 'farmer' | 'admin';
  phone?: string;
  state?: string;
  district?: string;
  village?: string;
  preferredLanguage?: string;
  primaryCrops?: string[];
  totalLandHa?: number;
  status: 'active' | 'suspended';
  createdAt: string;
  updatedAt: string;
}

export interface CropRecord {
  id: string;
  name: string;
  variety?: string;
  season: string;
  areaHa: number;
  plantingDate: string;
  expectedHarvestDate: string;
  irrigationType: string;
  fertilizerPlan?: string;
  status: 'active' | 'harvested' | 'planned';
}

export interface ExpenseRecord {
  id: string;
  category: 'Seeds' | 'Fertilizer' | 'Irrigation' | 'Labor' | 'Equipment' | 'Pesticide' | 'Other';
  amountInr: number;
  date: string;
  notes?: string;
}

export interface FarmRecord {
  id: string;
  userId: string;
  name: string;
  location: string;
  state: string;
  district: string;
  latitude?: number;
  longitude?: number;
  areaHa: number;
  soilType: string;
  soilPh?: number;
  nitrogen?: number;
  phosphorus?: number;
  potassium?: number;
  irrigationSource: string;
  crops: CropRecord[];
  expenses: ExpenseRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface PredictionHistoryItem {
  id: string;
  userId: string;
  type: 'crop' | 'yield' | 'disease' | 'price';
  title: string;
  summary: string;
  input: Record<string, unknown>;
  output: Record<string, unknown>;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  category: 'weather' | 'irrigation' | 'fertilizer' | 'harvest' | 'market';
  severity: 'info' | 'warning' | 'urgent';
  title: string;
  message: string;
  dueDate?: string;
  read: boolean;
  createdAt: string;
}

export interface CustomMandiRecord {
  id: string;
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
  addedBy: string;
}

interface LocalStoreSchema {
  users: Record<string, UserProfile>;
  farms: Record<string, FarmRecord>;
  history: Record<string, PredictionHistoryItem>;
  notifications: Record<string, NotificationItem>;
  customMandiRecords: Record<string, CustomMandiRecord>;
}

const DEFAULT_STORE: LocalStoreSchema = {
  users: {
    'demo-farmer-001': {
      uid: 'demo-farmer-001',
      email: 'farmer@agrismart.local',
      name: 'Rajesh Patel',
      role: 'farmer',
      phone: '+91-9876543210',
      state: 'Gujarat',
      district: 'Mehsana',
      village: 'Unjha',
      preferredLanguage: 'English',
      primaryCrops: ['Wheat', 'Cotton', 'Mustard'],
      totalLandHa: 4.5,
      status: 'active',
      createdAt: '2026-10-01T08:00:00.000Z',
      updatedAt: '2026-12-01T08:00:00.000Z',
    },
    'demo-admin-001': {
      uid: 'demo-admin-001',
      email: 'admin@agrismart.local',
      name: 'AgriSmart Admin',
      role: 'admin',
      state: 'Delhi',
      district: 'New Delhi',
      preferredLanguage: 'English',
      status: 'active',
      createdAt: '2026-09-15T08:00:00.000Z',
      updatedAt: '2026-12-01T08:00:00.000Z',
    },
  },
  farms: {
    'farm-demo-1': {
      id: 'farm-demo-1',
      userId: 'demo-farmer-001',
      name: 'Green Valley North Plot',
      location: 'Unjha, Mehsana',
      state: 'Gujarat',
      district: 'Mehsana',
      latitude: 23.8037,
      longitude: 72.3916,
      areaHa: 4.5,
      soilType: 'Alluvial',
      soilPh: 7.1,
      nitrogen: 88,
      phosphorus: 48,
      potassium: 44,
      irrigationSource: 'Drip',
      crops: [
        {
          id: 'crop-1',
          name: 'Wheat',
          variety: 'GW-496',
          season: 'Rabi',
          areaHa: 2.5,
          plantingDate: '2026-11-12',
          expectedHarvestDate: '2027-03-20',
          irrigationType: 'Drip',
          fertilizerPlan: 'Basal DAP + Top-dress Urea (Split 2 doses)',
          status: 'active',
        },
        {
          id: 'crop-2',
          name: 'Mustard',
          variety: 'GM-3',
          season: 'Rabi',
          areaHa: 2.0,
          plantingDate: '2026-10-28',
          expectedHarvestDate: '2027-02-25',
          irrigationType: 'Sprinkler',
          fertilizerPlan: 'NPK 60:40:20 + Sulphur 20kg/ha',
          status: 'active',
        },
      ],
      expenses: [
        {
          id: 'exp-1',
          category: 'Seeds',
          amountInr: 14500,
          date: '2026-10-25',
          notes: 'Certified Wheat GW-496 & Mustard GM-3 seeds',
        },
        {
          id: 'exp-2',
          category: 'Fertilizer',
          amountInr: 11200,
          date: '2026-11-14',
          notes: 'Basal DAP + Potash application',
        },
      ],
      createdAt: '2026-10-20T09:00:00.000Z',
      updatedAt: '2026-11-18T09:00:00.000Z',
    },
  },
  history: {},
  notifications: {
    'notif-demo-1': {
      id: 'notif-demo-1',
      userId: 'demo-farmer-001',
      category: 'irrigation',
      severity: 'warning',
      title: 'Crown Root Initiation Irrigation Due (Wheat)',
      message: 'Wheat GW-496 in Green Valley North Plot is approaching CRI stage (21-25 DAS). Schedule light irrigation.',
      dueDate: '2026-12-11',
      read: false,
      createdAt: '2026-12-08T07:30:00.000Z',
    },
    'notif-demo-2': {
      id: 'notif-demo-2',
      userId: 'demo-farmer-001',
      category: 'fertilizer',
      severity: 'info',
      title: 'First Top-Dressing Urea Window',
      message: 'Apply 50% split nitrogen top-dressing immediately after CRI irrigation for optimal tillering.',
      dueDate: '2026-12-12',
      read: false,
      createdAt: '2026-12-08T08:00:00.000Z',
    },
    'notif-demo-3': {
      id: 'notif-demo-3',
      userId: 'demo-farmer-001',
      category: 'market',
      severity: 'info',
      title: 'Mustard Mandi Modal Price Update',
      message: 'Unjha / Mehsana Mustard reference modal price is holding near ₹5,680/quintal.',
      read: false,
      createdAt: '2026-12-08T09:15:00.000Z',
    },
  },
  customMandiRecords: {},
};

let cache: LocalStoreSchema | null = null;

async function readLocalStore(): Promise<LocalStoreSchema> {
  if (cache) return cache;
  try {
    const raw = await fs.readFile(STORE_PATH, 'utf-8');
    cache = JSON.parse(raw) as LocalStoreSchema;
    return cache;
  } catch {
    await fs.mkdir(path.dirname(STORE_PATH), { recursive: true });
    cache = structuredClone(DEFAULT_STORE);
    await fs.writeFile(STORE_PATH, JSON.stringify(cache, null, 2), 'utf-8');
    return cache;
  }
}

async function writeLocalStore(next: LocalStoreSchema): Promise<void> {
  cache = next;
  await fs.mkdir(path.dirname(STORE_PATH), { recursive: true });
  await fs.writeFile(STORE_PATH, JSON.stringify(next, null, 2), 'utf-8');
}

export const dataStore = {
  async getUser(uid: string): Promise<UserProfile | null> {
    if (firestoreDb) {
      const snap = await firestoreDb.collection('users').doc(uid).get();
      return snap.exists ? (snap.data() as UserProfile) : null;
    }
    const store = await readLocalStore();
    return store.users[uid] || null;
  },

  async upsertUser(profile: UserProfile): Promise<UserProfile> {
    if (firestoreDb) {
      await firestoreDb.collection('users').doc(profile.uid).set(profile, { merge: true });
      return profile;
    }
    const store = await readLocalStore();
    store.users[profile.uid] = { ...(store.users[profile.uid] || {}), ...profile };
    await writeLocalStore(store);
    return store.users[profile.uid];
  },

  async listUsers(): Promise<UserProfile[]> {
    if (firestoreDb) {
      const snap = await firestoreDb.collection('users').get();
      return snap.docs.map((d) => d.data() as UserProfile);
    }
    const store = await readLocalStore();
    return Object.values(store.users);
  },

  async listFarms(userId: string): Promise<FarmRecord[]> {
    if (firestoreDb) {
      const snap = await firestoreDb.collection('farms').where('userId', '==', userId).get();
      return snap.docs.map((d) => d.data() as FarmRecord);
    }
    const store = await readLocalStore();
    return Object.values(store.farms).filter((f) => f.userId === userId);
  },

  async listAllFarms(): Promise<FarmRecord[]> {
    if (firestoreDb) {
      const snap = await firestoreDb.collection('farms').get();
      return snap.docs.map((d) => d.data() as FarmRecord);
    }
    const store = await readLocalStore();
    return Object.values(store.farms);
  },

  async getFarm(id: string): Promise<FarmRecord | null> {
    if (firestoreDb) {
      const snap = await firestoreDb.collection('farms').doc(id).get();
      return snap.exists ? (snap.data() as FarmRecord) : null;
    }
    const store = await readLocalStore();
    return store.farms[id] || null;
  },

  async saveFarm(farm: FarmRecord): Promise<FarmRecord> {
    if (firestoreDb) {
      await firestoreDb.collection('farms').doc(farm.id).set(farm, { merge: true });
      return farm;
    }
    const store = await readLocalStore();
    store.farms[farm.id] = farm;
    await writeLocalStore(store);
    return farm;
  },

  async deleteFarm(id: string): Promise<void> {
    if (firestoreDb) {
      await firestoreDb.collection('farms').doc(id).delete();
      return;
    }
    const store = await readLocalStore();
    delete store.farms[id];
    await writeLocalStore(store);
  },

  async addHistory(item: PredictionHistoryItem): Promise<PredictionHistoryItem> {
    if (firestoreDb) {
      await firestoreDb.collection('prediction_history').doc(item.id).set(item);
      return item;
    }
    const store = await readLocalStore();
    store.history[item.id] = item;
    await writeLocalStore(store);
    return item;
  },

  async listHistory(userId: string): Promise<PredictionHistoryItem[]> {
    if (firestoreDb) {
      const snap = await firestoreDb
        .collection('prediction_history')
        .where('userId', '==', userId)
        .get();
      return snap.docs
        .map((d) => d.data() as PredictionHistoryItem)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 50);
    }
    const store = await readLocalStore();
    return Object.values(store.history)
      .filter((h) => h.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 50);
  },

  async listAllHistory(): Promise<PredictionHistoryItem[]> {
    if (firestoreDb) {
      const snap = await firestoreDb
        .collection('prediction_history')
        .orderBy('createdAt', 'desc')
        .limit(200)
        .get();
      return snap.docs.map((d) => d.data() as PredictionHistoryItem);
    }
    const store = await readLocalStore();
    return Object.values(store.history).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async listNotifications(userId: string): Promise<NotificationItem[]> {
    if (firestoreDb) {
      const snap = await firestoreDb
        .collection('notifications')
        .where('userId', '==', userId)
        .get();
      return snap.docs
        .map((d) => d.data() as NotificationItem)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 50);
    }
    const store = await readLocalStore();
    return Object.values(store.notifications)
      .filter((n) => n.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async saveNotification(item: NotificationItem): Promise<NotificationItem> {
    if (firestoreDb) {
      await firestoreDb.collection('notifications').doc(item.id).set(item, { merge: true });
      return item;
    }
    const store = await readLocalStore();
    store.notifications[item.id] = item;
    await writeLocalStore(store);
    return item;
  },

  async getNotification(id: string): Promise<NotificationItem | null> {
    if (firestoreDb) {
      const snap = await firestoreDb.collection('notifications').doc(id).get();
      return snap.exists ? (snap.data() as NotificationItem) : null;
    }
    const store = await readLocalStore();
    return store.notifications[id] || null;
  },

  async deleteNotification(id: string): Promise<void> {
    if (firestoreDb) {
      await firestoreDb.collection('notifications').doc(id).delete();
      return;
    }
    const store = await readLocalStore();
    delete store.notifications[id];
    await writeLocalStore(store);
  },

  async listCustomMandiRecords(): Promise<CustomMandiRecord[]> {
    if (firestoreDb) {
      const snap = await firestoreDb.collection('market_records').get();
      return snap.docs.map((d) => d.data() as CustomMandiRecord);
    }
    const store = await readLocalStore();
    return Object.values(store.customMandiRecords);
  },

  async addCustomMandiRecord(record: CustomMandiRecord): Promise<CustomMandiRecord> {
    if (firestoreDb) {
      await firestoreDb.collection('market_records').doc(record.id).set(record);
      return record;
    }
    const store = await readLocalStore();
    store.customMandiRecords[record.id] = record;
    await writeLocalStore(store);
    return record;
  },
};
