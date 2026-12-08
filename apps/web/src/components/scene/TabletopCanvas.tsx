'use client';

import { useEffect, useMemo, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { ComponentRef } from 'react';
import { generateAdaptiveBoard } from '@/scene/boardGenerator';
import { getShowcaseUnits } from '@/scene/hexMath';
import { useSceneStore } from '@/store/useSceneStore';
import { TabletopEnvironment } from './TabletopEnvironment';
import { HexBoardMesh } from './HexBoardMesh';
import { UnitPlaceholders } from './UnitPlaceholders';

const DEFAULT_CAMERA_POS: [number, number, number] = [0, 12.2, 9.8];

function CameraController() {
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const cameraResetTick = useSceneStore((s) => s.cameraResetTick);

  useEffect(() => {
    if (cameraResetTick === 0 || !controlsRef.current) return;
    controlsRef.current.object.position.set(...DEFAULT_CAMERA_POS);
    controlsRef.current.target.set(0, 0, 0);
    controlsRef.current.update();
  }, [cameraResetTick]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minPolarAngle={0.25}
      maxPolarAngle={Math.PI / 2.5}
      minDistance={6.5}
      maxDistance={23}
      panSpeed={0.8}
    />
  );
}

export function TabletopCanvas() {
  const graphicsQuality = useSceneStore((s) => s.graphicsQuality);
  const boardConfig = useSceneStore((s) => s.boardConfig);
  const clearSelection = useSceneStore((s) => s.clearSelection);

  const tiles = useMemo(() => generateAdaptiveBoard(boardConfig), [boardConfig]);
  const units = useMemo(() => getShowcaseUnits(), []);

  return (
    <div className="h-screen w-screen bg-[#05070c]">
      <Canvas
        shadows={graphicsQuality === 'standard'}
        dpr={graphicsQuality === 'low' ? 1 : [1, 1.5]}
        camera={{ position: DEFAULT_CAMERA_POS, fov: 42, near: 0.1, far: 100 }}
        onPointerMissed={() => clearSelection()}
        gl={{ antialias: graphicsQuality === 'standard', powerPreference: 'default' }}
      >
        <color attach="background" args={['#05070c']} />
        <fog attach="fog" args={['#05070c', 20, 40]} />

        {/* Lightweight 2-light tabletop rig */}
        <hemisphereLight args={['#bae6fd', '#0f172a', 0.85]} />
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

        <group scale={boardConfig.radius === 5 ? 1.15 : 1}>
          <TabletopEnvironment quality={graphicsQuality} />
        </group>
        <HexBoardMesh tiles={tiles} quality={graphicsQuality} />
        <UnitPlaceholders units={units} tiles={tiles} quality={graphicsQuality} />

        <CameraController />
      </Canvas>
    </div>
  );
}
