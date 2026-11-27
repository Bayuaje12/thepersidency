import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { SaveMeta, WorldState } from '../types/game';
import { migrateWorldState, SAVE_SCHEMA_VERSION } from './world';

interface TPDB extends DBSchema {
  worlds: { key: string; value: WorldState };
  kv: { key: string; value: string };
}

const DB_NAME = 'the-presidency';
const DB_VERSION = 1;
const LEGACY_META_KEY = 'tp_save_meta_v1';
const LEGACY_LAST_KEY = 'tp_last_save_v1';
const LEGACY_PREFIX = 'tp_state_v1_';

let dbPromise: Promise<IDBPDatabase<TPDB>> | null = null;
let migrated = false;

async function getDb() {
  if (!dbPromise) {
    dbPromise = openDB<TPDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('worlds')) db.createObjectStore('worlds');
        if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
      },
    });
  }
  const db = await dbPromise;
  if (!migrated) {
    migrated = true;
    await migrateLegacyLocalStorage(db);
  }
  return db;
}

async function migrateLegacyLocalStorage(db: IDBPDatabase<TPDB>) {
  try {
    const raw = localStorage.getItem(LEGACY_META_KEY);
    if (!raw) return;
    const metas = JSON.parse(raw) as SaveMeta[];
    if (!Array.isArray(metas)) return;
    for (const meta of metas) {
      if (!meta?.id) continue;
      const existing = await db.get('worlds', meta.id);
      if (existing) continue;
      const stateRaw = localStorage.getItem(LEGACY_PREFIX + meta.id);
      if (!stateRaw) continue;
      try {
        const migratedWorld = migrateWorldState(JSON.parse(stateRaw));
        if (migratedWorld) await db.put('worlds', migratedWorld, migratedWorld.meta.id);
      } catch { /* skip corrupt legacy save */ }
    }
    const last = localStorage.getItem(LEGACY_LAST_KEY);
    if (last && !await db.get('kv', 'lastSaveId')) await db.put('kv', last, 'lastSaveId');
    localStorage.removeItem(LEGACY_META_KEY);
    localStorage.removeItem(LEGACY_LAST_KEY);
    for (const meta of metas) {
      if (meta?.id) localStorage.removeItem(LEGACY_PREFIX + meta.id);
    }
  } catch {
    // ignore migration errors; legacy data remains untouched if parsing failed before removal
  }
}

export async function loadSaveMeta(): Promise<SaveMeta[]> {
  const db = await getDb();
  const worlds = await db.getAll('worlds');
  const metas = worlds
    .map((w) => migrateWorldState(w)?.meta)
    .filter((m): m is SaveMeta => !!m)
    .sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt));
  return metas;
}

export async function getLastSaveId(): Promise<string | null> {
  const db = await getDb();
  return (await db.get('kv', 'lastSaveId')) ?? null;
}

export async function setLastSaveId(id: string): Promise<void> {
  const db = await getDb();
  await db.put('kv', id, 'lastSaveId');
}

export async function saveWorldState(state: WorldState): Promise<void> {
  const db = await getDb();
  const migratedWorld = migrateWorldState(state);
  if (!migratedWorld) throw new Error('Invalid world state');
  migratedWorld.meta.updatedAt = new Date().toISOString();
  migratedWorld.meta.version = SAVE_SCHEMA_VERSION;
  migratedWorld.meta.population = migratedWorld.population;
  migratedWorld.meta.treasury = migratedWorld.treasury;
  migratedWorld.meta.era = migratedWorld.era;
  migratedWorld.meta.playerName = migratedWorld.player.name;
  migratedWorld.meta.countryName = migratedWorld.country.countryName;
  migratedWorld.meta.cityName = migratedWorld.city.cityName;
  await db.put('worlds', migratedWorld, migratedWorld.meta.id);
  await db.put('kv', migratedWorld.meta.id, 'lastSaveId');
}

export async function loadWorldState(id: string): Promise<WorldState | null> {
  const db = await getDb();
  const raw = await db.get('worlds', id);
  if (!raw) return null;
  const migratedWorld = migrateWorldState(raw);
  if (!migratedWorld) return null;
  if (migratedWorld.meta.version !== (raw as WorldState).meta?.version) {
    await db.put('worlds', migratedWorld, migratedWorld.meta.id);
  }
  return migratedWorld;
}

export async function deleteSave(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('worlds', id);
  const last = await db.get('kv', 'lastSaveId');
  if (last === id) await db.delete('kv', 'lastSaveId');
}

export async function renameSave(id: string, cityName: string): Promise<void> {
  const db = await getDb();
  const state = await loadWorldState(id);
  if (!state) return;
  state.meta.cityName = cityName;
  state.meta.updatedAt = new Date().toISOString();
  state.city.cityName = cityName;
  await db.put('worlds', state, id);
}

export async function exportWorldState(id: string): Promise<WorldState | null> {
  return loadWorldState(id);
}

export async function importWorldState(raw: unknown): Promise<WorldState | null> {
  const migratedWorld = migrateWorldState(raw);
  if (!migratedWorld) return null;
  await saveWorldState(migratedWorld);
  return migratedWorld;
}
