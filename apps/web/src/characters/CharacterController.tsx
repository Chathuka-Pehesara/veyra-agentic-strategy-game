'use client';

import { useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { CharacterAnimationName, CharacterId } from './CharacterAppearance';
import { CharacterAnimator } from './CharacterAnimator';
import { CharacterFactory } from './CharacterFactory';

export interface CharacterControllerProps {
  characterId: CharacterId;
  targetX: number;
  targetY: number;
  targetZ: number;
  animation: CharacterAnimationName;
  isSelected?: boolean;
  isHovered?: boolean;
  castShadow?: boolean;
  teamTint?: string;
  turntableRotate?: boolean;
  facingY?: number;
  onSelect?: () => void;
  onHoverChange?: (hovered: boolean) => void;
}

const PEDESTAL_GEO = new THREE.CylinderGeometry(0.32, 0.36, 0.05, 14);
const PEDESTAL_DEFAULT_MAT = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.55 });
const PEDESTAL_HOVER_MAT = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.4 });
const PEDESTAL_SELECTED_MAT = new THREE.MeshStandardMaterial({
  color: '#fde047',
  emissive: '#a16207',
  emissiveIntensity: 0.4,
  roughness: 0.35,
});

/**
 * R3F controller binding CharacterFactory, CharacterModel, and CharacterAnimator
 * with smooth world-space movement and pointer interaction.
 */
export function CharacterController({
  characterId,
  targetX,
  targetY,
  targetZ,
  animation,
  isSelected = false,
  isHovered = false,
  castShadow = true,
  teamTint,
  turntableRotate = false,
  facingY = 0,
  onSelect,
  onHoverChange,
}: CharacterControllerProps) {
  const groupRef = useRef<THREE.Group>(null);
  const rigWrapperRef = useRef<THREE.Group>(null);

  const model = useMemo(
    () => CharacterFactory.create(characterId, { castShadow, teamTint }),
    [characterId, castShadow, teamTint]
  );

  const animator = useMemo(
    () => new CharacterAnimator(model, Math.abs(targetX * 0.7 + targetZ * 0.3)),
    [model, targetX, targetZ]
  );

  const pedestalMat = isSelected
    ? PEDESTAL_SELECTED_MAT
    : isHovered
      ? PEDESTAL_HOVER_MAT
      : PEDESTAL_DEFAULT_MAT;

  useFrame(({ clock }, delta) => {
    const group = groupRef.current;
    if (!group) return;

    const lerpSpeed = Math.min(1, delta * 9);
    group.position.x = THREE.MathUtils.lerp(group.position.x, targetX, lerpSpeed);
    group.position.y = THREE.MathUtils.lerp(group.position.y, targetY, lerpSpeed);
    group.position.z = THREE.MathUtils.lerp(group.position.z, targetZ, lerpSpeed);

    if (rigWrapperRef.current) {
      if (turntableRotate) {
        rigWrapperRef.current.rotation.y += delta * 0.65;
      } else {
        rigWrapperRef.current.rotation.y = THREE.MathUtils.lerp(
          rigWrapperRef.current.rotation.y,
          facingY,
          lerpSpeed
        );
      }
    }

    animator.update(clock.getElapsedTime(), delta, animation, isSelected);
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!onSelect) return;
    e.stopPropagation();
    onSelect();
  };

  return (
    <group
      ref={groupRef}
      position={[targetX, targetY, targetZ]}
      onClick={handleClick}
      onPointerOver={(e) => {
        if (!onHoverChange) return;
        e.stopPropagation();
        onHoverChange(true);
      }}
      onPointerOut={() => {
        if (onHoverChange) onHoverChange(false);
      }}
    >
      <mesh position={[0, 0.025, 0]} geometry={PEDESTAL_GEO} material={pedestalMat} />
      <group ref={rigWrapperRef} position={[0, 0.05, 0]}>
        <primitive object={model.root} />
      </group>
    </group>
  );
}
