# Implementation Roadmap — Veyra

Each phase is **independently testable** and must meet its **Acceptance Criteria** before advancing.

```mermaid
flowchart LR
    P1["Phase 1: Foundation & 3D Env"] --> P2["Phase 2: Procedural Chars & Board"]
    P2 --> P3["Phase 3: Deterministic Engine"]
    P3 --> P4["Phase 4: AI Foundation & Tools"]
    P4 --> P5["Phase 5: Memory, Planning & Reflection"]
    P3 --> P6["Phase 6: Human vs AI Gameplay"]
    P5 --> P6
    P6 --> P7["Phase 7: Online PvP & AI Fill"]
    P7 --> P8["Phase 8: AI Self-Play & Balance"]
    P8 --> P9["Phase 9: Deployment & Polish"]
```

---

## Phase 1 — Project Foundation and 3D Environment
- **Dependencies**: Approved `/docs` specifications.
- **Scope**: Initialize monorepo (`pnpm` workspaces + Python `apps/ai` skeleton), Next.js + R3F + Drei + Zustand client, and baseline 3D tabletop scene with top-down perspective camera, lighting, and FPS/performance budget verification on integrated graphics.
- **Implementation Tasks**:
  - Set up `pnpm-workspace.yaml`, TypeScript configs, ESLint/Prettier, and `apps/web`.
  - Build R3F `<TabletopCanvas>` with constrained top-down perspective `OrbitControls`, directional shadow light, hemisphere light, and abyssal void backdrop.
  - Add a minimal HUD shell and graphics quality toggle (`Low` / `Standard`).
- **Expected Output**: Running Next.js app rendering an interactive 3D tabletop void stage at 60 FPS on i5-1335U.
- **Testing Requirements**: Smoke render test; manual FPS check in Chrome DevTools (< 15k triangles, DPR capped).
- **Acceptance Criteria**: App boots cleanly, camera orbits/zooms smoothly within tabletop bounds, zero console errors.
- **Completion Checklist**:
  - [x] Monorepo structure initialized (`pnpm-workspace.yaml`, `apps/web`, placeholder `packages/engine`, `apps/server`, `apps/ai`)
  - [x] `apps/web` renders R3F 3D scene (procedural tabletop, instanced 61-hex board, temporary unit placeholders, HUD)
  - [x] Camera bounds, selection, graphics quality toggle & lighting verified

---

## Phase 2 — Procedural Characters and Adaptive Board Generation
- **Dependencies**: Phase 1.
- **Scope**: Programmatic 3D hex board renderer (instanced meshes for 3 elevation tiers + tile types) and procedural 3D character models + idle/move/attack animations for Sovereign and 5 Champion archetypes.
- **Implementation Tasks**:
  - Implement axial hex math & procedural board visual generator in `apps/web` (Basalt, Aether Vein, Sanctum Spire, Forge Pad, Fissure, Cracked states).
  - Build procedural 3D character components (distinct silhouettes, team color emissives, floating sigils, hover/selected rings).
  - Implement smooth tile elevation transition animations and unit movement interpolation.
- **Expected Output**: Interactive 3D board viewer where seeds/biomes can be cycled and all 6 unit archetypes inspected in 3D.
- **Testing Requirements**: Unit tests for hex-to-world coordinate math; visual inspection of all 6 silhouettes and 3 elevation tiers.
- **Acceptance Criteria**: Instanced hex board renders in ≤ 5 draw calls; all 6 units are visually distinguishable at top-down distance.
- **Completion Checklist**:
  - [x] Instanced hex board with 3 elevation tiers (`R=4` 61-hex & `R=5` 91-hex topologies)
  - [x] All 6 procedural character models (`StylizedCharacter` + shared `characterAssets`) with `idle`, `move`, and `ability` animations
  - [x] Seeded adaptive board generator (`STANDARD`, `TECTONIC`, `HIGHLAND`, `AETHER_STORM`) & BFS reachability validator working in HUD previewer

---

## Phase 3 — Deterministic Game Engine and Complete Gameplay Mechanics
- **Dependencies**: Phase 2 (hex math alignment).
- **Scope**: Build `packages/engine` in pure TypeScript with 100% of Veyra's rules, plus playable local hotseat/sandbox mode in `apps/web` to verify every mechanic.
- **Implementation Tasks**:
  - Implement immutable `GameState`, `applyAction()`, `getLegalActions()`, `simulateAction()`, and `computeStateHash()`.
  - Implement AP/Aether/RP economy, all 5 Champion abilities + Sovereign Decree, elevation combat modifiers, knockback/fall/Void shatter, Overclock penalty, Aether Core spawns, and Cycle 3 Void Erosion.
  - Connect `apps/web` to `packages/engine` for local 2-player hotseat testing with legal-hex highlighting.
- **Expected Output**: Complete, deterministic, rule-enforced game playable locally in hotseat mode.
- **Testing Requirements**: Comprehensive **Vitest** suite covering every ability, knockback into Void, Overclock stagger, Void Erosion collapse, and both win conditions; deterministic replay hash test.
- **Acceptance Criteria**: 100% Vitest pass; zero illegal moves possible; identical seed + action log yields identical `stateHash`.
- **Completion Checklist**:
  - [x] `packages/engine` implemented with zero UI/network deps (`createMatch`, `validateAction`, `applyAction`, `simulateAction`, `getLegalActions`, `computeStateHash`)
  - [x] Full Vitest unit & scenario test suite passing
  - [x] Local hotseat playable end-to-end connected to 3D `BoardRenderer` & `CharacterController` animations

---

## Phase 4 — Agentic AI Foundation, Orchestration, and Tool Interfaces
- **Dependencies**: Phase 3.
- **Scope**: Stand up `apps/server` (Fastify + `ws` + SQLite) and `apps/ai` (FastAPI + LangGraph), wiring the shared Action API and core AI tool calling (`get_game_state`, `get_legal_actions`, `simulate_action`, `submit_action`).
- **Implementation Tasks**:
  - Build `apps/server` wrapping `packages/engine` with REST + WebSocket endpoints.
  - Build `apps/ai` with LLM provider abstraction (hosted API + mock/heuristic provider for offline tests).
  - Implement LangGraph Orchestrator + Tactical Agent node + Action Guard + Deterministic Fallback.
- **Expected Output**: AI agent can join a match on `apps/server`, query legal actions, simulate candidates, and legally complete turns.
- **Testing Requirements**: Pytest integration tests with mocked LLM responses, malformed-JSON retry tests, and timeout fallback tests.
- **Acceptance Criteria**: AI completes a full match against a heuristic bot with 0 unhandled exceptions and 0 illegal-action crashes.
- **Completion Checklist**:
  - [ ] `apps/server` REST & WS API operational
  - [ ] `apps/ai` LangGraph tool-calling loop operational
  - [ ] Retry & heuristic fallback verified

---

## Phase 5 — Specialized Agents, Memory, Planning, and Reflection
- **Dependencies**: Phase 4.
- **Scope**: Add Strategic Agent (multi-turn planning/replanning), Memory Agent (episodic retrieval), Reflection Agent (post-turn/post-match lesson extraction), and Environment Agent (board validation/tuning).
- **Implementation Tasks**:
  - Implement `ai_episodic_memory` storage & cosine-similarity retrieval in SQLite (and PostgreSQL+pgvector adapter).
  - Implement Strategic Agent plan generation & invalidation triggers.
  - Implement async Reflection Agent writing concise tactical lessons after matches.
  - Implement Environment Agent board fairness validator.
- **Expected Output**: Multi-agent system that plans across turns, adapts when plans break, and accumulates reusable match lessons.
- **Testing Requirements**: Pytest tests verifying plan invalidation triggers replanning, memory retrieval returns relevant tags, and Environment Agent rejects disconnected boards.
- **Acceptance Criteria**: Reflection produces valid structured lessons; Memory Agent injects top-K lessons into Strategic prompt.
- **Completion Checklist**:
  - [ ] Strategic planning & replanning loop
  - [ ] Episodic memory store & retrieval
  - [ ] Async Reflection & Environment validation

---

## Phase 6 — Human vs AI Gameplay and AI Player Management
- **Dependencies**: Phase 3, Phase 5.
- **Scope**: Full Human vs 1–3 AI experience in `apps/web` connected to `apps/server`, including AI persona/difficulty selection and optional AI Reasoning Inspector.
- **Implementation Tasks**:
  - Build Match Setup lobby in `apps/web` (select 2–4 players, AI personas, biome, squad draft).
  - Connect `apps/web` Zustand store to `apps/server` WebSockets for live AI turns & animations.
  - Add collapsible "AI Reasoning Drawer" showing `ai_reasoning_summary` post-action.
- **Expected Output**: Polished single-player / Human-vs-Multiple-AI experience.
- **Testing Requirements**: End-to-end match completion tests (Human vs 1 AI and Human vs 3 AIs).
- **Acceptance Criteria**: Smooth turn handoffs, clear visual feedback for AI moves/shifts, and full match replay saving.
- **Completion Checklist**:
  - [ ] Lobby & squad draft UI
  - [ ] Live WebSocket Human vs AI match flow
  - [ ] AI Reasoning Drawer & Replay viewer

---

## Phase 7 — Online Human Multiplayer and AI Player Filling
- **Dependencies**: Phase 6.
- **Scope**: Online PvP rooms with join codes, turn timers, reconnection snapshots, and seamless AI filling for empty seats or disconnected players.
- **Implementation Tasks**:
  - Implement room codes, seat tokens, and turn-timer enforcement in `apps/server`.
  - Implement reconnect `STATE_SNAPSHOT` sync and optional AI takeover on disconnect.
  - Support Hybrid lobbies (e.g., 2 Humans + 2 AI agents).
- **Expected Output**: Two browser clients can play an online PvP or Hybrid match with full sync and reconnect resilience.
- **Testing Requirements**: Automated 2-client WebSocket sync test; simulated disconnect/reconnect and AI-fill test.
- **Acceptance Criteria**: Zero state desyncs (`stateHash` matches across all clients and server); reconnect restores exact board state.
- **Completion Checklist**:
  - [ ] Online room join codes & turn timers
  - [ ] Reconnect snapshot & AI seat filling
  - [ ] Multi-client sync verified

---

## Phase 8 — AI Self-Play, Evaluation, Balance Testing, and Optimization
- **Dependencies**: Phase 7.
- **Scope**: Build Evaluation Agent & headless self-play batch runner to test game balance, first-player advantage, archetype win rates, and AI strategic quality.
- **Implementation Tasks**:
  - Implement `/ai/simulate-batch` and CLI runner for N-match headless simulations.
  - Collect metrics: win rate by seat/archetype, RP vs Elimination win split, average rounds, blunder rate, and token cost per match.
  - Tune unit stats/costs in `packages/engine` and prompts in `apps/ai` based on telemetry.
- **Expected Output**: Balance & AI Evaluation report + tuned gameplay constants.
- **Testing Requirements**: Run ≥ 50-match evaluation batch (heuristic/mixed LLM) and verify telemetry output.
- **Acceptance Criteria**: No single archetype > 60% win rate in balanced trials; average match length within 10–18 rounds; AI heuristic fallback rate < 2% under normal API conditions.
- **Completion Checklist**:
  - [ ] Self-play batch runner & Evaluation Agent
  - [ ] Balance metrics collected & reviewed
  - [ ] Gameplay constants & prompts tuned

---

## Phase 9 — Deployment, Monitoring, and Final Polish
- **Dependencies**: Phase 8.
- **Scope**: Production configuration (PostgreSQL + `pgvector`, hosted web/server/AI deployment), structured logging/telemetry, sound/visual polish, and final documentation update.
- **Implementation Tasks**:
  - Configure PostgreSQL + `pgvector` migrations and connection pooling.
  - Add structured JSON logging, healthcheck endpoints, and LLM cost/latency monitoring.
  - Add subtle procedural WebAudio sound effects (stone shift, aether chime, impact) and final UI polish.
- **Expected Output**: Production-ready, documented, monitored Veyra release.
- **Testing Requirements**: Full regression suite (Vitest + Pytest + E2E smoke test) against production-like config.
- **Acceptance Criteria**: All automated suites green; deployment runbook verified; 60 FPS maintained on target hardware.
- **Completion Checklist**:
  - [ ] PostgreSQL + `pgvector` migration verified
  - [ ] Monitoring & healthchecks active
  - [ ] Final polish & full regression pass
