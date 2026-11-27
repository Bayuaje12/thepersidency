import type { WorldState, SimSpeed, GameEvent } from '../types/game';
import { BUILDINGS, getEffectiveStats } from './buildings';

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

function pushEvent(world: WorldState, type: GameEvent['type'], title: string, detail: string) {
  const ev: GameEvent = {
    id: `ev_${world.tick}_${Math.random().toString(36).slice(2, 8)}`,
    tick: world.tick, day: world.sim.day, year: world.sim.year,
    type, title, detail,
  };
  world.events = [ev, ...(world.events || [])].slice(0, 50);
}

export function simulateTick(world: WorldState): WorldState {
  const next: WorldState = structuredClone(world);
  next.tick += 1;
  next.sim.tick = next.tick;
  next.sim.day += 1;
  if (next.sim.day > 30) { next.sim.day = 1; next.sim.season += 1; }
  if (next.sim.season > 4) { next.sim.season = 1; next.sim.year += 1; }

  let income = 1;
  let expense = 1;
  let foodProd = 0;
  let woodProd = 0;
  let stoneProd = 0;
  let housing = 6;
  let happinessDelta = 0;
  let jobs = 0;
  let storageCap = 120;
  let edu = 0, health = 0, safety = 0;

  for (const b of next.buildings) {
    const def = BUILDINGS[b.type];
    if (!def) continue;
    const s = getEffectiveStats(def, b.level ?? 1, b.condition ?? 100);
    income += s.income;
    expense += s.maintenance;
    foodProd += s.food;
    woodProd += s.wood;
    stoneProd += s.stone;
    housing += s.populationCapacity;
    jobs += s.jobs;
    happinessDelta += s.happiness;
    storageCap += s.storage;
    edu += s.education;
    health += s.healthcare;
    safety += s.safety;
  }

  // Budget/policy effects
  const budgetCost = (next.government.budget.education + next.government.budget.healthcare + next.government.budget.security + next.government.budget.infrastructure) / 20;
  expense += budgetCost;
  if (next.government.policies.foodSubsidy) expense += 1.5;
  if (next.government.policies.publicWorks) { expense += 1; happinessDelta += 1; }

  // Resource production/consumption
  const foodConsumption = Math.max(1, Math.ceil(next.population * 0.18));
  next.resources.food = Math.max(0, Math.min(storageCap, next.resources.food + foodProd - foodConsumption));
  next.resources.wood = Math.max(0, Math.min(storageCap, next.resources.wood + woodProd));
  next.resources.stone = Math.max(0, Math.min(storageCap, next.resources.stone + stoneProd));

  // Economy
  const taxIncome = (next.population * (next.government.taxRate / 100)) * 0.6;
  income += taxIncome;
  next.economy.incomePerTick = Number(income.toFixed(2));
  next.economy.expensePerTick = Number(expense.toFixed(2));
  const net = income - expense;
  next.treasury = Math.max(0, Number((next.treasury + net).toFixed(2)));

  // Building condition
  const underfunded = next.treasury <= 0 && net < 0;
  for (const b of next.buildings) {
    if (underfunded) b.condition = Math.max(20, (b.condition ?? 100) - 1);
    else if ((b.condition ?? 100) < 100 && next.tick % 3 === 0) b.condition = Math.min(100, (b.condition ?? 100) + 1);
  }

  // Services
  next.services.employmentRate = next.population > 0 ? Math.max(0, Math.min(100, Math.round((Math.min(jobs, next.population) / next.population) * 100))) : 0;
  next.services.education = Math.max(0, Math.min(100, Math.round(10 + edu + next.government.budget.education / 2)));
  next.services.healthcare = Math.max(0, Math.min(100, Math.round(10 + health + next.government.budget.healthcare / 2)));
  next.services.safety = Math.max(0, Math.min(100, Math.round(40 + safety + next.government.budget.security / 2)));

  // Population
  const prevPop = next.population;
  if (next.resources.food > 8 && next.population < housing && next.happiness >= 45) {
    if (next.tick % 5 === 0) next.population += 1;
  } else if (next.resources.food <= 0 && next.tick % 4 === 0) {
    next.population = Math.max(5, next.population - 1);
    happinessDelta -= 3;
  }
  if (next.population > housing && next.tick % 6 === 0) {
    happinessDelta -= 2;
  }

  // Happiness
  let happiness = 58 + happinessDelta + (next.services.healthcare / 25) + (next.services.safety / 30);
  if (next.resources.food < 10) happiness -= 12;
  if (next.treasury < 20) happiness -= 6;
  if (next.population > housing) happiness -= 8;
  if (next.government.taxRate > 20) happiness -= (next.government.taxRate - 20) / 4;
  next.happiness = Math.max(0, Math.min(100, Math.round(happiness)));

  // Events
  if (next.population > prevPop) pushEvent(next, 'population', 'Populasi meningkat', `Populasi ${next.city.cityName} bertambah menjadi ${next.population}.`);
  if (next.population < prevPop) pushEvent(next, 'warning', 'Populasi menurun', `Kekurangan pangan atau tekanan hidup menurunkan populasi menjadi ${next.population}.`);
  if (next.resources.food < 10) pushEvent(next, 'warning', 'Kekurangan pangan', 'Stok pangan rendah. Bangun ladang/sawah atau kelola konsumsi.');
  if (net < 0) pushEvent(next, 'economy', 'Defisit treasury', `Pengeluaran melebihi pemasukan sebesar ${Math.abs(net).toFixed(1)} per tick.`);
  if (next.happiness < 35) pushEvent(next, 'warning', 'Kebahagiaan menurun', 'Penduduk tidak puas. Periksa pangan, housing, pajak, dan layanan.');

  // Sync meta
  next.meta.population = next.population;
  next.meta.treasury = next.treasury;
  next.meta.era = next.era;
  next.meta.updatedAt = new Date().toISOString();
  next.sim.lastTickAt = Date.now();
  return next;
}
