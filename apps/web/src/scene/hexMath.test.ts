import { describe, expect, it } from 'vitest';
import {
  axialToWorld,
  generatePreviewBoard,
  getPreviewPlaceholders,
  hexDistance,
  hexKey,
} from './hexMath';

describe('hexMath (Phase 1 visual helpers)', () => {
  it('generates 61 tiles for radius 4', () => {
    const tiles = generatePreviewBoard(4);
    expect(tiles).toHaveLength(61);
  });

  it('places Sanctum Spire at center (0, 0) on Tier 3', () => {
    const tiles = generatePreviewBoard(4);
    const center = tiles.find((t) => t.key === hexKey(0, 0));
    expect(center).toBeDefined();
    expect(center?.kind).toBe('SANCTUM_SPIRE');
    expect(center?.tier).toBe(3);
    expect(center?.x).toBe(0);
    expect(center?.z).toBe(0);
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

  it('places all preview unit placeholders on valid board tiles', () => {
    const tiles = generatePreviewBoard(4);
    const tileKeys = new Set(tiles.map((t) => t.key));
    const units = getPreviewPlaceholders();

    expect(units.length).toBeGreaterThanOrEqual(4);
    for (const unit of units) {
      expect(tileKeys.has(hexKey(unit.q, unit.r))).toBe(true);
    }
  });
});
