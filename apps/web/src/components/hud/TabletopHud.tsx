'use client';

import { useMemo } from 'react';
import { BoardGenerator } from '@/board/BoardGenerator';
import type { BoardBiome, BoardTopology } from '@/board/BoardTypes';
import { BoardValidator } from '@/board/BoardValidator';
import {
  CHARACTER_APPEARANCES,
  CHARACTER_IDS,
  type CharacterAnimationName,
} from '@/characters/CharacterAppearance';
import { useMatchStore, type MatchActionMode } from '@/store/useMatchStore';
import { useSceneStore } from '@/store/useSceneStore';

const TOPOLOGIES: Array<{ id: BoardTopology; label: string }> = [
  { id: 'BRANCHING_ROUTES', label: 'Branching Routes' },
  { id: 'CIRCULAR_ROUTES', label: 'Circular Routes' },
  { id: 'CONNECTED_ISLANDS', label: 'Connected Islands' },
  { id: 'MODULAR_PLATFORMS', label: 'Modular Platforms' },
];

const BIOMES: BoardBiome[] = ['STANDARD', 'TECTONIC', 'HIGHLAND', 'AETHER_STORM'];
const ANIMATIONS: CharacterAnimationName[] = ['idle', 'walk', 'ability', 'victory'];
const ACTION_MODES: Array<{ id: MatchActionMode; label: string }> = [
  { id: 'MOVE', label: 'Move (1 AP)' },
  { id: 'ATTACK', label: 'Attack (1 AP)' },
  { id: 'ABILITY', label: 'Ability' },
  { id: 'SHIFT_UP', label: 'Shift +1' },
  { id: 'SHIFT_DOWN', label: 'Shift -1' },
  { id: 'ANCHOR_TILE', label: 'Anchor' },
];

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

  // Match state
  const gameState = useMatchStore((s) => s.gameState);
  const matchSelectedUnitId = useMatchStore((s) => s.selectedUnitId);
  const actionMode = useMatchStore((s) => s.actionMode);
  const lastMessage = useMatchStore((s) => s.lastMessage);
  const lastError = useMatchStore((s) => s.lastError);
  const stateHash = useMatchStore((s) => s.stateHash);
  const startNewMatch = useMatchStore((s) => s.startNewMatch);
  const setActionMode = useMatchStore((s) => s.setActionMode);
  const performAction = useMatchStore((s) => s.performAction);

  const graph = useMemo(() => BoardGenerator.generate(boardConfig), [boardConfig]);
  const validation = useMemo(() => BoardValidator.validate(graph), [graph]);

  const activeNode = useMemo(
    () => graph.nodes.find((n) => n.id === (selectedHexKey ?? hoveredHexKey)) ?? null,
    [graph.nodes, selectedHexKey, hoveredHexKey]
  );

  const activeNeighbors = useMemo(
    () => (activeNode ? BoardValidator.getNeighbors(graph, activeNode.id) : []),
    [graph, activeNode]
  );

  const activeCharSpec = CHARACTER_APPEARANCES[previewCharacterId];
  const activePlayer = gameState.players[gameState.activePlayerIndex];
  const selectedMatchUnit = gameState.units.find((u) => u.id === matchSelectedUnitId) ?? null;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 text-slate-100 select-none">
      {/* Top Bar */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="pointer-events-auto rounded-xl border border-slate-700/70 bg-slate-950/85 px-4 py-2.5 backdrop-blur-md">
          <div className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
            <h1 className="text-sm font-semibold tracking-wider uppercase text-slate-100">
              Veyra
            </h1>
            <span className="rounded bg-sky-500/20 px-2 py-0.5 text-[11px] font-medium text-sky-300">
              {viewMode === 'play'
                ? `Round ${gameState.round}/${gameState.maxRounds} · ${activePlayer?.name}'s Turn`
                : viewMode === 'character_preview'
                  ? 'Character Selection Preview'
                  : 'Board Lab'}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            {viewMode === 'play'
              ? `AP: ${activePlayer?.ap ?? 0} · Aether: ${activePlayer?.aether ?? 0}/12 · RP: ${activePlayer?.rp ?? 0}/12 · Hash: ${stateHash}`
              : viewMode === 'character_preview'
                ? `${activeCharSpec.name} · ${activeCharSpec.title}`
                : `${validation.nodeCount} Nodes · ${validation.connectionCount} Connections`}
          </p>
        </div>

        {/* Mode Switcher & Camera Controls */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-700/70 bg-slate-950/85 p-1.5 backdrop-blur-md">
          <button
            type="button"
            onClick={() => setViewMode('play')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === 'play'
                ? 'bg-emerald-500 text-slate-950'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            Play Match
          </button>
          <button
            type="button"
            onClick={() => setViewMode('board')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === 'board'
                ? 'bg-sky-500 text-slate-950'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            Board Lab
          </button>
          <button
            type="button"
            onClick={() => setViewMode('character_preview')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === 'character_preview'
                ? 'bg-sky-500 text-slate-950'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            Characters
          </button>
          <button
            type="button"
            onClick={() => setGraphicsQuality(graphicsQuality === 'standard' ? 'low' : 'standard')}
            className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-800"
          >
            <span className="text-sky-300 uppercase">{graphicsQuality}</span>
          </button>
          <button
            type="button"
            onClick={triggerCameraReset}
            className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 transition hover:bg-slate-700"
          >
            Reset Cam
          </button>
        </div>
      </div>

      {/* Victory Banner */}
      {viewMode === 'play' && gameState.status === 'FINISHED' && (
        <div className="pointer-events-auto mx-auto rounded-2xl border border-amber-400/60 bg-slate-950/95 px-6 py-4 text-center shadow-xl backdrop-blur-md">
          <div className="text-xs font-semibold tracking-widest text-amber-300 uppercase">
            Match Complete · {gameState.winReason}
          </div>
          <div className="mt-1 text-lg font-bold text-slate-100">
            {gameState.players.find((p) => p.id === gameState.winnerPlayerId)?.name} Wins!
          </div>
          <button
            type="button"
            onClick={() => startNewMatch(boardConfig)}
            className="mt-3 rounded-lg bg-amber-400 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-300"
          >
            Play New Match
          </button>
        </div>
      )}

      {/* Bottom Bar */}
      {viewMode === 'play' ? (
        <div className="flex flex-wrap items-end justify-between gap-4">
          {/* Left: Players & Selected Unit */}
          <div className="pointer-events-auto min-w-[290px] rounded-xl border border-slate-700/70 bg-slate-950/85 px-4 py-3 text-xs backdrop-blur-md">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Standings (Goal: 12 RP)
              </span>
              <button
                type="button"
                onClick={() => startNewMatch(boardConfig)}
                className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-sky-300 hover:bg-slate-700"
              >
                Restart
              </button>
            </div>
            <div className="mt-1.5 space-y-1">
              {gameState.players.map((p, idx) => (
                <div
                  key={p.id}
                  className={`flex justify-between rounded px-2 py-1 ${
                    idx === gameState.activePlayerIndex
                      ? 'bg-sky-500/20 text-slate-100'
                      : 'text-slate-400'
                  }`}
                >
                  <span>
                    {p.name} {p.eliminated ? '(Eliminated)' : ''}
                  </span>
                  <span className="font-mono">
                    {p.rp} RP · {p.aether} Ae
                  </span>
                </div>
              ))}
            </div>

            {selectedMatchUnit && (
              <div className="mt-2.5 border-t border-slate-800 pt-2">
                <div className="flex justify-between font-semibold text-slate-100">
                  <span>{selectedMatchUnit.archetype}</span>
                  <span className="text-emerald-300">
                    HP {selectedMatchUnit.hp}/{selectedMatchUnit.maxHp}
                    {selectedMatchUnit.shield > 0 ? ` (+${selectedMatchUnit.shield})` : ''}
                  </span>
                </div>
              </div>
            )}

            {(lastError || lastMessage) && (
              <div
                className={`mt-2 rounded px-2 py-1 text-[11px] ${
                  lastError ? 'bg-rose-500/20 text-rose-300' : 'bg-slate-900 text-slate-300'
                }`}
              >
                {lastError ?? lastMessage}
              </div>
            )}
          </div>

          {/* Right: Action Bar */}
          <div className="pointer-events-auto flex flex-col gap-2 rounded-xl border border-slate-700/70 bg-slate-950/85 px-4 py-3 text-xs backdrop-blur-md">
            <div className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              {selectedMatchUnit
                ? `Actions · ${selectedMatchUnit.archetype}`
                : 'Select a friendly unit on the board'}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ACTION_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setActionMode(m.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition ${
                    actionMode === m.id
                      ? 'bg-emerald-500/30 text-emerald-200 ring-1 ring-emerald-400/50'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {m.label}
                </button>
              ))}
              {selectedMatchUnit && (
                <button
                  type="button"
                  onClick={() =>
                    performAction({ type: 'OVERCLOCK', unitId: selectedMatchUnit.id })
                  }
                  className="rounded-lg bg-amber-500/20 px-2.5 py-1.5 text-[11px] font-medium text-amber-300 hover:bg-amber-500/30"
                >
                  Overclock (+1 AP / -2 HP)
                </button>
              )}
              <button
                type="button"
                onClick={() => performAction({ type: 'END_TURN' })}
                className="rounded-lg bg-sky-500 px-3 py-1.5 text-[11px] font-semibold text-slate-950 hover:bg-sky-400"
              >
                End Turn
              </button>
            </div>
          </div>
        </div>
      ) : viewMode === 'character_preview' ? (
        <div className="flex flex-wrap items-end justify-between gap-4">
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
          <div className="pointer-events-auto min-w-[270px] rounded-xl border border-slate-700/70 bg-slate-950/80 px-4 py-3 backdrop-blur-md">
            <div className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              {selectedHexKey ? 'Selected Space' : hoveredHexKey ? 'Hovered Space' : 'Space Inspector'}
            </div>
            {activeNode ? (
              <div className="mt-1.5 space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Space</span>
                  <span className="font-medium text-sky-300">{activeNode.label}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Type</span>
                  <span className="font-medium text-slate-100">{activeNode.spaceType}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Elevation</span>
                  <span className="font-medium text-amber-300">Tier {activeNode.elevation}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Connected Routes</span>
                  <span className="font-mono text-emerald-300">{activeNeighbors.length}</span>
                </div>
              </div>
            ) : (
              <p className="mt-1 text-xs text-slate-400">
                Click or hover any space to highlight its connected routes.
              </p>
            )}
          </div>

          <div className="pointer-events-auto flex flex-col gap-2.5 rounded-xl border border-slate-700/70 bg-slate-950/80 px-4 py-3 text-xs backdrop-blur-md">
            <div className="flex items-center justify-between gap-4">
              <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Graph Board Generator
              </span>
              <span
                className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                  validation.valid
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-rose-500/20 text-rose-300'
                }`}
              >
                {validation.valid ? 'VALID · CONNECTED' : 'INVALID'}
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
                aria-label="Board Topology"
                value={boardConfig.topology}
                onChange={(e) =>
                  setBoardConfig({ topology: e.target.value as BoardTopology })
                }
                className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200"
              >
                {TOPOLOGIES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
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
                  setBoardConfig({ playerCount: Number(e.target.value) as 2 | 3 | 4 })
                }
                className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200"
              >
                <option value={2}>2 Players</option>
                <option value={3}>3 Players</option>
                <option value={4}>4 Players</option>
              </select>

              <button
                type="button"
                onClick={() => {
                  startNewMatch(boardConfig);
                  setViewMode('play');
                }}
                className="rounded bg-emerald-500 px-2.5 py-1 text-[11px] font-semibold text-slate-950 hover:bg-emerald-400"
              >
                Play This Board
              </button>
            </div>

            <div className="flex items-center justify-between border-t border-slate-800 pt-2">
              <span className="text-[11px] text-slate-400">
                Anim ({selectedUnitId ? 'Selected' : 'All'}):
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
