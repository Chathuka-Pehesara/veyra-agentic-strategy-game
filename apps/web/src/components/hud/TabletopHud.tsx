'use client';

import { useMemo } from 'react';
import { generatePreviewBoard, getPreviewPlaceholders } from '@/scene/hexMath';
import { useSceneStore } from '@/store/useSceneStore';

export function TabletopHud() {
  const selectedHexKey = useSceneStore((s) => s.selectedHexKey);
  const hoveredHexKey = useSceneStore((s) => s.hoveredHexKey);
  const selectedUnitId = useSceneStore((s) => s.selectedUnitId);
  const graphicsQuality = useSceneStore((s) => s.graphicsQuality);
  const setGraphicsQuality = useSceneStore((s) => s.setGraphicsQuality);
  const triggerCameraReset = useSceneStore((s) => s.triggerCameraReset);
  const clearSelection = useSceneStore((s) => s.clearSelection);

  const tiles = useMemo(() => generatePreviewBoard(4), []);
  const units = useMemo(() => getPreviewPlaceholders(), []);

  const activeHex = useMemo(
    () => tiles.find((t) => t.key === (selectedHexKey ?? hoveredHexKey)) ?? null,
    [tiles, selectedHexKey, hoveredHexKey]
  );

  const selectedUnit = useMemo(
    () => units.find((u) => u.id === selectedUnitId) ?? null,
    [units, selectedUnitId]
  );

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 text-slate-100 select-none">
      {/* Top Bar */}
      <div className="flex items-start justify-between gap-4">
        <div className="pointer-events-auto rounded-xl border border-slate-700/70 bg-slate-950/80 px-4 py-2.5 backdrop-blur-md">
          <div className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
            <h1 className="text-sm font-semibold tracking-wider uppercase text-slate-100">
              Veyra
            </h1>
            <span className="rounded bg-sky-500/20 px-2 py-0.5 text-[11px] font-medium text-sky-300">
              Phase 1 · 3D Tabletop
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            61-Hex Instanced Archipelago · Procedural Geometry
          </p>
        </div>

        {/* Controls */}
        <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-slate-700/70 bg-slate-950/80 p-1.5 backdrop-blur-md">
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
          {(selectedHexKey || selectedUnitId) && (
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
      <div className="flex items-end justify-between gap-4">
        {/* Selection Inspector */}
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
              Click or hover any hex tile or unit placeholder.
            </p>
          )}

          {selectedUnit && (
            <div className="mt-2.5 border-t border-slate-800 pt-2 text-xs">
              <div className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Selected Placeholder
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

        {/* Camera Hints */}
        <div className="hidden rounded-xl border border-slate-800/80 bg-slate-950/70 px-3.5 py-2 text-[11px] text-slate-400 backdrop-blur-md sm:block">
          Left-Drag: Orbit · Right-Drag: Pan · Scroll: Zoom · Click: Select
        </div>
      </div>
    </div>
  );
}
