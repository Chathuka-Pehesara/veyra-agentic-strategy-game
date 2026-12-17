'use client';

import { useEffect, useMemo, useRef, type ComponentRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { TroopTypeId } from '@veyra/engine';
import { BoardGenerator } from '@/board/BoardGenerator';
import { BoardRenderer } from '@/board/BoardRenderer';
import { CHARACTER_IDS, type CharacterId } from '@/characters/CharacterAppearance';
import { CharacterController } from '@/characters/CharacterController';
import { useArmyStore } from '@/store/useArmyStore';
import { useSceneStore, type SceneViewMode, type ScreenMode } from '@/store/useSceneStore';
import { TabletopEnvironment } from './TabletopEnvironment';

const MENU_CAMERA_POS: [number, number, number] = [7.6, 9.2, 11.2];
const BOARD_CAMERA_POS: [number, number, number] = [0, 12.8, 10.6];
const PREVIEW_CAMERA_POS: [number, number, number] = [0, 1.85, 3.2];

const ARMY_TEAM_TINTS: Record<'p1' | 'p2', string> = {
  p1: '#1d4ed8',
  p2: '#b91c1c',
};

function mapTroopToVisualCharacter(troopId: TroopTypeId): CharacterId {
  switch (troopId) {
    case 'WARLORD':
      return 'SOVEREIGN';
    case 'PIKEMAN':
    case 'PALADIN':
      return 'BASTION';
    case 'ARCHER':
      return 'WEAVER';
    case 'INFANTRY':
    default:
      return 'STRIDER';
  }
}

function CameraController({
  viewMode,
  screenMode,
}: {
  viewMode: SceneViewMode;
  screenMode: ScreenMode;
}) {
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const cameraResetTick = useSceneStore((s) => s.cameraResetTick);

  useEffect(() => {
    if (!controlsRef.current) return;
    if (screenMode === 'menu') {
      controlsRef.current.object.position.set(...MENU_CAMERA_POS);
      controlsRef.current.target.set(0, 0.3, 0);
    } else if (viewMode === 'character_preview') {
      controlsRef.current.object.position.set(...PREVIEW_CAMERA_POS);
      controlsRef.current.target.set(0, 0.72, 0);
    } else {
      controlsRef.current.object.position.set(...BOARD_CAMERA_POS);
      controlsRef.current.target.set(0, 0, 0);
    }
    controlsRef.current.update();
  }, [screenMode, viewMode, cameraResetTick]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      autoRotate={screenMode === 'menu'}
      autoRotateSpeed={0.42}
      minPolarAngle={0.25}
      maxPolarAngle={viewMode === 'character_preview' ? Math.PI / 1.9 : Math.PI / 2.5}
      minDistance={viewMode === 'character_preview' ? 2.0 : 6.5}
      maxDistance={viewMode === 'character_preview' ? 6.0 : 26}
      panSpeed={0.8}
    />
  );
}

export function TabletopCanvas() {
  const graphicsQuality = useSceneStore((s) => s.graphicsQuality);
  const screenMode = useSceneStore((s) => s.screenMode);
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

  // 100-Square Army Battle & Formation state
  const armyPhase = useArmyStore((s) => s.phase);
  const armyState = useArmyStore((s) => s.armyState);
  const armySelectedUnitId = useArmyStore((s) => s.selectedUnitId);
  const armyActionMode = useArmyStore((s) => s.actionMode);
  const unitAnimations = useArmyStore((s) => s.unitAnimations);
  const selectArmyUnit = useArmyStore((s) => s.selectUnit);
  const placeTroopOnHomeSquare = useArmyStore((s) => s.placeTroopOnHomeSquare);
  const moveSelectedUnit = useArmyStore((s) => s.moveSelectedUnit);
  const attackWithSelectedUnit = useArmyStore((s) => s.attackWithSelectedUnit);
  const getHighlightedSquares = useArmyStore((s) => s.getHighlightedSquares);

  const labGraph = useMemo(() => BoardGenerator.generate(boardConfig), [boardConfig]);

  const highlights = useMemo(() => {
    if (screenMode === 'menu' || viewMode !== 'play') return null;
    return getHighlightedSquares();
  }, [screenMode, viewMode, armyPhase, armyState, armySelectedUnitId, getHighlightedSquares]);

  const handleArmyNodeClick = (nodeId: string) => {
    if (screenMode === 'menu') return;
    if (armyPhase === 'formation') {
      placeTroopOnHomeSquare(nodeId);
      return;
    }
    if (armySelectedUnitId) {
      if (armyActionMode === 'ATTACK') {
        attackWithSelectedUnit(nodeId);
      } else {
        moveSelectedUnit(nodeId);
      }
    }
  };

  const boardLabUnits = useMemo(() => {
    const startNodes = labGraph.nodes.filter((n) => n.isStartNode);
    return CHARACTER_IDS.map((charId: CharacterId, idx: number) => {
      const node =
        startNodes[idx % startNodes.length] ?? labGraph.nodes[idx % labGraph.nodes.length];
      return { id: `unit_${charId.toLowerCase()}`, characterId: charId, node };
    });
  }, [labGraph]);

  const effectiveViewMode: SceneViewMode = screenMode === 'menu' ? 'play' : viewMode;

  return (
    <div className="veyra-sky-bg h-screen w-screen">
      <Canvas
        shadows={graphicsQuality === 'standard'}
        dpr={graphicsQuality === 'low' ? 1 : [1, 1.5]}
        camera={{ position: MENU_CAMERA_POS, fov: 42, near: 0.1, far: 100 }}
        onPointerMissed={() => {
          clearSelection();
          selectArmyUnit(null);
        }}
        gl={{ alpha: true, antialias: graphicsQuality === 'standard', powerPreference: 'default' }}
      >
        <hemisphereLight args={['#e0f2fe', '#365314', 1.55]} />
        <directionalLight
          position={[9, 15, 7]}
          color="#fffbeb"
          intensity={2.35}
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
        <directionalLight position={[-9, 8, -9]} color="#bae6fd" intensity={0.85} />

        {effectiveViewMode === 'play' && (
          <>
            <TabletopEnvironment quality={graphicsQuality} />
            <BoardRenderer
              graph={armyState.board}
              quality={graphicsQuality}
              legalTargetIds={
                highlights
                  ? armyPhase === 'formation'
                    ? highlights.homeZone
                    : highlights.moves
                  : undefined
              }
              visionTargetIds={highlights?.vision}
              attackTargetIds={highlights?.attacks}
              onNodeClick={handleArmyNodeClick}
            />
            {armyState.units
              .filter((u) => u.alive)
              .map((unit) => {
                const node = armyState.board.nodes.find((n) => n.id === unit.nodeId);
                if (!node) return null;
                const isSelected = screenMode === 'in_game' && armySelectedUnitId === unit.id;
                const anim = unitAnimations[unit.id] ?? 'idle';
                return (
                  <CharacterController
                    key={unit.id}
                    characterId={mapTroopToVisualCharacter(unit.troopId)}
                    targetX={node.position.x}
                    targetY={node.position.y - 0.14}
                    targetZ={node.position.z}
                    animation={anim}
                    isSelected={isSelected}
                    isHovered={screenMode === 'in_game' && hoveredUnitId === unit.id}
                    teamTint={ARMY_TEAM_TINTS[unit.ownerId]}
                    facingY={unit.ownerId === 'p1' ? Math.PI : 0}
                    castShadow={graphicsQuality === 'standard'}
                    onSelect={() => {
                      if (screenMode === 'menu') return;
                      if (armyPhase === 'formation') {
                        placeTroopOnHomeSquare(node.id);
                        return;
                      }
                      if (
                        armySelectedUnitId &&
                        armyActionMode === 'ATTACK' &&
                        unit.ownerId !== armyState.activePlayerId
                      ) {
                        attackWithSelectedUnit(node.id);
                      } else {
                        selectArmyUnit(unit.id);
                        selectHex(node.id);
                      }
                    }}
                    onHoverChange={(h) => {
                      if (screenMode === 'in_game') setHoveredUnit(h ? unit.id : null);
                    }}
                  />
                );
              })}
          </>
        )}

        {effectiveViewMode === 'board' && (
          <>
            <TabletopEnvironment quality={graphicsQuality} />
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

        {effectiveViewMode === 'character_preview' && (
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

        <CameraController viewMode={effectiveViewMode} screenMode={screenMode} />
      </Canvas>
    </div>
  );
}
