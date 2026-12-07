'use client';

import { useEffect, useMemo, useRef } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { HEX_RADIUS, type VisualHexTile, type VisualTileKind } from '@/scene/hexMath';
import { useSceneStore, type GraphicsQuality } from '@/store/useSceneStore';

interface HexBoardMeshProps {
  tiles: VisualHexTile[];
  quality: GraphicsQuality;
}

const TILE_COLORS: Record<VisualTileKind, string> = {
  BASALT: '#334155',
  AETHER_VEIN: '#0284c7',
  SANCTUM_SPIRE: '#d97706',
  FORGE_PAD: '#475569',
  FISSURE: '#991b1b',
};

/**
 * Renders the entire hex board in a single InstancedMesh draw call
 * for high performance on integrated GPUs.
 */
export function HexBoardMesh({ tiles, quality }: HexBoardMeshProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const selectedHexKey = useSceneStore((s) => s.selectedHexKey);
  const hoveredHexKey = useSceneStore((s) => s.hoveredHexKey);
  const selectHex = useSceneStore((s) => s.selectHex);
  const setHoveredHex = useSceneStore((s) => s.setHoveredHex);

  const geometry = useMemo(() => {
    // 6-sided cylinder forms a crisp hex prism (pointy-top orientation)
    const geo = new THREE.CylinderGeometry(HEX_RADIUS * 0.94, HEX_RADIUS * 0.97, 1, 6);
    geo.translate(0, 0.5, 0); // Base rests at y = 0; scaling Y sets exact top height
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    tiles.forEach((tile, index) => {
      dummy.position.set(tile.x, -0.14, tile.z);
      dummy.scale.set(1, tile.height, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);

      color.set(TILE_COLORS[tile.kind]);
      if (tile.key === selectedHexKey) {
        color.lerp(new THREE.Color('#38bdf8'), 0.45);
      } else if (tile.key === hoveredHexKey) {
        color.lerp(new THREE.Color('#e2e8f0'), 0.25);
      }
      mesh.setColorAt(index, color);
    });

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }
  }, [tiles, selectedHexKey, hoveredHexKey]);

  const selectedTile = useMemo(
    () => tiles.find((t) => t.key === selectedHexKey) ?? null,
    [tiles, selectedHexKey]
  );

  const hoveredTile = useMemo(
    () => tiles.find((t) => t.key === hoveredHexKey) ?? null,
    [tiles, hoveredHexKey]
  );

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (e.instanceId === undefined) return;
    const tile = tiles[e.instanceId];
    if (tile && tile.key !== hoveredHexKey) {
      setHoveredHex(tile.key);
    }
  };

  const handlePointerOut = () => {
    setHoveredHex(null);
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.instanceId === undefined) return;
    const tile = tiles[e.instanceId];
    if (tile) {
      selectHex(tile.key);
    }
  };

  return (
    <group>
      <instancedMesh
        ref={meshRef}
        args={[geometry, undefined, tiles.length]}
        castShadow={quality === 'standard'}
        receiveShadow={quality === 'standard'}
        onPointerMove={handlePointerMove}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        <meshStandardMaterial roughness={0.72} metalness={0.18} />
      </instancedMesh>

      {/* Selected Hex Ring */}
      {selectedTile && (
        <mesh
          position={[selectedTile.x, selectedTile.height - 0.13, selectedTile.z]}
          rotation={[-Math.PI / 2, 0, Math.PI / 6]}
        >
          <ringGeometry args={[HEX_RADIUS * 0.72, HEX_RADIUS * 0.88, 6]} />
          <meshBasicMaterial color="#38bdf8" />
        </mesh>
      )}

      {/* Hovered Hex Ring */}
      {hoveredTile && hoveredTile.key !== selectedHexKey && (
        <mesh
          position={[hoveredTile.x, hoveredTile.height - 0.132, hoveredTile.z]}
          rotation={[-Math.PI / 2, 0, Math.PI / 6]}
        >
          <ringGeometry args={[HEX_RADIUS * 0.76, HEX_RADIUS * 0.88, 6]} />
          <meshBasicMaterial color="#f8fafc" transparent opacity={0.65} />
        </mesh>
      )}
    </group>
  );
}
