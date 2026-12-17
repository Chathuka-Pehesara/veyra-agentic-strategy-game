import * as THREE from 'three';
import {
  getCharacterAppearance,
  type CharacterAppearanceSpec,
  type CharacterId,
} from './CharacterAppearance';
import { CharacterModel, type CharacterJoints } from './CharacterModel';

function createToonGradientMap(): THREE.DataTexture {
  const colors = new Uint8Array([95, 155, 215, 255]);
  const tex = new THREE.DataTexture(colors, 4, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

const TOON_GRADIENT = createToonGradientMap();

/**
 * Shared procedural geometry & cel-shaded material caches so all 40+ troops
 * reuse GPU buffers and shaders effortlessly on integrated GPUs.
 */
class ResourcePool {
  private geometries = new Map<string, THREE.BufferGeometry>();
  private materials = new Map<string, THREE.Material>();

  public capsule(r: number, len: number, capSeg = 6, radSeg = 10): THREE.BufferGeometry {
    const key = `cap:${r.toFixed(3)}:${len.toFixed(3)}:${capSeg}:${radSeg}`;
    let geo = this.geometries.get(key);
    if (!geo) {
      geo = new THREE.CapsuleGeometry(r, len, capSeg, radSeg);
      this.geometries.set(key, geo);
    }
    return geo;
  }

  public cylinder(rt: number, rb: number, h: number, seg = 12): THREE.BufferGeometry {
    const key = `cyl:${rt.toFixed(3)}:${rb.toFixed(3)}:${h.toFixed(3)}:${seg}`;
    let geo = this.geometries.get(key);
    if (!geo) {
      geo = new THREE.CylinderGeometry(rt, rb, h, seg);
      this.geometries.set(key, geo);
    }
    return geo;
  }

  public cone(r: number, h: number, seg = 10): THREE.BufferGeometry {
    const key = `cone:${r.toFixed(3)}:${h.toFixed(3)}:${seg}`;
    let geo = this.geometries.get(key);
    if (!geo) {
      geo = new THREE.ConeGeometry(r, h, seg);
      this.geometries.set(key, geo);
    }
    return geo;
  }

  public sphere(r: number, wSeg = 14, hSeg = 12): THREE.BufferGeometry {
    const key = `sph:${r.toFixed(3)}:${wSeg}:${hSeg}`;
    let geo = this.geometries.get(key);
    if (!geo) {
      geo = new THREE.SphereGeometry(r, wSeg, hSeg);
      this.geometries.set(key, geo);
    }
    return geo;
  }

  public octahedron(r: number): THREE.BufferGeometry {
    const key = `oct:${r.toFixed(3)}`;
    let geo = this.geometries.get(key);
    if (!geo) {
      geo = new THREE.OctahedronGeometry(r, 0);
      this.geometries.set(key, geo);
    }
    return geo;
  }

  public ring(inner: number, outer: number, seg = 20): THREE.BufferGeometry {
    const key = `ring:${inner.toFixed(3)}:${outer.toFixed(3)}:${seg}`;
    let geo = this.geometries.get(key);
    if (!geo) {
      geo = new THREE.RingGeometry(inner, outer, seg);
      this.geometries.set(key, geo);
    }
    return geo;
  }

  public lathe(key: string, points: Array<[number, number]>, seg = 14): THREE.BufferGeometry {
    const fullKey = `lathe:${key}:${seg}`;
    let geo = this.geometries.get(fullKey);
    if (!geo) {
      const vecs = points.map(([x, y]) => new THREE.Vector2(x, y));
      geo = new THREE.LatheGeometry(vecs, seg);
      this.geometries.set(fullKey, geo);
    }
    return geo;
  }

  public tube(
    key: string,
    points: Array<[number, number, number]>,
    radius: number,
    tubularSeg = 10,
    radialSeg = 8
  ): THREE.BufferGeometry {
    const fullKey = `tube:${key}:${radius.toFixed(3)}`;
    let geo = this.geometries.get(fullKey);
    if (!geo) {
      const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
      geo = new THREE.TubeGeometry(curve, tubularSeg, radius, radialSeg, false);
      this.geometries.set(fullKey, geo);
    }
    return geo;
  }

  public toonMat(
    color: string,
    emissive?: string,
    emissiveIntensity = 0
  ): THREE.MeshToonMaterial {
    const key = `toon:${color}:${emissive ?? 'none'}:${emissiveIntensity}`;
    let mat = this.materials.get(key) as THREE.MeshToonMaterial | undefined;
    if (!mat) {
      mat = new THREE.MeshToonMaterial({
        color,
        gradientMap: TOON_GRADIENT,
        ...(emissive ? { emissive: new THREE.Color(emissive), emissiveIntensity } : {}),
      });
      this.materials.set(key, mat);
    }
    return mat;
  }

  public stdMat(
    color: string,
    roughness = 0.35,
    metalness = 0.65,
    emissive?: string,
    emissiveIntensity = 0
  ): THREE.MeshStandardMaterial {
    const key = `std:${color}:${roughness}:${metalness}:${emissive ?? 'none'}:${emissiveIntensity}`;
    let mat = this.materials.get(key) as THREE.MeshStandardMaterial | undefined;
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({
        color,
        roughness,
        metalness,
        ...(emissive ? { emissive: new THREE.Color(emissive), emissiveIntensity } : {}),
      });
      this.materials.set(key, mat);
    }
    return mat;
  }

  public basicMat(color: string, opacity = 0.85): THREE.MeshBasicMaterial {
    const key = `basic:${color}:${opacity}`;
    let mat = this.materials.get(key) as THREE.MeshBasicMaterial | undefined;
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({
        color,
        transparent: opacity < 1,
        opacity,
        side: THREE.DoubleSide,
      });
      this.materials.set(key, mat);
    }
    return mat;
  }

  public get stats(): { geometryCount: number; materialCount: number } {
    return {
      geometryCount: this.geometries.size,
      materialCount: this.materials.size,
    };
  }
}

const sharedPool = new ResourcePool();

function makeMesh(
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  castShadow: boolean
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = castShadow;
  m.receiveShadow = false;
  return m;
}

/**
 * Cute Chibi Toon-Shaded Three.js Character Builder.
 */
export class CharacterFactory {
  public static get poolStats(): { geometryCount: number; materialCount: number } {
    return sharedPool.stats;
  }

  public static create(
    id: CharacterId,
    options: { castShadow?: boolean; teamTint?: string } = {}
  ): CharacterModel {
    const spec = getCharacterAppearance(id);
    const castShadow = options.castShadow ?? true;
    const joints = CharacterFactory.buildRig(spec, castShadow, options.teamTint);
    const model = new CharacterModel(spec, joints);
    model.resetPose();
    return model;
  }

  private static buildRig(
    spec: CharacterAppearanceSpec,
    castShadow: boolean,
    teamTint?: string
  ): CharacterJoints {
    const { palette, proportions } = spec;
    const root = new THREE.Group();
    root.scale.setScalar(proportions.overallScale);

    const primaryColor = teamTint ?? palette.primary;
    const primaryMat = sharedPool.toonMat(primaryColor);
    const secondaryMat = sharedPool.toonMat(palette.secondary);
    const armorMat = sharedPool.stdMat(palette.armor, 0.28, 0.65);
    const skinMat = sharedPool.toonMat(palette.skin);
    const cloakMat = sharedPool.toonMat(palette.cloak);
    const hairMat = sharedPool.toonMat(palette.hair);
    const irisMat = sharedPool.basicMat('#0f172a', 1);
    const eyeGlowMat = sharedPool.toonMat(palette.eyeGlow, palette.eyeGlow, 0.55);
    const catchlightMat = sharedPool.basicMat('#ffffff', 1);
    const blushMat = sharedPool.basicMat('#fda4af', 0.72);
    const accentMat = sharedPool.stdMat(palette.accent, 0.22, 0.5, palette.accent, 0.45);
    const auraMat = sharedPool.basicMat(palette.eyeGlow, 0.75);

    const auraRing = new THREE.Mesh(sharedPool.ring(0.32, 0.44, 20), auraMat);
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.y = 0.03;
    auraRing.visible = false;
    root.add(auraRing);

    // Pelvis
    const pelvis = new THREE.Group();
    pelvis.position.set(0, proportions.legLength, 0);
    root.add(pelvis);

    // Rounded Chibi Legs & Boots (CapsuleGeometry)
    const legGeo = sharedPool.capsule(
      proportions.legThickness * 0.62,
      Math.max(0.06, proportions.legLength * 0.48),
      6,
      10
    );
    const bootGeo = sharedPool.capsule(proportions.legThickness * 0.68, 0.06, 6, 10);

    const buildLeg = (xOffset: number): THREE.Group => {
      const legPivot = new THREE.Group();
      legPivot.position.set(xOffset, 0, 0);
      const legMesh = makeMesh(legGeo, secondaryMat, castShadow);
      legMesh.position.y = -proportions.legLength * 0.42;
      const bootMesh = makeMesh(bootGeo, armorMat, castShadow);
      bootMesh.position.set(0, -proportions.legLength + 0.05, 0.025);
      bootMesh.rotation.x = Math.PI / 2.2;
      legPivot.add(legMesh, bootMesh);
      return legPivot;
    };

    const leftLeg = buildLeg(-proportions.torsoWidth * 0.27);
    const rightLeg = buildLeg(proportions.torsoWidth * 0.27);
    pelvis.add(leftLeg, rightLeg);

    // Cute Flared Tunic / Skirt
    const tunicGeo = sharedPool.lathe(`${spec.id}_tunic`, [
      [proportions.torsoWidth * 0.36, 0.04],
      [proportions.torsoWidth * 0.56, -0.06],
      [proportions.torsoWidth * 0.66, -proportions.legLength * 0.48],
    ]);
    const tunic = makeMesh(tunicGeo, primaryMat, castShadow);
    pelvis.add(tunic);

    // Rounded Torso (smooth Lathe belly/chest)
    const torso = new THREE.Group();
    torso.position.set(0, 0.02, 0);
    pelvis.add(torso);

    const torsoGeo = sharedPool.lathe(`${spec.id}_chibiTorso`, [
      [0.01, 0],
      [proportions.torsoWidth * 0.48, 0.03],
      [proportions.torsoWidth * 0.55, proportions.torsoHeight * 0.45],
      [proportions.torsoWidth * 0.46, proportions.torsoHeight * 0.9],
      [0.01, proportions.torsoHeight],
    ]);
    const chestMesh = makeMesh(torsoGeo, primaryMat, castShadow);
    chestMesh.scale.set(1, 1, proportions.torsoDepth / proportions.torsoWidth);
    torso.add(chestMesh);

    // Cute Gold/Steel Belt & Collar Trim
    const beltMesh = makeMesh(
      sharedPool.cylinder(proportions.torsoWidth * 0.48, proportions.torsoWidth * 0.52, 0.055, 12),
      armorMat,
      castShadow
    );
    beltMesh.position.y = 0.04;
    beltMesh.scale.set(1, 1, proportions.torsoDepth / proportions.torsoWidth);
    torso.add(beltMesh);

    // Rounded Shoulder Pauldrons
    const pauldronGeo = sharedPool.sphere(
      spec.armorStyle === 'HEAVY_PLATE' ? 0.095 : 0.072,
      10,
      8
    );
    const leftPauldron = makeMesh(pauldronGeo, armorMat, castShadow);
    leftPauldron.position.set(-proportions.shoulderWidth * 0.48, proportions.torsoHeight * 0.78, 0);
    const rightPauldron = makeMesh(pauldronGeo, armorMat, castShadow);
    rightPauldron.position.set(proportions.shoulderWidth * 0.48, proportions.torsoHeight * 0.78, 0);
    torso.add(leftPauldron, rightPauldron);

    // Smooth Flowing Cape
    const cloak = new THREE.Group();
    cloak.position.set(0, proportions.torsoHeight * 0.86, -proportions.torsoDepth * 0.45);
    const cloakGeo = sharedPool.tube(
      `${spec.id}_chibiCloak`,
      [
        [0, 0, 0],
        [0, -0.14, -0.06],
        [0, -0.32, -0.14],
      ],
      spec.armorStyle === 'ROYAL_MANTLE' ? 0.13 : 0.095,
      8,
      8
    );
    const cloakMesh = makeMesh(cloakGeo, cloakMat, castShadow);
    cloakMesh.scale.set(1.5, 1, 0.42);
    cloak.add(cloakMesh);
    torso.add(cloak);

    // Expressive Cute Chibi Head
    const head = new THREE.Group();
    head.position.set(0, proportions.torsoHeight + 0.01, 0);
    head.scale.setScalar(proportions.headScale);
    torso.add(head);

    const headRadius = 0.185;
    const headMesh = makeMesh(sharedPool.sphere(headRadius, 16, 14), skinMat, castShadow);
    headMesh.position.y = headRadius * 0.96;
    headMesh.scale.set(1.06, 0.96, 0.98);
    head.add(headMesh);

    // Big Expressive Eyes (Dark Iris + Colored Glow + White Catchlight) + Rosy Cheeks
    const eyeIrisGeo = sharedPool.sphere(0.032, 10, 8);
    const eyeCatchGeo = sharedPool.sphere(0.011, 6, 6);
    const blushGeo = sharedPool.sphere(0.026, 8, 6);

    [-1, 1].forEach((side) => {
      const x = side * 0.068;
      const iris = makeMesh(eyeIrisGeo, irisMat, false);
      iris.position.set(x, headRadius * 0.94, headRadius * 0.9);
      iris.scale.set(0.9, 1.18, 0.45);

      const glow = makeMesh(sharedPool.sphere(0.018, 8, 6), eyeGlowMat, false);
      glow.position.set(x, headRadius * 0.88, headRadius * 0.93);
      glow.scale.set(1, 0.8, 0.4);

      const catchlight = makeMesh(eyeCatchGeo, catchlightMat, false);
      catchlight.position.set(x + 0.011, headRadius * 1.0, headRadius * 0.95);

      const blush = makeMesh(blushGeo, blushMat, false);
      blush.position.set(side * 0.105, headRadius * 0.74, headRadius * 0.84);
      blush.scale.set(1.2, 0.65, 0.35);

      head.add(iris, glow, catchlight, blush);
    });

    // Stylized Hair Bangs framing the forehead
    const hairTop = makeMesh(sharedPool.sphere(headRadius * 1.02, 14, 10), hairMat, castShadow);
    hairTop.position.set(0, headRadius * 1.06, -0.02);
    hairTop.scale.set(1.06, 0.92, 1.02);
    head.add(hairTop);

    const bangGeo = sharedPool.capsule(0.036, 0.06, 4, 8);
    [-0.08, 0, 0.08].forEach((bx, idx) => {
      const bang = makeMesh(bangGeo, hairMat, false);
      bang.position.set(bx, headRadius * 1.38, headRadius * 0.78);
      bang.rotation.set(0.65, 0, (idx - 1) * 0.28);
      head.add(bang);
    });

    // Headgear per Character
    if (spec.headStyle === 'CROWNED_VISOR') {
      const crownGeo = sharedPool.lathe('chibiCrown', [
        [0.12, 0],
        [0.14, 0.05],
        [0.155, 0.085],
      ]);
      const crown = makeMesh(crownGeo, armorMat, castShadow);
      crown.position.y = headRadius * 1.72;
      head.add(crown);
      const gem = makeMesh(sharedPool.octahedron(0.042), eyeGlowMat, false);
      gem.position.set(0, headRadius * 2.02, 0.12);
      head.add(gem);
    } else if (spec.headStyle === 'HORNED_HELM') {
      const helm = makeMesh(sharedPool.sphere(headRadius * 1.06, 14, 10), armorMat, castShadow);
      helm.position.set(0, headRadius * 1.15, -0.01);
      helm.scale.set(1.04, 0.85, 1.02);
      head.add(helm);

      const leftHorn = makeMesh(
        sharedPool.tube('chibiHornL', [[0, 0, 0], [-0.07, 0.06, 0.02], [-0.11, 0.14, 0.04]], 0.026),
        accentMat,
        castShadow
      );
      leftHorn.position.set(-0.14, headRadius * 1.45, 0);
      const rightHorn = makeMesh(
        sharedPool.tube('chibiHornR', [[0, 0, 0], [0.07, 0.06, 0.02], [0.11, 0.14, 0.04]], 0.026),
        accentMat,
        castShadow
      );
      rightHorn.position.set(0.14, headRadius * 1.45, 0);
      head.add(leftHorn, rightHorn);
    } else if (spec.headStyle === 'HOODED_COWL') {
      const hoodGeo = sharedPool.lathe('chibiHood', [
        [0.21, -0.04],
        [0.22, 0.1],
        [0.16, 0.24],
        [0.01, 0.34],
      ]);
      const hood = makeMesh(hoodGeo, cloakMat, castShadow);
      hood.position.set(0, headRadius * 0.92, -0.04);
      hood.rotation.x = -0.22;
      head.add(hood);
    } else if (spec.headStyle === 'MASKED_CREST') {
      const cap = makeMesh(sharedPool.sphere(headRadius * 1.04, 14, 10), cloakMat, castShadow);
      cap.position.set(0, headRadius * 1.18, -0.02);
      cap.scale.set(1.04, 0.78, 1.04);
      const crest = makeMesh(sharedPool.capsule(0.028, 0.12, 4, 8), accentMat, castShadow);
      crest.position.set(0, headRadius * 1.88, -0.03);
      crest.rotation.x = -0.35;
      head.add(cap, crest);
    }

    // Soft Capsule Arms & Rounded Hands
    const armGeo = sharedPool.capsule(
      proportions.armThickness * 0.65,
      Math.max(0.06, proportions.armLength * 0.55),
      6,
      10
    );

    const buildArm = (xOffset: number): THREE.Group => {
      const armPivot = new THREE.Group();
      armPivot.position.set(xOffset, proportions.torsoHeight * 0.76, 0);
      const armMesh = makeMesh(armGeo, primaryMat, castShadow);
      armMesh.position.y = -proportions.armLength * 0.45;
      const hand = makeMesh(sharedPool.sphere(proportions.armThickness * 0.72, 10, 8), skinMat, false);
      hand.position.y = -proportions.armLength * 0.92;
      armPivot.add(armMesh, hand);
      return armPivot;
    };

    const leftArm = buildArm(-proportions.shoulderWidth * 0.52);
    const rightArm = buildArm(proportions.shoulderWidth * 0.52);
    torso.add(leftArm, rightArm);

    const accessory = new THREE.Group();
    torso.add(accessory);

    // Cute Stylized Weapons & Accessories
    if (spec.accessoryStyle === 'SCEPTER_AND_CROWN') {
      const staff = makeMesh(sharedPool.capsule(0.018, 0.44, 4, 8), armorMat, castShadow);
      staff.position.set(0, -proportions.armLength * 0.45, 0.15);
      staff.rotation.x = Math.PI / 2.6;
      const orb = makeMesh(sharedPool.octahedron(0.075), eyeGlowMat, false);
      orb.position.set(0, -proportions.armLength * 0.2, 0.38);
      rightArm.add(staff, orb);
    } else if (spec.accessoryStyle === 'TOWER_SHIELD_AND_AXE') {
      const shield = makeMesh(sharedPool.capsule(0.14, 0.16, 6, 10), armorMat, castShadow);
      shield.position.set(-0.08, -proportions.armLength * 0.45, 0.11);
      shield.scale.set(0.35, 1.0, 1.0);
      const boss = makeMesh(sharedPool.sphere(0.055, 8, 8), accentMat, false);
      boss.position.set(-0.13, -proportions.armLength * 0.45, 0.11);
      leftArm.add(shield, boss);

      const haft = makeMesh(sharedPool.capsule(0.018, 0.44, 4, 8), secondaryMat, castShadow);
      haft.position.set(0, -proportions.armLength * 0.5, 0.16);
      haft.rotation.x = Math.PI / 2.4;
      const blade = makeMesh(sharedPool.cone(0.095, 0.16, 6), armorMat, castShadow);
      blade.position.set(0, -proportions.armLength * 0.26, 0.38);
      blade.rotation.z = Math.PI / 2;
      rightArm.add(haft, blade);
    } else if (spec.accessoryStyle === 'ARCANE_STAFF_AND_CRYSTALS') {
      const bow = makeMesh(
        sharedPool.tube('chibiBow', [[0, -0.22, 0.05], [0, 0, 0.18], [0, 0.22, 0.05]], 0.02),
        armorMat,
        castShadow
      );
      bow.position.set(-0.04, -proportions.armLength * 0.45, 0.1);
      leftArm.add(bow);

      const quiver = makeMesh(sharedPool.capsule(0.045, 0.18, 4, 8), armorMat, castShadow);
      quiver.position.set(0.08, proportions.torsoHeight * 0.55, -0.14);
      quiver.rotation.z = -0.35;
      accessory.add(quiver);
    } else if (spec.accessoryStyle === 'TWIN_BLADES_AND_SCARF') {
      const bladeGeo = sharedPool.capsule(0.02, 0.24, 4, 8);
      const sword = makeMesh(bladeGeo, armorMat, castShadow);
      sword.position.set(0, -proportions.armLength * 0.72, 0.16);
      sword.rotation.x = Math.PI / 2.1;
      rightArm.add(sword);

      const scarf = makeMesh(
        sharedPool.tube('chibiScarf', [[0, 0, 0], [-0.07, -0.04, -0.12], [-0.12, -0.12, -0.22]], 0.036),
        accentMat,
        castShadow
      );
      scarf.position.set(0, proportions.torsoHeight * 0.9, -0.05);
      accessory.add(scarf);
    }

    return {
      root,
      pelvis,
      torso,
      head,
      leftArm,
      rightArm,
      leftLeg,
      rightLeg,
      cloak,
      accessory,
      auraRing,
    };
  }
}
