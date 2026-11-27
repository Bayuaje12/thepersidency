import type { SaveMeta, WorldState, SimState, Resources, EconomyState, GovernmentState, PublicServicesState, GameEvent, BudgetHistoryEntry, PublicOpinionState } from '../types/game';

export const SAVE_SCHEMA_VERSION = 5;

export function defaultResources(): Resources { return { food: 80, wood: 60, stone: 40, ore: 10 }; }
export function defaultEconomy(): EconomyState { return { incomePerTick: 2, expensePerTick: 1, taxRate: 10, unemploymentRate: 30, avgWage: 5, purchasingPower: 60 }; }
export function defaultSim(): SimState { return { speed: 'normal', tick: 0, day: 1, season: 1, year: 1, lastTickAt: Date.now() }; }
export function defaultPublicOpinion(): PublicOpinionState { return { satisfaction: 60, trust: 55, protestRisk: 10, lastProtestTick: -999 }; }
export function defaultGovernment(): GovernmentState {
  return {
    taxRate: 10,
    budget: { education: 10, healthcare: 10, security: 10, infrastructure: 10 },
    policies: { foodSubsidy: false, publicWorks: false, freeHealthcare: false },
    ministries: [
      { id: 'm-edu', name: 'Pendidikan', minister: 'Menteri Pendidikan', budget: 10, performance: 50 },
      { id: 'm-health', name: 'Kesehatan', minister: 'Menteri Kesehatan', budget: 10, performance: 50 },
      { id: 'm-econ', name: 'Ekonomi', minister: 'Menteri Ekonomi', budget: 10, performance: 50 },
      { id: 'm-sec', name: 'Keamanan', minister: 'Menteri Keamanan', budget: 10, performance: 50 },
    ],
    cabinetApproval: 55, leaderApproval: 55, publicTrust: 55,
    election: { nextElectionYear: 5, termYear: 1, termLimitYears: 5, lastResult: 'Belum ada pemilu', candidates: [{ id: 'c1', name: 'Pemimpin Petahana', partyId: 'p1', popularity: 55, campaign: 0 }, { id: 'c2', name: 'Penantang Rakyat', partyId: 'p2', popularity: 45, campaign: 0 }], history: [] },
    parliament: { seats: 100, bills: [{ id: 'b1', name: 'Anggaran Infrastruktur', status: 'pending', support: 52 }] },
    activeProtests: [],
    activePolicies: [],
  };
}
export function defaultServices(): PublicServicesState { return { employmentRate: 50, education: 10, healthcare: 10, safety: 50 }; }

export function migrateWorldState(raw: unknown): WorldState | null {
  if (!raw || typeof raw !== 'object') return null;
  const w = raw as Partial<WorldState> & { meta?: Partial<SaveMeta> };
  if (!w.meta || typeof w.meta.id !== 'string') return null;
  if (!w.player || typeof w.player.name !== 'string') return null;
  if (!w.country || typeof w.country.countryName !== 'string') return null;
  if (!w.city || typeof w.city.cityName !== 'string') return null;
  if (!w.settings || typeof w.settings.seed !== 'string') return null;

  const now = new Date().toISOString();
  const dg = defaultGovernment();
  const meta: SaveMeta = {
    id: String(w.meta.id), version: SAVE_SCHEMA_VERSION,
    createdAt: typeof w.meta.createdAt === 'string' ? w.meta.createdAt : now,
    updatedAt: typeof w.meta.updatedAt === 'string' ? w.meta.updatedAt : now,
    playerName: String(w.meta.playerName ?? w.player.name ?? 'Pemimpin'),
    countryName: String(w.meta.countryName ?? w.country.countryName ?? 'Negara'),
    cityName: String(w.meta.cityName ?? w.city.cityName ?? 'Kota'),
    era: (w.meta.era ?? w.era ?? 'stone-age') as any,
    population: Number(w.meta.population ?? w.population ?? 12),
    treasury: Number(w.meta.treasury ?? w.treasury ?? 120),
  };

  const sim = (w.sim ?? {}) as Partial<SimState>;
  const resources = (w.resources ?? {}) as Partial<Resources>;
  const economy = (w.economy ?? {}) as Partial<EconomyState>;
  const gov = (w.government ?? {}) as Partial<GovernmentState>;
  const services = (w.services ?? {}) as Partial<PublicServicesState>;
  const po = (w.publicOpinion ?? {}) as Partial<PublicOpinionState>;
  const events: GameEvent[] = Array.isArray(w.events) ? w.events.filter((e): e is GameEvent => !!e && typeof e === 'object' && typeof (e as any).id === 'string').slice(-50) : [];
  const budgetHistory: BudgetHistoryEntry[] = Array.isArray(w.budgetHistory) ? w.budgetHistory.map((b: any) => ({ year: Number(b.year ?? 0), income: Number(b.income ?? 0), expense: Number(b.expense ?? 0), balance: Number(b.balance ?? 0), taxIncome: Number(b.taxIncome ?? 0), subsidyCost: Number(b.subsidyCost ?? 0), infraCost: Number(b.infraCost ?? 0), securityCost: Number(b.securityCost ?? 0) })).slice(-20) : [];

  return {
    meta,
    player: { name: String(w.player.name), avatar: String(w.player.avatar ?? '🧭'), title: String(w.player.title ?? 'Pemimpin Permukiman') },
    country: { countryName: String(w.country.countryName ?? 'Negara Baru'), capitalCity: String(w.country.capitalCity ?? 'Ibu Kota'), currency: String(w.country.currency ?? 'NAD'), flagColors: Array.isArray(w.country.flagColors) && w.country.flagColors.length === 3 ? [String(w.country.flagColors[0]), String(w.country.flagColors[1]), String(w.country.flagColors[2])] : ['#c0392b', '#f4efe3', '#1f6b4a'], motto: String(w.country.motto ?? '') },
    city: { cityName: String(w.city.cityName ?? 'Kota Baru'), startLocation: (w.city.startLocation ?? 'river') as any },
    settings: { mapSize: (w.settings.mapSize ?? 'medium') as any, terrain: (w.settings.terrain ?? 'balanced') as any, resources: (w.settings.resources ?? 'normal') as any, difficulty: (w.settings.difficulty ?? 'balanced') as any, seed: String(w.settings.seed ?? 'DEFAULT') },
    era: (w.era ?? meta.era) as any,
    tick: Number(w.tick ?? sim.tick ?? 0), treasury: Number(w.treasury ?? meta.treasury ?? 120), population: Number(w.population ?? meta.population ?? 12), happiness: Number(w.happiness ?? 68),
    resources: { food: Number(resources.food ?? 80), wood: Number(resources.wood ?? 60), stone: Number(resources.stone ?? 40), ore: Number(resources.ore ?? 10) },
    economy: { incomePerTick: Number(economy.incomePerTick ?? 2), expensePerTick: Number(economy.expensePerTick ?? 1), taxRate: Number(economy.taxRate ?? (gov as any).taxRate ?? 10), unemploymentRate: Number(economy.unemploymentRate ?? 30), avgWage: Number(economy.avgWage ?? 5), purchasingPower: Number(economy.purchasingPower ?? 60) },
    sim: { speed: (sim.speed ?? 'normal') as any, tick: Number(sim.tick ?? w.tick ?? 0), day: Number(sim.day ?? 1), season: Number(sim.season ?? 1), year: Number(sim.year ?? 1), lastTickAt: Number(sim.lastTickAt ?? Date.now()) },
    buildings: Array.isArray(w.buildings) ? w.buildings.filter((b): b is any => !!b && typeof b === 'object' && typeof (b as any).id === 'string').map((b: any) => ({ id: String(b.id), type: b.type, x: Number(b.x), y: Number(b.y), level: Math.max(1, Number(b.level ?? 1)), builtAtTick: Number(b.builtAtTick ?? 0), condition: Math.max(0, Math.min(100, Number(b.condition ?? 100))) })) : [],
    events,
    government: {
      taxRate: Math.max(0, Math.min(40, Number(gov.taxRate ?? economy.taxRate ?? 10))),
      budget: { education: Number((gov.budget as any)?.education ?? 10), healthcare: Number((gov.budget as any)?.healthcare ?? 10), security: Number((gov.budget as any)?.security ?? 10), infrastructure: Number((gov.budget as any)?.infrastructure ?? 10) },
      policies: { foodSubsidy: Boolean((gov.policies as any)?.foodSubsidy ?? false), publicWorks: Boolean((gov.policies as any)?.publicWorks ?? false), freeHealthcare: Boolean((gov.policies as any)?.freeHealthcare ?? false) },
      ministries: Array.isArray(gov.ministries) && gov.ministries.length ? gov.ministries.map((m: any) => ({ id: String(m.id ?? 'm'), name: String(m.name ?? 'Kementerian'), minister: String(m.minister ?? 'Menteri'), budget: Number(m.budget ?? 10), performance: Number(m.performance ?? 50) })) : dg.ministries,
      cabinetApproval: Number(gov.cabinetApproval ?? 55), leaderApproval: Number(gov.leaderApproval ?? 55), publicTrust: Number(gov.publicTrust ?? 55),
      election: gov.election ? {
        nextElectionYear: Number((gov.election as any).nextElectionYear ?? (gov as any).nextElectionYear ?? 5),
        termYear: Number((gov.election as any).termYear ?? (gov as any).termYear ?? 1),
        termLimitYears: Number((gov.election as any).termLimitYears ?? (gov as any).termLimitYears ?? 5),
        lastResult: String((gov.election as any).lastResult ?? 'Belum ada pemilu'),
        candidates: Array.isArray((gov.election as any).candidates) && (gov.election as any).candidates.length ? (gov.election as any).candidates.map((c: any) => ({ id: String(c.id), name: String(c.name), partyId: String(c.partyId ?? 'p1'), popularity: Number(c.popularity ?? 50), campaign: Number(c.campaign ?? 0) })) : dg.election.candidates,
        history: Array.isArray((gov.election as any).history) ? (gov.election as any).history.slice(-20) : [],
      } : dg.election,
      parliament: gov.parliament ? { seats: Number((gov.parliament as any).seats ?? 100), bills: Array.isArray((gov.parliament as any).bills) ? (gov.parliament as any).bills : dg.parliament.bills } : dg.parliament,
      activeProtests: Array.isArray(gov.activeProtests) ? gov.activeProtests.map((p: any) => ({ id: String(p.id), cause: String(p.cause), location: String(p.location), protesters: Number(p.protesters ?? 100), escalation: Number(p.escalation ?? 1), demand: String(p.demand ?? ''), duration: Number(p.duration ?? 5), status: (p.status ?? 'active'), response: p.response ? String(p.response) : undefined })) : [],
      activePolicies: Array.isArray(gov.activePolicies) ? gov.activePolicies.map((p: any) => ({ id: String(p.id), name: String(p.name), costPerTick: Number(p.costPerTick ?? 0), duration: Number(p.duration ?? 10), ticksLeft: Number(p.ticksLeft ?? 10), effects: p.effects ?? {} })) : [],
    },
    services: { employmentRate: Math.max(0, Math.min(100, Number(services.employmentRate ?? 50))), education: Math.max(0, Math.min(100, Number(services.education ?? 10))), healthcare: Math.max(0, Math.min(100, Number(services.healthcare ?? 10))), safety: Math.max(0, Math.min(100, Number(services.safety ?? 50))) },
    budgetHistory,
    publicOpinion: { satisfaction: Number(po.satisfaction ?? w.happiness ?? 60), trust: Number(po.trust ?? 55), protestRisk: Number(po.protestRisk ?? 10), lastProtestTick: Number(po.lastProtestTick ?? -999) },
  };
}
