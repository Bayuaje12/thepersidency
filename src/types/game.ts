export type Screen =
  | 'main-menu'
  | 'new-game'
  | 'continue'
  | 'load'
  | 'saves'
  | 'settings'
  | 'about'
  | 'game';

export type EraId = 'stone-age' | 'settlement' | 'kingdom-trade' | 'modern-nation' | 'developed-nation';

export interface PlayerIdentity {
  name: string;
  avatar: string;
  title: string;
}

export interface CountryIdentity {
  countryName: string;
  capitalCity: string;
  currency: string;
  flagColors: [string, string, string];
  motto: string;
}

export interface CityIdentity {
  cityName: string;
  startLocation: 'coast' | 'river' | 'highland' | 'plains' | 'island';
}

export interface WorldSettings {
  mapSize: 'small' | 'medium' | 'large';
  terrain: 'balanced' | 'archipelago' | 'continental' | 'mountainous';
  resources: 'scarce' | 'normal' | 'abundant';
  difficulty: 'relaxed' | 'balanced' | 'challenging';
  seed: string;
}

export interface SaveMeta {
  id: string;
  version: number;
  createdAt: string;
  updatedAt: string;
  playerName: string;
  countryName: string;
  cityName: string;
  era: EraId;
  population: number;
  treasury: number;
}

export type SimSpeed = 'paused' | 'normal' | 'fast' | 'faster';

export interface Resources {
  food: number;
  wood: number;
  stone: number;
  ore: number;
}

export interface EconomyState {
  incomePerTick: number;
  expensePerTick: number;
  taxRate: number;
}

export interface BuildingInstance {
  id: string;
  type: BuildingTypeId;
  x: number;
  y: number;
  level: number;
  builtAtTick: number;
  condition: number; // 0-100
}

export type BuildingTypeId =
  | 'shelter'
  | 'farm'
  | 'lumber-camp'
  | 'quarry'
  | 'market'
  | 'road'
  | 'house'
  | 'storage'
  | 'well'
  | 'hunting-camp'
  | 'fishing-hut'
  | 'rice-field'
  | 'livestock-farm'
  | 'basic-market'
  | 'workshop';

export interface SimState {
  speed: SimSpeed;
  tick: number;
  day: number;
  season: number;
  year: number;
  lastTickAt: number;
}

export interface GameEvent {
  id: string;
  tick: number;
  day: number;
  year: number;
  type: 'info' | 'warning' | 'success' | 'economy' | 'population';
  title: string;
  detail: string;
}

export interface GovernmentState {
  taxRate: number; // percent
  budget: {
    education: number;
    healthcare: number;
    security: number;
    infrastructure: number;
  };
  policies: {
    foodSubsidy: boolean;
    publicWorks: boolean;
  };
}

export interface PublicServicesState {
  employmentRate: number; // 0-100
  education: number; // 0-100
  healthcare: number; // 0-100
  safety: number; // 0-100
}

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
}

export interface AppSettings {
  language: 'id' | 'en';
  reducedMotion: boolean;
  lowPerformance: boolean;
  uiScale: number;
}
