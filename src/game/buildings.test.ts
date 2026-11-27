import { describe, expect, it } from 'vitest';
import { BUILDINGS, canAfford, canPlaceBuilding, deductCost, getEffectiveStats, getUpgradeCost } from './buildings';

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

  it('validates tile placement and rejection reasons', () => {
    const resources = { food: 0, wood: 100, stone: 100, ore: 0 };
    expect(canPlaceBuilding('farm', 'fertile', false, 100, resources, 'stone-age').ok).toBe(true);
    expect(canPlaceBuilding('farm', 'water', false, 100, resources, 'stone-age').reason).toContain('Terrain');
    expect(canPlaceBuilding('farm', 'fertile', true, 100, resources, 'stone-age').reason).toContain('ditempati');
    expect(canPlaceBuilding('farm', 'fertile', false, 0, resources, 'stone-age').reason).toContain('Dana');
    expect(canPlaceBuilding('farm', 'fertile', false, 100, { ...resources, wood: 0 }, 'stone-age').reason).toContain('Material');
    expect(canPlaceBuilding('house', 'grass', false, 100, resources, 'stone-age').reason).toContain('era');
  });

  it('calculates upgrade cost and effective stats', () => {
    expect(getUpgradeCost('shelter', 1).treasury).toBe(25);
    expect(getUpgradeCost('shelter', 2).treasury).toBe(50);
    const s = getEffectiveStats(BUILDINGS.farm, 2, 100);
    expect(s.food).toBeGreaterThan(4);
    const damaged = getEffectiveStats(BUILDINGS.farm, 1, 20);
    expect(damaged.food).toBeLessThan(4);
  });
});
