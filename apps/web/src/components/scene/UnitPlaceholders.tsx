'use client';

import { useMemo } from 'react';
import {
  hexKey,
  type VisualHexTile,
  type VisualUnitPlaceholder,
} from '@/scene/hexMath';
import { useSceneStore, type GraphicsQuality } from '@/store/useSceneStore';
import { StylizedCharacter } from './StylizedCharacter';

interface UnitPlaceholdersProps {
  units: VisualUnitPlaceholder[];
  tiles: VisualHexTile[];
  quality: GraphicsQuality;
}

export function UnitPlaceholders({ units, tiles, quality }: UnitPlaceholdersProps) {
  const selectedUnitId = useSceneStore((s) => s.selectedUnitId);
  const hoveredUnitId = useSceneStore((s) => s.hoveredUnitId);
  const previewAnimation = useSceneStore((s) => s.previewAnimation);
  const selectUnit = useSceneStore((s) => s.selectUnit);
  const selectHex = useSceneStore((s) => s.selectHex);
  const setHoveredUnit = useSceneStore((s) => s.setHoveredUnit);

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
        const isSelected = selectedUnitId === unit.id;
        const animState =
          selectedUnitId === null || isSelected ? previewAnimation : 'idle';

        return (
          <StylizedCharacter
            key={unit.id}
            id={unit.id}
            archetype={unit.archetype}
            team={unit.team}
            targetX={tile.x}
            targetY={tile.height - 0.14}
            targetZ={tile.z}
            isSelected={isSelected}
            isHovered={hoveredUnitId === unit.id}
            animationState={animState}
            castShadow={quality === 'standard'}
            onSelect={() => {
              selectUnit(unit.id);
              selectHex(tile.key);
            }}
            onHoverChange={(hovered) => setHoveredUnit(hovered ? unit.id : null)}
          />
        );
      })}
    </group>
  );
}
