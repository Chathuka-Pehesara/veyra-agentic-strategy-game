import * as THREE from 'three';
import type { CharacterAppearanceSpec } from './CharacterAppearance';

export interface CharacterJoints {
  root: THREE.Group;
  pelvis: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  cloak: THREE.Group;
  accessory: THREE.Group;
  auraRing: THREE.Mesh;
}

/**
 * Encapsulates an articulated procedural Three.js character rig
 * built by CharacterFactory and animated by CharacterAnimator.
 */
export class CharacterModel {
  public readonly appearance: CharacterAppearanceSpec;
  public readonly joints: CharacterJoints;
  public readonly root: THREE.Group;

  constructor(appearance: CharacterAppearanceSpec, joints: CharacterJoints) {
    this.appearance = appearance;
    this.joints = joints;
    this.root = joints.root;
  }

  /**
   * Resets all joint transforms to their neutral bind pose.
   */
  public resetPose(): void {
    const { pelvis, torso, head, leftArm, rightArm, leftLeg, rightLeg, cloak, accessory, auraRing } =
      this.joints;

    pelvis.position.set(0, this.appearance.proportions.legLength, 0);
    pelvis.rotation.set(0, 0, 0);
    torso.rotation.set(0, 0, 0);
    head.rotation.set(0, 0, 0);
    leftArm.rotation.set(0, 0, 0.1);
    rightArm.rotation.set(0, 0, -0.1);
    leftLeg.rotation.set(0, 0, 0);
    rightLeg.rotation.set(0, 0, 0);
    cloak.rotation.set(0.12, 0, 0);
    accessory.rotation.set(0, 0, 0);
    accessory.position.set(0, 0, 0);
    auraRing.visible = false;
    auraRing.scale.set(1, 1, 1);
  }
}
