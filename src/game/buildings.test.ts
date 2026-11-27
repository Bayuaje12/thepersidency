import { describe, expect, it } from 'vitest';
import { BUILDINGS, canAfford, canPlaceBuilding, deductCost } from './buildings';

describe('buildings', () => {
  it('checks affordability and deducts cost', () => {
    const cost = BUILDINGS.shelter.cost;
    const resources = { food: 0, wood: 15, stone: 0, ore: 0 };
    expect(canAfford(cost, 20, resources)).toBe(true);
    expect(canAfford(cost, 10, resources)).toBe(false);
    const next = deductCost(cost, 20, resources);
    expect(next.treasury).toBe(0);
    expect(next.resources.wood).toBe(0);
  });

  it('validates terrain rules by definition', () => {
    expect(BUILDINGS.farm.allowedTerrain).toContain('fertile');
    expect(BUILDINGS.farm.allowedTerrain).not.toContain('water');
    expect(BUILDINGS.quarry.allowedTerrain).toContain('mountain');
  });

  it('validates tile placement', () => {
    const resources = { food: 0, wood: 100, stone: 100, ore: 0 };
    expect(canPlaceBuilding('farm', 'fertile', false, 100, resources).ok).toBe(true);
    expect(canPlaceBuilding('farm', 'water', false, 100, resources).ok).toBe(false);
    expect(canPlaceBuilding('farm', 'fertile', true, 100, resources).ok).toBe(false);
    expect(canPlaceBuilding('farm', 'fertile', false, 0, { ...resources, wood: 0 }).ok).toBe(false);
  });
});
