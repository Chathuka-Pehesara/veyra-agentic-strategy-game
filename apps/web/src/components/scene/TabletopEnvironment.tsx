'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { GraphicsQuality } from '@/store/useSceneStore';
import {
  CitadelWatchtower,
  GrandCitadelKeep,
} from '@/scene/art/MiniatureStructures';
import { getGrassTexture, getStoneTexture } from '@/scene/art/proceduralTextures';
import {
  createCurvedTrunkGeometry,
  createNaturalRockGeometry,
  createOrganicCanopyGeometry,
  createSculptedCliffUnderbellyGeometry,
  createSculptedIslandTopGeometry,
} from '@/scene/art/terrainGeometry';
import {
  createStreamWaterMaterial,
  createWaterfallShaderMaterial,
} from '@/scene/art/waterShader';

interface TabletopEnvironmentProps {
  quality: GraphicsQuality;
}

/**
 * Rich procedural floating-island environment:
 * All trees, rocks, waterfalls, and miniature structures are placed strictly OUTSIDE
 * the central 100-square game board (r >= 6.8), leaving the board exclusively for troop characters.
 */
export function TabletopEnvironment({ quality }: TabletopEnvironmentProps) {
  const trunkMeshRef = useRef<THREE.InstancedMesh>(null);
  const canopyMeshRef = useRef<THREE.InstancedMesh>(null);
  const canopyTopMeshRef = useRef<THREE.InstancedMesh>(null);
  const rockMeshRef = useRef<THREE.InstancedMesh>(null);
  const motesRef = useRef<THREE.Points>(null);
  const isletsRef = useRef<THREE.Group>(null);
  const foamRefs = useRef<Array<THREE.Mesh | null>>([]);

  const grassTex = useMemo(() => getGrassTexture(), []);
  const stoneTex = useMemo(() => getStoneTexture(), []);

  const islandTopGeo = useMemo(() => createSculptedIslandTopGeometry(9.6), []);
  const cliffUnderGeo = useMemo(() => createSculptedCliffUnderbellyGeometry(9.45, 4.2), []);
  const trunkGeo = useMemo(() => createCurvedTrunkGeometry(), []);
  const canopyGeo = useMemo(() => createOrganicCanopyGeometry(), []);
  const rockGeo = useMemo(() => createNaturalRockGeometry(1.7), []);

  const waterfallMat = useMemo(() => createWaterfallShaderMaterial(), []);
  const streamMat = useMemo(() => createStreamWaterMaterial(), []);

  useEffect(() => {
    return () => {
      islandTopGeo.dispose();
      cliffUnderGeo.dispose();
      trunkGeo.dispose();
      canopyGeo.dispose();
      rockGeo.dispose();
      waterfallMat.dispose();
      streamMat.dispose();
    };
  }, [islandTopGeo, cliffUnderGeo, trunkGeo, canopyGeo, rockGeo, waterfallMat, streamMat]);

  const waterfallAngles = useMemo(() => [0.55, 2.55, 4.4], []);

  const treeData = useMemo(() => {
    const items: Array<{ x: number; y: number; z: number; scale: number; color: string }> = [];
    const palette = ['#15803d', '#16a34a', '#22c55e', '#166534'];
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2 + 0.12;
      // Avoid Citadel Keep sector (~5.5 rad) and waterfall channels
      if (
        Math.abs(a - 0.55) < 0.25 ||
        Math.abs(a - 2.55) < 0.25 ||
        Math.abs(a - 4.4) < 0.25 ||
        Math.abs(a - 5.5) < 0.45
      ) {
        continue;
      }
      const r = 7.35 + (i % 3) * 0.52;
      items.push({
        x: Math.cos(a) * r,
        y: -0.02,
        z: Math.sin(a) * r,
        scale: 0.8 + (i % 4) * 0.15,
        color: palette[i % palette.length],
      });
    }
    return items;
  }, []);

  const rockData = useMemo(() => {
    const items: Array<{ x: number; y: number; z: number; s: number; ry: number }> = [];
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2 + 0.28;
      const r = 7.15 + (i % 3) * 0.65;
      items.push({
        x: Math.cos(a) * r,
        y: -0.04,
        z: Math.sin(a) * r,
        s: 0.72 + (i % 3) * 0.28,
        ry: i * 1.1,
      });
    }
    return items;
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    if (trunkMeshRef.current && canopyMeshRef.current && canopyTopMeshRef.current) {
      treeData.forEach((t, i) => {
        dummy.position.set(t.x, t.y, t.z);
        dummy.rotation.set(0, i * 0.85, 0);
        dummy.scale.setScalar(t.scale);
        dummy.updateMatrix();
        trunkMeshRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(t.x, t.y + 0.54 * t.scale, t.z);
        dummy.scale.set(t.scale * 1.1, t.scale * 0.85, t.scale * 1.1);
        dummy.updateMatrix();
        canopyMeshRef.current!.setMatrixAt(i, dummy.matrix);
        canopyMeshRef.current!.setColorAt(i, color.set(t.color));

        dummy.position.set(t.x + 0.06 * t.scale, t.y + 0.82 * t.scale, t.z - 0.04 * t.scale);
        dummy.scale.set(t.scale * 0.78, t.scale * 0.75, t.scale * 0.78);
        dummy.updateMatrix();
        canopyTopMeshRef.current!.setMatrixAt(i, dummy.matrix);
        canopyTopMeshRef.current!.setColorAt(i, color.set(t.color).offsetHSL(0, 0, 0.06));
      });
      trunkMeshRef.current.count = treeData.length;
      canopyMeshRef.current.count = treeData.length;
      canopyTopMeshRef.current.count = treeData.length;
      trunkMeshRef.current.instanceMatrix.needsUpdate = true;
      canopyMeshRef.current.instanceMatrix.needsUpdate = true;
      canopyTopMeshRef.current.instanceMatrix.needsUpdate = true;
      if (canopyMeshRef.current.instanceColor) canopyMeshRef.current.instanceColor.needsUpdate = true;
      if (canopyTopMeshRef.current.instanceColor) canopyTopMeshRef.current.instanceColor.needsUpdate = true;
    }

    if (rockMeshRef.current) {
      rockData.forEach((r, i) => {
        dummy.position.set(r.x, r.y, r.z);
        dummy.rotation.set(0.2, r.ry, 0.1);
        dummy.scale.set(r.s * 1.25, r.s * 0.78, r.s);
        dummy.updateMatrix();
        rockMeshRef.current!.setMatrixAt(i, dummy.matrix);
      });
      rockMeshRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [treeData, rockData]);

  const motePositions = useMemo(() => {
    const count = 85;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 * 3.7;
      const radius = 6.8 + ((i * 17) % 100) * 0.095;
      arr[i * 3] = Math.cos(angle) * radius;
      arr[i * 3 + 1] = -1.8 + ((i * 31) % 100) * 0.055;
      arr[i * 3 + 2] = Math.sin(angle) * radius;
    }
    return arr;
  }, []);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    waterfallMat.uniforms.uTime.value = t;
    streamMat.uniforms.uTime.value = t;

    if (motesRef.current && quality === 'standard') {
      motesRef.current.rotation.y += delta * 0.025;
    }
    if (isletsRef.current) {
      isletsRef.current.rotation.y += delta * 0.012;
    }
    foamRefs.current.forEach((mesh, idx) => {
      if (!mesh) return;
      const s = 0.88 + Math.sin(t * 5.2 + idx * 1.4) * 0.16;
      mesh.scale.set(s, s * 0.75, s);
    });
  });

  return (
    <group>
      {/* Sculpted Lush Meadow Top */}
      <mesh
        position={[0, -0.22, 0]}
        geometry={islandTopGeo}
        receiveShadow={quality === 'standard'}
      >
        <meshStandardMaterial
          map={grassTex}
          color="#4ade80"
          roughness={0.86}
          metalness={0.04}
        />
      </mesh>

      {/* Sculpted Craggy Cliff Underbelly */}
      <mesh
        position={[0, -2.46, 0]}
        geometry={cliffUnderGeo}
        receiveShadow={quality === 'standard'}
      >
        <meshStandardMaterial
          map={stoneTex}
          color="#64748b"
          roughness={0.88}
          metalness={0.1}
        />
      </mesh>

      {/* Instanced Organic Trees (Strictly Outside Board) */}
      <instancedMesh
        ref={trunkMeshRef}
        args={[trunkGeo, undefined, treeData.length]}
        castShadow={quality === 'standard'}
      >
        <meshStandardMaterial color="#7c2d12" roughness={0.92} />
      </instancedMesh>
      <instancedMesh
        ref={canopyMeshRef}
        args={[canopyGeo, undefined, treeData.length]}
        castShadow={quality === 'standard'}
      >
        <meshStandardMaterial roughness={0.8} metalness={0.04} />
      </instancedMesh>
      <instancedMesh
        ref={canopyTopMeshRef}
        args={[canopyGeo, undefined, treeData.length]}
        castShadow={quality === 'standard'}
      >
        <meshStandardMaterial roughness={0.78} metalness={0.04} />
      </instancedMesh>

      {/* Natural Faceted Boulders (Strictly Outside Board) */}
      <instancedMesh
        ref={rockMeshRef}
        args={[rockGeo, undefined, rockData.length]}
        castShadow={quality === 'standard'}
      >
        <meshStandardMaterial map={stoneTex} color="#94a3b8" roughness={0.85} metalness={0.1} />
      </instancedMesh>

      {/* Miniature Architectural Structures (Strictly Outside Board) */}
      <GrandCitadelKeep position={[5.9, -0.02, -5.7]} rotationY={-0.75} castShadow={quality === 'standard'} />
      <CitadelWatchtower position={[-7.2, -0.02, 3.2]} rotationY={1.9} castShadow={quality === 'standard'} />
      <CitadelWatchtower position={[-4.2, -0.02, -6.9]} rotationY={0.4} castShadow={quality === 'standard'} />

      {/* Animated GLSL Waterfalls & Streams on Outer Cliff Edge */}
      {waterfallAngles.map((a, idx) => (
        <group
          key={`wf_${idx}`}
          position={[Math.cos(a) * 8.9, -0.08, Math.sin(a) * 8.9]}
          rotation={[0, -a + Math.PI / 2, 0]}
        >
          <mesh position={[0, 0.06, -0.75]} rotation={[-Math.PI / 2, 0, 0]} material={streamMat}>
            <planeGeometry args={[0.88, 1.65]} />
          </mesh>
          <mesh position={[0, -1.55, 0.14]} material={waterfallMat}>
            <planeGeometry args={[0.78, 3.15, 1, 8]} />
          </mesh>
          <mesh
            ref={(el) => {
              foamRefs.current[idx] = el;
            }}
            position={[0, -0.01, 0.14]}
          >
            <sphereGeometry args={[0.38, 10, 8]} />
            <meshBasicMaterial color="#e0f2fe" transparent opacity={0.68} />
          </mesh>
        </group>
      ))}

      {/* Distant Floating Sky Islets */}
      <group ref={isletsRef}>
        {[
          { x: -15.5, y: 2.2, z: -11.5, s: 1.35 },
          { x: 16.0, y: 1.5, z: -10.0, s: 1.15 },
          { x: 13.5, y: -1.6, z: 13.5, s: 1.25 },
          { x: -14.0, y: -0.8, z: 12.5, s: 0.95 },
        ].map((isl, idx) => (
          <group key={`islet_${idx}`} position={[isl.x, isl.y, isl.z]} scale={isl.s}>
            <mesh position={[0, 0.14, 0]} scale={[0.14, 0.45, 0.14]} geometry={islandTopGeo}>
              <meshStandardMaterial map={grassTex} color="#4ade80" roughness={0.85} />
            </mesh>
            <mesh position={[0, -0.55, 0]} scale={[0.13, 0.35, 0.13]} geometry={cliffUnderGeo}>
              <meshStandardMaterial map={stoneTex} color="#64748b" roughness={0.9} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Atmospheric Motes */}
      {quality === 'standard' && (
        <points ref={motesRef}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[motePositions, 3]} />
          </bufferGeometry>
          <pointsMaterial color="#e0f2fe" size={0.075} transparent opacity={0.6} sizeAttenuation />
        </points>
      )}
    </group>
  );
}
