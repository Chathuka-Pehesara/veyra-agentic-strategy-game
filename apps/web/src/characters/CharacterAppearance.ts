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

export const CHARACTER_APPEARANCES: Record<CharacterId, CharacterAppearanceSpec> = {
  SOVEREIGN: {
    id: 'SOVEREIGN',
    name: 'Aurelius',
    title: 'Astral Sovereign',
    roleSummary: 'Regal commander with radiant crown, mantle, and astral scepter.',
    palette: {
      primary: '#1d4ed8',
      secondary: '#0f172a',
      armor: '#eab308',
      skin: '#f1c27d',
      eyeGlow: '#38bdf8',
      accent: '#fde047',
      cloak: '#1e3a8a',
    },
    proportions: {
      overallScale: 1.06,
      torsoWidth: 0.34,
      torsoHeight: 0.36,
      torsoDepth: 0.22,
      headScale: 1.0,
      armLength: 0.34,
      armThickness: 0.085,
      legLength: 0.32,
      legThickness: 0.095,
      shoulderWidth: 0.44,
    },
    headStyle: 'CROWNED_VISOR',
    armorStyle: 'ROYAL_MANTLE',
    accessoryStyle: 'SCEPTER_AND_CROWN',
  },
  BASTION: {
    id: 'BASTION',
    name: 'Kaelen',
    title: 'Ironclad Bastion',
    roleSummary: 'Broad-shouldered juggernaut with horned helm, tower shield, and war-axe.',
    palette: {
      primary: '#b91c1c',
      secondary: '#334155',
      armor: '#94a3b8',
      skin: '#d2a679',
      eyeGlow: '#fb923c',
      accent: '#f97316',
      cloak: '#7f1d1d',
    },
    proportions: {
      overallScale: 1.12,
      torsoWidth: 0.46,
      torsoHeight: 0.38,
      torsoDepth: 0.3,
      headScale: 0.96,
      armLength: 0.36,
      armThickness: 0.12,
      legLength: 0.28,
      legThickness: 0.125,
      shoulderWidth: 0.58,
    },
    headStyle: 'HORNED_HELM',
    armorStyle: 'HEAVY_PLATE',
    accessoryStyle: 'TOWER_SHIELD_AND_AXE',
  },
  WEAVER: {
    id: 'WEAVER',
    name: 'Lyra',
    title: 'Aether Weaver',
    roleSummary: 'Slender mystic in flowing robes with floating crystal focus and arcane staff.',
    palette: {
      primary: '#0891b2',
      secondary: '#164e63',
      armor: '#67e8f9',
      skin: '#e2c7b5',
      eyeGlow: '#22d3ee',
      accent: '#a5f3fc',
      cloak: '#0e7490',
    },
    proportions: {
      overallScale: 0.98,
      torsoWidth: 0.26,
      torsoHeight: 0.34,
      torsoDepth: 0.2,
      headScale: 0.98,
      armLength: 0.32,
      armThickness: 0.07,
      legLength: 0.32,
      legThickness: 0.08,
      shoulderWidth: 0.34,
    },
    headStyle: 'HOODED_COWL',
    armorStyle: 'ARCANE_ROBE',
    accessoryStyle: 'ARCANE_STAFF_AND_CRYSTALS',
  },
  STRIDER: {
    id: 'STRIDER',
    name: 'Vex',
    title: 'Shadow Strider',
    roleSummary: 'Agile skirmisher with masked hood, billowing scarf, and twin curved blades.',
    palette: {
      primary: '#059669',
      secondary: '#1e293b',
      armor: '#334155',
      skin: '#c69c6d',
      eyeGlow: '#34d399',
      accent: '#6ee7b7',
      cloak: '#064e3b',
    },
    proportions: {
      overallScale: 0.96,
      torsoWidth: 0.28,
      torsoHeight: 0.32,
      torsoDepth: 0.19,
      headScale: 0.94,
      armLength: 0.31,
      armThickness: 0.072,
      legLength: 0.35,
      legThickness: 0.082,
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
