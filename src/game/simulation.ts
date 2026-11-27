import type { WorldState, SimSpeed } from '../types/game';
import { BUILDINGS } from './buildings';

export const SPEED_MS: Record<SimSpeed, number> = {
  paused: 0,
  normal: 2000,
  fast: 900,
  faster: 350,
};

export function getTickMs(speed: SimSpeed, lowPerformance: boolean): number {
  const base = SPEED_MS[speed];
  if (base === 0) return 0;
  return lowPerformance ? Math.round(base * 1.5) : base;
}

export function simulateTick(world: WorldState): WorldState {
  const next: WorldState = structuredClone(world);
  next.tick += 1;
  next.sim.tick = next.tick;
  next.sim.day += 1;
  if (next.sim.day > 30) { next.sim.day = 1; next.sim.season += 1; }
  if (next.sim.season > 4) { next.sim.season = 1; next.sim.year += 1; }

  let income = 1; // base
  let expense = 1;
  let foodProd = 0;
  let woodProd = 0;
  let stoneProd = 0;
  let housing = 5; // base camp
  let happinessDelta = 0;

  for (const b of next.buildings) {
    const def = BUILDINGS[b.type];
    if (!def) continue;
    income += def.income ?? 0;
    expense += def.maintenance;
    foodProd += def.food ?? 0;
    woodProd += def.wood ?? 0;
    stoneProd += def.stone ?? 0;
    housing += def.populationCapacity ?? 0;
    happinessDelta += def.happiness ?? 0;
  }

  // Resource production
  next.resources.food = Math.max(0, next.resources.food + foodProd - Math.ceil(next.population * 0.2));
  next.resources.wood = Math.max(0, next.resources.wood + woodProd);
  next.resources.stone = Math.max(0, next.resources.stone + stoneProd);

  // Economy
  next.economy.incomePerTick = income;
  next.economy.expensePerTick = expense;
  next.treasury = Math.max(0, next.treasury + income - expense);

  // Population growth/pressure
  if (next.resources.food > 10 && next.population < housing && next.happiness >= 45) {
    if (next.tick % 5 === 0) next.population += 1;
  } else if (next.resources.food <= 0 && next.tick % 6 === 0) {
    next.population = Math.max(5, next.population - 1);
    happinessDelta -= 2;
  }

  // Happiness
  let happiness = 60 + happinessDelta;
  if (next.resources.food < 10) happiness -= 10;
  if (next.treasury < 20) happiness -= 5;
  if (next.population > housing) happiness -= 8;
  next.happiness = Math.max(0, Math.min(100, Math.round(happiness)));

  // Sync meta
  next.meta.population = next.population;
  next.meta.treasury = next.treasury;
  next.meta.era = next.era;
  next.meta.updatedAt = new Date().toISOString();
  next.sim.lastTickAt = Date.now();
  return next;
}
