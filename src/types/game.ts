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
}

export type BuildingTypeId =
  | 'shelter'
  | 'farm'
  | 'lumber-camp'
  | 'quarry'
  | 'market'
  | 'road'
  | 'house';

export interface SimState {
  speed: SimSpeed;
  tick: number;
  day: number;
  season: number;
  year: number;
  lastTickAt: number;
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
}

export interface AppSettings {
  language: 'id' | 'en';
  reducedMotion: boolean;
  lowPerformance: boolean;
  uiScale: number;
}
