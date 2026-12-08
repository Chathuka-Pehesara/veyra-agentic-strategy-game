/**
 * Purely presentational hex-grid geometry & coordinate helpers.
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

export type CharacterAnimationState = 'idle' | 'move' | 'ability';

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

export const TIER_HEIGHTS: Record<ElevationTier, number> = {
  1: 0.28,
  2: 0.62,
  3: 1.02,
};

export const AXIAL_DIRECTIONS: ReadonlyArray<{ q: number; r: number }> = [
  { q: 1, r: 0 },
  { q: 1, r: -1 },
  { q: 0, r: -1 },
  { q: -1, r: 0 },
  { q: -1, r: 1 },
  { q: 0, r: 1 },
];

export function hexKey(q: number, r: number): string {
  return `${q},${r}`;
}

export function getHexNeighbors(q: number, r: number): Array<{ q: number; r: number }> {
  return AXIAL_DIRECTIONS.map((d) => ({ q: q + d.q, r: r + d.r }));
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
 * Showcase roster displaying all 6 distinct character archetypes.
 */
export function getShowcaseUnits(): VisualUnitPlaceholder[] {
  return [
    { id: 'az_sovereign', label: 'Azure Sovereign', archetype: 'SOVEREIGN', team: 'AZURE', q: -3, r: 1 },
    { id: 'az_bastion', label: 'Azure Bastion', archetype: 'BASTION', team: 'AZURE', q: -2, r: 1 },
    { id: 'az_weaver', label: 'Azure Weaver', archetype: 'WEAVER', team: 'AZURE', q: -2, r: 2 },
    { id: 'cr_sovereign', label: 'Crimson Sovereign', archetype: 'SOVEREIGN', team: 'CRIMSON', q: 3, r: -1 },
    { id: 'cr_strider', label: 'Crimson Strider', archetype: 'STRIDER', team: 'CRIMSON', q: 2, r: -2 },
    { id: 'cr_artillerist', label: 'Crimson Artillerist', archetype: 'ARTILLERIST', team: 'CRIMSON', q: 2, r: -1 },
    { id: 'az_warden', label: 'Azure Warden', archetype: 'WARDEN', team: 'AZURE', q: -1, r: 2 },
  ];
}
