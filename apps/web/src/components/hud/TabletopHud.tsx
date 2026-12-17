'use client';

import { useMemo } from 'react';
import { Home, Lock, Play, RotateCcw } from 'lucide-react';
import {
  TROOP_CATALOG,
  TROOP_IDS,
  validateFormation,
  type BoardBiome,
  type BoardTopology,
} from '@veyra/engine';
import { BoardGenerator } from '@/board/BoardGenerator';
import { BoardValidator } from '@/board/BoardValidator';
import {
  CHARACTER_APPEARANCES,
  CHARACTER_IDS,
  type CharacterAnimationName,
} from '@/characters/CharacterAppearance';
import { useArmyStore } from '@/store/useArmyStore';
import { useSceneStore } from '@/store/useSceneStore';
import { MainMenuOverlay } from './MainMenuOverlay';

const TOPOLOGIES: Array<{ id: BoardTopology; label: string }> = [
  { id: 'SQUARE_100', label: '100-Square (10×10)' },
  { id: 'BRANCHING_ROUTES', label: 'Branching Routes' },
  { id: 'CIRCULAR_ROUTES', label: 'Circular Routes' },
  { id: 'CONNECTED_ISLANDS', label: 'Connected Islands' },
  { id: 'MODULAR_PLATFORMS', label: 'Modular Platforms' },
];

const BIOMES: BoardBiome[] = ['STANDARD', 'TECTONIC', 'HIGHLAND', 'AETHER_STORM'];
const ANIMATIONS: CharacterAnimationName[] = ['idle', 'walk', 'ability', 'victory'];

export function TabletopHud() {
  const screenMode = useSceneStore((s) => s.screenMode);
  const setScreenMode = useSceneStore((s) => s.setScreenMode);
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
  const setBoardConfig = useSceneStore((s) => s.setBoardConfig);
  const randomizeSeed = useSceneStore((s) => s.randomizeSeed);
  const setPreviewAnimation = useSceneStore((s) => s.setPreviewAnimation);
  const setViewMode = useSceneStore((s) => s.setViewMode);
  const setPreviewCharacterId = useSceneStore((s) => s.setPreviewCharacterId);

  // Army Battle & Formation state
  const armyPhase = useArmyStore((s) => s.phase);
  const gold = useArmyStore((s) => s.gold);
  const unlockedTroops = useArmyStore((s) => s.unlockedTroops);
  const southFormation = useArmyStore((s) => s.southFormation);
  const selectedBarracksTroop = useArmyStore((s) => s.selectedBarracksTroop);
  const armyState = useArmyStore((s) => s.armyState);
  const armySelectedUnitId = useArmyStore((s) => s.selectedUnitId);
  const armyActionMode = useArmyStore((s) => s.actionMode);
  const lastError = useArmyStore((s) => s.lastError);

  const setArmyPhase = useArmyStore((s) => s.setPhase);
  const setSelectedBarracksTroop = useArmyStore((s) => s.setSelectedBarracksTroop);
  const unlockTroop = useArmyStore((s) => s.unlockTroop);
  const startBattle = useArmyStore((s) => s.startBattle);
  const setArmyActionMode = useArmyStore((s) => s.setActionMode);
  const endTurn = useArmyStore((s) => s.endTurn);

  const graph = useMemo(() => BoardGenerator.generate(boardConfig), [boardConfig]);
  const validation = useMemo(() => BoardValidator.validate(graph), [graph]);
  const formationStats = useMemo(
    () => validateFormation(southFormation, new Set(unlockedTroops), 'SOUTH'),
    [southFormation, unlockedTroops]
  );

  const activeNode = useMemo(
    () => graph.nodes.find((n) => n.id === (selectedHexKey ?? hoveredHexKey)) ?? null,
    [graph.nodes, selectedHexKey, hoveredHexKey]
  );

  const activeNeighbors = useMemo(
    () => (activeNode ? BoardValidator.getNeighbors(graph, activeNode.id) : []),
    [graph, activeNode]
  );

  const activeCharSpec = CHARACTER_APPEARANCES[previewCharacterId];
  const selectedArmyUnit = armyState.units.find((u) => u.id === armySelectedUnitId && u.alive) ?? null;
  const p1Alive = armyState.units.filter((u) => u.alive && u.ownerId === 'p1').length;
  const p2Alive = armyState.units.filter((u) => u.alive && u.ownerId === 'p2').length;

  if (screenMode === 'menu') {
    return <MainMenuOverlay />;
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 text-slate-100 select-none">
      {/* Top Bar */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="pointer-events-auto rounded-xl border border-slate-700/70 bg-slate-950/85 px-4 py-2.5 backdrop-blur-md">
          <div className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
            <h1 className="font-display text-sm font-bold tracking-widest uppercase text-slate-100">
              Veyra
            </h1>
            <span className="rounded bg-sky-500/20 px-2 py-0.5 text-[11px] font-medium text-sky-300">
              {viewMode === 'play'
                ? armyPhase === 'formation'
                  ? '20-Square Army Formation'
                  : `Round ${armyState.round} · ${armyState.activePlayerId === 'p1' ? 'Your Turn (South)' : 'Opponent Turn (North)'}`
                : viewMode === 'character_preview'
                  ? 'Character Selection Preview'
                  : 'Board Lab'}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            {viewMode === 'play'
              ? armyPhase === 'formation'
                ? `Gold: ${gold} · Click any of your 20 green squares (Rows 9-10) to assign troops`
                : `Actions: ${armyState.actionsRemaining}/3 · Your Troops: ${p1Alive}/20 · Enemy: ${p2Alive}/20`
              : viewMode === 'character_preview'
                ? `${activeCharSpec.name} · ${activeCharSpec.title}`
                : `${validation.nodeCount} Nodes · ${validation.connectionCount} Connections`}
          </p>
        </div>

        {/* Mode Switcher & Camera Controls */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-700/70 bg-slate-950/85 p-1.5 backdrop-blur-md">
          <button
            type="button"
            onClick={() => setScreenMode('menu')}
            className="flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-amber-300 transition hover:bg-slate-700"
          >
            <Home className="h-3.5 w-3.5" />
            <span>Menu</span>
          </button>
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
            className="flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 transition hover:bg-slate-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Cam</span>
          </button>
        </div>
      </div>

      {/* Victory Banner */}
      {viewMode === 'play' && armyState.status === 'FINISHED' && (
        <div className="pointer-events-auto mx-auto rounded-2xl border border-amber-400/60 bg-slate-950/95 px-6 py-4 text-center shadow-xl backdrop-blur-md">
          <div className="text-xs font-semibold tracking-widest text-amber-300 uppercase">
            Battle Complete
          </div>
          <div className="mt-1 text-lg font-bold text-slate-100">
            {armyState.winnerPlayerId === 'p1' ? 'Your Army Wins!' : 'Opponent Army Wins!'}
          </div>
          <button
            type="button"
            onClick={() => setArmyPhase('formation')}
            className="mt-3 rounded-lg bg-amber-400 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-300"
          >
            Return to Formation
          </button>
        </div>
      )}

      {/* Bottom Bar */}
      {viewMode === 'play' ? (
        armyPhase === 'formation' ? (
          <div className="flex flex-wrap items-end justify-between gap-4">
            {/* Barracks Troop Selector (20-square limits & unlocks) */}
            <div className="pointer-events-auto flex flex-wrap gap-2 rounded-xl border border-slate-700/70 bg-slate-950/90 p-3 backdrop-blur-md">
              {TROOP_IDS.map((tid) => {
                const spec = TROOP_CATALOG[tid];
                const isUnlocked = unlockedTroops.includes(tid);
                const count = formationStats.counts[tid] ?? 0;
                const isSelected = selectedBarracksTroop === tid;
                return (
                  <div
                    key={tid}
                    className={`flex w-44 flex-col justify-between rounded-lg border p-2.5 text-xs ${
                      isSelected
                        ? 'border-sky-400 bg-sky-500/15'
                        : 'border-slate-800 bg-slate-900/80'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-white">{spec.name}</span>
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-amber-300">
                          Lv.{spec.level}
                        </span>
                      </div>
                      <div className="mt-1 text-[10px] text-slate-300">
                        HP {spec.maxHp} · ATK {spec.attack} · Vision {spec.visionRange}
                      </div>
                      <div className="mt-0.5 text-[10px] text-emerald-300">
                        Placed: {count} / {spec.maxPerArmy}
                      </div>
                    </div>

                    {isUnlocked ? (
                      <button
                        type="button"
                        onClick={() => setSelectedBarracksTroop(tid)}
                        className={`mt-2 w-full rounded py-1 text-[11px] font-semibold ${
                          isSelected
                            ? 'bg-sky-500 text-slate-950'
                            : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                        }`}
                      >
                        {isSelected ? 'Selected to Place' : 'Select Troop'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => unlockTroop(tid)}
                        className="mt-2 flex w-full items-center justify-center gap-1.5 rounded bg-amber-500 py-1 text-[11px] font-bold text-slate-950 hover:bg-amber-400"
                      >
                        <Lock className="h-3 w-3" />
                        <span>Unlock ({spec.unlockCost}g)</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="pointer-events-auto flex flex-col gap-2 rounded-xl border border-slate-700/70 bg-slate-950/90 p-3 text-xs backdrop-blur-md">
              {lastError && (
                <div className="rounded bg-rose-500/20 px-2.5 py-1 text-[11px] text-rose-300">
                  {lastError}
                </div>
              )}
              <button
                type="button"
                onClick={startBattle}
                className="flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-lg hover:bg-emerald-400"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Launch 20v20 Battle</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-end justify-between gap-4">
            {/* Battle Unit & Intercept Status */}
            <div className="pointer-events-auto min-w-[290px] max-w-md rounded-xl border border-slate-700/70 bg-slate-950/85 px-4 py-3 text-xs backdrop-blur-md">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                  Tactical Feed
                </span>
                <button
                  type="button"
                  onClick={() => setArmyPhase('formation')}
                  className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-sky-300 hover:bg-slate-700"
                >
                  Edit Formation
                </button>
              </div>
              {selectedArmyUnit && (
                <div className="mt-2 rounded-lg border border-slate-800 bg-slate-900/70 p-2">
                  <div className="flex justify-between font-semibold text-white">
                    <span>
                      {TROOP_CATALOG[selectedArmyUnit.troopId].name} (Lv.{selectedArmyUnit.level})
                    </span>
                    <span className="text-emerald-300">
                      {selectedArmyUnit.hp}/{selectedArmyUnit.maxHp} HP
                    </span>
                  </div>
                  <div className="mt-1 text-[10px] text-amber-300">
                    ATK {selectedArmyUnit.attack} · Vision Range {selectedArmyUnit.visionRange} · Move {selectedArmyUnit.moveRange}
                  </div>
                </div>
              )}
              <div
                className={`mt-2 rounded px-2 py-1.5 text-[11px] ${
                  lastError ? 'bg-rose-500/20 text-rose-300' : 'bg-slate-900 text-slate-200'
                }`}
              >
                {lastError ?? armyState.lastSummary}
              </div>
            </div>

            {/* Battle Actions */}
            <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-slate-700/70 bg-slate-950/85 px-4 py-3 text-xs backdrop-blur-md">
              <button
                type="button"
                onClick={() => setArmyActionMode('MOVE')}
                className={`rounded-lg px-3 py-1.5 font-semibold ${
                  armyActionMode === 'MOVE'
                    ? 'bg-emerald-500/30 text-emerald-200 ring-1 ring-emerald-400/50'
                    : 'bg-slate-800 text-slate-300'
                }`}
              >
                Move (Green)
              </button>
              <button
                type="button"
                onClick={() => setArmyActionMode('ATTACK')}
                className={`rounded-lg px-3 py-1.5 font-semibold ${
                  armyActionMode === 'ATTACK'
                    ? 'bg-rose-500/30 text-rose-200 ring-1 ring-rose-400/50'
                    : 'bg-slate-800 text-slate-300'
                }`}
              >
                Strike (Red)
              </button>
              <button
                type="button"
                onClick={endTurn}
                className="rounded-lg bg-sky-500 px-3.5 py-1.5 font-bold text-slate-950 hover:bg-sky-400"
              >
                End Turn
              </button>
            </div>
          </div>
        )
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
