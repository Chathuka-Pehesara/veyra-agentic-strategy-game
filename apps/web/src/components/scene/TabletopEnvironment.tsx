'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { GraphicsQuality } from '@/store/useSceneStore';

interface TabletopEnvironmentProps {
  quality: GraphicsQuality;
}

/**
 * Custom procedural tabletop stage:
 * - Obsidian/slate octagonal plinth framing the floating archipelago
 * - Glowing meridian ring
 * - Lightweight abyssal dust motes (skipped in Low mode)
 */
export function TabletopEnvironment({ quality }: TabletopEnvironmentProps) {
  const motesRef = useRef<THREE.Points>(null);

  const motePositions = useMemo(() => {
    const count = 90;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 * 3.7;
      const radius = 5.5 + ((i * 17) % 100) * 0.08;
      arr[i * 3] = Math.cos(angle) * radius;
      arr[i * 3 + 1] = -2.2 + ((i * 31) % 100) * 0.045;
      arr[i * 3 + 2] = Math.sin(angle) * radius;
    }
    return arr;
  }, []);

  useFrame((_, delta) => {
    if (motesRef.current && quality === 'standard') {
      motesRef.current.rotation.y += delta * 0.025;
    }
  });

  return (
    <group>
      {/* Main Tabletop Pedestal */}
      <mesh position={[0, -0.55, 0]} receiveShadow={quality === 'standard'}>
        <cylinderGeometry args={[8.4, 9.2, 0.7, 6]} />
        <meshStandardMaterial color="#121722" roughness={0.85} metalness={0.25} />
      </mesh>

      {/* Recessed Inner Void Basin */}
      <mesh position={[0, -0.18, 0]} receiveShadow={quality === 'standard'}>
        <cylinderGeometry args={[7.7, 7.7, 0.08, 6]} />
        <meshStandardMaterial color="#090d16" roughness={0.95} metalness={0.1} />
      </mesh>

      {/* Subtle Meridian Rim Ring */}
      <mesh position={[0, -0.13, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[7.65, 7.82, 6]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.32} />
      </mesh>

      {/* Abyssal Motes (Standard Quality only) */}
      {quality === 'standard' && (
        <points ref={motesRef}>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              args={[motePositions, 3]}
            />
          </bufferGeometry>
          <pointsMaterial color="#7dd3fc" size={0.07} transparent opacity={0.45} sizeAttenuation />
        </points>
      )}
    </group>
  );
}
