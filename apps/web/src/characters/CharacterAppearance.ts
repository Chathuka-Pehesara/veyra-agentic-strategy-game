export type CharacterId = 'SOVEREIGN' | 'BASTION' | 'WEAVER' | 'STRIDER';

export type CharacterAnimationName = 'idle' | 'walk' | 'ability' | 'victory';

export interface CharacterPalette {
  primary: string;
  secondary: string;
  armor: string;
  skin: string;
  eyeGlow: string;
  accent: string;
  cloak: string;
  hair: string;
}

export interface CharacterProportions {
  overallScale: number;
  torsoWidth: number;
  torsoHeight: number;
  torsoDepth: number;
  headScale: number;
  armLength: number;
  armThickness: number;
  legLength: number;
  legThickness: number;
  shoulderWidth: number;
}

export interface CharacterAppearanceSpec {
  id: CharacterId;
  name: string;
  title: string;
  roleSummary: string;
  palette: CharacterPalette;
  proportions: CharacterProportions;
  headStyle: 'CROWNED_VISOR' | 'HORNED_HELM' | 'HOODED_COWL' | 'MASKED_CREST';
  armorStyle: 'ROYAL_MANTLE' | 'HEAVY_PLATE' | 'ARCANE_ROBE' | 'RANGER_LEATHER';
  accessoryStyle: 'SCEPTER_AND_CROWN' | 'TOWER_SHIELD_AND_AXE' | 'ARCANE_STAFF_AND_CRYSTALS' | 'TWIN_BLADES_AND_SCARF';
}

/**
 * Cute stylized chibi fantasy figurine specs (smooth rounded proportions,
 * expressive eyes, rosy cheeks, and cel-shaded materials).
 */
export const CHARACTER_APPEARANCES: Record<CharacterId, CharacterAppearanceSpec> = {
  SOVEREIGN: {
    id: 'SOVEREIGN',
    name: 'Grand Warlord',
    title: 'Tier 3 Super Troop (200 HP)',
    roleSummary: 'Chibi royal commander with gilded crown, flowing mantle, and radiant scepter.',
    palette: {
      primary: '#2563eb',
      secondary: '#1e293b',
      armor: '#fbbf24',
      skin: '#fde0c2',
      eyeGlow: '#38bdf8',
      accent: '#fef08a',
      cloak: '#be123c',
      hair: '#92400e',
    },
    proportions: {
      overallScale: 0.78,
      torsoWidth: 0.31,
      torsoHeight: 0.31,
      torsoDepth: 0.24,
      headScale: 1.04,
      armLength: 0.24,
      armThickness: 0.068,
      legLength: 0.24,
      legThickness: 0.075,
      shoulderWidth: 0.36,
    },
    headStyle: 'CROWNED_VISOR',
    armorStyle: 'ROYAL_MANTLE',
    accessoryStyle: 'SCEPTER_AND_CROWN',
  },
  BASTION: {
    id: 'BASTION',
    name: 'Iron Halberdier',
    title: 'Tier 2 Specialist (140 HP)',
    roleSummary: 'Sturdy chibi knight in polished steel armor with kite shield and halberd.',
    palette: {
      primary: '#dc2626',
      secondary: '#334155',
      armor: '#cbd5e1',
      skin: '#f6d1ad',
      eyeGlow: '#fb923c',
      accent: '#fde047',
      cloak: '#991b1b',
      hair: '#451a03',
    },
    proportions: {
      overallScale: 0.74,
      torsoWidth: 0.34,
      torsoHeight: 0.3,
      torsoDepth: 0.26,
      headScale: 1.0,
      armLength: 0.23,
      armThickness: 0.075,
      legLength: 0.23,
      legThickness: 0.082,
      shoulderWidth: 0.4,
    },
    headStyle: 'HORNED_HELM',
    armorStyle: 'HEAVY_PLATE',
    accessoryStyle: 'TOWER_SHIELD_AND_AXE',
  },
  WEAVER: {
    id: 'WEAVER',
    name: 'Longbow Sentinel',
    title: 'Tier 1 Marksman (100 HP)',
    roleSummary: 'Cute hooded ranger in emerald cloak with recurve bow and glowing arrows.',
    palette: {
      primary: '#16a34a',
      secondary: '#44403c',
      armor: '#b45309',
      skin: '#ffe4cc',
      eyeGlow: '#34d399',
      accent: '#bef264',
      cloak: '#15803d',
      hair: '#713f12',
    },
    proportions: {
      overallScale: 0.7,
      torsoWidth: 0.26,
      torsoHeight: 0.29,
      torsoDepth: 0.2,
      headScale: 1.0,
      armLength: 0.22,
      armThickness: 0.06,
      legLength: 0.24,
      legThickness: 0.068,
      shoulderWidth: 0.31,
    },
    headStyle: 'HOODED_COWL',
    armorStyle: 'ARCANE_ROBE',
    accessoryStyle: 'ARCANE_STAFF_AND_CRYSTALS',
  },
  STRIDER: {
    id: 'STRIDER',
    name: 'Vanguard Swordsman',
    title: 'Tier 1 Infantry (100 HP)',
    roleSummary: 'Agile chibi swordsman with flowing scarf, rounded tunic, and twin blades.',
    palette: {
      primary: '#3b82f6',
      secondary: '#1e293b',
      armor: '#e2e8f0',
      skin: '#fad4b4',
      eyeGlow: '#60a5fa',
      accent: '#7dd3fc',
      cloak: '#1d4ed8',
      hair: '#1e293b',
    },
    proportions: {
      overallScale: 0.7,
      torsoWidth: 0.27,
      torsoHeight: 0.29,
      torsoDepth: 0.21,
      headScale: 1.0,
      armLength: 0.22,
      armThickness: 0.062,
      legLength: 0.24,
      legThickness: 0.07,
      shoulderWidth: 0.33,
    },
    headStyle: 'MASKED_CREST',
    armorStyle: 'RANGER_LEATHER',
    accessoryStyle: 'TWIN_BLADES_AND_SCARF',
  },
};

export const CHARACTER_IDS: CharacterId[] = ['SOVEREIGN', 'BASTION', 'WEAVER', 'STRIDER'];

export function getCharacterAppearance(id: CharacterId): CharacterAppearanceSpec {
  return CHARACTER_APPEARANCES[id];
}
