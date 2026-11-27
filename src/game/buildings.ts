import type { BuildingTypeId, Resources } from '../types/game';
import type { TerrainType } from './types';

export interface BuildingDef {
  id: BuildingTypeId;
  name: string;
  category: 'residential' | 'economy' | 'agriculture' | 'industry' | 'infrastructure';
  cost: { treasury: number; wood: number; stone: number };
  maintenance: number;
  populationCapacity?: number;
  jobs?: number;
  income?: number;
  food?: number;
  wood?: number;
  stone?: number;
  happiness?: number;
  description: string;
  allowedTerrain: TerrainType[];
}

export const BUILDINGS: Record<BuildingTypeId, BuildingDef> = {
  shelter: {
    id: 'shelter', name: 'Shelter', category: 'residential',
    cost: { treasury: 20, wood: 15, stone: 0 }, maintenance: 0,
    populationCapacity: 6, happiness: 1,
    description: 'Tempat tinggal sederhana untuk penduduk awal.',
    allowedTerrain: ['grass', 'fertile', 'sand', 'hill'],
  },
  house: {
    id: 'house', name: 'Rumah', category: 'residential',
    cost: { treasury: 45, wood: 20, stone: 15 }, maintenance: 1,
    populationCapacity: 10, happiness: 2,
    description: 'Rumah permanen yang lebih nyaman.',
    allowedTerrain: ['grass', 'fertile', 'sand', 'hill'],
  },
  farm: {
    id: 'farm', name: 'Ladang', category: 'agriculture',
    cost: { treasury: 30, wood: 10, stone: 0 }, maintenance: 1,
    jobs: 3, food: 4, income: 1,
    description: 'Menghasilkan pangan untuk penduduk.',
    allowedTerrain: ['grass', 'fertile'],
  },
  'lumber-camp': {
    id: 'lumber-camp', name: 'Lumber Camp', category: 'industry',
    cost: { treasury: 25, wood: 5, stone: 5 }, maintenance: 1,
    jobs: 2, wood: 3, income: 1,
    description: 'Menghasilkan kayu dari area kerja.',
    allowedTerrain: ['grass', 'forest', 'hill', 'fertile'],
  },
  quarry: {
    id: 'quarry', name: 'Quarry', category: 'industry',
    cost: { treasury: 35, wood: 10, stone: 0 }, maintenance: 1,
    jobs: 2, stone: 3, income: 1,
    description: 'Menghasilkan batu untuk konstruksi.',
    allowedTerrain: ['hill', 'mountain', 'grass'],
  },
  market: {
    id: 'market', name: 'Pasar', category: 'economy',
    cost: { treasury: 60, wood: 25, stone: 15 }, maintenance: 2,
    jobs: 4, income: 5, happiness: 2,
    description: 'Meningkatkan aktivitas ekonomi dan pendapatan.',
    allowedTerrain: ['grass', 'fertile', 'sand', 'hill'],
  },
  road: {
    id: 'road', name: 'Jalan Tanah', category: 'infrastructure',
    cost: { treasury: 5, wood: 1, stone: 2 }, maintenance: 0,
    happiness: 1,
    description: 'Menghubungkan area dan meningkatkan akses.',
    allowedTerrain: ['grass', 'fertile', 'sand', 'hill', 'forest'],
  },
};

export const BUILDING_LIST = Object.values(BUILDINGS);

export function canAfford(cost: BuildingDef['cost'], treasury: number, resources: Resources) {
  return treasury >= cost.treasury && resources.wood >= cost.wood && resources.stone >= cost.stone;
}

export function deductCost(cost: BuildingDef['cost'], treasury: number, resources: Resources) {
  return {
    treasury: treasury - cost.treasury,
    resources: {
      ...resources,
      wood: resources.wood - cost.wood,
      stone: resources.stone - cost.stone,
    },
  };
}

export function canPlaceBuilding(
  type: BuildingTypeId,
  terrain: TerrainType,
  occupied: boolean,
  treasury: number,
  resources: Resources,
): { ok: boolean; reason?: string } {
  const def = BUILDINGS[type];
  if (!def) return { ok: false, reason: 'Bangunan tidak dikenal.' };
  if (occupied) return { ok: false, reason: 'Tile sudah terisi.' };
  if (!def.allowedTerrain.includes(terrain)) return { ok: false, reason: 'Terrain tidak cocok.' };
  if (!canAfford(def.cost, treasury, resources)) return { ok: false, reason: 'Biaya tidak cukup.' };
  return { ok: true };
}
