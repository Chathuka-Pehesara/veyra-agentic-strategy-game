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
 * Realistic human-proportioned soldier specs (head-to-body ~1:7 ratio)
 * scaled cleanly for the 100-square tabletop board.
 */
export const CHARACTER_APPEARANCES: Record<CharacterId, CharacterAppearanceSpec> = {
  SOVEREIGN: {
    id: 'SOVEREIGN',
    name: 'Grand Warlord',
    title: 'Tier 3 Super Troop (200 HP)',
    roleSummary: 'Tall, commanding warlord in gilded plate armor with flowing crimson-blue mantle and greatsword.',
    palette: {
      primary: '#1e3a8a',
      secondary: '#1e293b',
      armor: '#d97706',
      skin: '#e0ac69',
      eyeGlow: '#38bdf8',
      accent: '#fde047',
      cloak: '#7f1d1d',
    },
    proportions: {
      overallScale: 0.78,
      torsoWidth: 0.3,
      torsoHeight: 0.42,
      torsoDepth: 0.19,
      headScale: 0.86,
      armLength: 0.4,
      armThickness: 0.072,
      legLength: 0.46,
      legThickness: 0.085,
      shoulderWidth: 0.42,
    },
    headStyle: 'CROWNED_VISOR',
    armorStyle: 'ROYAL_MANTLE',
    accessoryStyle: 'SCEPTER_AND_CROWN',
  },
  BASTION: {
    id: 'BASTION',
    name: 'Iron Halberdier',
    title: 'Tier 2 Specialist (140 HP)',
    roleSummary: 'Broad-shouldered heavy infantryman in steel brigandine with kite shield and halberd.',
    palette: {
      primary: '#7f1d1d',
      secondary: '#334155',
      armor: '#94a3b8',
      skin: '#c68642',
      eyeGlow: '#f8fafc',
      accent: '#cbd5e1',
      cloak: '#450a0a',
    },
    proportions: {
      overallScale: 0.74,
      torsoWidth: 0.34,
      torsoHeight: 0.41,
      torsoDepth: 0.22,
      headScale: 0.85,
      armLength: 0.39,
      armThickness: 0.082,
      legLength: 0.44,
      legThickness: 0.095,
      shoulderWidth: 0.46,
    },
    headStyle: 'HORNED_HELM',
    armorStyle: 'HEAVY_PLATE',
    accessoryStyle: 'TOWER_SHIELD_AND_AXE',
  },
  WEAVER: {
    id: 'WEAVER',
    name: 'Longbow Sentinel',
    title: 'Tier 1 Marksman (100 HP)',
    roleSummary: 'Agile hooded ranger in forest leather cloak with recurve longbow and quiver.',
    palette: {
      primary: '#166534',
      secondary: '#292524',
      armor: '#78350f',
      skin: '#f1c27d',
      eyeGlow: '#e2e8f0',
      accent: '#a3e635',
      cloak: '#14532d',
    },
    proportions: {
      overallScale: 0.68,
      torsoWidth: 0.25,
      torsoHeight: 0.39,
      torsoDepth: 0.16,
      headScale: 0.84,
      armLength: 0.38,
      armThickness: 0.062,
      legLength: 0.45,
      legThickness: 0.075,
      shoulderWidth: 0.35,
    },
    headStyle: 'HOODED_COWL',
    armorStyle: 'ARCANE_ROBE',
    accessoryStyle: 'ARCANE_STAFF_AND_CRYSTALS',
  },
  STRIDER: {
    id: 'STRIDER',
    name: 'Vanguard Swordsman',
    title: 'Tier 1 Infantry (100 HP)',
    roleSummary: 'Balanced soldier in chainmail surcoat, steel open-face helm, and broadsword.',
    palette: {
      primary: '#2563eb',
      secondary: '#1e293b',
      armor: '#cbd5e1',
      skin: '#d2a679',
      eyeGlow: '#f8fafc',
      accent: '#93c5fd',
      cloak: '#1e3a8a',
    },
    proportions: {
      overallScale: 0.68,
      torsoWidth: 0.27,
      torsoHeight: 0.39,
      torsoDepth: 0.17,
      headScale: 0.84,
      armLength: 0.38,
      armThickness: 0.066,
      legLength: 0.45,
      legThickness: 0.078,
      shoulderWidth: 0.37,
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
