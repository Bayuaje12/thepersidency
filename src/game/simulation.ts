import type { WorldState, SimSpeed, GameEvent } from '../types/game';
import { BUILDINGS, getEffectiveStats } from './buildings';
import { createProtest, runElection, tickPolitics } from './politics';

export const SPEED_MS: Record<SimSpeed, number> = { paused: 0, normal: 2000, fast: 900, faster: 350 };

export function getTickMs(speed: SimSpeed, lowPerformance: boolean): number {
  const base = SPEED_MS[speed];
  if (base === 0) return 0;
  return lowPerformance ? Math.round(base * 1.5) : base;
}

function pushEvent(world: WorldState, type: GameEvent['type'], title: string, detail: string) {
  const ev: GameEvent = { id: `ev_${world.tick}_${Math.random().toString(36).slice(2, 8)}`, tick: world.tick, day: world.sim.day, year: world.sim.year, type, title, detail };
  world.events = [ev, ...(world.events || [])].slice(0, 50);
}

export function simulateTick(world: WorldState): WorldState {
  let next: WorldState = structuredClone(world);
  next.tick += 1;
  next.sim.tick = next.tick;
  next.sim.day += 1;
  if (next.sim.day > 30) { next.sim.day = 1; next.sim.season += 1; }
  if (next.sim.season > 4) { next.sim.season = 1; next.sim.year += 1; }

  let income = 1, expense = 1, foodProd = 0, woodProd = 0, stoneProd = 0;
  let housing = 6, happinessDelta = 0, jobs = 0, storageCap = 120, edu = 0, health = 0, safety = 0;

  for (const b of next.buildings) {
    const def = BUILDINGS[b.type];
    if (!def) continue;
    const s = getEffectiveStats(def, b.level ?? 1, b.condition ?? 100);
    income += s.income; expense += s.maintenance; foodProd += s.food; woodProd += s.wood; stoneProd += s.stone;
    housing += s.populationCapacity; jobs += s.jobs; happinessDelta += s.happiness; storageCap += s.storage;
    edu += s.education; health += s.healthcare; safety += s.safety;
  }

  // Services from buildings + budget
  next.services.education = Math.max(0, Math.min(100, Math.round(10 + edu + next.government.budget.education / 2)));
  next.services.healthcare = Math.max(0, Math.min(100, Math.round(10 + health + next.government.budget.healthcare / 2)));
  next.services.safety = Math.max(0, Math.min(100, Math.round(40 + safety + next.government.budget.security / 2)));

  const eduMult = 1 + next.services.education / 300;
  const healthMult = 1 + next.services.healthcare / 400;
  foodProd *= eduMult;
  income *= eduMult;

  // Budget/policies
  const budgetCost = (next.government.budget.education + next.government.budget.healthcare + next.government.budget.security + next.government.budget.infrastructure) / 20;
  expense += budgetCost;
  if (next.government.policies.foodSubsidy) expense += 1.5;
  if (next.government.policies.publicWorks) { expense += 1; happinessDelta += 1; jobs += 2; }
  if (next.government.policies.freeHealthcare) { expense += 1.2; next.services.healthcare = Math.min(100, next.services.healthcare + 3); }

  // Employment
  const employed = Math.min(jobs, next.population);
  next.services.employmentRate = next.population > 0 ? Math.max(0, Math.min(100, Math.round((employed / next.population) * 100))) : 0;
  next.economy.unemploymentRate = Math.max(0, 100 - next.services.employmentRate);
  next.economy.avgWage = Number((4 + next.services.education / 20 + income / Math.max(10, next.population)).toFixed(2));
  next.economy.purchasingPower = Math.max(0, Math.min(100, Math.round(55 + next.economy.avgWage * 2 - next.government.taxRate - (next.resources.food < 10 ? 15 : 0))));

  // Resources
  const foodConsumption = Math.max(1, Math.ceil(next.population * 0.18));
  next.resources.food = Math.max(0, Math.min(storageCap, next.resources.food + foodProd - foodConsumption));
  next.resources.wood = Math.max(0, Math.min(storageCap, next.resources.wood + woodProd));
  next.resources.stone = Math.max(0, Math.min(storageCap, next.resources.stone + stoneProd));

  // Economy
  const taxIncome = (next.population * (next.government.taxRate / 100)) * 0.6 * (next.economy.purchasingPower / 70);
  income += taxIncome;
  next.economy.incomePerTick = Number(income.toFixed(2));
  next.economy.expensePerTick = Number(expense.toFixed(2));
  const net = income - expense;
  next.treasury = Math.max(0, Number((next.treasury + net).toFixed(2)));

  // Condition/maintenance
  const underfunded = next.treasury <= 0 && net < 0;
  for (const b of next.buildings) {
    if (underfunded) b.condition = Math.max(20, (b.condition ?? 100) - 1);
    else if ((b.condition ?? 100) < 100 && next.tick % 3 === 0) b.condition = Math.min(100, (b.condition ?? 100) + 1);
  }

  // Population
  const prevPop = next.population;
  const growthOk = next.resources.food > 8 && next.population < housing && next.happiness >= 45 && next.services.healthcare >= 20;
  if (growthOk && next.tick % 5 === 0) next.population += 1;
  if (next.resources.food <= 0 && next.tick % 4 === 0) { next.population = Math.max(5, next.population - 1); happinessDelta -= 3; }
  if (next.services.healthcare < 15 && next.tick % 8 === 0) { next.population = Math.max(5, next.population - 1); }

  // Happiness/public opinion/politics
  let happiness = 55 + happinessDelta + (next.services.healthcare / 25) + (next.services.safety / 30) + (next.services.education / 40);
  if (next.resources.food < 10) happiness -= 12;
  if (next.treasury < 20) happiness -= 6;
  if (next.population > housing) happiness -= 8;
  if (next.economy.unemploymentRate > 35) happiness -= (next.economy.unemploymentRate - 35) / 4;
  if (next.government.taxRate > 20) happiness -= (next.government.taxRate - 20) / 4;
  next.happiness = Math.max(0, Math.min(100, Math.round(happiness * (0.95 + healthMult * 0.05))));

  next.publicOpinion.satisfaction = Math.round((next.happiness * 0.7) + (next.economy.purchasingPower * 0.3));
  next.publicOpinion.trust = Math.max(0, Math.min(100, Math.round((next.publicOpinion.trust * 0.8) + (next.happiness * 0.2) - (net < 0 ? 2 : 0))));
  next.government.publicTrust = next.publicOpinion.trust;
  next.government.leaderApproval = Math.max(0, Math.min(100, Math.round((next.publicOpinion.satisfaction * 0.6) + (next.publicOpinion.trust * 0.4))));
  next.government.cabinetApproval = Math.max(0, Math.min(100, Math.round(next.government.leaderApproval * 0.9 + next.services.safety * 0.1)));

  let protestRisk = 5;
  if (next.resources.food < 10) protestRisk += 25;
  if (next.economy.unemploymentRate > 30) protestRisk += 20;
  if (next.government.taxRate > 25) protestRisk += 15;
  if (next.happiness < 40) protestRisk += 20;
  if (next.publicOpinion.trust < 35) protestRisk += 15;
  next.publicOpinion.protestRisk = Math.max(0, Math.min(100, Math.round(protestRisk)));

  if (next.publicOpinion.protestRisk >= 60 && next.tick - next.publicOpinion.lastProtestTick > 20) {
    next.publicOpinion.lastProtestTick = next.tick;
    const protest = createProtest(next);
    next.government.activeProtests = [protest, ...(next.government.activeProtests || [])].slice(0, 10);
    pushEvent(next, 'warning', 'Protes rakyat', `${protest.cause}. Tuntutan: ${protest.demand}`);
  }

  tickPolitics(next);

  if (next.sim.year >= next.government.election.nextElectionYear && next.sim.day === 1 && next.sim.season === 1) {
    next = runElection(next);
  }

  // Budget history yearly
  if (next.sim.day === 1 && next.sim.season === 1) {
    const subsidyCost = (next.government.policies.foodSubsidy ? 1.5 : 0) + (next.government.policies.freeHealthcare ? 1.2 : 0);
    next.budgetHistory = [...(next.budgetHistory || []), {
      year: next.sim.year - 1,
      income: Number(next.economy.incomePerTick.toFixed(2)),
      expense: Number(next.economy.expensePerTick.toFixed(2)),
      balance: Number((next.economy.incomePerTick - next.economy.expensePerTick).toFixed(2)),
      taxIncome: Number(taxIncome.toFixed(2)),
      subsidyCost: Number(subsidyCost.toFixed(2)),
      infraCost: Number(next.government.budget.infrastructure.toFixed(2)),
      securityCost: Number(next.government.budget.security.toFixed(2)),
    }].slice(-20);
  }

  // Events
  if (next.population > prevPop) pushEvent(next, 'population', 'Populasi meningkat', `Populasi ${next.city.cityName} menjadi ${next.population}.`);
  if (next.population < prevPop) pushEvent(next, 'warning', 'Populasi menurun', `Populasi turun menjadi ${next.population}. Periksa pangan/kesehatan.`);
  if (next.resources.food < 10) pushEvent(next, 'warning', 'Kekurangan pangan', 'Stok pangan rendah. Bangun sumber pangan atau aktifkan subsidi.');
  if (net < 0) pushEvent(next, 'economy', 'Defisit treasury', `Defisit ${Math.abs(net).toFixed(1)} per tick.`);
  if (next.happiness < 35) pushEvent(next, 'warning', 'Kebahagiaan menurun', 'Penduduk tidak puas. Periksa kebutuhan dasar dan kebijakan.');

  next.meta.population = next.population; next.meta.treasury = next.treasury; next.meta.era = next.era; next.meta.updatedAt = new Date().toISOString();
  next.sim.lastTickAt = Date.now();
  return next;
}
