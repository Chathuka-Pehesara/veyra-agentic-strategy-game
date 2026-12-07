'use client';

import { useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import {
  hexKey,
  type PlaceholderArchetype,
  type VisualHexTile,
  type VisualUnitPlaceholder,
} from '@/scene/hexMath';
import { useSceneStore, type GraphicsQuality } from '@/store/useSceneStore';

interface UnitPlaceholdersProps {
  units: VisualUnitPlaceholder[];
  tiles: VisualHexTile[];
  quality: GraphicsQuality;
}

const TEAM_COLORS = {
  AZURE: '#38bdf8',
  CRIMSON: '#f43f5e',
};

function PlaceholderSilhouette({
  archetype,
  color,
  castShadow,
}: {
  archetype: PlaceholderArchetype;
  color: string;
  castShadow: boolean;
}) {
  switch (archetype) {
    case 'SOVEREIGN':
      return (
        <group>
          <mesh position={[0, 0.36, 0]} castShadow={castShadow}>
            <cylinderGeometry args={[0.18, 0.28, 0.72, 6]} />
            <meshStandardMaterial color={color} roughness={0.4} metalness={0.5} />
          </mesh>
          <mesh position={[0, 0.86, 0]} castShadow={castShadow}>
            <octahedronGeometry args={[0.17, 0]} />
            <meshStandardMaterial color="#fde047" emissive="#ca8a04" emissiveIntensity={0.5} />
          </mesh>
        </group>
      );
    case 'BASTION':
      return (
        <mesh position={[0, 0.32, 0]} castShadow={castShadow}>
          <boxGeometry args={[0.46, 0.64, 0.46]} />
          <meshStandardMaterial color={color} roughness={0.55} metalness={0.45} />
        </mesh>
      );
    case 'WEAVER':
      return (
        <group>
          <mesh position={[0, 0.34, 0]} castShadow={castShadow}>
            <coneGeometry args={[0.24, 0.68, 6]} />
            <meshStandardMaterial color={color} roughness={0.45} metalness={0.35} />
          </mesh>
          <mesh position={[0, 0.75, 0]}>
            <sphereGeometry args={[0.11, 10, 10]} />
            <meshStandardMaterial color="#a5f3fc" emissive="#06b6d4" emissiveIntensity={0.6} />
          </mesh>
        </group>
      );
    case 'STRIDER':
      return (
        <mesh position={[0, 0.34, 0]} castShadow={castShadow}>
          <octahedronGeometry args={[0.26, 0]} />
          <meshStandardMaterial color={color} roughness={0.35} metalness={0.6} />
        </mesh>
      );
    case 'ARTILLERIST':
    case 'WARDEN':
    default:
      return (
        <group>
          <mesh position={[0, 0.28, 0]} castShadow={castShadow}>
            <cylinderGeometry args={[0.22, 0.28, 0.56, 8]} />
            <meshStandardMaterial color={color} roughness={0.5} metalness={0.4} />
          </mesh>
          <mesh position={[0, 0.62, 0]} rotation={[0.4, 0, 0]} castShadow={castShadow}>
            <boxGeometry args={[0.14, 0.14, 0.38]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.7} roughness={0.3} />
          </mesh>
        </group>
      );
  }
}

function UnitItem({
  unit,
  x,
  y,
  z,
  quality,
}: {
  unit: VisualUnitPlaceholder;
  x: number;
  y: number;
  z: number;
  quality: GraphicsQuality;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const selectedUnitId = useSceneStore((s) => s.selectedUnitId);
  const hoveredUnitId = useSceneStore((s) => s.hoveredUnitId);
  const selectUnit = useSceneStore((s) => s.selectUnit);
  const selectHex = useSceneStore((s) => s.selectHex);
  const setHoveredUnit = useSceneStore((s) => s.setHoveredUnit);

  const isSelected = selectedUnitId === unit.id;
  const isHovered = hoveredUnitId === unit.id;

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const bob = Math.sin(clock.getElapsedTime() * 2.2 + x) * 0.03;
    groupRef.current.position.y = y + (isSelected ? 0.12 : 0) + bob;
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    selectUnit(unit.id);
    selectHex(hexKey(unit.q, unit.r));
  };

  return (
    <group
      ref={groupRef}
      position={[x, y, z]}
      onClick={handleClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHoveredUnit(unit.id);
      }}
      onPointerOut={() => setHoveredUnit(null)}
    >
      {/* Base Pedestal */}
      <mesh position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.32, 0.35, 0.06, 12]} />
        <meshStandardMaterial
          color={isSelected ? '#fde047' : isHovered ? '#e2e8f0' : '#1e293b'}
          roughness={0.5}
        />
      </mesh>

      <PlaceholderSilhouette
        archetype={unit.archetype}
        color={TEAM_COLORS[unit.team]}
        castShadow={quality === 'standard'}
      />
    </group>
  );
}

export function UnitPlaceholders({ units, tiles, quality }: UnitPlaceholdersProps) {
  const tileMap = useMemo(() => {
    const map = new Map<string, VisualHexTile>();
    for (const t of tiles) map.set(t.key, t);
    return map;
  }, [tiles]);

  return (
    <group>
      {units.map((unit) => {
        const tile = tileMap.get(hexKey(unit.q, unit.r));
        if (!tile) return null;
        return (
          <UnitItem
            key={unit.id}
            unit={unit}
            x={tile.x}
            y={tile.height - 0.14}
            z={tile.z}
            quality={quality}
          />
        );
      })}
    </group>
  );
}
