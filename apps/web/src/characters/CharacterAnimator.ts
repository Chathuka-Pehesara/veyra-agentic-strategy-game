import * as THREE from 'three';
import type { CharacterAnimationName } from './CharacterAppearance';
import type { CharacterModel } from './CharacterModel';

/**
 * Procedural skeletal-pivot animator with zero per-frame object allocations.
 * Drives idle, walk, ability, and victory animations on a CharacterModel.
 */
export class CharacterAnimator {
  private readonly model: CharacterModel;
  private readonly phaseOffset: number;

  constructor(model: CharacterModel, phaseOffset = 0) {
    this.model = model;
    this.phaseOffset = phaseOffset;
  }

  public update(
    elapsedTime: number,
    delta: number,
    animation: CharacterAnimationName,
    isSelected = false
  ): void {
    const t = elapsedTime + this.phaseOffset;
    const { joints, appearance } = this.model;
    const basePelvisY = appearance.proportions.legLength + (isSelected ? 0.06 : 0);
    const lerpFactor = Math.min(1, delta * 10);

    if (animation === 'walk') {
      const stride = Math.sin(t * 10);
      const bounce = Math.abs(Math.cos(t * 10)) * 0.06;

      joints.pelvis.position.y = THREE.MathUtils.lerp(
        joints.pelvis.position.y,
        basePelvisY + bounce,
        lerpFactor
      );
      joints.torso.rotation.x = THREE.MathUtils.lerp(joints.torso.rotation.x, 0.16, lerpFactor);
      joints.torso.rotation.y = stride * 0.12;
      joints.head.rotation.x = THREE.MathUtils.lerp(joints.head.rotation.x, -0.08, lerpFactor);

      joints.leftLeg.rotation.x = stride * 0.65;
      joints.rightLeg.rotation.x = -stride * 0.65;
      joints.leftArm.rotation.x = -stride * 0.55;
      joints.rightArm.rotation.x = stride * 0.55;
      joints.leftArm.rotation.z = 0.12;
      joints.rightArm.rotation.z = -0.12;

      joints.cloak.rotation.x = 0.35 + Math.abs(stride) * 0.18;
      joints.accessory.rotation.y += delta * 1.4;
      joints.auraRing.visible = false;
      return;
    }

    if (animation === 'ability') {
      const pulse = 0.5 + 0.5 * Math.sin(t * 7);
      joints.pelvis.position.y = THREE.MathUtils.lerp(
        joints.pelvis.position.y,
        basePelvisY + 0.14 + pulse * 0.04,
        lerpFactor
      );
      joints.torso.rotation.x = THREE.MathUtils.lerp(joints.torso.rotation.x, -0.12, lerpFactor);
      joints.torso.rotation.y = THREE.MathUtils.lerp(joints.torso.rotation.y, 0, lerpFactor);
      joints.head.rotation.x = THREE.MathUtils.lerp(joints.head.rotation.x, -0.18, lerpFactor);

      joints.leftLeg.rotation.x = THREE.MathUtils.lerp(joints.leftLeg.rotation.x, -0.15, lerpFactor);
      joints.rightLeg.rotation.x = THREE.MathUtils.lerp(joints.rightLeg.rotation.x, 0.18, lerpFactor);
      joints.leftArm.rotation.x = THREE.MathUtils.lerp(joints.leftArm.rotation.x, -0.95, lerpFactor);
      joints.rightArm.rotation.x = THREE.MathUtils.lerp(
        joints.rightArm.rotation.x,
        -1.45 - pulse * 0.15,
        lerpFactor
      );
      joints.leftArm.rotation.z = 0.35;
      joints.rightArm.rotation.z = -0.25;

      joints.cloak.rotation.x = 0.45 + pulse * 0.2;
      joints.accessory.rotation.y += delta * 5.5;
      joints.accessory.position.y = Math.sin(t * 6) * 0.05;

      joints.auraRing.visible = true;
      const ringScale = 1 + ((t * 1.6) % 1) * 0.95;
      joints.auraRing.scale.set(ringScale, ringScale, 1);
      return;
    }

    if (animation === 'victory') {
      const hop = Math.abs(Math.sin(t * 5.2)) * 0.2;
      const wave = Math.sin(t * 8) * 0.15;

      joints.pelvis.position.y = THREE.MathUtils.lerp(
        joints.pelvis.position.y,
        basePelvisY + hop,
        lerpFactor
      );
      joints.torso.rotation.x = THREE.MathUtils.lerp(joints.torso.rotation.x, -0.08, lerpFactor);
      joints.torso.rotation.y = Math.sin(t * 2.6) * 0.25;
      joints.head.rotation.x = THREE.MathUtils.lerp(joints.head.rotation.x, -0.15, lerpFactor);

      joints.leftLeg.rotation.x = -hop * 1.1;
      joints.rightLeg.rotation.x = hop * 0.8;
      joints.leftArm.rotation.x = THREE.MathUtils.lerp(joints.leftArm.rotation.x, -2.35 + wave, lerpFactor);
      joints.rightArm.rotation.x = THREE.MathUtils.lerp(joints.rightArm.rotation.x, -2.35 - wave, lerpFactor);
      joints.leftArm.rotation.z = 0.4;
      joints.rightArm.rotation.z = -0.4;

      joints.cloak.rotation.x = 0.28 + hop * 1.4;
      joints.accessory.rotation.y += delta * 3.8;
      joints.accessory.position.y = hop * 0.25;

      joints.auraRing.visible = true;
      const ringScale = 1.15 + Math.sin(t * 5.2) * 0.2;
      joints.auraRing.scale.set(ringScale, ringScale, 1);
      return;
    }

    // Default: idle animation
    const breath = Math.sin(t * 2.2);
    joints.pelvis.position.y = THREE.MathUtils.lerp(
      joints.pelvis.position.y,
      basePelvisY + breath * 0.018,
      lerpFactor
    );
    joints.torso.rotation.x = THREE.MathUtils.lerp(joints.torso.rotation.x, breath * 0.03, lerpFactor);
    joints.torso.rotation.y = THREE.MathUtils.lerp(joints.torso.rotation.y, 0, lerpFactor);
    joints.head.rotation.x = THREE.MathUtils.lerp(joints.head.rotation.x, 0, lerpFactor);
    joints.head.rotation.y = Math.sin(t * 0.9) * 0.1;

    joints.leftLeg.rotation.x = THREE.MathUtils.lerp(joints.leftLeg.rotation.x, 0, lerpFactor);
    joints.rightLeg.rotation.x = THREE.MathUtils.lerp(joints.rightLeg.rotation.x, 0, lerpFactor);
    joints.leftArm.rotation.x = THREE.MathUtils.lerp(joints.leftArm.rotation.x, breath * 0.05, lerpFactor);
    joints.rightArm.rotation.x = THREE.MathUtils.lerp(joints.rightArm.rotation.x, -breath * 0.05, lerpFactor);
    joints.leftArm.rotation.z = 0.12 + breath * 0.02;
    joints.rightArm.rotation.z = -0.12 - breath * 0.02;

    joints.cloak.rotation.x = 0.12 + Math.sin(t * 1.8) * 0.04;
    joints.accessory.rotation.y += delta * 1.1;
    joints.accessory.position.y = Math.sin(t * 2.6) * 0.025;
    joints.auraRing.visible = false;
  }
}
