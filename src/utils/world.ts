import type { SaveMeta, WorldState, SimState, Resources, EconomyState } from '../types/game';

export const SAVE_SCHEMA_VERSION = 2;

export function defaultResources(): Resources {
  return { food: 80, wood: 60, stone: 40, ore: 10 };
}

export function defaultEconomy(): EconomyState {
  return { incomePerTick: 2, expensePerTick: 1, taxRate: 10 };
}

export function defaultSim(): SimState {
  return { speed: 'normal', tick: 0, day: 1, season: 1, year: 1, lastTickAt: Date.now() };
}

export function migrateWorldState(raw: unknown): WorldState | null {
  if (!raw || typeof raw !== 'object') return null;
  const w = raw as Partial<WorldState> & { meta?: Partial<SaveMeta> };
  if (!w.meta || typeof w.meta.id !== 'string') return null;
  if (!w.player || typeof w.player.name !== 'string') return null;
  if (!w.country || typeof w.country.countryName !== 'string') return null;
  if (!w.city || typeof w.city.cityName !== 'string') return null;
  if (!w.settings || typeof w.settings.seed !== 'string') return null;

  const now = new Date().toISOString();
  const meta: SaveMeta = {
    id: String(w.meta.id),
    version: SAVE_SCHEMA_VERSION,
    createdAt: typeof w.meta.createdAt === 'string' ? w.meta.createdAt : now,
    updatedAt: typeof w.meta.updatedAt === 'string' ? w.meta.updatedAt : now,
    playerName: String(w.meta.playerName ?? w.player.name ?? 'Pemimpin'),
    countryName: String(w.meta.countryName ?? w.country.countryName ?? 'Negara'),
    cityName: String(w.meta.cityName ?? w.city.cityName ?? 'Kota'),
    era: (w.meta.era ?? w.era ?? 'stone-age') as SaveMeta['era'],
    population: Number(w.meta.population ?? w.population ?? 12),
    treasury: Number(w.meta.treasury ?? w.treasury ?? 120),
  };

  const sim = w.sim && typeof w.sim === 'object' ? w.sim as Partial<SimState> : {};
  const resources = w.resources && typeof w.resources === 'object' ? w.resources as Partial<Resources> : {};
  const economy = w.economy && typeof w.economy === 'object' ? w.economy as Partial<EconomyState> : {};

  const world: WorldState = {
    meta,
    player: {
      name: String(w.player.name),
      avatar: String(w.player.avatar ?? '🧭'),
      title: String(w.player.title ?? 'Pemimpin Permukiman'),
    },
    country: {
      countryName: String(w.country.countryName ?? 'Negara Baru'),
      capitalCity: String(w.country.capitalCity ?? 'Ibu Kota'),
      currency: String(w.country.currency ?? 'NAD'),
      flagColors: Array.isArray(w.country.flagColors) && w.country.flagColors.length === 3
        ? [String(w.country.flagColors[0]), String(w.country.flagColors[1]), String(w.country.flagColors[2])]
        : ['#c0392b', '#f4efe3', '#1f6b4a'],
      motto: String(w.country.motto ?? ''),
    },
    city: {
      cityName: String(w.city.cityName ?? 'Kota Baru'),
      startLocation: (w.city.startLocation ?? 'river') as WorldState['city']['startLocation'],
    },
    settings: {
      mapSize: (w.settings.mapSize ?? 'medium') as WorldState['settings']['mapSize'],
      terrain: (w.settings.terrain ?? 'balanced') as WorldState['settings']['terrain'],
      resources: (w.settings.resources ?? 'normal') as WorldState['settings']['resources'],
      difficulty: (w.settings.difficulty ?? 'balanced') as WorldState['settings']['difficulty'],
      seed: String(w.settings.seed ?? 'DEFAULT'),
    },
    era: (w.era ?? meta.era) as WorldState['era'],
    tick: Number(w.tick ?? sim.tick ?? 0),
    treasury: Number(w.treasury ?? meta.treasury ?? 120),
    population: Number(w.population ?? meta.population ?? 12),
    happiness: Number(w.happiness ?? 68),
    resources: {
      food: Number(resources.food ?? 80),
      wood: Number(resources.wood ?? 60),
      stone: Number(resources.stone ?? 40),
      ore: Number(resources.ore ?? 10),
    },
    economy: {
      incomePerTick: Number(economy.incomePerTick ?? 2),
      expensePerTick: Number(economy.expensePerTick ?? 1),
      taxRate: Number(economy.taxRate ?? 10),
    },
    sim: {
      speed: (sim.speed ?? 'normal') as SimState['speed'],
      tick: Number(sim.tick ?? w.tick ?? 0),
      day: Number(sim.day ?? 1),
      season: Number(sim.season ?? 1),
      year: Number(sim.year ?? 1),
      lastTickAt: Number(sim.lastTickAt ?? Date.now()),
    },
    buildings: Array.isArray(w.buildings) ? w.buildings.filter((b): b is WorldState['buildings'][number] => !!b && typeof b === 'object' && typeof (b as any).id === 'string' && typeof (b as any).type === 'string') : [],
  };

  return world;
}
