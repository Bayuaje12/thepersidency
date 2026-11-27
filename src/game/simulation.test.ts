import { describe, expect, it } from 'vitest';
import { simulateTick, getTickMs } from './simulation';
import { defaultEconomy, defaultResources, defaultSim } from '../utils/world';
import type { WorldState } from '../types/game';

function makeWorld(): WorldState {
  return {
    meta: { id: 't', version: 2, createdAt: '', updatedAt: '', playerName: 'P', countryName: 'C', cityName: 'City', era: 'stone-age', population: 12, treasury: 120 },
    player: { name: 'P', avatar: '🧭', title: 'Pemimpin' },
    country: { countryName: 'C', capitalCity: 'Cap', currency: 'NAD', flagColors: ['#000', '#fff', '#0f0'], motto: '' },
    city: { cityName: 'City', startLocation: 'river' },
    settings: { mapSize: 'small', terrain: 'balanced', resources: 'normal', difficulty: 'balanced', seed: 'S' },
    era: 'stone-age', tick: 0, treasury: 120, population: 12, happiness: 68,
    resources: defaultResources(), economy: defaultEconomy(), sim: defaultSim(), buildings: [],
  };
}

describe('simulation', () => {
  it('advances tick and time', () => {
    const w = makeWorld();
    const next = simulateTick(w);
    expect(next.tick).toBe(1);
    expect(next.sim.tick).toBe(1);
    expect(next.sim.day).toBe(2);
  });

  it('returns tick ms by speed', () => {
    expect(getTickMs('paused', false)).toBe(0);
    expect(getTickMs('normal', false)).toBe(2000);
    expect(getTickMs('fast', false)).toBe(900);
    expect(getTickMs('faster', true)).toBeGreaterThan(350);
  });
});
