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

  public cylinder(rt: number, rb: number, h: number, seg = 8): THREE.BufferGeometry {
    const key = `cyl:${rt.toFixed(3)}:${rb.toFixed(3)}:${h.toFixed(3)}:${seg}`;
    let geo = this.geometries.get(key);
    if (!geo) {
      geo = new THREE.CylinderGeometry(rt, rb, h, seg);
      this.geometries.set(key, geo);
    }
    return geo;
  }

  public cone(r: number, h: number, seg = 6): THREE.BufferGeometry {
    const key = `cone:${r.toFixed(3)}:${h.toFixed(3)}:${seg}`;
    let geo = this.geometries.get(key);
    if (!geo) {
      geo = new THREE.ConeGeometry(r, h, seg);
      this.geometries.set(key, geo);
    }
    return geo;
  }

  public sphere(r: number, wSeg = 10, hSeg = 8): THREE.BufferGeometry {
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
 * Procedural Three.js character builder.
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
    const primaryMat = sharedPool.stdMat(primaryColor, 0.45, 0.3);
    const secondaryMat = sharedPool.stdMat(palette.secondary, 0.6, 0.25);
    const armorMat = sharedPool.stdMat(palette.armor, 0.32, 0.72);
    const skinMat = sharedPool.stdMat(palette.skin, 0.7, 0.05);
    const cloakMat = sharedPool.stdMat(palette.cloak, 0.75, 0.1);
    const eyeMat = sharedPool.stdMat(palette.eyeGlow, 0.2, 0.1, palette.eyeGlow, 0.9);
    const accentMat = sharedPool.stdMat(palette.accent, 0.25, 0.5, palette.accent, 0.45);
    const auraMat = sharedPool.basicMat(palette.eyeGlow, 0.72);

    // Aura ring at ground level
    const auraRing = new THREE.Mesh(sharedPool.ring(0.32, 0.44, 20), auraMat);
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.y = 0.03;
    auraRing.visible = false;
    root.add(auraRing);

    // Pelvis (center of gravity)
    const pelvis = new THREE.Group();
    pelvis.position.set(0, proportions.legLength, 0);
    root.add(pelvis);

    const waistMesh = makeMesh(
      sharedPool.box(proportions.torsoWidth * 0.9, 0.1, proportions.torsoDepth * 0.9),
      secondaryMat,
      castShadow
    );
    pelvis.add(waistMesh);

    // Legs
    const legGeo = sharedPool.cylinder(
      proportions.legThickness * 0.55,
      proportions.legThickness * 0.48,
      proportions.legLength,
      8
    );
    const bootGeo = sharedPool.box(
      proportions.legThickness * 1.1,
      0.08,
      proportions.legThickness * 1.45
    );

    const buildLeg = (xOffset: number): THREE.Group => {
      const legPivot = new THREE.Group();
      legPivot.position.set(xOffset, 0, 0);
      const legMesh = makeMesh(legGeo, secondaryMat, castShadow);
      legMesh.position.y = -proportions.legLength * 0.5;
      legPivot.add(legMesh);

      const bootMesh = makeMesh(bootGeo, armorMat, castShadow);
      bootMesh.position.set(0, -proportions.legLength + 0.04, 0.02);
      legPivot.add(bootMesh);
      return legPivot;
    };

    const leftLeg = buildLeg(-proportions.torsoWidth * 0.26);
    const rightLeg = buildLeg(proportions.torsoWidth * 0.26);
    pelvis.add(leftLeg, rightLeg);

    // Robe skirt for Weaver
    if (spec.armorStyle === 'ARCANE_ROBE') {
      const robeSkirt = makeMesh(
        sharedPool.cylinder(proportions.torsoWidth * 0.52, proportions.torsoWidth * 0.85, proportions.legLength * 0.92, 8),
        primaryMat,
        castShadow
      );
      robeSkirt.position.y = -proportions.legLength * 0.45;
      pelvis.add(robeSkirt);
    }

    // Torso
    const torso = new THREE.Group();
    torso.position.set(0, 0.05, 0);
    pelvis.add(torso);

    const chestMesh = makeMesh(
      sharedPool.box(proportions.torsoWidth, proportions.torsoHeight, proportions.torsoDepth),
      primaryMat,
      castShadow
    );
    chestMesh.position.y = proportions.torsoHeight * 0.5;
    torso.add(chestMesh);

    // Armor chestplate / trim
    const plateMesh = makeMesh(
      sharedPool.box(
        proportions.torsoWidth * 0.86,
        proportions.torsoHeight * 0.65,
        proportions.torsoDepth * 1.12
      ),
      armorMat,
      castShadow
    );
    plateMesh.position.y = proportions.torsoHeight * 0.58;
    torso.add(plateMesh);

    // Pauldrons (wider silhouette for top-down readability)
    const pauldronSize = spec.armorStyle === 'HEAVY_PLATE' ? 0.16 : 0.11;
    const pauldronGeo = sharedPool.box(pauldronSize, pauldronSize * 0.9, proportions.torsoDepth * 0.95);
    const leftPauldron = makeMesh(pauldronGeo, armorMat, castShadow);
    leftPauldron.position.set(-proportions.shoulderWidth * 0.5, proportions.torsoHeight * 0.86, 0);
    const rightPauldron = makeMesh(pauldronGeo, armorMat, castShadow);
    rightPauldron.position.set(proportions.shoulderWidth * 0.5, proportions.torsoHeight * 0.86, 0);
    torso.add(leftPauldron, rightPauldron);

    // Cloak / Mantle
    const cloak = new THREE.Group();
    cloak.position.set(0, proportions.torsoHeight * 0.9, -proportions.torsoDepth * 0.52);
    const cloakWidth =
      spec.armorStyle === 'ROYAL_MANTLE' ? proportions.shoulderWidth * 0.95 : proportions.torsoWidth * 0.95;
    const cloakLength = spec.id === 'STRIDER' ? 0.42 : 0.48;
    const cloakMesh = makeMesh(
      sharedPool.box(cloakWidth, cloakLength, 0.04),
      cloakMat,
      castShadow
    );
    cloakMesh.position.y = -cloakLength * 0.5;
    cloak.add(cloakMesh);
    torso.add(cloak);

    // Head & Facial Features
    const head = new THREE.Group();
    head.position.set(0, proportions.torsoHeight + 0.04, 0);
    head.scale.setScalar(proportions.headScale);
    torso.add(head);

    const headRadius = 0.13;
    const headMesh = makeMesh(sharedPool.sphere(headRadius, 10, 8), skinMat, castShadow);
    headMesh.position.y = headRadius * 0.9;
    head.add(headMesh);

    // Facial features: Glowing eyes + brow/jaw accent
    const eyeGeo = sharedPool.box(0.036, 0.022, 0.025);
    const leftEye = makeMesh(eyeGeo, eyeMat, false);
    leftEye.position.set(-0.042, headRadius * 0.95, headRadius * 0.88);
    const rightEye = makeMesh(eyeGeo, eyeMat, false);
    rightEye.position.set(0.042, headRadius * 0.95, headRadius * 0.88);
    head.add(leftEye, rightEye);

    if (spec.headStyle === 'CROWNED_VISOR') {
      const crownBand = makeMesh(sharedPool.cylinder(0.145, 0.135, 0.05, 8), armorMat, castShadow);
      crownBand.position.y = headRadius * 1.55;
      head.add(crownBand);
      for (let i = -1; i <= 1; i++) {
        const spike = makeMesh(sharedPool.cone(0.032, 0.09, 4), accentMat, castShadow);
        spike.position.set(i * 0.07, headRadius * 1.95, 0.06);
        head.add(spike);
      }
    } else if (spec.headStyle === 'HORNED_HELM') {
      const helm = makeMesh(sharedPool.cylinder(0.15, 0.155, 0.14, 8), armorMat, castShadow);
      helm.position.y = headRadius * 1.15;
      head.add(helm);
      const hornGeo = sharedPool.cone(0.04, 0.18, 6);
      const leftHorn = makeMesh(hornGeo, accentMat, castShadow);
      leftHorn.position.set(-0.15, headRadius * 1.55, 0);
      leftHorn.rotation.z = 0.6;
      const rightHorn = makeMesh(hornGeo, accentMat, castShadow);
      rightHorn.position.set(0.15, headRadius * 1.55, 0);
      rightHorn.rotation.z = -0.6;
      head.add(leftHorn, rightHorn);
    } else if (spec.headStyle === 'HOODED_COWL') {
      const cowl = makeMesh(sharedPool.cone(0.19, 0.26, 6), cloakMat, castShadow);
      cowl.position.set(0, headRadius * 1.35, -0.02);
      cowl.rotation.x = -0.18;
      head.add(cowl);
    } else if (spec.headStyle === 'MASKED_CREST') {
      const mask = makeMesh(sharedPool.box(0.22, 0.09, 0.16), secondaryMat, castShadow);
      mask.position.set(0, headRadius * 0.55, 0.04);
      const hood = makeMesh(sharedPool.cone(0.17, 0.2, 6), cloakMat, castShadow);
      hood.position.set(0, headRadius * 1.4, -0.03);
      hood.rotation.x = -0.25;
      head.add(mask, hood);
    }

    // Arms
    const armGeo = sharedPool.cylinder(
      proportions.armThickness * 0.55,
      proportions.armThickness * 0.45,
      proportions.armLength,
      8
    );

    const buildArm = (xOffset: number): THREE.Group => {
      const armPivot = new THREE.Group();
      armPivot.position.set(xOffset, proportions.torsoHeight * 0.82, 0);
      const armMesh = makeMesh(armGeo, primaryMat, castShadow);
      armMesh.position.y = -proportions.armLength * 0.45;
      armPivot.add(armMesh);
      return armPivot;
    };

    const leftArm = buildArm(-proportions.shoulderWidth * 0.52);
    const rightArm = buildArm(proportions.shoulderWidth * 0.52);
    torso.add(leftArm, rightArm);

    // Floating / Orbiting Accessory Pivot
    const accessory = new THREE.Group();
    torso.add(accessory);

    // Distinctive Accessories & Weapons
    if (spec.accessoryStyle === 'SCEPTER_AND_CROWN') {
      const staff = makeMesh(sharedPool.cylinder(0.022, 0.022, 0.55, 6), armorMat, castShadow);
      staff.position.set(0, -proportions.armLength * 0.5, 0.16);
      staff.rotation.x = Math.PI / 2.6;
      const orb = makeMesh(sharedPool.octahedron(0.08), accentMat, false);
      orb.position.set(0, -proportions.armLength * 0.25, 0.42);
      rightArm.add(staff, orb);

      const halo = makeMesh(sharedPool.octahedron(0.08), accentMat, false);
      halo.position.set(0, proportions.torsoHeight + 0.46, 0);
      accessory.add(halo);
    } else if (spec.accessoryStyle === 'TOWER_SHIELD_AND_AXE') {
      const shield = makeMesh(sharedPool.box(0.1, 0.48, 0.34), armorMat, castShadow);
      shield.position.set(-0.08, -proportions.armLength * 0.45, 0.12);
      const shieldCore = makeMesh(sharedPool.box(0.12, 0.18, 0.14), accentMat, false);
      shieldCore.position.set(-0.09, -proportions.armLength * 0.45, 0.12);
      leftArm.add(shield, shieldCore);

      const axeHaft = makeMesh(sharedPool.cylinder(0.025, 0.025, 0.54, 6), secondaryMat, castShadow);
      axeHaft.position.set(0, -proportions.armLength * 0.55, 0.18);
      axeHaft.rotation.x = Math.PI / 2.4;
      const axeBlade = makeMesh(sharedPool.box(0.04, 0.2, 0.16), armorMat, castShadow);
      axeBlade.position.set(0, -proportions.armLength * 0.3, 0.42);
      rightArm.add(axeHaft, axeBlade);
    } else if (spec.accessoryStyle === 'ARCANE_STAFF_AND_CRYSTALS') {
      const staff = makeMesh(sharedPool.cylinder(0.02, 0.025, 0.68, 6), secondaryMat, castShadow);
      staff.position.set(0, -proportions.armLength * 0.4, 0.14);
      staff.rotation.x = Math.PI / 3;
      const tip = makeMesh(sharedPool.octahedron(0.09), accentMat, false);
      tip.position.set(0, -proportions.armLength * 0.08, 0.44);
      rightArm.add(staff, tip);

      const shardA = makeMesh(sharedPool.octahedron(0.065), accentMat, false);
      shardA.position.set(-0.26, proportions.torsoHeight * 0.9, 0.08);
      const shardB = makeMesh(sharedPool.octahedron(0.065), eyeMat, false);
      shardB.position.set(0.26, proportions.torsoHeight * 0.7, -0.08);
      accessory.add(shardA, shardB);
    } else if (spec.accessoryStyle === 'TWIN_BLADES_AND_SCARF') {
      const bladeGeo = sharedPool.box(0.025, 0.06, 0.36);
      const leftBlade = makeMesh(bladeGeo, accentMat, castShadow);
      leftBlade.position.set(0, -proportions.armLength * 0.72, 0.18);
      const rightBlade = makeMesh(bladeGeo, accentMat, castShadow);
      rightBlade.position.set(0, -proportions.armLength * 0.72, 0.18);
      leftArm.add(leftBlade);
      rightArm.add(rightBlade);

      const scarf = makeMesh(sharedPool.box(0.22, 0.08, 0.28), accentMat, castShadow);
      scarf.position.set(0, proportions.torsoHeight * 0.95, -0.08);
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
