export type Screen = 'main-menu' | 'new-game' | 'continue' | 'load' | 'saves' | 'settings' | 'about' | 'game';
export type EraId = 'stone-age' | 'settlement' | 'kingdom-trade' | 'modern-nation' | 'developed-nation';

export interface PlayerIdentity { name: string; avatar: string; title: string; }
export interface CountryIdentity { countryName: string; capitalCity: string; currency: string; flagColors: [string, string, string]; motto: string; }
export interface CityIdentity { cityName: string; startLocation: 'coast' | 'river' | 'highland' | 'plains' | 'island'; }
export interface WorldSettings { mapSize: 'small' | 'medium' | 'large'; terrain: 'balanced' | 'archipelago' | 'continental' | 'mountainous'; resources: 'scarce' | 'normal' | 'abundant'; difficulty: 'relaxed' | 'balanced' | 'challenging'; seed: string; }
export interface SaveMeta { id: string; version: number; createdAt: string; updatedAt: string; playerName: string; countryName: string; cityName: string; era: EraId; population: number; treasury: number; }

export type SimSpeed = 'paused' | 'normal' | 'fast' | 'faster';
export interface Resources { food: number; wood: number; stone: number; ore: number; }
export interface EconomyState { incomePerTick: number; expensePerTick: number; taxRate: number; unemploymentRate: number; avgWage: number; purchasingPower: number; }
export interface BuildingInstance { id: string; type: BuildingTypeId; x: number; y: number; level: number; builtAtTick: number; condition: number; }

export type BuildingTypeId =
  | 'shelter' | 'farm' | 'lumber-camp' | 'quarry' | 'market' | 'road' | 'house'
  | 'storage' | 'well' | 'hunting-camp' | 'fishing-hut' | 'rice-field' | 'livestock-farm' | 'basic-market' | 'workshop'
  | 'school' | 'clinic';

export interface SimState { speed: SimSpeed; tick: number; day: number; season: number; year: number; lastTickAt: number; }
export interface GameEvent { id: string; tick: number; day: number; year: number; type: 'info' | 'warning' | 'success' | 'economy' | 'population' | 'politics'; title: string; detail: string; }

export interface Ministry { id: string; name: string; minister: string; budget: number; performance: number; }
export interface PoliticalParty { id: string; name: string; support: number; ideology: string; seats: number; }
export interface Candidate { id: string; name: string; partyId: string; popularity: number; campaign: number; }
export interface ElectionState { nextElectionYear: number; termYear: number; termLimitYears: number; lastResult: string; candidates: Candidate[]; history: { year: number; winner: string; votes: string }[]; }
export interface ParliamentState { seats: number; bills: { id: string; name: string; status: 'pending' | 'passed' | 'rejected'; support: number }[]; }
export interface Protest { id: string; cause: string; location: string; protesters: number; escalation: number; demand: string; duration: number; status: 'active' | 'resolved' | 'escalated'; response?: string; }
export interface ActivePolicy { id: string; name: string; costPerTick: number; duration: number; ticksLeft: number; effects: { happiness?: number; trust?: number; approval?: number; income?: number; expense?: number; education?: number; healthcare?: number; safety?: number; protestRisk?: number; }; }

export interface GovernmentState {
  taxRate: number;
  budget: { education: number; healthcare: number; security: number; infrastructure: number; };
  policies: { foodSubsidy: boolean; publicWorks: boolean; freeHealthcare: boolean; };
  ministries: Ministry[];
  cabinetApproval: number;
  leaderApproval: number;
  publicTrust: number;
  election: ElectionState;
  parliament: ParliamentState;
  activeProtests: Protest[];
  activePolicies: ActivePolicy[];
}
export interface PublicServicesState { employmentRate: number; education: number; healthcare: number; safety: number; }
export interface BudgetHistoryEntry { year: number; income: number; expense: number; balance: number; taxIncome: number; subsidyCost: number; infraCost: number; securityCost: number; }
export interface PublicOpinionState { satisfaction: number; trust: number; protestRisk: number; lastProtestTick: number; }

export interface WorldState {
  meta: SaveMeta;
  player: PlayerIdentity;
  country: CountryIdentity;
  city: CityIdentity;
  settings: WorldSettings;
  era: EraId;
  tick: number;
  treasury: number;
  population: number;
  happiness: number;
  resources: Resources;
  economy: EconomyState;
  sim: SimState;
  buildings: BuildingInstance[];
  events: GameEvent[];
  government: GovernmentState;
  services: PublicServicesState;
  budgetHistory: BudgetHistoryEntry[];
  publicOpinion: PublicOpinionState;
}

export interface AppSettings { language: 'id' | 'en'; reducedMotion: boolean; lowPerformance: boolean; uiScale: number; }
