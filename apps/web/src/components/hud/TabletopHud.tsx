'use client';

import { useMemo } from 'react';
import {
  CHARACTER_APPEARANCES,
  CHARACTER_IDS,
  type CharacterAnimationName,
} from '@/characters/CharacterAppearance';
import {
  generateAdaptiveBoard,
  validateBoard,
  type BoardBiome,
  type BoardRadius,
  type PlayerCount,
} from '@/scene/boardGenerator';
import { getShowcaseUnits } from '@/scene/hexMath';
import { useSceneStore } from '@/store/useSceneStore';

const BIOMES: BoardBiome[] = ['STANDARD', 'TECTONIC', 'HIGHLAND', 'AETHER_STORM'];
const ANIMATIONS: CharacterAnimationName[] = ['idle', 'walk', 'ability', 'victory'];

export function TabletopHud() {
  const selectedHexKey = useSceneStore((s) => s.selectedHexKey);
  const hoveredHexKey = useSceneStore((s) => s.hoveredHexKey);
  const selectedUnitId = useSceneStore((s) => s.selectedUnitId);
  const graphicsQuality = useSceneStore((s) => s.graphicsQuality);
  const boardConfig = useSceneStore((s) => s.boardConfig);
  const previewAnimation = useSceneStore((s) => s.previewAnimation);
  const viewMode = useSceneStore((s) => s.viewMode);
  const previewCharacterId = useSceneStore((s) => s.previewCharacterId);

  const setGraphicsQuality = useSceneStore((s) => s.setGraphicsQuality);
  const triggerCameraReset = useSceneStore((s) => s.triggerCameraReset);
  const clearSelection = useSceneStore((s) => s.clearSelection);
  const setBoardConfig = useSceneStore((s) => s.setBoardConfig);
  const randomizeSeed = useSceneStore((s) => s.randomizeSeed);
  const setPreviewAnimation = useSceneStore((s) => s.setPreviewAnimation);
  const setViewMode = useSceneStore((s) => s.setViewMode);
  const setPreviewCharacterId = useSceneStore((s) => s.setPreviewCharacterId);

  const tiles = useMemo(() => generateAdaptiveBoard(boardConfig), [boardConfig]);
  const validation = useMemo(() => validateBoard(tiles, boardConfig), [tiles, boardConfig]);
  const units = useMemo(() => getShowcaseUnits(), []);

  const activeHex = useMemo(
    () => tiles.find((t) => t.key === (selectedHexKey ?? hoveredHexKey)) ?? null,
    [tiles, selectedHexKey, hoveredHexKey]
  );

  const selectedUnit = useMemo(
    () => units.find((u) => u.id === selectedUnitId) ?? null,
    [units, selectedUnitId]
  );

  const activeCharSpec = CHARACTER_APPEARANCES[previewCharacterId];

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 text-slate-100 select-none">
      {/* Top Bar */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="pointer-events-auto rounded-xl border border-slate-700/70 bg-slate-950/80 px-4 py-2.5 backdrop-blur-md">
          <div className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
            <h1 className="text-sm font-semibold tracking-wider uppercase text-slate-100">
              Veyra
            </h1>
            <span className="rounded bg-sky-500/20 px-2 py-0.5 text-[11px] font-medium text-sky-300">
              {viewMode === 'character_preview'
                ? 'Character Selection Preview'
                : 'Procedural Tabletop'}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            {viewMode === 'character_preview'
              ? `${activeCharSpec.name} · ${activeCharSpec.title}`
              : `${validation.totalTiles}-Hex Adaptive Board · 4 Stylized Fantasy Characters`}
          </p>
        </div>

        {/* Controls */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-xl border border-slate-700/70 bg-slate-950/80 p-1.5 backdrop-blur-md">
          <button
            type="button"
            onClick={() =>
              setViewMode(viewMode === 'board' ? 'character_preview' : 'board')
            }
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === 'character_preview'
                ? 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                : 'bg-sky-500/20 text-sky-300 hover:bg-sky-500/30'
            }`}
          >
            {viewMode === 'character_preview' ? 'Back to Board' : 'Character Preview'}
          </button>
          <button
            type="button"
            onClick={() => setGraphicsQuality(graphicsQuality === 'standard' ? 'low' : 'standard')}
            className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-800"
          >
            Quality: <span className="text-sky-300 uppercase">{graphicsQuality}</span>
          </button>
          <button
            type="button"
            onClick={triggerCameraReset}
            className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 transition hover:bg-slate-700"
          >
            Reset Camera
          </button>
          {viewMode === 'board' && (selectedHexKey || selectedUnitId) && (
            <button
              type="button"
              onClick={clearSelection}
              className="rounded-lg bg-rose-500/20 px-3 py-1.5 text-xs font-medium text-rose-300 transition hover:bg-rose-500/30"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Bottom Bar */}
      {viewMode === 'character_preview' ? (
        <div className="flex flex-wrap items-end justify-between gap-4">
          {/* Character Roster Selector */}
          <div className="pointer-events-auto flex flex-wrap gap-2 rounded-xl border border-slate-700/70 bg-slate-950/85 p-3 backdrop-blur-md">
            {CHARACTER_IDS.map((cid) => {
              const spec = CHARACTER_APPEARANCES[cid];
              const active = previewCharacterId === cid;
              return (
                <button
                  key={cid}
                  type="button"
                  onClick={() => setPreviewCharacterId(cid)}
                  className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-left transition ${
                    active
                      ? 'border-sky-400 bg-sky-500/20 text-slate-100'
                      : 'border-slate-800 bg-slate-900/80 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full border border-white/30"
                    style={{ backgroundColor: spec.palette.primary }}
                  />
                  <div>
                    <div className="text-xs font-semibold">{spec.name}</div>
                    <div className="text-[10px] text-slate-400">{spec.title}</div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Character Details & 4-Animation Controls */}
          <div className="pointer-events-auto max-w-sm rounded-xl border border-slate-700/70 bg-slate-950/85 px-4 py-3 text-xs backdrop-blur-md">
            <div className="flex items-center justify-between gap-3">
              <span className="font-semibold text-slate-100">{activeCharSpec.title}</span>
              <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-sky-300">
                {activeCharSpec.armorStyle}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-400">{activeCharSpec.roleSummary}</p>

            <div className="mt-2.5 flex items-center justify-between border-t border-slate-800 pt-2">
              <span className="text-[11px] text-slate-400">Animation:</span>
              <div className="flex gap-1">
                {ANIMATIONS.map((anim) => (
                  <button
                    key={anim}
                    type="button"
                    onClick={() => setPreviewAnimation(anim)}
                    className={`rounded px-2.5 py-1 text-[11px] font-medium uppercase transition ${
                      previewAnimation === anim
                        ? 'bg-sky-500/30 text-sky-200'
                        : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {anim}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-end justify-between gap-4">
          {/* Left: Selection Inspector */}
          <div className="pointer-events-auto min-w-[260px] rounded-xl border border-slate-700/70 bg-slate-950/80 px-4 py-3 backdrop-blur-md">
            <div className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              {selectedHexKey ? 'Selected Tile' : hoveredHexKey ? 'Hovered Tile' : 'Inspector'}
            </div>
            {activeHex ? (
              <div className="mt-1.5 space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Axial Coords</span>
                  <span className="font-mono text-sky-300">
                    ({activeHex.q}, {activeHex.r})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Tile Type</span>
                  <span className="font-medium text-slate-100">{activeHex.kind}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Elevation Tier</span>
                  <span className="font-medium text-amber-300">Tier {activeHex.tier}</span>
                </div>
              </div>
            ) : (
              <p className="mt-1 text-xs text-slate-400">
                Click or hover any hex tile or character.
              </p>
            )}

            {selectedUnit && (
              <div className="mt-2.5 border-t border-slate-800 pt-2 text-xs">
                <div className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                  Selected Character
                </div>
                <div className="mt-1 flex justify-between">
                  <span className="font-medium text-slate-100">{selectedUnit.label}</span>
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] text-sky-300">
                    {selectedUnit.archetype}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Right: Adaptive Board & Character Animation Lab */}
          <div className="pointer-events-auto flex flex-col gap-2.5 rounded-xl border border-slate-700/70 bg-slate-950/80 px-4 py-3 text-xs backdrop-blur-md">
            <div className="flex items-center justify-between gap-4">
              <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Board Generator
              </span>
              <span
                className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                  validation.valid
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-rose-500/20 text-rose-300'
                }`}
              >
                {validation.valid ? 'VALID · REACHABLE' : 'INVALID'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] text-slate-300">{boardConfig.seed}</span>
              <button
                type="button"
                onClick={randomizeSeed}
                className="rounded bg-slate-800 px-2 py-1 text-[11px] font-medium text-sky-300 transition hover:bg-slate-700"
              >
                New Seed
              </button>

              <select
                aria-label="Board Radius"
                value={boardConfig.radius}
                onChange={(e) => setBoardConfig({ radius: Number(e.target.value) as BoardRadius })}
                className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200"
              >
                <option value={4}>R=4 (61 Hexes)</option>
                <option value={5}>R=5 (91 Hexes)</option>
              </select>

              <select
                aria-label="Board Biome"
                value={boardConfig.biome}
                onChange={(e) => setBoardConfig({ biome: e.target.value as BoardBiome })}
                className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200"
              >
                {BIOMES.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>

              <select
                aria-label="Player Count"
                value={boardConfig.playerCount}
                onChange={(e) =>
                  setBoardConfig({ playerCount: Number(e.target.value) as PlayerCount })
                }
                className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200"
              >
                <option value={2}>2 Players</option>
                <option value={3}>3 Players</option>
                <option value={4}>4 Players</option>
              </select>
            </div>

            <div className="flex items-center justify-between border-t border-slate-800 pt-2">
              <span className="text-[11px] text-slate-400">
                Anim ({selectedUnit ? selectedUnit.archetype : 'All'}):
              </span>
              <div className="flex gap-1">
                {ANIMATIONS.map((anim) => (
                  <button
                    key={anim}
                    type="button"
                    onClick={() => setPreviewAnimation(anim)}
                    className={`rounded px-2.5 py-1 text-[11px] font-medium uppercase transition ${
                      previewAnimation === anim
                        ? 'bg-sky-500/30 text-sky-200'
                        : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {anim}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
