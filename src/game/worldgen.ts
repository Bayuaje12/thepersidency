import type { Tile, TerrainType, WorldMap } from './types';
import type { WorldSettings } from '../types/game';

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(a: number) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function valueNoise2D(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 0.0001) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise(x: number, y: number, seed: number): number {
  const x0 = Math.floor(x), y0 = Math.floor(y);
  const xf = x - x0, yf = y - y0;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const n00 = valueNoise2D(x0, y0, seed);
  const n10 = valueNoise2D(x0 + 1, y0, seed);
  const n01 = valueNoise2D(x0, y0 + 1, seed);
  const n11 = valueNoise2D(x0 + 1, y0 + 1, seed);
  const nx0 = n00 * (1 - u) + n10 * u;
  const nx1 = n01 * (1 - u) + n11 * u;
  return nx0 * (1 - v) + nx1 * v;
}

function fbm(x: number, y: number, seed: number, octaves = 4): number {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  let sum = 0;
  for (let i = 0; i < octaves; i++) {
    val += amp * smoothNoise(x * freq, y * freq, seed + i * 1013);
    sum += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return val / sum;
}

export function getMapDimensions(settings: WorldSettings): { width: number; height: number } {
  switch (settings.mapSize) {
    case 'small': return { width: 48, height: 48 };
    case 'large': return { width: 96, height: 96 };
    default: return { width: 72, height: 72 };
  }
}

function pickTerrain(e: number, m: number, settings: WorldSettings): TerrainType {
  const waterBias = settings.terrain === 'archipelago' ? 0.08 : settings.terrain === 'mountainous' ? -0.04 : 0;
  const mountainBias = settings.terrain === 'mountainous' ? 0.08 : 0;
  const we = e + waterBias;
  if (we < 0.28) return 'deep_water';
  if (we < 0.34) return 'water';
  if (we < 0.38) return 'sand';
  if (we > 0.78 + mountainBias) return 'mountain';
  if (we > 0.68 + mountainBias) return 'hill';
  if (m > 0.62 && we < 0.62) return 'forest';
  if (m > 0.52 && we >= 0.38 && we < 0.55) return 'fertile';
  return 'grass';
}

function pickResource(terrain: TerrainType, rand: () => number, settings: WorldSettings): Tile['resource'] {
  const bonus = settings.resources === 'abundant' ? 1.5 : settings.resources === 'scarce' ? 0.6 : 1;
  const r = rand();
  if (terrain === 'forest' && r < 0.18 * bonus) return 'wood';
  if ((terrain === 'hill' || terrain === 'mountain') && r < 0.12 * bonus) return 'stone';
  if (terrain === 'fertile' && r < 0.14 * bonus) return 'food';
  if (terrain === 'mountain' && r > 0.92 / bonus) return 'ore';
  return undefined;
}

export function generateWorldMap(settings: WorldSettings): WorldMap {
  const { width, height } = getMapDimensions(settings);
  const seedNum = hashSeed(settings.seed || 'default');
  const rand = mulberry32(seedNum);
  const tiles: Tile[] = [];
  const cx = width / 2;
  const cy = height / 2;
  const maxD = Math.sqrt(cx * cx + cy * cy);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const nx = x / width;
      const ny = y / height;
      const e = fbm(nx * 4, ny * 4, seedNum, 5);
      const m = fbm(nx * 4 + 100, ny * 4 + 100, seedNum + 99, 4);
      const dx = (x - cx) / maxD;
      const dy = (y - cy) / maxD;
      const edgeFalloff = Math.sqrt(dx * dx + dy * dy);
      const elevation = Math.max(0, Math.min(1, e - edgeFalloff * 0.35 * (settings.terrain === 'continental' ? -0.2 : 1)));
      const terrain = pickTerrain(elevation, m, settings);
      tiles.push({
        x, y, terrain, elevation, moisture: m,
        resource: pickResource(terrain, rand, settings),
      });
    }
  }
  return { width, height, seed: settings.seed, tiles };
}

export function getTile(map: WorldMap, x: number, y: number): Tile | undefined {
  if (x < 0 || y < 0 || x >= map.width || y >= map.height) return undefined;
  return map.tiles[y * map.width + x];
}
