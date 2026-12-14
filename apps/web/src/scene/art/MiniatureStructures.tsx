'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getRunicMarbleTexture, getStoneTexture } from './proceduralTextures';

interface StructureProps {
  castShadow: boolean;
}

/**
 * Multi-towered miniature Citadel Keep with battlements, buttresses,
 * arched glowing windows, pitched roofs, and banners.
 */
export function GrandCitadelKeep({
  position,
  rotationY = 0,
  castShadow,
}: StructureProps & { position: [number, number, number]; rotationY?: number }) {
  const stoneTex = useMemo(() => getStoneTexture(), []);
  const marbleTex = useMemo(() => getRunicMarbleTexture(), []);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Stepped Foundation Terrace */}
      <mesh position={[0, 0.14, 0]} castShadow={castShadow} receiveShadow={castShadow}>
        <boxGeometry args={[2.1, 0.28, 1.5]} />
        <meshStandardMaterial map={stoneTex} color="#94a3b8" roughness={0.8} metalness={0.1} />
      </mesh>
      {/* Keep Main Hall */}
      <mesh position={[0, 0.62, 0]} castShadow={castShadow} receiveShadow={castShadow}>
        <boxGeometry args={[1.55, 0.72, 1.05]} />
        <meshStandardMaterial map={marbleTex} color="#e2e8f0" roughness={0.68} metalness={0.12} />
      </mesh>
      {/* Hall Pitched Roof */}
      <mesh position={[0, 1.15, 0]} rotation={[0, Math.PI / 4, 0]} castShadow={castShadow}>
        <coneGeometry args={[0.92, 0.48, 4]} />
        <meshStandardMaterial color="#1e40af" roughness={0.5} metalness={0.25} />
      </mesh>

      {/* Central Tall Spire */}
      <group position={[0, 0.28, -0.15]}>
        <mesh position={[0, 0.85, 0]} castShadow={castShadow}>
          <cylinderGeometry args={[0.28, 0.34, 1.45, 8]} />
          <meshStandardMaterial map={marbleTex} color="#f1f5f9" roughness={0.6} />
        </mesh>
        {/* Parapet Collar */}
        <mesh position={[0, 1.56, 0]} castShadow={castShadow}>
          <cylinderGeometry args={[0.35, 0.3, 0.14, 8]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.65} />
        </mesh>
        {/* Roof + Golden Finial */}
        <mesh position={[0, 1.92, 0]} castShadow={castShadow}>
          <coneGeometry args={[0.38, 0.62, 8]} />
          <meshStandardMaterial color="#2563eb" roughness={0.42} metalness={0.35} />
        </mesh>
        <mesh position={[0, 2.28, 0]}>
          <octahedronGeometry args={[0.07, 0]} />
          <meshStandardMaterial color="#fde047" emissive="#f59e0b" emissiveIntensity={0.8} />
        </mesh>
        {/* Glowing Spire Windows */}
        {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((a, idx) => (
          <mesh key={idx} position={[Math.sin(a) * 0.29, 1.18, Math.cos(a) * 0.29]} rotation={[0, a, 0]}>
            <boxGeometry args={[0.09, 0.2, 0.04]} />
            <meshStandardMaterial color="#fef08a" emissive="#f59e0b" emissiveIntensity={1.1} />
          </mesh>
        ))}
      </group>

      {/* Flanking Turrets */}
      {[-0.78, 0.78].map((tx, idx) => (
        <group key={idx} position={[tx, 0.28, 0.28]}>
          <mesh position={[0, 0.52, 0]} castShadow={castShadow}>
            <cylinderGeometry args={[0.2, 0.24, 1.04, 8]} />
            <meshStandardMaterial map={stoneTex} color="#cbd5e1" roughness={0.7} />
          </mesh>
          <mesh position={[0, 1.18, 0]} castShadow={castShadow}>
            <coneGeometry args={[0.26, 0.42, 8]} />
            <meshStandardMaterial color="#1d4ed8" roughness={0.45} metalness={0.3} />
          </mesh>
          <mesh position={[0, 0.72, 0.21]}>
            <boxGeometry args={[0.07, 0.14, 0.03]} />
            <meshStandardMaterial color="#fde047" emissive="#f59e0b" emissiveIntensity={0.95} />
          </mesh>
        </group>
      ))}

      {/* Battlement Merlons along Front Wall */}
      {[-0.6, -0.2, 0.2, 0.6].map((mx, idx) => (
        <mesh key={idx} position={[mx, 0.34, 0.68]} castShadow={castShadow}>
          <boxGeometry args={[0.16, 0.14, 0.12]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.75} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Detailed miniature stone watchtower with buttresses, parapet, and lantern beacon.
 */
export function CitadelWatchtower({
  position,
  rotationY = 0,
  castShadow,
}: StructureProps & { position: [number, number, number]; rotationY?: number }) {
  const stoneTex = useMemo(() => getStoneTexture(), []);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Flared Stone Plinth */}
      <mesh position={[0, 0.16, 0]} castShadow={castShadow} receiveShadow={castShadow}>
        <cylinderGeometry args={[0.38, 0.48, 0.32, 8]} />
        <meshStandardMaterial map={stoneTex} color="#64748b" roughness={0.85} />
      </mesh>
      {/* Tower Shaft */}
      <mesh position={[0, 0.64, 0]} castShadow={castShadow}>
        <cylinderGeometry args={[0.28, 0.35, 0.76, 8]} />
        <meshStandardMaterial map={stoneTex} color="#cbd5e1" roughness={0.72} />
      </mesh>
      {/* Parapet Gallery */}
      <mesh position={[0, 1.06, 0]} castShadow={castShadow}>
        <cylinderGeometry args={[0.36, 0.3, 0.16, 8]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.7} />
      </mesh>
      {/* Roof */}
      <mesh position={[0, 1.38, 0]} castShadow={castShadow}>
        <coneGeometry args={[0.4, 0.5, 8]} />
        <meshStandardMaterial color="#1d4ed8" roughness={0.45} metalness={0.3} />
      </mesh>
      {/* Glowing Arched Window */}
      <mesh position={[0, 0.72, 0.3]}>
        <boxGeometry args={[0.11, 0.2, 0.04]} />
        <meshStandardMaterial color="#fef08a" emissive="#f59e0b" emissiveIntensity={1.0} />
      </mesh>
    </group>
  );
}

/**
 * Central Sanctum Shrine: 4 carved pillars framing a levitating multi-shard Sanctum Crystal.
 */
export function SanctumShrine({ castShadow }: StructureProps) {
  const crystalRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const marbleTex = useMemo(() => getRunicMarbleTexture(), []);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    if (crystalRef.current) {
      crystalRef.current.rotation.y += delta * 0.85;
      crystalRef.current.position.y = 1.92 + Math.sin(t * 2.2) * 0.09;
    }
    if (ringRef.current) {
      ringRef.current.rotation.z -= delta * 0.45;
    }
  });

  return (
    <group>
      {/* 4 Ornate Sanctum Pillars */}
      {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((a, idx) => (
        <group key={idx} position={[Math.cos(a) * 0.56, 0.88, Math.sin(a) * 0.56]}>
          <mesh position={[0, 0.34, 0]} castShadow={castShadow}>
            <cylinderGeometry args={[0.055, 0.075, 0.68, 6]} />
            <meshStandardMaterial map={marbleTex} color="#e2e8f0" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.72, 0]}>
            <octahedronGeometry args={[0.055, 0]} />
            <meshStandardMaterial color="#67e8f9" emissive="#0ea5e9" emissiveIntensity={0.85} />
          </mesh>
        </group>
      ))}

      {/* Levitating Halo Ring */}
      <mesh ref={ringRef} position={[0, 1.56, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.56, 0.032, 8, 24]} />
        <meshStandardMaterial color="#7dd3fc" emissive="#0284c7" emissiveIntensity={0.9} />
      </mesh>

      {/* Multi-Shard Floating Crystal */}
      <group ref={crystalRef} position={[0, 1.92, 0]}>
        <mesh>
          <octahedronGeometry args={[0.26, 0]} />
          <meshStandardMaterial
            color="#a5f3fc"
            emissive="#0ea5e9"
            emissiveIntensity={1.0}
            roughness={0.15}
            metalness={0.4}
          />
        </mesh>
        <mesh position={[0.22, -0.1, 0]} scale={0.45}>
          <octahedronGeometry args={[0.2, 0]} />
          <meshStandardMaterial color="#fde047" emissive="#f59e0b" emissiveIntensity={0.85} />
        </mesh>
        <mesh position={[-0.22, 0.08, 0]} scale={0.45}>
          <octahedronGeometry args={[0.2, 0]} />
          <meshStandardMaterial color="#67e8f9" emissive="#0284c7" emissiveIntensity={0.85} />
        </mesh>
      </group>
    </group>
  );
}
