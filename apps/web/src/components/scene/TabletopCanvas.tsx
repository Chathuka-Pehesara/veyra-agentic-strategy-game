'use client';

import { useEffect, useMemo, useRef, type ComponentRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { UnitArchetype } from '@veyra/engine';
import { BoardGenerator } from '@/board/BoardGenerator';
import { BoardRenderer } from '@/board/BoardRenderer';
import { CHARACTER_IDS, type CharacterId } from '@/characters/CharacterAppearance';
import { CharacterController } from '@/characters/CharacterController';
import { useMatchStore } from '@/store/useMatchStore';
import { useSceneStore, type SceneViewMode } from '@/store/useSceneStore';
import { TabletopEnvironment } from './TabletopEnvironment';

const BOARD_CAMERA_POS: [number, number, number] = [0, 12.6, 10.2];
const PREVIEW_CAMERA_POS: [number, number, number] = [0, 1.85, 3.2];

const PLAYER_TEAM_TINTS: Record<string, string> = {
  p1: '#1d4ed8',
  p2: '#b91c1c',
  p3: '#059669',
  p4: '#d97706',
};

function mapEngineArchetypeToVisual(arch: UnitArchetype): CharacterId {
  if (arch === 'SOVEREIGN' || arch === 'BASTION' || arch === 'WEAVER' || arch === 'STRIDER') {
    return arch;
  }
  return arch === 'ARTILLERIST' ? 'STRIDER' : 'BASTION';
}

function CameraController({ viewMode }: { viewMode: SceneViewMode }) {
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const cameraResetTick = useSceneStore((s) => s.cameraResetTick);

  useEffect(() => {
    if (!controlsRef.current) return;
    if (viewMode === 'character_preview') {
      controlsRef.current.object.position.set(...PREVIEW_CAMERA_POS);
      controlsRef.current.target.set(0, 0.72, 0);
    } else {
      controlsRef.current.object.position.set(...BOARD_CAMERA_POS);
      controlsRef.current.target.set(0, 0, 0);
    }
    controlsRef.current.update();
  }, [viewMode, cameraResetTick]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minPolarAngle={0.25}
      maxPolarAngle={viewMode === 'character_preview' ? Math.PI / 1.9 : Math.PI / 2.5}
      minDistance={viewMode === 'character_preview' ? 2.0 : 6.5}
      maxDistance={viewMode === 'character_preview' ? 6.0 : 25}
      panSpeed={0.8}
    />
  );
}

export function TabletopCanvas() {
  const graphicsQuality = useSceneStore((s) => s.graphicsQuality);
  const boardConfig = useSceneStore((s) => s.boardConfig);
  const viewMode = useSceneStore((s) => s.viewMode);
  const previewCharacterId = useSceneStore((s) => s.previewCharacterId);
  const previewAnimation = useSceneStore((s) => s.previewAnimation);
  const selectedUnitId = useSceneStore((s) => s.selectedUnitId);
  const hoveredUnitId = useSceneStore((s) => s.hoveredUnitId);
  const selectUnit = useSceneStore((s) => s.selectUnit);
  const selectHex = useSceneStore((s) => s.selectHex);
  const setHoveredUnit = useSceneStore((s) => s.setHoveredUnit);
  const clearSelection = useSceneStore((s) => s.clearSelection);

  // Play mode state from @veyra/engine via useMatchStore
  const gameState = useMatchStore((s) => s.gameState);
  const matchSelectedUnitId = useMatchStore((s) => s.selectedUnitId);
  const actionMode = useMatchStore((s) => s.actionMode);
  const unitAnimations = useMatchStore((s) => s.unitAnimations);
  const selectMatchUnit = useMatchStore((s) => s.selectUnit);
  const performAction = useMatchStore((s) => s.performAction);
  const getLegalTargetNodeIds = useMatchStore((s) => s.getLegalTargetNodeIds);

  const labGraph = useMemo(() => BoardGenerator.generate(boardConfig), [boardConfig]);

  const legalTargetIds = useMemo(() => {
    if (viewMode !== 'play') return undefined;
    return getLegalTargetNodeIds();
  }, [viewMode, gameState, matchSelectedUnitId, actionMode, getLegalTargetNodeIds]);

  const playNodeStates = useMemo(() => {
    const map = new Map<string, { stability: 'NORMAL' | 'CRACKED' | 'COLLAPSED'; hasAetherCore?: boolean }>();
    for (const n of gameState.board.nodes) {
      map.set(n.id, { stability: n.stability, hasAetherCore: n.hasAetherCore });
    }
    return map;
  }, [gameState.board.nodes]);

  const handlePlayNodeClick = (nodeId: string) => {
    const activePlayer = gameState.players[gameState.activePlayerIndex];
    if (!activePlayer || !matchSelectedUnitId || gameState.status !== 'ACTIVE') return;

    if (actionMode === 'MOVE') {
      performAction({ type: 'MOVE', unitId: matchSelectedUnitId, targetNodeId: nodeId });
    } else if (actionMode === 'ATTACK') {
      performAction({ type: 'ATTACK', unitId: matchSelectedUnitId, targetNodeId: nodeId });
    } else if (actionMode === 'SHIFT_UP') {
      performAction({ type: 'SHIFT_TILE', unitId: matchSelectedUnitId, targetNodeId: nodeId, shiftDelta: 1 });
    } else if (actionMode === 'SHIFT_DOWN') {
      performAction({ type: 'SHIFT_TILE', unitId: matchSelectedUnitId, targetNodeId: nodeId, shiftDelta: -1 });
    } else if (actionMode === 'ANCHOR_TILE') {
      performAction({ type: 'ANCHOR_TILE', unitId: matchSelectedUnitId, targetNodeId: nodeId });
    } else if (actionMode === 'ABILITY') {
      const unit = gameState.units.find((u) => u.id === matchSelectedUnitId);
      if (!unit) return;
      if (unit.archetype === 'BASTION') {
        performAction({ type: 'ABILITY', unitId: unit.id, abilityId: 'SEISMIC_SLAM', targetNodeId: nodeId });
      } else if (unit.archetype === 'WEAVER') {
        performAction({ type: 'ABILITY', unitId: unit.id, abilityId: 'SIPHON_PULSE', targetNodeId: nodeId });
      } else if (unit.archetype === 'STRIDER') {
        performAction({ type: 'ABILITY', unitId: unit.id, abilityId: 'PHASE_STEP', targetNodeId: nodeId });
      } else if (unit.archetype === 'ARTILLERIST') {
        performAction({ type: 'ABILITY', unitId: unit.id, abilityId: 'ARC_MORTAR', targetNodeId: nodeId });
      } else if (unit.archetype === 'WARDEN') {
        performAction({ type: 'ABILITY', unitId: unit.id, abilityId: 'AEGIS_LINK', targetNodeId: nodeId });
      } else if (unit.archetype === 'SOVEREIGN') {
        performAction({ type: 'ABILITY', unitId: unit.id, abilityId: 'TECTONIC_DECREE', targetNodeId: nodeId, shiftDelta: 1 });
      }
    }
  };

  const boardLabUnits = useMemo(() => {
    const startNodes = labGraph.nodes.filter((n) => n.isStartNode);
    return CHARACTER_IDS.map((charId: CharacterId, idx: number) => {
      const node = startNodes[idx % startNodes.length] ?? labGraph.nodes[idx % labGraph.nodes.length];
      return { id: `unit_${charId.toLowerCase()}`, characterId: charId, node };
    });
  }, [labGraph]);

  return (
    <div className="h-screen w-screen bg-[#05070c]">
      <Canvas
        shadows={graphicsQuality === 'standard'}
        dpr={graphicsQuality === 'low' ? 1 : [1, 1.5]}
        camera={{ position: BOARD_CAMERA_POS, fov: 42, near: 0.1, far: 100 }}
        onPointerMissed={() => {
          clearSelection();
          selectMatchUnit(null);
        }}
        gl={{ antialias: graphicsQuality === 'standard', powerPreference: 'default' }}
      >
        <color attach="background" args={['#05070c']} />
        <fog attach="fog" args={['#05070c', 20, 40]} />

        <hemisphereLight args={['#bae6fd', '#0f172a', 0.9]} />
        <directionalLight
          position={[7, 13, 6]}
          intensity={1.55}
          castShadow={graphicsQuality === 'standard'}
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-near={1}
          shadow-camera-far={35}
          shadow-camera-left={-11}
          shadow-camera-right={11}
          shadow-camera-top={11}
          shadow-camera-bottom={-11}
        />

        {viewMode === 'play' && (
          <>
            <group scale={1.12}>
              <TabletopEnvironment quality={graphicsQuality} />
            </group>
            <BoardRenderer
              graph={gameState.board}
              quality={graphicsQuality}
              legalTargetIds={legalTargetIds}
              nodeStates={playNodeStates}
              onNodeClick={handlePlayNodeClick}
            />
            {gameState.units
              .filter((u) => u.alive)
              .map((unit) => {
                const node = gameState.board.nodes.find((n) => n.id === unit.nodeId);
                if (!node) return null;
                const isSelected = matchSelectedUnitId === unit.id;
                const anim = unitAnimations[unit.id] ?? 'idle';
                return (
                  <CharacterController
                    key={unit.id}
                    characterId={mapEngineArchetypeToVisual(unit.archetype)}
                    targetX={node.position.x}
                    targetY={node.position.y - 0.14}
                    targetZ={node.position.z}
                    animation={anim}
                    isSelected={isSelected}
                    isHovered={hoveredUnitId === unit.id}
                    teamTint={PLAYER_TEAM_TINTS[unit.ownerId]}
                    castShadow={graphicsQuality === 'standard'}
                    onSelect={() => {
                      const activePlayer = gameState.players[gameState.activePlayerIndex];
                      if (
                        matchSelectedUnitId &&
                        (actionMode === 'ATTACK' || actionMode === 'ABILITY') &&
                        unit.ownerId !== activePlayer?.id
                      ) {
                        handlePlayNodeClick(node.id);
                      } else {
                        selectMatchUnit(unit.id);
                        selectHex(node.id);
                      }
                    }}
                    onHoverChange={(h) => setHoveredUnit(h ? unit.id : null)}
                  />
                );
              })}
          </>
        )}

        {viewMode === 'board' && (
          <>
            <group scale={1.12}>
              <TabletopEnvironment quality={graphicsQuality} />
            </group>
            <BoardRenderer graph={labGraph} quality={graphicsQuality} />
            {boardLabUnits.map(({ id, characterId, node }) => {
              if (!node) return null;
              const isSelected = selectedUnitId === id;
              const anim = selectedUnitId === null || isSelected ? previewAnimation : 'idle';
              return (
                <CharacterController
                  key={id}
                  characterId={characterId}
                  targetX={node.position.x}
                  targetY={node.position.y - 0.14}
                  targetZ={node.position.z}
                  animation={anim}
                  isSelected={isSelected}
                  isHovered={hoveredUnitId === id}
                  castShadow={graphicsQuality === 'standard'}
                  onSelect={() => {
                    selectUnit(id);
                    selectHex(node.id);
                  }}
                  onHoverChange={(h) => setHoveredUnit(h ? id : null)}
                />
              );
            })}
          </>
        )}

        {viewMode === 'character_preview' && (
          <group>
            <mesh position={[0, -0.06, 0]} receiveShadow={graphicsQuality === 'standard'}>
              <cylinderGeometry args={[1.15, 1.35, 0.12, 8]} />
              <meshStandardMaterial color="#1e293b" roughness={0.75} metalness={0.25} />
            </mesh>
            <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[1.05, 1.14, 24]} />
              <meshBasicMaterial color="#38bdf8" transparent opacity={0.45} />
            </mesh>
            <CharacterController
              characterId={previewCharacterId}
              targetX={0}
              targetY={0}
              targetZ={0}
              animation={previewAnimation}
              isSelected
              turntableRotate
              castShadow={graphicsQuality === 'standard'}
            />
          </group>
        )}

        <CameraController viewMode={viewMode} />
      </Canvas>
    </div>
  );
}
