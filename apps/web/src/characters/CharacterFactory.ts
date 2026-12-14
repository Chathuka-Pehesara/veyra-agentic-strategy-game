import * as THREE from 'three';
import {
  getCharacterAppearance,
  type CharacterAppearanceSpec,
  type CharacterId,
} from './CharacterAppearance';
import { CharacterModel, type CharacterJoints } from './CharacterModel';

/**
 * Shared procedural geometry & material caches so repeated characters
 * reuse GPU buffers and shaders (ideal for integrated GPUs & 8 GB RAM).
 */
class ResourcePool {
  private geometries = new Map<string, THREE.BufferGeometry>();
  private materials = new Map<string, THREE.Material>();

  public box(w: number, h: number, d: number): THREE.BufferGeometry {
    const key = `box:${w.toFixed(3)}:${h.toFixed(3)}:${d.toFixed(3)}`;
    let geo = this.geometries.get(key);
    if (!geo) {
      geo = new THREE.BoxGeometry(w, h, d);
      this.geometries.set(key, geo);
    }
    return geo;
  }

  public cylinder(rt: number, rb: number, h: number, seg = 10): THREE.BufferGeometry {
    const key = `cyl:${rt.toFixed(3)}:${rb.toFixed(3)}:${h.toFixed(3)}:${seg}`;
    let geo = this.geometries.get(key);
    if (!geo) {
      geo = new THREE.CylinderGeometry(rt, rb, h, seg);
      this.geometries.set(key, geo);
    }
    return geo;
  }

  public cone(r: number, h: number, seg = 8): THREE.BufferGeometry {
    const key = `cone:${r.toFixed(3)}:${h.toFixed(3)}:${seg}`;
    let geo = this.geometries.get(key);
    if (!geo) {
      geo = new THREE.ConeGeometry(r, h, seg);
      this.geometries.set(key, geo);
    }
    return geo;
  }

  public sphere(r: number, wSeg = 12, hSeg = 10): THREE.BufferGeometry {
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

  public lathe(key: string, points: Array<[number, number]>, seg = 12): THREE.BufferGeometry {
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
    radialSeg = 6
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

  public stdMat(
    color: string,
    roughness = 0.5,
    metalness = 0.25,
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

  public basicMat(color: string, opacity = 0.75): THREE.MeshBasicMaterial {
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
 * Procedural Three.js character builder using sculpted LatheGeometry, TubeGeometry,
 * and shared MaterialPool resources.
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
    const primaryMat = sharedPool.stdMat(primaryColor, 0.42, 0.28);
    const secondaryMat = sharedPool.stdMat(palette.secondary, 0.58, 0.25);
    const armorMat = sharedPool.stdMat(palette.armor, 0.28, 0.75);
    const skinMat = sharedPool.stdMat(palette.skin, 0.68, 0.04);
    const cloakMat = sharedPool.stdMat(palette.cloak, 0.72, 0.08);
    const eyeMat = sharedPool.stdMat(palette.eyeGlow, 0.18, 0.1, palette.eyeGlow, 0.95);
    const accentMat = sharedPool.stdMat(palette.accent, 0.22, 0.55, palette.accent, 0.48);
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

    const beltMesh = makeMesh(
      sharedPool.cylinder(proportions.torsoWidth * 0.46, proportions.torsoWidth * 0.48, 0.09, 10),
      armorMat,
      castShadow
    );
    pelvis.add(beltMesh);

    // Sculpted Legs & Greaves
    const thighGeo = sharedPool.cylinder(
      proportions.legThickness * 0.58,
      proportions.legThickness * 0.45,
      proportions.legLength * 0.62,
      8
    );
    const greaveGeo = sharedPool.lathe(`${spec.id}_greave`, [
      [0.01, 0],
      [proportions.legThickness * 0.65, 0.02],
      [proportions.legThickness * 0.52, proportions.legLength * 0.45],
      [0.01, proportions.legLength * 0.48],
    ]);

    const buildLeg = (xOffset: number): THREE.Group => {
      const legPivot = new THREE.Group();
      legPivot.position.set(xOffset, 0, 0);
      const thigh = makeMesh(thighGeo, secondaryMat, castShadow);
      thigh.position.y = -proportions.legLength * 0.32;
      const greave = makeMesh(greaveGeo, armorMat, castShadow);
      greave.position.y = -proportions.legLength;
      legPivot.add(thigh, greave);
      return legPivot;
    };

    const leftLeg = buildLeg(-proportions.torsoWidth * 0.26);
    const rightLeg = buildLeg(proportions.torsoWidth * 0.26);
    pelvis.add(leftLeg, rightLeg);

    if (spec.armorStyle === 'ARCANE_ROBE' || spec.armorStyle === 'ROYAL_MANTLE') {
      const skirtGeo = sharedPool.lathe(`${spec.id}_skirt`, [
        [proportions.torsoWidth * 0.42, 0.02],
        [proportions.torsoWidth * 0.56, -proportions.legLength * 0.42],
        [proportions.torsoWidth * 0.72, -proportions.legLength * 0.88],
      ]);
      const skirt = makeMesh(skirtGeo, primaryMat, castShadow);
      pelvis.add(skirt);
    }

    // Sculpted Torso (LatheGeometry hourglass/heroic V-taper)
    const torso = new THREE.Group();
    torso.position.set(0, 0.04, 0);
    pelvis.add(torso);

    const torsoGeo = sharedPool.lathe(`${spec.id}_torso`, [
      [0.01, 0],
      [proportions.torsoWidth * 0.4, 0.02],
      [proportions.torsoWidth * 0.52, proportions.torsoHeight * 0.55],
      [proportions.torsoWidth * 0.58, proportions.torsoHeight * 0.88],
      [proportions.torsoWidth * 0.35, proportions.torsoHeight],
      [0.01, proportions.torsoHeight],
    ]);
    const chestMesh = makeMesh(torsoGeo, primaryMat, castShadow);
    chestMesh.scale.set(1, 1, proportions.torsoDepth / proportions.torsoWidth);
    torso.add(chestMesh);

    // Sculpted Armor Breastplate Collar
    const collarGeo = sharedPool.lathe(`${spec.id}_collar`, [
      [proportions.torsoWidth * 0.44, proportions.torsoHeight * 0.58],
      [proportions.torsoWidth * 0.62, proportions.torsoHeight * 0.82],
      [proportions.torsoWidth * 0.42, proportions.torsoHeight * 0.98],
    ]);
    const collarMesh = makeMesh(collarGeo, armorMat, castShadow);
    collarMesh.scale.set(1, 1, proportions.torsoDepth / proportions.torsoWidth);
    torso.add(collarMesh);

    // Curved Dome Pauldrons
    const pauldronGeo = sharedPool.sphere(
      spec.armorStyle === 'HEAVY_PLATE' ? 0.125 : 0.088,
      10,
      8
    );
    const leftPauldron = makeMesh(pauldronGeo, armorMat, castShadow);
    leftPauldron.position.set(-proportions.shoulderWidth * 0.52, proportions.torsoHeight * 0.84, 0);
    leftPauldron.scale.set(1.15, 0.85, 1.1);
    const rightPauldron = makeMesh(pauldronGeo, armorMat, castShadow);
    rightPauldron.position.set(proportions.shoulderWidth * 0.52, proportions.torsoHeight * 0.84, 0);
    rightPauldron.scale.set(1.15, 0.85, 1.1);
    torso.add(leftPauldron, rightPauldron);

    // Sculpted Flowing Cloak
    const cloak = new THREE.Group();
    cloak.position.set(0, proportions.torsoHeight * 0.88, -proportions.torsoDepth * 0.46);
    const cloakGeo = sharedPool.tube(
      `${spec.id}_cloak`,
      [
        [0, 0, 0],
        [0, -0.18, -0.06],
        [0, -0.38, -0.14],
      ],
      spec.armorStyle === 'ROYAL_MANTLE' ? 0.14 : 0.1,
      8,
      6
    );
    const cloakMesh = makeMesh(cloakGeo, cloakMat, castShadow);
    cloakMesh.scale.set(1.55, 1, 0.45);
    cloak.add(cloakMesh);
    torso.add(cloak);

    // Head & Realistic Human Facial Features (neck, cranium, jaw, nose, eyes, brow)
    const head = new THREE.Group();
    head.position.set(0, proportions.torsoHeight + 0.05, 0);
    head.scale.setScalar(proportions.headScale);
    torso.add(head);

    const neck = makeMesh(sharedPool.cylinder(0.048, 0.058, 0.07, 8), skinMat, castShadow);
    neck.position.y = 0.02;
    head.add(neck);

    const headRadius = 0.115;
    const headMesh = makeMesh(sharedPool.sphere(headRadius, 12, 10), skinMat, castShadow);
    headMesh.position.y = headRadius * 1.15;
    headMesh.scale.set(0.92, 1.08, 0.96);
    head.add(headMesh);

    const jawMesh = makeMesh(sharedPool.box(0.11, 0.065, 0.1), skinMat, castShadow);
    jawMesh.position.set(0, headRadius * 0.65, 0.025);
    const noseMesh = makeMesh(sharedPool.cone(0.018, 0.042, 4), skinMat, false);
    noseMesh.position.set(0, headRadius * 1.05, headRadius * 0.98);
    noseMesh.rotation.x = Math.PI / 2;
    head.add(jawMesh, noseMesh);

    // Eyes + brow ridge
    const eyeGeo = sharedPool.sphere(0.016, 8, 6);
    const leftEye = makeMesh(eyeGeo, eyeMat, false);
    leftEye.position.set(-0.036, headRadius * 1.16, headRadius * 0.88);
    const rightEye = makeMesh(eyeGeo, eyeMat, false);
    rightEye.position.set(0.036, headRadius * 1.16, headRadius * 0.88);
    head.add(leftEye, rightEye);

    if (spec.headStyle === 'CROWNED_VISOR') {
      const crownGeo = sharedPool.lathe('crown', [
        [0.125, 0],
        [0.145, 0.05],
        [0.16, 0.09],
      ]);
      const crown = makeMesh(crownGeo, armorMat, castShadow);
      crown.position.y = headRadius * 1.4;
      head.add(crown);
      for (let i = -1; i <= 1; i++) {
        const gem = makeMesh(sharedPool.octahedron(0.036), accentMat, false);
        gem.position.set(i * 0.075, headRadius * 2.05, 0.08);
        head.add(gem);
      }
    } else if (spec.headStyle === 'HORNED_HELM') {
      const helm = makeMesh(sharedPool.sphere(0.15, 12, 8), armorMat, castShadow);
      helm.position.y = headRadius * 1.08;
      helm.scale.set(1.05, 0.92, 1.05);
      head.add(helm);

      const leftHorn = makeMesh(
        sharedPool.tube('hornL', [[0, 0, 0], [-0.08, 0.06, 0.02], [-0.14, 0.16, 0.05]], 0.024),
        accentMat,
        castShadow
      );
      leftHorn.position.set(-0.11, headRadius * 1.3, 0);
      const rightHorn = makeMesh(
        sharedPool.tube('hornR', [[0, 0, 0], [0.08, 0.06, 0.02], [0.14, 0.16, 0.05]], 0.024),
        accentMat,
        castShadow
      );
      rightHorn.position.set(0.11, headRadius * 1.3, 0);
      head.add(leftHorn, rightHorn);
    } else if (spec.headStyle === 'HOODED_COWL') {
      const cowlGeo = sharedPool.lathe('cowl', [
        [0.16, -0.02],
        [0.175, 0.08],
        [0.12, 0.2],
        [0.01, 0.27],
      ]);
      const cowl = makeMesh(cowlGeo, cloakMat, castShadow);
      cowl.position.set(0, headRadius * 0.72, -0.02);
      cowl.rotation.x = -0.15;
      head.add(cowl);
    } else if (spec.headStyle === 'MASKED_CREST') {
      const mask = makeMesh(sharedPool.cylinder(0.135, 0.11, 0.09, 10), secondaryMat, castShadow);
      mask.position.set(0, headRadius * 0.62, 0.02);
      const hood = makeMesh(sharedPool.cone(0.165, 0.22, 8), cloakMat, castShadow);
      hood.position.set(0, headRadius * 1.42, -0.03);
      hood.rotation.x = -0.25;
      head.add(mask, hood);
    }

    // Sculpted Arms & Gauntlets
    const armGeo = sharedPool.cylinder(
      proportions.armThickness * 0.54,
      proportions.armThickness * 0.42,
      proportions.armLength,
      8
    );

    const buildArm = (xOffset: number): THREE.Group => {
      const armPivot = new THREE.Group();
      armPivot.position.set(xOffset, proportions.torsoHeight * 0.82, 0);
      const armMesh = makeMesh(armGeo, primaryMat, castShadow);
      armMesh.position.y = -proportions.armLength * 0.45;
      const hand = makeMesh(sharedPool.sphere(proportions.armThickness * 0.55, 8, 6), armorMat, false);
      hand.position.y = -proportions.armLength * 0.92;
      armPivot.add(armMesh, hand);
      return armPivot;
    };

    const leftArm = buildArm(-proportions.shoulderWidth * 0.54);
    const rightArm = buildArm(proportions.shoulderWidth * 0.54);
    torso.add(leftArm, rightArm);

    const accessory = new THREE.Group();
    torso.add(accessory);

    // Distinctive Accessories & Weapons
    if (spec.accessoryStyle === 'SCEPTER_AND_CROWN') {
      const staff = makeMesh(sharedPool.cylinder(0.02, 0.02, 0.58, 8), armorMat, castShadow);
      staff.position.set(0, -proportions.armLength * 0.5, 0.16);
      staff.rotation.x = Math.PI / 2.6;
      const orb = makeMesh(sharedPool.octahedron(0.085), accentMat, false);
      orb.position.set(0, -proportions.armLength * 0.24, 0.44);
      rightArm.add(staff, orb);

      const halo = makeMesh(sharedPool.octahedron(0.075), accentMat, false);
      halo.position.set(0, proportions.torsoHeight + 0.48, 0);
      accessory.add(halo);
    } else if (spec.accessoryStyle === 'TOWER_SHIELD_AND_AXE') {
      const shield = makeMesh(sharedPool.box(0.09, 0.48, 0.34), armorMat, castShadow);
      shield.position.set(-0.08, -proportions.armLength * 0.45, 0.12);
      const shieldCore = makeMesh(sharedPool.octahedron(0.09), accentMat, false);
      shieldCore.position.set(-0.12, -proportions.armLength * 0.45, 0.12);
      leftArm.add(shield, shieldCore);

      const axeHaft = makeMesh(sharedPool.cylinder(0.022, 0.022, 0.56, 8), secondaryMat, castShadow);
      axeHaft.position.set(0, -proportions.armLength * 0.55, 0.18);
      axeHaft.rotation.x = Math.PI / 2.4;
      const axeBlade = makeMesh(sharedPool.cone(0.11, 0.2, 4), armorMat, castShadow);
      axeBlade.position.set(0, -proportions.armLength * 0.28, 0.44);
      axeBlade.rotation.z = Math.PI / 2;
      rightArm.add(axeHaft, axeBlade);
    } else if (spec.accessoryStyle === 'ARCANE_STAFF_AND_CRYSTALS') {
      const staff = makeMesh(
        sharedPool.tube('weaverStaff', [[0, -0.25, 0], [0, 0.05, 0.05], [0.02, 0.35, 0.02]], 0.02),
        secondaryMat,
        castShadow
      );
      staff.position.set(0, -proportions.armLength * 0.45, 0.16);
      staff.rotation.x = Math.PI / 3.2;
      const tip = makeMesh(sharedPool.octahedron(0.09), accentMat, false);
      tip.position.set(0, -proportions.armLength * 0.06, 0.42);
      rightArm.add(staff, tip);

      const shardA = makeMesh(sharedPool.octahedron(0.065), accentMat, false);
      shardA.position.set(-0.26, proportions.torsoHeight * 0.9, 0.08);
      const shardB = makeMesh(sharedPool.octahedron(0.065), eyeMat, false);
      shardB.position.set(0.26, proportions.torsoHeight * 0.7, -0.08);
      accessory.add(shardA, shardB);
    } else if (spec.accessoryStyle === 'TWIN_BLADES_AND_SCARF') {
      const bladeGeo = sharedPool.cone(0.032, 0.36, 4);
      const leftBlade = makeMesh(bladeGeo, accentMat, castShadow);
      leftBlade.position.set(0, -proportions.armLength * 0.76, 0.18);
      leftBlade.rotation.x = Math.PI / 2;
      const rightBlade = makeMesh(bladeGeo, accentMat, castShadow);
      rightBlade.position.set(0, -proportions.armLength * 0.76, 0.18);
      rightBlade.rotation.x = Math.PI / 2;
      leftArm.add(leftBlade);
      rightArm.add(rightBlade);

      const scarf = makeMesh(
        sharedPool.tube('striderScarf', [[0, 0, 0], [-0.08, -0.04, -0.14], [-0.14, -0.14, -0.28]], 0.038),
        accentMat,
        castShadow
      );
      scarf.position.set(0, proportions.torsoHeight * 0.92, -0.06);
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
