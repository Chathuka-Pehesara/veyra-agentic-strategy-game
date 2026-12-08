import { describe, expect, it } from 'vitest';
import {
  axialToWorld,
  getHexNeighbors,
  getShowcaseUnits,
  hexDistance,
  hexKey,
} from './hexMath';

describe('hexMath (Phase 2 coordinate & showcase helpers)', () => {
  it('returns 6 axial neighbors for any hex', () => {
    const neighbors = getHexNeighbors(0, 0);
    expect(neighbors).toHaveLength(6);
    for (const n of neighbors) {
      expect(hexDistance(0, 0, n.q, n.r)).toBe(1);
    }
  });

  it('computes symmetric axial distance', () => {
    expect(hexDistance(0, 0, 2, -2)).toBe(2);
    expect(hexDistance(-2, 2, 0, 0)).toBe(2);
  });

  it('maps axial coordinates to distinct world positions', () => {
    const a = axialToWorld(1, 0);
    const b = axialToWorld(0, 1);
    expect(a.x).not.toBe(b.x);
    expect(a.z).not.toBe(b.z);
  });

  it('showcase roster includes all 6 character archetypes', () => {
    const units = getShowcaseUnits();
    const archetypes = new Set(units.map((u) => u.archetype));
    expect(archetypes).toEqual(
      new Set(['SOVEREIGN', 'BASTION', 'WEAVER', 'STRIDER', 'ARTILLERIST', 'WARDEN'])
    );
    expect(hexKey(units[0].q, units[0].r)).toBe('-3,1');
  });
});
