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
import { useSceneStore, type GraphicsQuality } from '@/store/useSceneStore';

interface BoardRendererProps {
  graph: BoardGraph;
  quality: GraphicsQuality;
  legalTargetIds?: Set<string>;
  nodeStates?: Map<string, { stability: NodeStability; hasAetherCore?: boolean }>;
  onNodeClick?: (nodeId: string) => void;
}

const SPACE_COLORS: Record<BoardSpaceType, string> = {
  BASALT: '#334155',
  AETHER_VEIN: '#0284c7',
  SANCTUM_SPIRE: '#d97706',
  FORGE_PAD: '#64748b',
  FISSURE: '#991b1b',
  BASTION_START: '#0f766e',
};

const CONNECTION_COLORS: Record<BoardConnectionType, string> = {
  ADJACENT: '#475569',
  BRIDGE: '#0ea5e9',
  RAMP: '#f59e0b',
  PORTAL: '#a855f7',
};

const NODE_RADIUS = 0.68;

/**
 * Renders any graph-based BoardGraph in 3D using InstancedMesh for nodes
 * and oriented 3D spans for connections (walkways, bridges, ramps, portals).
 */
export function BoardRenderer({
  graph,
  quality,
  legalTargetIds,
  nodeStates,
  onNodeClick,
}: BoardRendererProps) {
  const nodeMeshRef = useRef<THREE.InstancedMesh>(null);
  const edgeMeshRef = useRef<THREE.InstancedMesh>(null);

  const selectedHexKey = useSceneStore((s) => s.selectedHexKey);
  const hoveredHexKey = useSceneStore((s) => s.hoveredHexKey);
  const selectHex = useSceneStore((s) => s.selectHex);
  const setHoveredHex = useSceneStore((s) => s.setHoveredHex);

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

  const nodeGeo = useMemo(() => {
    const geo = new THREE.CylinderGeometry(NODE_RADIUS * 0.94, NODE_RADIUS * 1.02, 1, 6);
    geo.translate(0, 0.5, 0);
    return geo;
  }, []);

  const edgeGeo = useMemo(() => new THREE.BoxGeometry(0.18, 0.08, 1), []);

  useEffect(() => {
    return () => {
      nodeGeo.dispose();
      edgeGeo.dispose();
    };
  }, [nodeGeo, edgeGeo]);

  // Update node instances
  useEffect(() => {
    const mesh = nodeMeshRef.current;
    if (!mesh) return;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    graph.nodes.forEach((node, idx) => {
      const stateInfo = nodeStates?.get(node.id);
      const isCollapsed = stateInfo?.stability === 'COLLAPSED';
      const isCracked = stateInfo?.stability === 'CRACKED';

      dummy.position.set(node.position.x, isCollapsed ? -0.45 : -0.14, node.position.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(
        isCollapsed ? 0.35 : 1,
        isCollapsed ? 0.06 : node.position.y,
        isCollapsed ? 0.35 : 1
      );
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);

      color.set(isCollapsed ? '#090d16' : SPACE_COLORS[node.spaceType]);
      if (isCracked) {
        color.lerp(new THREE.Color('#ef4444'), 0.45);
      }
      if (legalTargetIds?.has(node.id)) {
        color.lerp(new THREE.Color('#10b981'), 0.55);
      } else if (node.id === selectedHexKey) {
        color.lerp(new THREE.Color('#38bdf8'), 0.5);
      } else if (!legalTargetIds && neighborIds.has(node.id)) {
        color.lerp(new THREE.Color('#34d399'), 0.45);
      } else if (node.id === hoveredHexKey) {
        color.lerp(new THREE.Color('#f8fafc'), 0.25);
      }
      mesh.setColorAt(idx, color);
    });

    mesh.count = graph.nodes.length;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [graph.nodes, selectedHexKey, hoveredHexKey, neighborIds, legalTargetIds, nodeStates]);

  // Update connection bridge/ramp/portal instances
  useEffect(() => {
    const mesh = edgeMeshRef.current;
    if (!mesh) return;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const startVec = new THREE.Vector3();
    const endVec = new THREE.Vector3();
    const midVec = new THREE.Vector3();

    graph.connections.forEach((conn, idx) => {
      const a = nodeMap.get(conn.fromNodeId);
      const b = nodeMap.get(conn.toNodeId);
      if (!a || !b) return;

      startVec.set(a.position.x, a.position.y - 0.16, a.position.z);
      endVec.set(b.position.x, b.position.y - 0.16, b.position.z);
      midVec.addVectors(startVec, endVec).multiplyScalar(0.5);

      const length = startVec.distanceTo(endVec);
      dummy.position.copy(midVec);
      dummy.lookAt(endVec);
      dummy.scale.set(
        conn.connectionType === 'BRIDGE' ? 1.3 : 1,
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
        color.lerp(new THREE.Color('#6ee7b7'), 0.65);
      }
      mesh.setColorAt(idx, color);
    });

    mesh.count = graph.connections.length;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [graph.connections, nodeMap, activeNodeId]);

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
      {/* Graph Nodes */}
      <instancedMesh
        ref={nodeMeshRef}
        args={[nodeGeo, undefined, Math.max(1, graph.nodes.length)]}
        castShadow={quality === 'standard'}
        receiveShadow={quality === 'standard'}
        onPointerMove={handlePointerMove}
        onPointerOut={() => setHoveredHex(null)}
        onClick={handleClick}
      >
        <meshStandardMaterial roughness={0.72} metalness={0.2} />
      </instancedMesh>

      {/* Graph Connections */}
      <instancedMesh
        ref={edgeMeshRef}
        args={[edgeGeo, undefined, Math.max(1, graph.connections.length)]}
        receiveShadow={quality === 'standard'}
      >
        <meshStandardMaterial roughness={0.55} metalness={0.35} />
      </instancedMesh>

      {/* Aether Cores on Board */}
      {aetherCoreNodes.map((n) => (
        <mesh key={`core_${n.id}`} position={[n.position.x, n.position.y + 0.12, n.position.z]}>
          <octahedronGeometry args={[0.16, 0]} />
          <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={0.8} />
        </mesh>
      ))}

      {/* Selected Node Ring */}
      {selectedNode && (
        <mesh
          position={[selectedNode.position.x, selectedNode.position.y - 0.13, selectedNode.position.z]}
          rotation={[-Math.PI / 2, 0, Math.PI / 6]}
        >
          <ringGeometry args={[NODE_RADIUS * 0.75, NODE_RADIUS * 0.92, 6]} />
          <meshBasicMaterial color="#38bdf8" />
        </mesh>
      )}

      {/* Hovered Node Ring */}
      {hoveredNode && hoveredNode.id !== selectedHexKey && (
        <mesh
          position={[hoveredNode.position.x, hoveredNode.position.y - 0.132, hoveredNode.position.z]}
          rotation={[-Math.PI / 2, 0, Math.PI / 6]}
        >
          <ringGeometry args={[NODE_RADIUS * 0.78, NODE_RADIUS * 0.9, 6]} />
          <meshBasicMaterial color="#f8fafc" transparent opacity={0.65} />
        </mesh>
      )}
    </group>
  );
}
