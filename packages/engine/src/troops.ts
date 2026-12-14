export type TroopTypeId = 'INFANTRY' | 'ARCHER' | 'PIKEMAN' | 'PALADIN' | 'WARLORD';

export interface TroopSpec {
  id: TroopTypeId;
  name: string;
  tier: 1 | 2 | 3;
  level: number;
  maxHp: number;
  attack: number;
  visionRange: number;
  moveRange: number;
  maxPerArmy: number;
  unlockCost: number;
  description: string;
}

export const TROOP_CATALOG: Record<TroopTypeId, TroopSpec> = {
  INFANTRY: {
    id: 'INFANTRY',
    name: 'Vanguard Swordsman',
    tier: 1,
    level: 1,
    maxHp: 100,
    attack: 35,
    visionRange: 2,
    moveRange: 2,
    maxPerArmy: 20,
    unlockCost: 0,
    description: 'Reliable frontline soldier (100 HP). Can be deployed across all 20 squares.',
  },
  ARCHER: {
    id: 'ARCHER',
    name: 'Longbow Sentinel',
    tier: 1,
    level: 1,
    maxHp: 100,
    attack: 42,
    visionRange: 3,
    moveRange: 2,
    maxPerArmy: 8,
    unlockCost: 0,
    description: 'Extended 3-tile vision & intercept range (100 HP). Max 8 per army.',
  },
  PIKEMAN: {
    id: 'PIKEMAN',
    name: 'Iron Halberdier',
    tier: 2,
    level: 2,
    maxHp: 140,
    attack: 48,
    visionRange: 2,
    moveRange: 2,
    maxPerArmy: 5,
    unlockCost: 0,
    description: 'Armored specialist (140 HP) holding key chokepoints. Max 5 per army.',
  },
  PALADIN: {
    id: 'PALADIN',
    name: 'Royal Templar',
    tier: 2,
    level: 2,
    maxHp: 165,
    attack: 60,
    visionRange: 2,
    moveRange: 3,
    maxPerArmy: 3,
    unlockCost: 400,
    description: 'Unlockable heavy knight (165 HP) with 3-tile charge mobility. Max 3 per army.',
  },
  WARLORD: {
    id: 'WARLORD',
    name: 'Grand Warlord',
    tier: 3,
    level: 3,
    maxHp: 200,
    attack: 80,
    visionRange: 3,
    moveRange: 2,
    maxPerArmy: 1,
    unlockCost: 800,
    description: 'Super Troop (200 HP) with devastating 3-tile intercept. Limited to 1 square.',
  },
};

export const TROOP_IDS: TroopTypeId[] = ['INFANTRY', 'ARCHER', 'PIKEMAN', 'PALADIN', 'WARLORD'];

export type ArmySide = 'SOUTH' | 'NORTH';

export function getHomeSquareIds(side: ArmySide): string[] {
  const rows = side === 'SOUTH' ? [8, 9] : [0, 1];
  const ids: string[] = [];
  for (const r of rows) {
    for (let c = 0; c < 10; c++) {
      ids.push(`sq_${r}_${c}`);
    }
  }
  return ids;
}

export function buildDefaultFormation(side: ArmySide): Record<string, TroopTypeId> {
  const formation: Record<string, TroopTypeId> = {};
  const frontRow = side === 'SOUTH' ? 8 : 1;
  const backRow = side === 'SOUTH' ? 9 : 0;

  for (let c = 0; c < 10; c++) {
    // Front row: 4 Pikemen in center, 6 Infantry on flanks
    formation[`sq_${frontRow}_${c}`] = c >= 3 && c <= 6 ? 'PIKEMAN' : 'INFANTRY';
    // Back row: 4 Archers in center, 6 Infantry on flanks
    formation[`sq_${backRow}_${c}`] = c >= 3 && c <= 6 ? 'ARCHER' : 'INFANTRY';
  }
  return formation;
}

export interface FormationValidationResult {
  valid: boolean;
  errors: string[];
  counts: Record<TroopTypeId, number>;
}

export function validateFormation(
  formation: Record<string, TroopTypeId>,
  unlockedTroops: Set<TroopTypeId>,
  side: ArmySide
): FormationValidationResult {
  const errors: string[] = [];
  const homeSet = new Set(getHomeSquareIds(side));
  const counts: Record<TroopTypeId, number> = {
    INFANTRY: 0,
    ARCHER: 0,
    PIKEMAN: 0,
    PALADIN: 0,
    WARLORD: 0,
  };

  const entries = Object.entries(formation);
  if (entries.length !== 20) {
    errors.push(`Formation must fill all 20 home squares (found ${entries.length}).`);
  }

  for (const [nodeId, troopId] of entries) {
    if (!homeSet.has(nodeId)) {
      errors.push(`Square ${nodeId} is outside ${side} deployment zone.`);
    }
    if (!unlockedTroops.has(troopId)) {
      errors.push(`Troop ${troopId} is not unlocked.`);
    }
    counts[troopId] = (counts[troopId] ?? 0) + 1;
  }

  for (const troopId of TROOP_IDS) {
    const cap = TROOP_CATALOG[troopId].maxPerArmy;
    if (counts[troopId] > cap) {
      errors.push(`${TROOP_CATALOG[troopId].name} exceeds army limit (${counts[troopId]}/${cap}).`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    counts,
  };
}
