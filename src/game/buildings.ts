import type { BuildingTypeId, EraId, Resources } from '../types/game';
import type { TerrainType } from './types';

export interface BuildingDef {
  id: BuildingTypeId;
  name: string;
  category: 'residential' | 'economy' | 'agriculture' | 'industry' | 'infrastructure' | 'services';
  era: EraId;
  cost: { treasury: number; wood: number; stone: number };
  upgradeCost: { treasury: number; wood: number; stone: number };
  maintenance: number;
  populationCapacity?: number;
  jobs?: number;
  income?: number;
  food?: number;
  wood?: number;
  stone?: number;
  happiness?: number;
  storage?: number;
  education?: number;
  healthcare?: number;
  safety?: number;
  description: string;
  allowedTerrain: TerrainType[];
}

const ERA_ORDER: EraId[] = ['stone-age', 'settlement', 'kingdom-trade', 'modern-nation', 'developed-nation'];
export function eraReached(current: EraId, required: EraId) {
  return ERA_ORDER.indexOf(current) >= ERA_ORDER.indexOf(required);
}

export const BUILDINGS: Record<BuildingTypeId, BuildingDef> = {
  shelter: {
    id: 'shelter', name: 'Shelter', category: 'residential', era: 'stone-age',
    cost: { treasury: 20, wood: 15, stone: 0 }, upgradeCost: { treasury: 25, wood: 10, stone: 5 }, maintenance: 0,
    populationCapacity: 6, happiness: 1, description: 'Tempat tinggal sederhana untuk penduduk awal.',
    allowedTerrain: ['grass', 'fertile', 'sand', 'hill'],
  },
  house: {
    id: 'house', name: 'Rumah', category: 'residential', era: 'settlement',
    cost: { treasury: 45, wood: 20, stone: 15 }, upgradeCost: { treasury: 35, wood: 15, stone: 10 }, maintenance: 1,
    populationCapacity: 10, happiness: 2, description: 'Rumah permanen yang lebih nyaman.',
    allowedTerrain: ['grass', 'fertile', 'sand', 'hill'],
  },
  farm: {
    id: 'farm', name: 'Ladang', category: 'agriculture', era: 'stone-age',
    cost: { treasury: 30, wood: 10, stone: 0 }, upgradeCost: { treasury: 25, wood: 8, stone: 4 }, maintenance: 1,
    jobs: 3, food: 4, income: 1, description: 'Menghasilkan pangan untuk penduduk.',
    allowedTerrain: ['grass', 'fertile'],
  },
  'lumber-camp': {
    id: 'lumber-camp', name: 'Lumber Camp', category: 'industry', era: 'stone-age',
    cost: { treasury: 25, wood: 5, stone: 5 }, upgradeCost: { treasury: 20, wood: 5, stone: 5 }, maintenance: 1,
    jobs: 2, wood: 3, income: 1, description: 'Menghasilkan kayu dari area kerja.',
    allowedTerrain: ['grass', 'forest', 'hill', 'fertile'],
  },
  quarry: {
    id: 'quarry', name: 'Quarry', category: 'industry', era: 'stone-age',
    cost: { treasury: 35, wood: 10, stone: 0 }, upgradeCost: { treasury: 25, wood: 8, stone: 0 }, maintenance: 1,
    jobs: 2, stone: 3, income: 1, description: 'Menghasilkan batu untuk konstruksi.',
    allowedTerrain: ['hill', 'mountain', 'grass'],
  },
  market: {
    id: 'market', name: 'Pasar', category: 'economy', era: 'settlement',
    cost: { treasury: 60, wood: 25, stone: 15 }, upgradeCost: { treasury: 40, wood: 15, stone: 10 }, maintenance: 2,
    jobs: 4, income: 5, happiness: 2, description: 'Meningkatkan aktivitas ekonomi dan pendapatan.',
    allowedTerrain: ['grass', 'fertile', 'sand', 'hill'],
  },
  road: {
    id: 'road', name: 'Jalan Tanah', category: 'infrastructure', era: 'stone-age',
    cost: { treasury: 5, wood: 1, stone: 2 }, upgradeCost: { treasury: 8, wood: 2, stone: 4 }, maintenance: 0,
    happiness: 1, description: 'Menghubungkan area dan meningkatkan akses.',
    allowedTerrain: ['grass', 'fertile', 'sand', 'hill', 'forest'],
  },
  storage: {
    id: 'storage', name: 'Storage', category: 'infrastructure', era: 'stone-age',
    cost: { treasury: 30, wood: 20, stone: 10 }, upgradeCost: { treasury: 20, wood: 12, stone: 8 }, maintenance: 1,
    storage: 40, happiness: 1, description: 'Menyimpan cadangan sumber daya dan mengurangi pemborosan.',
    allowedTerrain: ['grass', 'fertile', 'sand', 'hill'],
  },
  well: {
    id: 'well', name: 'Well', category: 'services', era: 'stone-age',
    cost: { treasury: 20, wood: 5, stone: 15 }, upgradeCost: { treasury: 15, wood: 5, stone: 10 }, maintenance: 1,
    happiness: 2, healthcare: 2, description: 'Menyediakan air bersih untuk permukiman.',
    allowedTerrain: ['grass', 'fertile', 'sand', 'hill'],
  },
  'hunting-camp': {
    id: 'hunting-camp', name: 'Hunting Camp', category: 'agriculture', era: 'stone-age',
    cost: { treasury: 25, wood: 12, stone: 5 }, upgradeCost: { treasury: 20, wood: 8, stone: 5 }, maintenance: 1,
    jobs: 2, food: 3, income: 1, description: 'Menghasilkan pangan dari perburuan terkelola.',
    allowedTerrain: ['grass', 'forest', 'hill'],
  },
  'fishing-hut': {
    id: 'fishing-hut', name: 'Fishing Hut', category: 'agriculture', era: 'stone-age',
    cost: { treasury: 30, wood: 15, stone: 0 }, upgradeCost: { treasury: 20, wood: 10, stone: 5 }, maintenance: 1,
    jobs: 2, food: 3, income: 1, description: 'Menghasilkan pangan dari perairan dekat.',
    allowedTerrain: ['sand', 'grass'],
  },
  'rice-field': {
    id: 'rice-field', name: 'Rice Field', category: 'agriculture', era: 'settlement',
    cost: { treasury: 40, wood: 12, stone: 5 }, upgradeCost: { treasury: 30, wood: 10, stone: 8 }, maintenance: 1,
    jobs: 4, food: 6, income: 1, description: 'Sawah produktif untuk pangan yang stabil.',
    allowedTerrain: ['fertile', 'grass'],
  },
  'livestock-farm': {
    id: 'livestock-farm', name: 'Livestock Farm', category: 'agriculture', era: 'settlement',
    cost: { treasury: 45, wood: 20, stone: 10 }, upgradeCost: { treasury: 30, wood: 12, stone: 8 }, maintenance: 2,
    jobs: 3, food: 5, income: 2, description: 'Peternakan untuk pangan dan ekonomi.',
    allowedTerrain: ['grass', 'fertile', 'hill'],
  },
  'basic-market': {
    id: 'basic-market', name: 'Basic Market', category: 'economy', era: 'stone-age',
    cost: { treasury: 35, wood: 15, stone: 5 }, upgradeCost: { treasury: 25, wood: 10, stone: 8 }, maintenance: 1,
    jobs: 2, income: 3, happiness: 1, description: 'Pasar sederhana untuk barter dan perdagangan awal.',
    allowedTerrain: ['grass', 'fertile', 'sand', 'hill'],
  },
  workshop: {
    id: 'workshop', name: 'Workshop', category: 'industry', era: 'settlement',
    cost: { treasury: 50, wood: 20, stone: 20 }, upgradeCost: { treasury: 35, wood: 15, stone: 15 }, maintenance: 2,
    jobs: 3, income: 3, wood: 1, stone: 1, happiness: 1, description: 'Bengkel produksi untuk alat dan barang.',
    allowedTerrain: ['grass', 'fertile', 'hill', 'sand'],
  },
  school: {
    id: 'school', name: 'Sekolah', category: 'services', era: 'settlement',
    cost: { treasury: 70, wood: 25, stone: 20 }, upgradeCost: { treasury: 45, wood: 20, stone: 15 }, maintenance: 3,
    jobs: 3, education: 6, happiness: 2, description: 'Meningkatkan pendidikan dan kualitas tenaga kerja.',
    allowedTerrain: ['grass', 'fertile', 'sand', 'hill'],
  },
  clinic: {
    id: 'clinic', name: 'Klinik', category: 'services', era: 'settlement',
    cost: { treasury: 65, wood: 20, stone: 20 }, upgradeCost: { treasury: 40, wood: 15, stone: 15 }, maintenance: 3,
    jobs: 3, healthcare: 6, happiness: 2, description: 'Meningkatkan kesehatan penduduk dan produktivitas.',
    allowedTerrain: ['grass', 'fertile', 'sand', 'hill'],
  },
};

export const BUILDING_LIST = Object.values(BUILDINGS);

export function getBuildingDef(type: BuildingTypeId) { return BUILDINGS[type]; }

export function getUpgradeCost(type: BuildingTypeId, level: number) {
  const base = BUILDINGS[type].upgradeCost;
  const mult = level; // level 1->2 uses 1x, 2->3 uses 2x
  return { treasury: base.treasury * mult, wood: base.wood * mult, stone: base.stone * mult };
}

export function getEffectiveStats(def: BuildingDef, level: number, condition: number) {
  const levelMult = 1 + (level - 1) * 0.35;
  const condMult = condition >= 60 ? 1 : condition >= 30 ? 0.7 : 0.4;
  const m = levelMult * condMult;
  const scale = (v?: number) => (v ? Number((v * m).toFixed(2)) : 0);
  return {
    income: scale(def.income),
    food: scale(def.food),
    wood: scale(def.wood),
    stone: scale(def.stone),
    happiness: scale(def.happiness),
    populationCapacity: Math.floor((def.populationCapacity ?? 0) * levelMult * (condition >= 30 ? 1 : 0.6)),
    jobs: Math.floor((def.jobs ?? 0) * levelMult * (condition >= 30 ? 1 : 0.5)),
    storage: Math.floor((def.storage ?? 0) * levelMult),
    education: scale(def.education),
    healthcare: scale(def.healthcare),
    safety: scale(def.safety),
    maintenance: Number((def.maintenance * (1 + (level - 1) * 0.25)).toFixed(2)),
  };
}

export function canAfford(cost: { treasury: number; wood: number; stone: number }, treasury: number, resources: Resources) {
  return treasury >= cost.treasury && resources.wood >= cost.wood && resources.stone >= cost.stone;
}

export function deductCost(cost: { treasury: number; wood: number; stone: number }, treasury: number, resources: Resources) {
  return {
    treasury: treasury - cost.treasury,
    resources: { ...resources, wood: resources.wood - cost.wood, stone: resources.stone - cost.stone },
  };
}

export function canPlaceBuilding(
  type: BuildingTypeId,
  terrain: TerrainType,
  occupied: boolean,
  treasury: number,
  resources: Resources,
  currentEra: EraId,
): { ok: boolean; reason?: string } {
  const def = BUILDINGS[type];
  if (!def) return { ok: false, reason: 'Bangunan tidak dikenal.' };
  if (!eraReached(currentEra, def.era)) return { ok: false, reason: 'Bangunan belum terbuka pada era sekarang.' };
  if (occupied) return { ok: false, reason: 'Tile sudah ditempati.' };
  if (!def.allowedTerrain.includes(terrain)) return { ok: false, reason: 'Terrain tidak cocok.' };
  if (treasury < def.cost.treasury) return { ok: false, reason: 'Dana tidak cukup.' };
  if (resources.wood < def.cost.wood || resources.stone < def.cost.stone) return { ok: false, reason: 'Material tidak cukup.' };
  return { ok: true };
}
