export type TerrainType = 'deep_water' | 'water' | 'sand' | 'grass' | 'forest' | 'hill' | 'mountain' | 'fertile';

export interface Tile {
  x: number;
  y: number;
  terrain: TerrainType;
  elevation: number;
  moisture: number;
  resource?: 'wood' | 'stone' | 'food' | 'ore';
}

export interface WorldMap {
  width: number;
  height: number;
  seed: string;
  tiles: Tile[];
}

export const TERRAIN_COLORS: Record<TerrainType, { top: number; left: number; right: number }> = {
  deep_water: { top: 0x1f5f8b, left: 0x184d70, right: 0x143f5c },
  water: { top: 0x2f86b3, left: 0x26749c, right: 0x1f6284 },
  sand: { top: 0xd8c48a, left: 0xc2ab72, right: 0xab955f },
  grass: { top: 0x5f9a54, left: 0x4d8245, right: 0x3f6d39 },
  forest: { top: 0x3f7a46, left: 0x33663a, right: 0x295430 },
  hill: { top: 0x8a8f5a, left: 0x74794b, right: 0x5f6440 },
  mountain: { top: 0x8b8f93, left: 0x74787d, right: 0x5f6368 },
  fertile: { top: 0x739f4d, left: 0x618742, right: 0x507036 },
};
