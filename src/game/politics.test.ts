import { describe, expect, it } from 'vitest';
import { enactPolicy, respondToProtest, runElection } from './politics';
import { defaultEconomy, defaultGovernment, defaultPublicOpinion, defaultResources, defaultServices, defaultSim } from '../utils/world';
import type { WorldState } from '../types/game';

function makeWorld(): WorldState {
  return {
    meta: { id: 't', version: 5, createdAt: '', updatedAt: '', playerName: 'P', countryName: 'C', cityName: 'City', era: 'stone-age', population: 12, treasury: 120 },
    player: { name: 'P', avatar: '🧭', title: 'Pemimpin' },
    country: { countryName: 'C', capitalCity: 'Cap', currency: 'NAD', flagColors: ['#000', '#fff', '#0f0'], motto: '' },
    city: { cityName: 'City', startLocation: 'river' },
    settings: { mapSize: 'small', terrain: 'balanced', resources: 'normal', difficulty: 'balanced', seed: 'S' },
    era: 'stone-age', tick: 10, treasury: 120, population: 12, happiness: 50,
    resources: defaultResources(), economy: defaultEconomy(), sim: { ...defaultSim(), year: 5, day: 1, season: 1 }, buildings: [], events: [], government: defaultGovernment(), services: defaultServices(), budgetHistory: [], publicOpinion: defaultPublicOpinion(),
  };
}

describe('politics', () => {
  it('responds to protest and changes state', () => {
    const w = makeWorld();
    w.government.activeProtests = [{ id: 'p1', cause: 'Pangan', location: 'City', protesters: 100, escalation: 2, demand: 'Subsidi', duration: 10, status: 'active' }];
    const next = respondToProtest(w, 'p1', 'accept');
    expect(next.government.activeProtests[0].status).toBe('resolved');
    expect(next.treasury).toBeLessThan(120);
    expect(next.publicOpinion.trust).toBeGreaterThanOrEqual(55);
  });

  it('does not stack same active policy id', () => {
    const w = makeWorld();
    const policy = { id: 'pol-x', name: 'X', costPerTick: 1, duration: 10, ticksLeft: 10, effects: { happiness: 1 } };
    const a = enactPolicy(w, policy);
    const b = enactPolicy(a, policy);
    expect(b.government.activePolicies.filter((p) => p.id === 'pol-x').length).toBe(1);
  });

  it('runs election and records history', () => {
    const w = makeWorld();
    w.government.leaderApproval = 20;
    w.publicOpinion.trust = 20;
    w.happiness = 20;
    const next = runElection(w);
    expect(next.government.election.history.length).toBe(1);
    expect(next.government.election.lastResult).toContain('Pemenang');
  });
});
