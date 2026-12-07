'use client';

import { useEffect, useMemo, useRef, type ComponentRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { generatePreviewBoard, getPreviewPlaceholders } from '@/scene/hexMath';
import { useSceneStore } from '@/store/useSceneStore';
import { TabletopEnvironment } from './TabletopEnvironment';
import { HexBoardMesh } from './HexBoardMesh';
import { UnitPlaceholders } from './UnitPlaceholders';

const DEFAULT_CAMERA_POS: [number, number, number] = [0, 11.5, 9.2];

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
      maxDistance={20}
      panSpeed={0.8}
    />
  );
}

export function TabletopCanvas() {
  const graphicsQuality = useSceneStore((s) => s.graphicsQuality);
  const clearSelection = useSceneStore((s) => s.clearSelection);

  const tiles = useMemo(() => generatePreviewBoard(4), []);
  const units = useMemo(() => getPreviewPlaceholders(), []);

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
        <fog attach="fog" args={['#05070c', 18, 36]} />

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
          shadow-camera-left={-10}
          shadow-camera-right={10}
          shadow-camera-top={10}
          shadow-camera-bottom={-10}
        />

        <TabletopEnvironment quality={graphicsQuality} />
        <HexBoardMesh tiles={tiles} quality={graphicsQuality} />
        <UnitPlaceholders units={units} tiles={tiles} quality={graphicsQuality} />

        <CameraController />
      </Canvas>
    </div>
  );
}
