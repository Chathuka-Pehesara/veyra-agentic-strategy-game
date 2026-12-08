'use client';

import { useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { CharacterAnimationState, PlaceholderArchetype } from '@/scene/hexMath';
import { SHARED_CHAR_GEOMETRY, SHARED_CHAR_MATERIALS } from './characterAssets';

export interface StylizedCharacterProps {
  id: string;
  archetype: PlaceholderArchetype;
  team: 'AZURE' | 'CRIMSON';
  targetX: number;
  targetY: number;
  targetZ: number;
  isSelected: boolean;
  isHovered: boolean;
  animationState: CharacterAnimationState;
  castShadow: boolean;
  onSelect: () => void;
  onHoverChange: (hovered: boolean) => void;
}

/**
 * Reusable procedural stylized 3D character with distinct silhouettes
 * and zero-allocation idle, move, and ability animations.
 */
export function StylizedCharacter({
  archetype,
  team,
  targetX,
  targetY,
  targetZ,
  isSelected,
  isHovered,
  animationState,
  castShadow,
  onSelect,
  onHoverChange,
}: StylizedCharacterProps) {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const accentRef = useRef<THREE.Group>(null);
  const pulseRef = useRef<THREE.Mesh>(null);

  const teamMat = team === 'AZURE' ? SHARED_CHAR_MATERIALS.azureTeam : SHARED_CHAR_MATERIALS.crimsonTeam;
  const pedestalMat = isSelected
    ? SHARED_CHAR_MATERIALS.pedestalSelected
    : isHovered
      ? SHARED_CHAR_MATERIALS.pedestalHover
      : SHARED_CHAR_MATERIALS.pedestalDefault;

  useFrame(({ clock }, delta) => {
    const root = rootRef.current;
    const body = bodyRef.current;
    if (!root || !body) return;

    const t = clock.getElapsedTime();

    // Smoothly interpolate toward target hex position
    const lerpSpeed = Math.min(1, delta * 9);
    root.position.x = THREE.MathUtils.lerp(root.position.x, targetX, lerpSpeed);
    root.position.z = THREE.MathUtils.lerp(root.position.z, targetZ, lerpSpeed);

    const selectedLift = isSelected ? 0.1 : 0;

    if (animationState === 'move') {
      // Hopping stride + forward tilt
      const hop = Math.abs(Math.sin(t * 10)) * 0.22;
      root.position.y = THREE.MathUtils.lerp(root.position.y, targetY + selectedLift + hop, lerpSpeed);
      body.rotation.x = Math.sin(t * 10) * 0.16;
      body.rotation.y += delta * 0.8;
    } else if (animationState === 'ability') {
      // Elevated channel + rapid sigil spin + expanding ground ring
      const hoverLift = 0.2 + Math.sin(t * 6) * 0.05;
      root.position.y = THREE.MathUtils.lerp(root.position.y, targetY + selectedLift + hoverLift, lerpSpeed);
      body.rotation.x = 0;
      if (accentRef.current) {
        accentRef.current.rotation.y += delta * 5.2;
      }
      if (pulseRef.current) {
        const s = 1 + ((t * 1.8) % 1) * 1.1;
        pulseRef.current.scale.set(s, s, 1);
        pulseRef.current.visible = true;
      }
    } else {
      // Idle breathing bob
      const bob = Math.sin(t * 2.2 + targetX) * 0.028;
      root.position.y = THREE.MathUtils.lerp(root.position.y, targetY + selectedLift + bob, lerpSpeed);
      body.rotation.x = THREE.MathUtils.lerp(body.rotation.x, 0, lerpSpeed);
      if (accentRef.current) {
        accentRef.current.rotation.y += delta * 1.1;
      }
      if (pulseRef.current) {
        pulseRef.current.visible = false;
      }
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect();
  };

  return (
    <group
      ref={rootRef}
      position={[targetX, targetY, targetZ]}
      onClick={handleClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHoverChange(true);
      }}
      onPointerOut={() => onHoverChange(false)}
    >
      {/* Pedestal */}
      <mesh
        position={[0, 0.03, 0]}
        geometry={SHARED_CHAR_GEOMETRY.pedestal}
        material={pedestalMat}
      />

      {/* Ability Pulse Ring */}
      <mesh
        ref={pulseRef}
        visible={false}
        position={[0, 0.07, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        geometry={SHARED_CHAR_GEOMETRY.abilityPulse}
        material={SHARED_CHAR_MATERIALS.abilityPulse}
      />

      {/* Character Body */}
      <group ref={bodyRef}>
        {archetype === 'SOVEREIGN' && (
          <group>
            <mesh position={[0, 0.38, 0]} geometry={SHARED_CHAR_GEOMETRY.sovereignBody} material={teamMat} castShadow={castShadow} />
            <mesh position={[-0.24, 0.56, 0]} geometry={SHARED_CHAR_GEOMETRY.sovereignPauldron} material={SHARED_CHAR_MATERIALS.steelTrim} castShadow={castShadow} />
            <mesh position={[0.24, 0.56, 0]} geometry={SHARED_CHAR_GEOMETRY.sovereignPauldron} material={SHARED_CHAR_MATERIALS.steelTrim} castShadow={castShadow} />
            <group ref={accentRef} position={[0, 0.9, 0]}>
              <mesh geometry={SHARED_CHAR_GEOMETRY.sovereignCrown} material={SHARED_CHAR_MATERIALS.goldAccent} castShadow={castShadow} />
            </group>
          </group>
        )}

        {archetype === 'BASTION' && (
          <group>
            <mesh position={[0, 0.34, 0]} geometry={SHARED_CHAR_GEOMETRY.bastionTorso} material={teamMat} castShadow={castShadow} />
            <mesh position={[0, 0.34, 0.22]} geometry={SHARED_CHAR_GEOMETRY.bastionShield} material={SHARED_CHAR_MATERIALS.steelTrim} castShadow={castShadow} />
            <group ref={accentRef} position={[0, 0.7, 0]}>
              <mesh geometry={SHARED_CHAR_GEOMETRY.bastionCrest} material={SHARED_CHAR_MATERIALS.goldAccent} castShadow={castShadow} />
            </group>
          </group>
        )}

        {archetype === 'WEAVER' && (
          <group>
            <mesh position={[0, 0.36, 0]} geometry={SHARED_CHAR_GEOMETRY.weaverBody} material={teamMat} castShadow={castShadow} />
            <group ref={accentRef} position={[0, 0.66, 0]}>
              <mesh position={[0.24, 0, 0]} geometry={SHARED_CHAR_GEOMETRY.weaverOrb} material={SHARED_CHAR_MATERIALS.aetherAccent} />
              <mesh position={[-0.24, 0.08, 0]} geometry={SHARED_CHAR_GEOMETRY.weaverOrb} material={SHARED_CHAR_MATERIALS.aetherAccent} />
            </group>
          </group>
        )}

        {archetype === 'STRIDER' && (
          <group>
            <mesh position={[0, 0.38, 0]} geometry={SHARED_CHAR_GEOMETRY.striderCore} material={teamMat} castShadow={castShadow} />
            <group ref={accentRef} position={[0, 0.44, -0.1]}>
              <mesh position={[-0.2, 0.08, -0.06]} rotation={[-0.45, 0, 0.3]} geometry={SHARED_CHAR_GEOMETRY.striderWing} material={SHARED_CHAR_MATERIALS.steelTrim} castShadow={castShadow} />
              <mesh position={[0.2, 0.08, -0.06]} rotation={[-0.45, 0, -0.3]} geometry={SHARED_CHAR_GEOMETRY.striderWing} material={SHARED_CHAR_MATERIALS.steelTrim} castShadow={castShadow} />
            </group>
          </group>
        )}

        {archetype === 'ARTILLERIST' && (
          <group>
            <mesh position={[0, 0.28, 0]} geometry={SHARED_CHAR_GEOMETRY.artilleristBase} material={teamMat} castShadow={castShadow} />
            <group ref={accentRef} position={[0.14, 0.56, 0.06]}>
              <mesh rotation={[0.75, 0, 0]} geometry={SHARED_CHAR_GEOMETRY.artilleristBarrel} material={SHARED_CHAR_MATERIALS.steelTrim} castShadow={castShadow} />
            </group>
          </group>
        )}

        {archetype === 'WARDEN' && (
          <group>
            <mesh position={[0, 0.34, 0]} geometry={SHARED_CHAR_GEOMETRY.wardenBody} material={teamMat} castShadow={castShadow} />
            <group ref={accentRef} position={[0, 0.48, 0]}>
              <mesh rotation={[Math.PI / 2, 0, 0]} geometry={SHARED_CHAR_GEOMETRY.wardenRing} material={SHARED_CHAR_MATERIALS.aetherAccent} />
            </group>
          </group>
        )}
      </group>
    </group>
  );
}
