import * as THREE from 'three';

/**
 * Shared procedural geometries & materials for stylized 3D characters.
 * Module-level singletons avoid duplicate GPU buffer allocations across units.
 */
export const SHARED_CHAR_GEOMETRY = {
  pedestal: new THREE.CylinderGeometry(0.31, 0.35, 0.06, 12),
  sovereignBody: new THREE.CylinderGeometry(0.18, 0.28, 0.72, 6),
  sovereignPauldron: new THREE.BoxGeometry(0.14, 0.16, 0.22),
  sovereignCrown: new THREE.OctahedronGeometry(0.16, 0),
  bastionTorso: new THREE.BoxGeometry(0.42, 0.58, 0.38),
  bastionShield: new THREE.BoxGeometry(0.48, 0.52, 0.1),
  bastionCrest: new THREE.CylinderGeometry(0.1, 0.14, 0.14, 6),
  weaverBody: new THREE.ConeGeometry(0.24, 0.68, 6),
  weaverOrb: new THREE.SphereGeometry(0.08, 10, 10),
  striderCore: new THREE.OctahedronGeometry(0.24, 0),
  striderWing: new THREE.BoxGeometry(0.08, 0.42, 0.18),
  artilleristBase: new THREE.CylinderGeometry(0.22, 0.3, 0.48, 8),
  artilleristBarrel: new THREE.CylinderGeometry(0.09, 0.11, 0.46, 8),
  wardenBody: new THREE.CylinderGeometry(0.16, 0.22, 0.62, 8),
  wardenRing: new THREE.TorusGeometry(0.28, 0.035, 8, 20),
  abilityPulse: new THREE.RingGeometry(0.32, 0.44, 18),
} as const;

export const SHARED_CHAR_MATERIALS = {
  azureTeam: new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.4, metalness: 0.48 }),
  crimsonTeam: new THREE.MeshStandardMaterial({ color: '#f43f5e', roughness: 0.4, metalness: 0.48 }),
  goldAccent: new THREE.MeshStandardMaterial({
    color: '#fde047',
    emissive: '#ca8a04',
    emissiveIntensity: 0.5,
    roughness: 0.3,
    metalness: 0.65,
  }),
  aetherAccent: new THREE.MeshStandardMaterial({
    color: '#a5f3fc',
    emissive: '#06b6d4',
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.3,
  }),
  steelTrim: new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.35, metalness: 0.7 }),
  pedestalDefault: new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.55 }),
  pedestalHover: new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.4 }),
  pedestalSelected: new THREE.MeshStandardMaterial({
    color: '#fde047',
    emissive: '#a16207',
    emissiveIntensity: 0.35,
    roughness: 0.35,
  }),
  abilityPulse: new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.75,
    side: THREE.DoubleSide,
  }),
} as const;
