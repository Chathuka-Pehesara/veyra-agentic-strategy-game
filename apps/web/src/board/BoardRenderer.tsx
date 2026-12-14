'use client';

import { useEffect, useMemo, useRef } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { NodeStability } from '@veyra/engine';
import type {
  BoardConnectionType,
  BoardGraph,
  BoardNode,
  BoardSpaceType,
} from './BoardTypes';
import { BoardValidator } from './BoardValidator';
import {
  getRunicMarbleTexture,
  getStoneTexture,
} from '@/scene/art/proceduralTextures';
import { useSceneStore, type GraphicsQuality } from '@/store/useSceneStore';

interface BoardRendererProps {
  graph: BoardGraph;
  quality: GraphicsQuality;
  legalTargetIds?: Set<string>;
  visionTargetIds?: Set<string>;
  attackTargetIds?: Set<string>;
  nodeStates?: Map<string, { stability: NodeStability; hasAetherCore?: boolean }>;
  onNodeClick?: (nodeId: string) => void;
}

const SPACE_COLORS: Record<BoardSpaceType, string> = {
  BASALT: '#4d7c5b',
  AETHER_VEIN: '#0ea5e9',
  SANCTUM_SPIRE: '#f59e0b',
  FORGE_PAD: '#94a3b8',
  FISSURE: '#b91c1c',
  BASTION_START: '#14b8a6',
};

const CONNECTION_COLORS: Record<BoardConnectionType, string> = {
  ADJACENT: '#cbd5e1',
  BRIDGE: '#38bdf8',
  RAMP: '#fbbf24',
  PORTAL: '#c084fc',
};

const NODE_RADIUS = 0.68;

/**
 * Renders any graph-based BoardGraph in 3D using InstancedMeshes:
 * - Supports both 100-square grid (SQUARE_100) and hexagonal graph topologies
 * - Carved stone pedestals + recessed terrain/resource caps
 * - Oriented bridge/ramp/portal pathways for non-square graph topologies
 */
export function BoardRenderer({
  graph,
  quality,
  legalTargetIds,
  visionTargetIds,
  attackTargetIds,
  nodeStates,
  onNodeClick,
}: BoardRendererProps) {
  const nodeMeshRef = useRef<THREE.InstancedMesh>(null);
  const capMeshRef = useRef<THREE.InstancedMesh>(null);
  const edgeMeshRef = useRef<THREE.InstancedMesh>(null);

  const stoneTex = useMemo(() => getStoneTexture(), []);
  const marbleTex = useMemo(() => getRunicMarbleTexture(), []);

  const selectedHexKey = useSceneStore((s) => s.selectedHexKey);
  const hoveredHexKey = useSceneStore((s) => s.hoveredHexKey);
  const selectHex = useSceneStore((s) => s.selectHex);
  const setHoveredHex = useSceneStore((s) => s.setHoveredHex);

  const isSquareBoard = graph.config.topology === 'SQUARE_100';

  const nodeMap = useMemo(() => {
    const map = new Map<string, BoardNode>();
    for (const n of graph.nodes) map.set(n.id, n);
    return map;
  }, [graph.nodes]);

  const activeNodeId = selectedHexKey ?? hoveredHexKey;
  const neighborIds = useMemo(() => {
    if (!activeNodeId) return new Set<string>();
    return new Set(BoardValidator.getNeighbors(graph, activeNodeId));
  }, [graph, activeNodeId]);

  const baseGeo = useMemo(() => {
    const geo = isSquareBoard
      ? new THREE.BoxGeometry(0.82, 1, 0.82)
      : new THREE.CylinderGeometry(NODE_RADIUS * 0.96, NODE_RADIUS * 1.06, 1, 6);
    geo.translate(0, 0.5, 0);
    return geo;
  }, [isSquareBoard]);

  const capGeo = useMemo(() => {
    const geo = isSquareBoard
      ? new THREE.BoxGeometry(0.73, 0.06, 0.73)
      : new THREE.CylinderGeometry(NODE_RADIUS * 0.82, NODE_RADIUS * 0.84, 0.06, 6);
    geo.translate(0, 0.03, 0);
    return geo;
  }, [isSquareBoard]);

  const edgeGeo = useMemo(() => new THREE.BoxGeometry(0.24, 0.09, 1), []);

  useEffect(() => {
    return () => {
      baseGeo.dispose();
      capGeo.dispose();
      edgeGeo.dispose();
    };
  }, [baseGeo, capGeo, edgeGeo]);

  // Update stone base + terrain cap instances
  useEffect(() => {
    const baseMesh = nodeMeshRef.current;
    const capMesh = capMeshRef.current;
    if (!baseMesh || !capMesh) return;

    const dummy = new THREE.Object3D();
    const baseColor = new THREE.Color();
    const capColor = new THREE.Color();

    graph.nodes.forEach((node, idx) => {
      const stateInfo = nodeStates?.get(node.id);
      const isCollapsed = stateInfo?.stability === 'COLLAPSED';
      const isCracked = stateInfo?.stability === 'CRACKED';

      const yBase = isCollapsed ? -0.45 : -0.14;
      const height = isCollapsed ? 0.06 : node.position.y;

      dummy.position.set(node.position.x, yBase, node.position.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(isCollapsed ? 0.35 : 1, height, isCollapsed ? 0.35 : 1);
      dummy.updateMatrix();
      baseMesh.setMatrixAt(idx, dummy.matrix);

      baseColor.set(isCollapsed ? '#0f172a' : node.elevation === 3 ? '#d6d3d1' : '#94a3b8');
      baseMesh.setColorAt(idx, baseColor);

      dummy.position.set(node.position.x, yBase + height, node.position.z);
      dummy.scale.set(isCollapsed ? 0.3 : 1, 1, isCollapsed ? 0.3 : 1);
      dummy.updateMatrix();
      capMesh.setMatrixAt(idx, dummy.matrix);

      // Subtle checkerboard contrast on 100-square board for clear readability
      if (isSquareBoard && node.spaceType === 'BASALT') {
        const parts = node.id.split('_');
        const r = Number(parts[1] ?? 0);
        const c = Number(parts[2] ?? 0);
        capColor.set((r + c) % 2 === 0 ? '#4d7c5b' : '#3d694c');
      } else {
        capColor.set(isCollapsed ? '#090d16' : SPACE_COLORS[node.spaceType]);
      }

      if (isCracked) {
        capColor.lerp(new THREE.Color('#ef4444'), 0.55);
      }
      if (attackTargetIds?.has(node.id)) {
        capColor.lerp(new THREE.Color('#f43f5e'), 0.65);
      } else if (legalTargetIds?.has(node.id)) {
        capColor.lerp(new THREE.Color('#34d399'), 0.55);
      } else if (visionTargetIds?.has(node.id)) {
        capColor.lerp(new THREE.Color('#f59e0b'), 0.38);
      } else if (node.id === selectedHexKey) {
        capColor.lerp(new THREE.Color('#38bdf8'), 0.55);
      } else if (!legalTargetIds && neighborIds.has(node.id)) {
        capColor.lerp(new THREE.Color('#6ee7b7'), 0.45);
      } else if (node.id === hoveredHexKey) {
        capColor.lerp(new THREE.Color('#ffffff'), 0.28);
      }
      capMesh.setColorAt(idx, capColor);
    });

    baseMesh.count = graph.nodes.length;
    capMesh.count = graph.nodes.length;
    baseMesh.instanceMatrix.needsUpdate = true;
    capMesh.instanceMatrix.needsUpdate = true;
    if (baseMesh.instanceColor) baseMesh.instanceColor.needsUpdate = true;
    if (capMesh.instanceColor) capMesh.instanceColor.needsUpdate = true;
  }, [
    graph.nodes,
    isSquareBoard,
    selectedHexKey,
    hoveredHexKey,
    neighborIds,
    legalTargetIds,
    visionTargetIds,
    attackTargetIds,
    nodeStates,
  ]);

  // Update connection bridge/ramp/portal instances (for non-square graph boards)
  useEffect(() => {
    const mesh = edgeMeshRef.current;
    if (!mesh || isSquareBoard) return;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const startVec = new THREE.Vector3();
    const endVec = new THREE.Vector3();
    const midVec = new THREE.Vector3();

    graph.connections.forEach((conn, idx) => {
      const a = nodeMap.get(conn.fromNodeId);
      const b = nodeMap.get(conn.toNodeId);
      if (!a || !b) return;

      startVec.set(a.position.x, a.position.y - 0.14, a.position.z);
      endVec.set(b.position.x, b.position.y - 0.14, b.position.z);
      midVec.addVectors(startVec, endVec).multiplyScalar(0.5);

      const length = startVec.distanceTo(endVec);
      dummy.position.copy(midVec);
      dummy.lookAt(endVec);
      dummy.scale.set(
        conn.connectionType === 'BRIDGE' ? 1.25 : 1,
        conn.connectionType === 'PORTAL' ? 0.6 : 1,
        Math.max(0.1, length - NODE_RADIUS * 1.1)
      );
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);

      color.set(CONNECTION_COLORS[conn.connectionType]);
      const isHighlighted =
        activeNodeId !== null &&
        (conn.fromNodeId === activeNodeId || conn.toNodeId === activeNodeId);
      if (isHighlighted) {
        color.lerp(new THREE.Color('#fde047'), 0.65);
      }
      mesh.setColorAt(idx, color);
    });

    mesh.count = graph.connections.length;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [graph.connections, isSquareBoard, nodeMap, activeNodeId]);

  const selectedNode = selectedHexKey ? nodeMap.get(selectedHexKey) ?? null : null;
  const hoveredNode = hoveredHexKey ? nodeMap.get(hoveredHexKey) ?? null : null;

  const aetherCoreNodes = useMemo(() => {
    if (!nodeStates) return [];
    return graph.nodes.filter((n) => nodeStates.get(n.id)?.hasAetherCore);
  }, [graph.nodes, nodeStates]);

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (e.instanceId === undefined) return;
    const node = graph.nodes[e.instanceId];
    if (node && node.id !== hoveredHexKey) {
      setHoveredHex(node.id);
    }
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.instanceId === undefined) return;
    const node = graph.nodes[e.instanceId];
    if (node) {
      selectHex(node.id);
      if (onNodeClick) onNodeClick(node.id);
    }
  };

  return (
    <group>
      {/* Carved Stone Frame surrounding the 100-Square Board */}
      {isSquareBoard && (
        <mesh position={[0, -0.16, 0]} receiveShadow={quality === 'standard'}>
          <boxGeometry args={[9.05, 0.16, 9.05]} />
          <meshStandardMaterial map={stoneTex} color="#334155" roughness={0.82} metalness={0.18} />
        </mesh>
      )}

      {/* Stone Pedestal Bases */}
      <instancedMesh
        key={`base_${isSquareBoard ? 'sq' : 'hex'}`}
        ref={nodeMeshRef}
        args={[baseGeo, undefined, Math.max(1, graph.nodes.length)]}
        castShadow={quality === 'standard'}
        receiveShadow={quality === 'standard'}
        onPointerMove={handlePointerMove}
        onPointerOut={() => setHoveredHex(null)}
        onClick={handleClick}
      >
        <meshStandardMaterial map={stoneTex} roughness={0.78} metalness={0.12} />
      </instancedMesh>

      {/* Recessed Terrain / Resource Caps */}
      <instancedMesh
        key={`cap_${isSquareBoard ? 'sq' : 'hex'}`}
        ref={capMeshRef}
        args={[capGeo, undefined, Math.max(1, graph.nodes.length)]}
        receiveShadow={quality === 'standard'}
        onPointerMove={handlePointerMove}
        onPointerOut={() => setHoveredHex(null)}
        onClick={handleClick}
      >
        <meshStandardMaterial map={marbleTex} roughness={0.5} metalness={0.2} />
      </instancedMesh>

      {/* Graph Connections (non-square topologies) */}
      {!isSquareBoard && (
        <instancedMesh
          ref={edgeMeshRef}
          args={[edgeGeo, undefined, Math.max(1, graph.connections.length)]}
          receiveShadow={quality === 'standard'}
        >
          <meshStandardMaterial map={stoneTex} roughness={0.52} metalness={0.28} />
        </instancedMesh>
      )}

      {/* Aether Cores on Board */}
      {aetherCoreNodes.map((n) => (
        <mesh key={`core_${n.id}`} position={[n.position.x, n.position.y + 0.16, n.position.z]}>
          <octahedronGeometry args={[0.16, 0]} />
          <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={0.85} />
        </mesh>
      ))}

      {/* Selected Node Ring */}
      {selectedNode && (
        <mesh
          position={[selectedNode.position.x, selectedNode.position.y - 0.06, selectedNode.position.z]}
          rotation={[-Math.PI / 2, 0, isSquareBoard ? Math.PI / 4 : Math.PI / 6]}
        >
          <ringGeometry
            args={[
              isSquareBoard ? 0.36 : NODE_RADIUS * 0.76,
              isSquareBoard ? 0.45 : NODE_RADIUS * 0.92,
              isSquareBoard ? 4 : 6,
            ]}
          />
          <meshBasicMaterial color="#38bdf8" />
        </mesh>
      )}

      {/* Hovered Node Ring */}
      {hoveredNode && hoveredNode.id !== selectedHexKey && (
        <mesh
          position={[hoveredNode.position.x, hoveredNode.position.y - 0.065, hoveredNode.position.z]}
          rotation={[-Math.PI / 2, 0, isSquareBoard ? Math.PI / 4 : Math.PI / 6]}
        >
          <ringGeometry
            args={[
              isSquareBoard ? 0.38 : NODE_RADIUS * 0.78,
              isSquareBoard ? 0.46 : NODE_RADIUS * 0.9,
              isSquareBoard ? 4 : 6,
            ]}
          />
          <meshBasicMaterial color="#f8fafc" transparent opacity={0.7} />
        </mesh>
      )}
    </group>
  );
}
