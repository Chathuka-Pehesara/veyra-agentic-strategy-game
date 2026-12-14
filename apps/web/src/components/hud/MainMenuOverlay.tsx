'use client';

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
        width="62"
        height="62"
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="drop-shadow-[0_0_22px_rgba(56,189,248,0.7)]"
      >
        <defs>
          <linearGradient id="veyraWingL" x1="6" y1="10" x2="32" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#67e8f9" />
            <stop offset="55%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#4f46e5" />
          </linearGradient>
          <linearGradient id="veyraWingR" x1="58" y1="10" x2="32" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fde047" />
            <stop offset="45%" stopColor="#f472b6" />
            <stop offset="100%" stopColor="#7c3aed" />
          </linearGradient>
        </defs>
        <path d="M5 10L30 57L23 19L5 10Z" fill="url(#veyraWingL)" />
        <path d="M59 10L34 57L41 19L59 10Z" fill="url(#veyraWingR)" />
        <path d="M12 13L29 45L26 22L12 13Z" fill="#e0f2fe" fillOpacity="0.45" />
        <path d="M32 21L26.5 36L32 54L37.5 36L32 21Z" fill="#f8fafc" />
      </svg>
      <div>
        <div className="bg-gradient-to-b from-white via-slate-100 to-sky-200 bg-clip-text text-4xl font-black tracking-[0.18em] text-transparent drop-shadow-[0_4px_14px_rgba(6,12,34,0.8)]">
          VEYRA
        </div>
        <div className="mt-0.5 text-[10px] font-bold tracking-[0.34em] text-sky-100/90 uppercase drop-shadow">
          Strategy Beyond Limits
        </div>
      </div>
    </div>
  );
}

function ModeThumbnail({ mode }: { mode: MenuGameModeCard }) {
  if (mode === 'classic') {
    return (
      <svg viewBox="0 0 120 72" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="classicSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#818cf8" />
          </linearGradient>
        </defs>
        <rect width="120" height="72" fill="url(#classicSky)" />
        <circle cx="92" cy="18" r="12" fill="#fde68a" opacity="0.65" />
        <path d="M10 72L28 42L45 55L66 32L88 52L112 72Z" fill="#1e293b" opacity="0.45" />
        <rect x="44" y="28" width="32" height="32" fill="#cbd5e1" />
        <polygon points="44,28 52,14 60,28" fill="#3b82f6" />
        <polygon points="60,28 68,12 76,28" fill="#2563eb" />
        <rect x="34" y="38" width="12" height="22" fill="#94a3b8" />
        <polygon points="34,38 40,26 46,38" fill="#60a5fa" />
        <path d="M0 58H120V72H0Z" fill="#15803d" opacity="0.85" />
      </svg>
    );
  }
  if (mode === 'dynamic') {
    return (
      <svg viewBox="0 0 120 72" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="dynSky" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0284c7" />
            <stop offset="100%" stopColor="#4f46e5" />
          </linearGradient>
        </defs>
        <rect width="120" height="72" fill="url(#dynSky)" />
        <polygon points="40,38 60,30 80,38 60,46" fill="#22c55e" />
        <polygon points="40,38 60,46 60,60 44,52" fill="#475569" />
        <polygon points="80,38 60,46 60,60 76,52" fill="#334155" />
        <polygon points="14,26 28,20 42,26 28,32" fill="#4ade80" />
        <polygon points="82,24 98,18 112,24 98,30" fill="#38bdf8" />
        <path d="M56 35L60 18L64 35Z" fill="#fde047" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 72" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="aiSky" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#312e81" />
          <stop offset="100%" stopColor="#9333ea" />
        </linearGradient>
      </defs>
      <rect width="120" height="72" fill="url(#aiSky)" />
      <circle cx="60" cy="36" r="26" fill="#38bdf8" opacity="0.2" />
      <rect x="44" y="18" width="32" height="24" rx="10" fill="#e2e8f0" />
      <rect x="49" y="24" width="22" height="11" rx="5" fill="#0f172a" />
      <circle cx="55" cy="29.5" r="3" fill="#38bdf8" />
      <circle cx="65" cy="29.5" r="3" fill="#38bdf8" />
      <rect x="47" y="44" width="26" height="22" rx="6" fill="#cbd5e1" />
      <circle cx="60" cy="54" r="5" fill="#38bdf8" />
    </svg>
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

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between bg-gradient-to-r from-[#09122d]/60 via-transparent to-[#09122d]/35 p-4 text-slate-100 select-none xl:p-7">
      {/* Top Row: Logo + Player Profile */}
      <div className="flex items-start justify-between gap-4">
        <div className="pointer-events-auto animate-veyra-fade">
          <VeyraLogo />
        </div>

        {/* Top-Right Profile & Currency */}
        <div className="pointer-events-auto animate-veyra-fade flex flex-col items-end gap-2">
          <div className="veyra-glass-pill flex items-center gap-3 rounded-full py-1.5 pr-3 pl-1.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-amber-300 bg-gradient-to-br from-sky-400 via-blue-600 to-indigo-800 text-sm font-black text-white shadow-[0_0_12px_rgba(251,191,36,0.45)]">
              P1
            </div>
            <div className="min-w-[125px]">
              <div className="text-xs font-bold tracking-wide text-white">PlayerOne</div>
              <div className="text-[10px] font-medium text-sky-200/80">Level 12</div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-900/90">
                <div className="h-full w-3/4 rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-200" />
              </div>
            </div>
            <div className="flex h-8 w-8 items-center justify-center rounded-full border border-amber-300/40 bg-gradient-to-br from-amber-400/30 to-orange-500/20 text-sm text-amber-300 shadow-inner">
              ★
            </div>
          </div>

          <div className="veyra-glass-pill flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-bold text-amber-200">
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-gradient-to-br from-yellow-200 via-amber-400 to-orange-500 text-[9px] font-black text-amber-950 shadow">
              $
            </span>
            <span>2,450</span>
            <button
              type="button"
              onClick={() => setActiveMenuModal('options')}
              className="ml-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-white/15 text-[11px] text-white transition hover:bg-white/30"
            >
              +
            </button>
          </div>
        </div>
      </div>

      {/* Middle Row: Left Menu Stack + Right Tagline */}
      <div className="my-auto flex items-center justify-between gap-6">
        <nav className="pointer-events-auto animate-veyra-fade flex w-52 flex-col gap-1.5 xl:w-56 xl:gap-2.5">
          <button
            type="button"
            onClick={() => handleStartNewGame('classic')}
            className="veyra-gold-cta veyra-shine-btn animate-veyra-pulse-glow flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-extrabold tracking-wide text-white transition duration-200 hover:scale-[1.02] xl:py-3"
          >
            <span className="text-base drop-shadow">▶</span>
            <span className="drop-shadow">New Game</span>
          </button>

          {[
            { id: 'multiplayer' as const, label: 'Multiplayer', icon: '👥' },
            { id: 'ai' as const, label: 'Play vs AI', icon: '🤖' },
            { id: 'options' as const, label: 'Options', icon: '⚙' },
            { id: 'achievements' as const, label: 'Achievements', icon: '🏆' },
            { id: 'leaderboard' as const, label: 'Leaderboard', icon: '📊' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveMenuModal(item.id)}
              className="veyra-glass-pill flex items-center gap-3 rounded-xl px-4 py-2 text-xs font-semibold text-slate-100 transition duration-200 hover:translate-x-1.5 xl:py-2.5"
            >
              <span className="w-5 text-center text-sm text-sky-300">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}

          <button
            type="button"
            onClick={() => startNewMatch(boardConfig)}
            className="veyra-glass-pill flex items-center gap-3 rounded-xl px-4 py-2 text-xs font-semibold text-slate-200 transition duration-200 hover:translate-x-1.5 xl:py-2.5"
          >
            <span className="w-5 text-center text-sm text-sky-300">🚪</span>
            <span>Quit</span>
          </button>
        </nav>

        {/* Right-Side Hero Tagline */}
        <div className="animate-veyra-fade hidden pr-4 text-right md:block">
          <p className="font-serif text-4xl leading-tight font-semibold italic text-white drop-shadow-[0_3px_18px_rgba(7,12,35,0.9)]">
            Plan. Strategize.
            <br />
            Conquer.
          </p>
        </div>
      </div>

      {/* Bottom Row: Game Modes + Center Status Pill + Next Reward */}
      <div className="animate-veyra-fade flex flex-wrap items-end justify-between gap-4">
        {/* Bottom-Left Game Modes */}
        <div className="veyra-glass-pill pointer-events-auto rounded-2xl p-3">
          <div className="mb-2 text-xs font-bold tracking-wide text-white">Game Modes</div>
          <div className="flex gap-2.5">
            {[
              { id: 'classic' as const, title: 'Classic', sub: 'Turn-based' },
              { id: 'dynamic' as const, title: 'Dynamic', sub: 'Adaptive Board' },
              { id: 'ai_challenge' as const, title: 'AI Challenge', sub: 'Smart Opponents' },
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
                  className={`group flex w-24 flex-col overflow-hidden rounded-xl border text-left transition duration-200 hover:-translate-y-1 xl:w-28 ${
                    selected
                      ? 'border-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.45)]'
                      : 'border-sky-200/30 hover:border-sky-300/80'
                  }`}
                >
                  <div className="h-12 w-full overflow-hidden xl:h-16">
                    <ModeThumbnail mode={card.id} />
                  </div>
                  <div className="bg-slate-950/90 px-2.5 py-1.5">
                    <div className="text-[11px] font-bold text-white">{card.title}</div>
                    <div className="text-[9px] text-sky-200/75">{card.sub}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom-Center Status Pill */}
        <div className="veyra-glass-pill pointer-events-auto hidden items-center gap-3.5 rounded-full px-6 py-2.5 lg:flex">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-amber-300 to-orange-500 text-base text-slate-950 shadow-[0_0_14px_rgba(251,191,36,0.65)]">
            ★
          </div>
          <div>
            <div className="text-xs font-bold text-white">Ready for a new challenge?</div>
            <div className="text-[11px] text-sky-100/80">
              Choose your mode and start your journey!
            </div>
          </div>
        </div>

        {/* Bottom-Right Next Reward Card */}
        <div className="veyra-reward-card veyra-shine-btn pointer-events-auto flex items-center gap-3.5 rounded-2xl px-4 py-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/20">
            <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
              <rect x="4" y="14" width="28" height="16" rx="3" fill="#b45309" stroke="#fde047" strokeWidth="1.5" />
              <path d="M4 15C4 10.5 8 8 18 8C28 8 32 10.5 32 15H4Z" fill="#d97706" stroke="#fde047" strokeWidth="1.5" />
              <rect x="15" y="13" width="6" height="7" rx="1" fill="#fde047" />
            </svg>
          </div>
          <div className="min-w-[138px]">
            <div className="text-xs font-extrabold text-amber-200">Next Reward</div>
            <div className="text-[10px] text-amber-100/80">Win 3 more games</div>
            <div className="mt-1.5 flex items-center gap-2">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-950/90">
                <div className="h-full w-1/12 rounded-full bg-gradient-to-r from-amber-400 to-yellow-200" />
              </div>
              <span className="text-[10px] font-bold text-amber-300">0 / 3</span>
            </div>
          </div>
        </div>
      </div>

      {/* Menu Modal */}
      {activeMenuModal && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
          <div className="veyra-glass-pill w-full max-w-md rounded-2xl p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="text-sm font-bold tracking-wider text-white uppercase">
                {activeMenuModal}
              </h2>
              <button
                type="button"
                onClick={() => setActiveMenuModal(null)}
                className="rounded-lg bg-white/10 px-2.5 py-1 text-xs text-slate-200 hover:bg-white/20"
              >
                Close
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
                    className="rounded-lg bg-sky-500/20 px-3 py-1.5 font-semibold text-sky-300 uppercase"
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
                    className="rounded-lg border border-white/20 bg-slate-950 px-2.5 py-1.5 text-slate-100"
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
                    className="rounded-lg border border-white/20 bg-slate-950 px-2.5 py-1.5 text-slate-100"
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
              <div className="mt-4 space-y-3 text-xs text-slate-200">
                <p>
                  {activeMenuModal === 'ai'
                    ? 'Agentic AI opponents (LangGraph multi-agent system) are scheduled for Phase 4–6. You can play local matches or inspect the 3D characters now.'
                    : activeMenuModal === 'multiplayer'
                      ? 'Online WebSocket multiplayer & AI seat filling are scheduled for Phase 7. Local 2–4 player hotseat is available via New Game.'
                      : 'Match history, achievements, and seasonal leaderboards will persist via SQLite / PostgreSQL in upcoming phases.'}
                </p>
                <button
                  type="button"
                  onClick={() => handleStartNewGame('classic')}
                  className="veyra-gold-cta w-full rounded-xl py-2.5 font-bold text-white shadow-lg hover:brightness-110"
                >
                  Start Local Match Now
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
