import { describe, expect, it } from 'vitest';
import {
  createCurvedTrunkGeometry,
  createNaturalRockGeometry,
  createOrganicCanopyGeometry,
  createSculptedCliffUnderbellyGeometry,
  createSculptedIslandTopGeometry,
} from './terrainGeometry';
import {
  createStreamWaterMaterial,
  createWaterfallShaderMaterial,
} from './waterShader';

describe('Procedural 3D Art Generators', () => {
  it('generates sculpted island, cliff, rock, and organic tree geometries', () => {
    const geometries = [
      createSculptedIslandTopGeometry(),
      createSculptedCliffUnderbellyGeometry(),
      createNaturalRockGeometry(),
      createOrganicCanopyGeometry(),
      createCurvedTrunkGeometry(),
    ];

    for (const geo of geometries) {
      expect(geo.attributes.position.count).toBeGreaterThan(20);
      expect(geo.attributes.normal.count).toBeGreaterThan(20);
      geo.dispose();
    }
  });

  it('creates GLSL waterfall and stream shader materials with time uniforms', () => {
    const wf = createWaterfallShaderMaterial();
    const stream = createStreamWaterMaterial();

    expect(wf.uniforms.uTime.value).toBe(0);
    expect(stream.uniforms.uTime.value).toBe(0);
    expect(wf.transparent).toBe(true);
    expect(stream.transparent).toBe(true);

    wf.dispose();
    stream.dispose();
  });
});
