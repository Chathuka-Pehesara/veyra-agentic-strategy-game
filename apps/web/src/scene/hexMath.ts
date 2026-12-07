/**
 * Purely presentational hex-grid geometry & Phase 1 preview data.
 * Authoritative game rules will live in `packages/engine` (Phase 3).
 */

export type VisualTileKind = 'BASALT' | 'AETHER_VEIN' | 'SANCTUM_SPIRE' | 'FORGE_PAD' | 'FISSURE';
export type ElevationTier = 1 | 2 | 3;

export interface VisualHexTile {
  key: string;
  q: number;
  r: number;
  x: number;
  z: number;
  tier: ElevationTier;
  height: number;
  kind: VisualTileKind;
}

export type PlaceholderArchetype =
  | 'SOVEREIGN'
  | 'BASTION'
  | 'WEAVER'
  | 'STRIDER'
  | 'ARTILLERIST'
  | 'WARDEN';

export interface VisualUnitPlaceholder {
  id: string;
  label: string;
  archetype: PlaceholderArchetype;
  team: 'AZURE' | 'CRIMSON';
  q: number;
  r: number;
}

export const HEX_RADIUS = 0.88;
export const SQRT3 = Math.sqrt(3);

const TIER_HEIGHTS: Record<ElevationTier, number> = {
  1: 0.28,
  2: 0.62,
  3: 1.02,
};

export function hexKey(q: number, r: number): string {
  return `${q},${r}`;
}

/**
 * Converts axial hex coordinates (q, r) to world-space (x, z) for pointy-top hexes.
 */
export function axialToWorld(q: number, r: number, radius = HEX_RADIUS): { x: number; z: number } {
  const x = radius * SQRT3 * (q + r / 2);
  const z = radius * 1.5 * r;
  return { x, z };
}

export function hexDistance(aq: number, ar: number, bq: number, br: number): number {
  return (Math.abs(aq - bq) + Math.abs(aq + ar - bq - br) + Math.abs(ar - br)) / 2;
}

/**
 * Generates a symmetric preview board (radius 4 = 61 tiles) for Phase 1 rendering.
 */
export function generatePreviewBoard(boardRadius = 4): VisualHexTile[] {
  const tiles: VisualHexTile[] = [];

  for (let q = -boardRadius; q <= boardRadius; q++) {
    const rMin = Math.max(-boardRadius, -q - boardRadius);
    const rMax = Math.min(boardRadius, -q + boardRadius);

    for (let r = rMin; r <= rMax; r++) {
      const dist = hexDistance(q, r, 0, 0);
      const { x, z } = axialToWorld(q, r);

      let kind: VisualTileKind = 'BASALT';
      let tier: ElevationTier = 1;

      if (dist === 0) {
        kind = 'SANCTUM_SPIRE';
        tier = 3;
      } else if (
        (q === 2 && r === -2) ||
        (q === -2 && r === 2) ||
        (q === 0 && Math.abs(r) === 3)
      ) {
        kind = 'AETHER_VEIN';
        tier = 2;
      } else if ((q === 2 && r === 0) || (q === -2 && r === 0)) {
        kind = 'FORGE_PAD';
        tier = 2;
      } else if (dist === 2 && (q + r) % 2 === 0) {
        kind = 'FISSURE';
        tier = 1;
      } else if (dist <= 2) {
        tier = 2;
      }

      tiles.push({
        key: hexKey(q, r),
        q,
        r,
        x,
        z,
        tier,
        height: TIER_HEIGHTS[tier],
        kind,
      });
    }
  }

  return tiles;
}

export function getPreviewPlaceholders(): VisualUnitPlaceholder[] {
  return [
    { id: 'az_sovereign', label: 'Azure Sovereign', archetype: 'SOVEREIGN', team: 'AZURE', q: -3, r: 1 },
    { id: 'az_bastion', label: 'Azure Bastion', archetype: 'BASTION', team: 'AZURE', q: -2, r: 1 },
    { id: 'az_weaver', label: 'Azure Weaver', archetype: 'WEAVER', team: 'AZURE', q: -2, r: 2 },
    { id: 'cr_sovereign', label: 'Crimson Sovereign', archetype: 'SOVEREIGN', team: 'CRIMSON', q: 3, r: -1 },
    { id: 'cr_strider', label: 'Crimson Strider', archetype: 'STRIDER', team: 'CRIMSON', q: 2, r: -2 },
    { id: 'cr_artillerist', label: 'Crimson Artillerist', archetype: 'ARTILLERIST', team: 'CRIMSON', q: 2, r: -1 },
  ];
}
