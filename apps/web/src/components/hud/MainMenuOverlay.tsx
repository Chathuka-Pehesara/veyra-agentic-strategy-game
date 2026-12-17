'use client';

import {
  BarChart3,
  Bot,
  Coins,
  Compass,
  Cpu,
  Crown,
  Gift,
  LogOut,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import type { BoardBiome, BoardTopology } from '@/board/BoardTypes';
import { useMatchStore } from '@/store/useMatchStore';
import { useSceneStore, type MenuGameModeCard } from '@/store/useSceneStore';

const TOPOLOGIES: Array<{ id: BoardTopology; label: string }> = [
  { id: 'SQUARE_100', label: '100-Square (10×10)' },
  { id: 'BRANCHING_ROUTES', label: 'Branching Routes' },
  { id: 'CIRCULAR_ROUTES', label: 'Circular Routes' },
  { id: 'CONNECTED_ISLANDS', label: 'Connected Islands' },
  { id: 'MODULAR_PLATFORMS', label: 'Modular Platforms' },
];

const BIOMES: BoardBiome[] = ['STANDARD', 'TECTONIC', 'HIGHLAND', 'AETHER_STORM'];

function VeyraLogo() {
  return (
    <div className="animate-veyra-float flex items-center gap-3.5">
      <svg
        width="50"
        height="50"
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="drop-shadow-[0_4px_16px_rgba(217,119,6,0.35)]"
      >
        <defs>
          <linearGradient id="veyraWingL" x1="6" y1="10" x2="32" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#93c5fd" />
            <stop offset="55%" stopColor="#3b82f6" />
            <stop offset="100%" stopColor="#1e3a8a" />
          </linearGradient>
          <linearGradient id="veyraWingR" x1="58" y1="10" x2="32" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fde68a" />
            <stop offset="50%" stopColor="#d97706" />
            <stop offset="100%" stopColor="#78350f" />
          </linearGradient>
        </defs>
        <path d="M6 10L30 56L23 19L6 10Z" fill="url(#veyraWingL)" />
        <path d="M58 10L34 56L41 19L58 10Z" fill="url(#veyraWingR)" />
        <path d="M32 20L27 36L32 54L37 36L32 20Z" fill="#f8fafc" />
      </svg>
      <div>
        <div className="font-display bg-gradient-to-b from-white via-slate-100 to-amber-200 bg-clip-text text-3xl font-extrabold tracking-[0.22em] text-transparent drop-shadow-[0_2px_12px_rgba(2,6,23,0.85)] xl:text-4xl">
          VEYRA
        </div>
        <div className="mt-0.5 text-[10px] font-semibold tracking-[0.34em] text-slate-300/90 uppercase">
          Strategy Beyond Limits
        </div>
      </div>
    </div>
  );
}

function ModeCrest({ mode }: { mode: MenuGameModeCard }) {
  if (mode === 'classic') {
    return (
      <div className="relative flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-800 via-blue-950 to-amber-950/80">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_25%,rgba(251,191,36,0.22),transparent_60%)]" />
        <Crown className="relative h-6 w-6 text-amber-300 drop-shadow" strokeWidth={1.75} />
      </div>
    );
  }
  if (mode === 'dynamic') {
    return (
      <div className="relative flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-800 via-teal-950 to-sky-950">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_25%,rgba(45,212,191,0.22),transparent_60%)]" />
        <Compass className="relative h-6 w-6 text-teal-300 drop-shadow" strokeWidth={1.75} />
      </div>
    );
  }
  return (
    <div className="relative flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-800 via-indigo-950 to-purple-950">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_25%,rgba(167,139,250,0.25),transparent_60%)]" />
      <Cpu className="relative h-6 w-6 text-indigo-300 drop-shadow" strokeWidth={1.75} />
    </div>
  );
}

export function MainMenuOverlay() {
  const selectedGameMode = useSceneStore((s) => s.selectedGameMode);
  const activeMenuModal = useSceneStore((s) => s.activeMenuModal);
  const graphicsQuality = useSceneStore((s) => s.graphicsQuality);
  const boardConfig = useSceneStore((s) => s.boardConfig);

  const setScreenMode = useSceneStore((s) => s.setScreenMode);
  const setViewMode = useSceneStore((s) => s.setViewMode);
  const setSelectedGameMode = useSceneStore((s) => s.setSelectedGameMode);
  const setActiveMenuModal = useSceneStore((s) => s.setActiveMenuModal);
  const setGraphicsQuality = useSceneStore((s) => s.setGraphicsQuality);
  const setBoardConfig = useSceneStore((s) => s.setBoardConfig);

  const startNewMatch = useMatchStore((s) => s.startNewMatch);

  const handleStartNewGame = (mode: MenuGameModeCard = selectedGameMode) => {
    if (mode === 'dynamic') {
      setViewMode('board');
      setScreenMode('in_game');
      return;
    }
    if (mode === 'ai_challenge') {
      setViewMode('character_preview');
      setScreenMode('in_game');
      return;
    }
    startNewMatch(boardConfig);
    setViewMode('play');
    setScreenMode('in_game');
  };

  const navItems = [
    { id: 'multiplayer' as const, label: 'Multiplayer', Icon: Users },
    { id: 'ai' as const, label: 'Play vs AI', Icon: Bot },
    { id: 'options' as const, label: 'Options', Icon: SlidersHorizontal },
    { id: 'achievements' as const, label: 'Achievements', Icon: Trophy },
    { id: 'leaderboard' as const, label: 'Leaderboard', Icon: BarChart3 },
  ];

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between gap-3 bg-gradient-to-r from-slate-950/35 via-transparent to-slate-950/20 p-4 text-slate-100 select-none xl:p-7">
      {/* Top Row: Brand & Player Profile */}
      <div className="flex items-start justify-between gap-4">
        <div className="pointer-events-auto animate-veyra-fade">
          <VeyraLogo />
        </div>

        <div className="pointer-events-auto animate-veyra-fade flex flex-col items-end gap-2">
          <div className="veyra-glass-pill flex items-center gap-3 rounded-full py-1.5 pr-3 pl-1.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-amber-300/75 bg-gradient-to-br from-slate-700 via-blue-900 to-slate-900 text-xs font-bold tracking-wider text-amber-100">
              P1
            </div>
            <div className="min-w-[120px]">
              <div className="text-xs font-semibold tracking-wide text-slate-100">PlayerOne</div>
              <div className="text-[10px] font-medium text-slate-400">Level 12</div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-950/90">
                <div className="h-full w-3/4 rounded-full bg-gradient-to-r from-amber-500 to-amber-300" />
              </div>
            </div>
            <div className="flex h-7 w-7 items-center justify-center rounded-full border border-amber-400/35 bg-amber-500/15 text-amber-300">
              <Crown className="h-3.5 w-3.5" />
            </div>
          </div>

          <div className="veyra-glass-pill flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-semibold text-amber-200">
            <Coins className="h-3.5 w-3.5 text-amber-400" />
            <span>2,450</span>
            <button
              type="button"
              aria-label="Open Options"
              onClick={() => setActiveMenuModal('options')}
              className="ml-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-white/10 text-slate-200 transition hover:bg-white/25"
            >
              <Plus className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Middle Row: Navigation & Tagline */}
      <div className="flex min-h-0 flex-1 items-center justify-between gap-6">
        <nav className="pointer-events-auto animate-veyra-fade flex w-52 flex-col gap-1.5 xl:w-56 xl:gap-2">
          <button
            type="button"
            onClick={() => handleStartNewGame('classic')}
            className="veyra-gold-cta veyra-shine-btn flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-bold tracking-wide text-white transition duration-200 hover:scale-[1.015] xl:py-3"
          >
            <Swords className="h-4 w-4 text-amber-100" />
            <span>New Game</span>
          </button>

          {navItems.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveMenuModal(id)}
              className="veyra-glass-pill flex items-center gap-3 rounded-xl px-4 py-2 text-xs font-medium text-slate-200 transition duration-200 hover:translate-x-1 hover:text-white xl:py-2.5"
            >
              <Icon className="h-4 w-4 text-amber-300/85" strokeWidth={1.75} />
              <span>{label}</span>
            </button>
          ))}

          <button
            type="button"
            onClick={() => startNewMatch(boardConfig)}
            className="veyra-glass-pill flex items-center gap-3 rounded-xl px-4 py-2 text-xs font-medium text-slate-300 transition duration-200 hover:translate-x-1 hover:text-white xl:py-2.5"
          >
            <LogOut className="h-4 w-4 text-slate-400" strokeWidth={1.75} />
            <span>Reset</span>
          </button>
        </nav>

        <div className="animate-veyra-fade hidden pr-4 text-right md:block">
          <p className="font-display text-2xl leading-snug font-bold tracking-wider text-slate-100/95 drop-shadow-[0_3px_18px_rgba(2,6,23,0.9)] xl:text-3xl">
            Plan. Strategize.
            <br />
            <span className="text-amber-300">Conquer.</span>
          </p>
        </div>
      </div>

      {/* Bottom Row: Game Modes, Challenge Banner, Next Reward */}
      <div className="animate-veyra-fade flex flex-wrap items-end justify-between gap-4">
        {/* Game Modes */}
        <div className="veyra-glass-pill pointer-events-auto rounded-2xl p-3">
          <div className="mb-2 text-[11px] font-semibold tracking-wider text-slate-200 uppercase">
            Game Modes
          </div>
          <div className="flex items-stretch gap-2.5">
            {[
              { id: 'classic' as const, title: 'Classic', sub: '20v20 Tactics' },
              { id: 'dynamic' as const, title: 'Dynamic', sub: 'Adaptive Board' },
              { id: 'ai_challenge' as const, title: 'AI Challenge', sub: 'Troop Roster' },
            ].map((card) => {
              const selected = selectedGameMode === card.id;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => {
                    setSelectedGameMode(card.id);
                    handleStartNewGame(card.id);
                  }}
                  className={`group flex w-28 flex-col overflow-hidden rounded-xl border text-left transition duration-200 hover:-translate-y-0.5 xl:w-32 ${
                    selected
                      ? 'border-amber-400/80 shadow-[0_0_16px_rgba(217,119,6,0.3)]'
                      : 'border-white/10 hover:border-amber-300/50'
                  }`}
                >
                  <div className="h-12 w-full shrink-0 overflow-hidden xl:h-14">
                    <ModeCrest mode={card.id} />
                  </div>
                  <div className="flex flex-1 flex-col justify-center bg-slate-950/90 px-2.5 py-2">
                    <div className="truncate text-[11px] font-semibold text-slate-100">
                      {card.title}
                    </div>
                    <div className="truncate text-[10px] text-slate-400">{card.sub}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Center Prompt Pill */}
        <div className="veyra-glass-pill pointer-events-auto hidden items-center gap-3 rounded-full px-5 py-2 lg:flex">
          <div className="flex h-8 w-8 items-center justify-center rounded-full border border-amber-400/40 bg-amber-500/15 text-amber-300">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-100">Ready for battle?</div>
            <div className="text-[11px] text-slate-400">
              Customize your 20-square formation or launch a match.
            </div>
          </div>
        </div>

        {/* Next Reward */}
        <div className="veyra-reward-card veyra-shine-btn pointer-events-auto flex items-center gap-3 rounded-2xl px-4 py-2.5 xl:py-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/35 bg-amber-500/15 text-amber-300">
            <Gift className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <div className="min-w-[132px]">
            <div className="text-xs font-semibold text-amber-200">Next Reward</div>
            <div className="text-[10px] text-slate-300">Win 3 more games</div>
            <div className="mt-1.5 flex items-center gap-2">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-950/90">
                <div className="h-full w-1/12 rounded-full bg-gradient-to-r from-amber-500 to-amber-300" />
              </div>
              <span className="text-[10px] font-semibold text-amber-300">0 / 3</span>
            </div>
          </div>
        </div>
      </div>

      {/* Menu Modal */}
      {activeMenuModal && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
          <div className="veyra-glass-pill w-full max-w-md rounded-2xl p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="font-display text-sm font-bold tracking-widest text-slate-100 uppercase">
                {activeMenuModal}
              </h2>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setActiveMenuModal(null)}
                className="rounded-lg bg-white/10 p-1.5 text-slate-300 hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {activeMenuModal === 'options' ? (
              <div className="mt-4 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-200">Graphics Quality</span>
                  <button
                    type="button"
                    onClick={() =>
                      setGraphicsQuality(graphicsQuality === 'standard' ? 'low' : 'standard')
                    }
                    className="rounded-lg bg-amber-500/20 px-3 py-1.5 font-semibold text-amber-300 uppercase"
                  >
                    {graphicsQuality}
                  </button>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-200">Default Topology</span>
                  <select
                    value={boardConfig.topology}
                    onChange={(e) =>
                      setBoardConfig({ topology: e.target.value as BoardTopology })
                    }
                    className="rounded-lg border border-white/15 bg-slate-950 px-2.5 py-1.5 text-slate-100"
                  >
                    {TOPOLOGIES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-200">Default Biome</span>
                  <select
                    value={boardConfig.biome}
                    onChange={(e) => setBoardConfig({ biome: e.target.value as BoardBiome })}
                    className="rounded-lg border border-white/15 bg-slate-950 px-2.5 py-1.5 text-slate-100"
                  >
                    {BIOMES.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-3 text-xs text-slate-300">
                <p>
                  {activeMenuModal === 'ai'
                    ? 'Autonomous Agentic AI opponents (LangGraph multi-agent system) are scheduled for Phase 4–6. You can play 20v20 tactical matches or inspect the 3D troops now.'
                    : activeMenuModal === 'multiplayer'
                      ? 'Online WebSocket multiplayer & AI seat filling are scheduled for Phase 7. Local 20v20 tactical play is available via New Game.'
                      : 'Match history, achievements, and seasonal leaderboards will persist via SQLite / PostgreSQL in upcoming phases.'}
                </p>
                <button
                  type="button"
                  onClick={() => handleStartNewGame('classic')}
                  className="veyra-gold-cta w-full rounded-xl py-2.5 font-semibold text-white shadow-lg"
                >
                  Start 20v20 Match Now
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
