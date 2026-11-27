import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { deleteSave, exportWorldState, importWorldState, loadSaveMeta, loadWorldState, saveWorldState } from './saves';
import { defaultEconomy, defaultGovernment, defaultResources, defaultServices, defaultSim } from './world';
import type { WorldState } from '../types/game';

function makeWorld(id = 'w1'): WorldState {
  return {
    meta: { id, version: 2, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), playerName: 'Bayu', countryName: 'Nusantara', cityName: 'Pelangi', era: 'stone-age', population: 12, treasury: 120 },
    player: { name: 'Bayu', avatar: '🧭', title: 'Pemimpin Permukiman' },
    country: { countryName: 'Nusantara', capitalCity: 'Ibu Kota', currency: 'NAD', flagColors: ['#c0392b', '#fff', '#1f6b4a'], motto: '' },
    city: { cityName: 'Pelangi', startLocation: 'river' },
    settings: { mapSize: 'small', terrain: 'balanced', resources: 'normal', difficulty: 'balanced', seed: 'SEED1' },
    era: 'stone-age', tick: 0, treasury: 120, population: 12, happiness: 68,
    resources: defaultResources(), economy: defaultEconomy(), sim: defaultSim(), buildings: [], events: [], government: defaultGovernment(), services: defaultServices(),
  };
}

beforeEach(async () => {
  const dbs = await indexedDB.databases?.();
  if (dbs) for (const db of dbs) { if (db.name) indexedDB.deleteDatabase(db.name); }
});

describe('saves', () => {
  it('saves and loads world state', async () => {
    const w = makeWorld();
    await saveWorldState(w);
    const loaded = await loadWorldState('w1');
    expect(loaded?.meta.id).toBe('w1');
    expect(loaded?.player.name).toBe('Bayu');
    const metas = await loadSaveMeta();
    expect(metas.length).toBe(1);
  });

  it('exports and imports world JSON', async () => {
    const w = makeWorld('w2');
    await saveWorldState(w);
    const exported = await exportWorldState('w2');
    expect(exported?.meta.id).toBe('w2');
    await deleteSave('w2');
    const imported = await importWorldState(exported);
    expect(imported?.meta.id).toBe('w2');
    const loaded = await loadWorldState('w2');
    expect(loaded?.city.cityName).toBe('Pelangi');
  });

  it('rejects invalid import', async () => {
    const imported = await importWorldState({ bad: true });
    expect(imported).toBeNull();
  });

  it('migrates minimal legacy world on import', async () => {
    const legacy = {
      meta: { id: 'legacy1', version: 1, createdAt: '', updatedAt: '', playerName: 'A', countryName: 'B', cityName: 'C', era: 'stone-age', population: 5, treasury: 50 },
      player: { name: 'A', avatar: 'x', title: 't' },
      country: { countryName: 'B', capitalCity: 'Cap', currency: 'NAD', flagColors: ['#000', '#111', '#222'], motto: '' },
      city: { cityName: 'C', startLocation: 'river' },
      settings: { mapSize: 'small', terrain: 'balanced', resources: 'normal', difficulty: 'balanced', seed: 'S' },
      era: 'stone-age', tick: 3, treasury: 50, population: 5, happiness: 60,
    };
    const imported = await importWorldState(legacy);
    expect(imported?.meta.version).toBe(3);
    expect(imported?.resources.food).toBeGreaterThan(0);
    expect(imported?.government.taxRate).toBeGreaterThanOrEqual(0);
    expect(Array.isArray(imported?.events)).toBe(true);
  });
});
