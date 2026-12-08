'use client';

import { useMemo } from 'react';
import type { CharacterId } from '@/characters/CharacterAppearance';
import { CharacterController } from '@/characters/CharacterController';
import {
  hexKey,
  type PlaceholderArchetype,
  type VisualHexTile,
  type VisualUnitPlaceholder,
} from '@/scene/hexMath';
import { useSceneStore, type GraphicsQuality } from '@/store/useSceneStore';

interface UnitPlaceholdersProps {
  units: VisualUnitPlaceholder[];
  tiles: VisualHexTile[];
  quality: GraphicsQuality;
}

function mapArchetypeToCharacterId(archetype: PlaceholderArchetype): CharacterId {
  switch (archetype) {
    case 'SOVEREIGN':
      return 'SOVEREIGN';
    case 'BASTION':
      return 'BASTION';
    case 'WEAVER':
      return 'WEAVER';
    case 'STRIDER':
    case 'ARTILLERIST':
    case 'WARDEN':
    default:
      return 'STRIDER';
  }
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
          <CharacterController
            key={unit.id}
            characterId={mapArchetypeToCharacterId(unit.archetype)}
            targetX={tile.x}
            targetY={tile.height - 0.14}
            targetZ={tile.z}
            animation={animState}
            isSelected={isSelected}
            isHovered={hoveredUnitId === unit.id}
            castShadow={quality === 'standard'}
            facingY={unit.team === 'AZURE' ? Math.PI * 0.35 : -Math.PI * 0.65}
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
