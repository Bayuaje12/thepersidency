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
}

export interface AppSettings {
  language: 'id' | 'en';
  reducedMotion: boolean;
  lowPerformance: boolean;
  uiScale: number;
}
