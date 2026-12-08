'use client';

import { useEffect, useMemo, useRef, type ComponentRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { BoardGenerator } from '@/board/BoardGenerator';
import { BoardRenderer } from '@/board/BoardRenderer';
import { CHARACTER_IDS, type CharacterId } from '@/characters/CharacterAppearance';
import { CharacterController } from '@/characters/CharacterController';
import { useSceneStore, type SceneViewMode } from '@/store/useSceneStore';
import { TabletopEnvironment } from './TabletopEnvironment';

const BOARD_CAMERA_POS: [number, number, number] = [0, 12.6, 10.2];
const PREVIEW_CAMERA_POS: [number, number, number] = [0, 1.85, 3.2];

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

  const graph = useMemo(() => BoardGenerator.generate(boardConfig), [boardConfig]);

  // Place our 4 stylized fantasy characters on valid graph start/approach nodes
  const boardUnits = useMemo(() => {
    const startNodes = graph.nodes.filter((n) => n.isStartNode);
    return CHARACTER_IDS.map((charId: CharacterId, idx: number) => {
      const node = startNodes[idx % startNodes.length] ?? graph.nodes[idx % graph.nodes.length];
      return {
        id: `unit_${charId.toLowerCase()}`,
        characterId: charId,
        node,
      };
    });
  }, [graph]);

  return (
    <div className="h-screen w-screen bg-[#05070c]">
      <Canvas
        shadows={graphicsQuality === 'standard'}
        dpr={graphicsQuality === 'low' ? 1 : [1, 1.5]}
        camera={{ position: BOARD_CAMERA_POS, fov: 42, near: 0.1, far: 100 }}
        onPointerMissed={() => clearSelection()}
        gl={{ antialias: graphicsQuality === 'standard', powerPreference: 'default' }}
      >
        <color attach="background" args={['#05070c']} />
        <fog attach="fog" args={['#05070c', 20, 40]} />

        {/* Lightweight 2-light tabletop rig */}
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

        {viewMode === 'board' ? (
          <>
            <group scale={1.12}>
              <TabletopEnvironment quality={graphicsQuality} />
            </group>
            <BoardRenderer graph={graph} quality={graphicsQuality} />
            {boardUnits.map(({ id, characterId, node }) => {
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
        ) : (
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
