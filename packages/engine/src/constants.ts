import type { ElevationTier, UnitArchetype } from './types';

export const TIER_Y: Record<ElevationTier, number> = {
  1: 0.22,
  2: 0.56,
  3: 0.94,
};

export const GAME_CONSTANTS = {
  BASE_AP: 3,
  BASE_AETHER_INCOME: 2,
  VEIN_AETHER_INCOME: 2,
  SANCTUM_RP_INCOME: 2,
  CORE_DELIVERY_RP: 3,
  MAX_AETHER: 12,
  WIN_RP: 12,
  MAX_ROUNDS: 24,
  EROSION_CYCLE: 3,
  OVERCLOCK_BURN: 2,
  VOID_SHATTER_DAMAGE: 4,
  FALL_DAMAGE: 2,
  FISSURE_BURN: 1,
} as const;

export interface UnitStatsSpec {
  maxHp: number;
  baseAttack: number;
  rangeMin: number;
  rangeMax: number;
}

export const UNIT_STATS: Record<UnitArchetype, UnitStatsSpec> = {
  SOVEREIGN: { maxHp: 14, baseAttack: 2, rangeMin: 1, rangeMax: 1 },
  BASTION: { maxHp: 12, baseAttack: 3, rangeMin: 1, rangeMax: 1 },
  WEAVER: { maxHp: 8, baseAttack: 2, rangeMin: 1, rangeMax: 2 },
  STRIDER: { maxHp: 9, baseAttack: 2, rangeMin: 1, rangeMax: 1 },
  ARTILLERIST: { maxHp: 8, baseAttack: 3, rangeMin: 2, rangeMax: 3 },
  WARDEN: { maxHp: 10, baseAttack: 2, rangeMin: 1, rangeMax: 2 },
};
