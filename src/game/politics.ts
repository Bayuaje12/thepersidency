import type { WorldState, Protest, ActivePolicy } from '../types/game';

function clamp(v: number, min = 0, max = 100) { return Math.max(min, Math.min(max, v)); }

export function createProtest(world: WorldState): Protest {
  const causes = [
    { cause: 'Kenaikan harga pangan', demand: 'Subsidi pangan dan stabilisasi harga' },
    { cause: 'Pengangguran tinggi', demand: 'Lapangan kerja dan program kerja publik' },
    { cause: 'Pajak tinggi', demand: 'Peninjauan kebijakan pajak' },
    { cause: 'Layanan kesehatan buruk', demand: 'Peningkatan anggaran kesehatan' },
  ];
  const pick = causes[world.tick % causes.length];
  return {
    id: `pr_${world.tick}_${Math.random().toString(36).slice(2, 7)}`,
    cause: pick.cause, location: world.city.cityName, protesters: 100 + Math.floor(world.population * 2),
    escalation: world.publicOpinion.protestRisk >= 80 ? 3 : world.publicOpinion.protestRisk >= 60 ? 2 : 1,
    demand: pick.demand, duration: 12, status: 'active',
  };
}

export function respondToProtest(world: WorldState, protestId: string, response: 'negotiate' | 'speech' | 'accept' | 'reject' | 'reform' | 'aid' | 'mediator'): WorldState {
  const next = structuredClone(world);
  const p = next.government.activeProtests.find((x) => x.id === protestId && x.status === 'active');
  if (!p) return next;
  p.response = response;
  const apply = (trust = 0, approval = 0, happiness = 0, treasury = 0, risk = 0) => {
    next.publicOpinion.trust = clamp(next.publicOpinion.trust + trust);
    next.government.publicTrust = next.publicOpinion.trust;
    next.government.leaderApproval = clamp(next.government.leaderApproval + approval);
    next.happiness = clamp(next.happiness + happiness);
    next.treasury = Math.max(0, next.treasury + treasury);
    next.publicOpinion.protestRisk = clamp(next.publicOpinion.protestRisk + risk);
  };
  switch (response) {
    case 'negotiate': apply(4, 3, 2, -2, -15); p.status = 'resolved'; break;
    case 'speech': apply(2, 4, 1, 0, -8); p.status = 'resolved'; break;
    case 'accept': apply(6, 5, 4, -10, -20); p.status = 'resolved'; break;
    case 'reject': apply(-8, -6, -5, 0, 15); p.escalation = Math.min(5, p.escalation + 1); p.duration += 6; break;
    case 'reform': apply(5, 4, 3, -6, -18); p.status = 'resolved'; next.government.policies.publicWorks = true; break;
    case 'aid': apply(3, 3, 5, -8, -12); p.status = 'resolved'; next.resources.food += 15; break;
    case 'mediator': apply(3, 2, 2, -3, -10); p.status = 'resolved'; break;
  }
  next.events = [{ id: `ev_${Date.now()}`, tick: next.tick, day: next.sim.day, year: next.sim.year, type: 'politics' as const, title: 'Respons demonstrasi', detail: `Pemerintah merespons protes "${p.cause}" dengan ${response}.` }, ...(next.events || [])].slice(0, 50);
  return next;
}

export function enactPolicy(world: WorldState, policy: ActivePolicy): WorldState {
  const next = structuredClone(world);
  if (next.government.activePolicies.some((p) => p.id === policy.id && p.ticksLeft > 0)) return next;
  next.government.activePolicies = [policy, ...(next.government.activePolicies || [])].slice(0, 20);
  next.events = [{ id: `ev_${Date.now()}`, tick: next.tick, day: next.sim.day, year: next.sim.year, type: 'politics' as const, title: 'Kebijakan diterapkan', detail: `${policy.name} aktif selama ${policy.duration} tick.` }, ...(next.events || [])].slice(0, 50);
  return next;
}

export function tickPolitics(world: WorldState): WorldState {
  const next = world;
  // Active policies: apply per tick, no stacking because stored once
  for (const p of next.government.activePolicies) {
    if (p.ticksLeft <= 0) continue;
    p.ticksLeft -= 1;
    next.treasury = Math.max(0, next.treasury - p.costPerTick);
    next.economy.expensePerTick += p.costPerTick;
    if (p.effects.happiness) next.happiness = clamp(next.happiness + p.effects.happiness);
    if (p.effects.trust) next.publicOpinion.trust = clamp(next.publicOpinion.trust + p.effects.trust);
    if (p.effects.approval) next.government.leaderApproval = clamp(next.government.leaderApproval + p.effects.approval);
    if (p.effects.income) next.economy.incomePerTick += p.effects.income;
    if (p.effects.education) next.services.education = clamp(next.services.education + p.effects.education);
    if (p.effects.healthcare) next.services.healthcare = clamp(next.services.healthcare + p.effects.healthcare);
    if (p.effects.safety) next.services.safety = clamp(next.services.safety + p.effects.safety);
    if (p.effects.protestRisk) next.publicOpinion.protestRisk = clamp(next.publicOpinion.protestRisk + p.effects.protestRisk);
  }
  next.government.activePolicies = next.government.activePolicies.filter((p) => p.ticksLeft > 0);

  // Protests
  for (const p of next.government.activeProtests) {
    if (p.status !== 'active') continue;
    p.duration -= 1;
    if (p.duration <= 0) { p.status = 'escalated'; next.happiness = clamp(next.happiness - 4); next.publicOpinion.trust = clamp(next.publicOpinion.trust - 3); }
  }
  return next;
}

export function runElection(world: WorldState): WorldState {
  const next = structuredClone(world);
  const gov = next.government;
  const scoreBase = gov.leaderApproval * 0.5 + next.publicOpinion.trust * 0.3 + next.happiness * 0.2 - next.publicOpinion.protestRisk * 0.2;
  const candidates = gov.election.candidates.map((c) => ({ ...c, final: c.popularity + c.campaign * 2 + (c.name.includes('Petahana') ? scoreBase * 0.2 : (100 - scoreBase) * 0.15) }));
  candidates.sort((a, b) => b.final - a.final);
  const winner = candidates[0];
  const loser = candidates[1];
  const summary = candidates.map((c) => `${c.name}:${Math.round(c.final)}`).join(', ');
  gov.election.history = [{ year: next.sim.year, winner: winner.name, votes: summary }, ...(gov.election.history || [])].slice(0, 20);
  gov.election.lastResult = `Pemenang: ${winner.name} (${summary})`;
  gov.election.termYear = 1;
  gov.election.nextElectionYear = next.sim.year + gov.election.termLimitYears;
  if (!winner.name.includes('Petahana')) {
    next.player.title = 'Presiden Terpilih';
    gov.leaderApproval = clamp(Math.round(winner.popularity));
    next.events = [{ id: `ev_${Date.now()}`, tick: next.tick, day: next.sim.day, year: next.sim.year, type: 'politics' as const, title: 'Pemimpin baru terpilih', detail: `${winner.name} memenangkan pemilu. ${loser?.name ?? ''} kalah.` }, ...(next.events || [])].slice(0, 50);
  } else {
    gov.leaderApproval = clamp(gov.leaderApproval + 3);
    next.events = [{ id: `ev_${Date.now()}`, tick: next.tick, day: next.sim.day, year: next.sim.year, type: 'politics' as const, title: 'Petahana menang', detail: `${winner.name} memenangkan pemilu.` }, ...(next.events || [])].slice(0, 50);
  }
  return next;
}
