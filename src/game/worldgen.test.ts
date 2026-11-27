import { describe, expect, it } from 'vitest';
import { generateWorldMap, getMapDimensions } from './worldgen';
import type { WorldSettings } from '../types/game';

const settings: WorldSettings = {
  mapSize: 'small',
  terrain: 'balanced',
  resources: 'normal',
  difficulty: 'balanced',
  seed: 'TESTSEED',
};

describe('worldgen', () => {
  it('creates deterministic map for same seed', () => {
    const a = generateWorldMap(settings);
    const b = generateWorldMap(settings);
    expect(a.width).toBe(48);
    expect(a.height).toBe(48);
    expect(a.tiles.length).toBe(48 * 48);
    expect(a.tiles[0].terrain).toBe(b.tiles[0].terrain);
    expect(a.tiles[123].elevation).toBe(b.tiles[123].elevation);
  });

  it('returns expected dimensions by map size', () => {
    expect(getMapDimensions({ ...settings, mapSize: 'small' })).toEqual({ width: 48, height: 48 });
    expect(getMapDimensions({ ...settings, mapSize: 'medium' })).toEqual({ width: 72, height: 72 });
    expect(getMapDimensions({ ...settings, mapSize: 'large' })).toEqual({ width: 96, height: 96 });
  });
});
