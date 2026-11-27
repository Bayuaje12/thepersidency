import { describe, expect, it } from 'vitest';
import { simulateTick, getTickMs } from './simulation';
import { defaultEconomy, defaultGovernment, defaultPublicOpinion, defaultResources, defaultServices, defaultSim } from '../utils/world';
import type { WorldState } from '../types/game';

function makeWorld(): WorldState {
  return {
    meta: { id: 't', version: 4, createdAt: '', updatedAt: '', playerName: 'P', countryName: 'C', cityName: 'City', era: 'stone-age', population: 12, treasury: 120 },
    player: { name: 'P', avatar: '🧭', title: 'Pemimpin' },
    country: { countryName: 'C', capitalCity: 'Cap', currency: 'NAD', flagColors: ['#000', '#fff', '#0f0'], motto: '' },
    city: { cityName: 'City', startLocation: 'river' },
    settings: { mapSize: 'small', terrain: 'balanced', resources: 'normal', difficulty: 'balanced', seed: 'S' },
    era: 'stone-age', tick: 0, treasury: 120, population: 12, happiness: 68,
    resources: defaultResources(), economy: defaultEconomy(), sim: defaultSim(), buildings: [], events: [], government: defaultGovernment(), services: defaultServices(), budgetHistory: [], publicOpinion: defaultPublicOpinion(),
  };
}

describe('simulation', () => {
  it('advances tick and time', () => {
    const next = simulateTick(makeWorld());
    expect(next.tick).toBe(1);
    expect(next.sim.day).toBe(2);
  });

  it('returns tick ms by speed', () => {
    expect(getTickMs('paused', false)).toBe(0);
    expect(getTickMs('normal', false)).toBe(2000);
    expect(getTickMs('fast', false)).toBe(900);
  });

  it('consumes food and generates events on shortage/deficit', () => {
    const w = makeWorld();
    w.resources.food = 0; w.treasury = 0; w.government.taxRate = 0;
    const next = simulateTick(w);
    expect(next.events.length).toBeGreaterThan(0);
  });

  it('calculates employment and political effects', () => {
    const w = makeWorld();
    w.buildings = [{ id: 'b1', type: 'farm', x: 1, y: 1, level: 1, builtAtTick: 0, condition: 100 }];
    const next = simulateTick(w);
    expect(next.services.employmentRate).toBeGreaterThanOrEqual(0);
    expect(next.government.leaderApproval).toBeGreaterThanOrEqual(0);
    expect(next.publicOpinion.protestRisk).toBeGreaterThanOrEqual(0);
  });
});
