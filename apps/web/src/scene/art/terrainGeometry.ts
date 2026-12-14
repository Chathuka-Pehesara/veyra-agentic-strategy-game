import * as THREE from 'three';

function pseudoNoise(x: number, z: number, seed = 0): number {
  return (
    Math.sin(x * 0.85 + seed) * Math.cos(z * 0.78 - seed * 0.5) * 0.55 +
    Math.sin(x * 1.9 - z * 1.4 + seed * 1.7) * 0.3 +
    Math.cos((x + z) * 3.1) * 0.15
  );
}

/**
 * Sculpted lush grassy island top with organic scalloped rim and subtle rolling hills.
 */
export function createSculptedIslandTopGeometry(radius = 8.1): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(radius, radius * 0.96, 0.32, 32, 4);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    const angle = Math.atan2(z, x);

    // Scallop the outer shoreline organically
    const rimWave = 1 + Math.sin(angle * 7) * 0.045 + Math.cos(angle * 11 + 1.2) * 0.03;
    if (r > 1.5) {
      pos.setX(i, x * rimWave);
      pos.setZ(i, z * rimWave);
    }

    // Subtle rolling perimeter hills on the upper surface, keeping inner board area level
    if (y > 0) {
      const hillMask = THREE.MathUtils.smoothstep(r, 6.5, radius);
      const hillHeight = (pseudoNoise(x * 0.6, z * 0.6, 2.1) * 0.5 + 0.5) * 0.45 * hillMask;
      pos.setY(i, y + hillHeight);
    }
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpted craggy cliff underbelly with organic rocky ridges and tapered spire bottom.
 */
export function createSculptedCliffUnderbellyGeometry(
  radius = 8.0,
  depth = 3.6
): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(radius, 1.3, depth, 28, 6);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const angle = Math.atan2(z, x);

    // Normalized depth from top (1) to bottom (0)
    const t = (y + depth * 0.5) / depth;
    const ridge =
      1 +
      Math.sin(angle * 7 + t * 2.5) * 0.09 +
      Math.cos(angle * 13 - t * 4.0) * 0.055;

    pos.setX(i, x * ridge);
    pos.setZ(i, z * ridge);

    // Craggy vertical strata
    if (t > 0.05 && t < 0.95) {
      pos.setY(i, y + pseudoNoise(x * 0.5, z * 0.5, 4.2) * 0.24);
    }
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Faceted natural boulder / cliff rock geometry via displaced icosahedron.
 */
export function createNaturalRockGeometry(seed = 1.0): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(0.42, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n = 1 + pseudoNoise(x * 3.8, z * 3.8, seed + y * 2.0) * 0.28;
    pos.setXYZ(i, x * n, y * n * 0.78, z * n);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Organic multi-lobed tree canopy (replaces simple cone trees).
 */
export function createOrganicCanopyGeometry(): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(0.36, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const lump = 1 + Math.sin(x * 9) * 0.14 + Math.cos(z * 9) * 0.14 + Math.sin(y * 7) * 0.1;
    pos.setXYZ(i, x * lump * 1.15, y * lump * 0.88, z * lump * 1.15);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Curved tapered tree trunk.
 */
export function createCurvedTrunkGeometry(): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.03, 0.22, 0.02),
    new THREE.Vector3(-0.02, 0.48, -0.01),
  ]);
  return new THREE.TubeGeometry(curve, 6, 0.055, 6, false);
}
