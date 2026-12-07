# API Specification — Veyra

## 1. Architecture Principle

**Human players and AI agents use the exact same Match Action contract.**
- `apps/server` (Fastify + `ws`) exposes HTTP REST endpoints for lobby, state inspection, simulation, and action submission, plus WebSocket rooms for real-time state updates.
- `apps/ai` (FastAPI) exposes internal/orchestration endpoints for triggering AI turns and running self-play evaluations.

---

## 2. Match Server REST API (`apps/server`)

### 2.1 Lobby & Match Management
- `POST /api/matches`
  - **Body**: `{ mode: "HUMAN_VS_AI" | "PVP" | "HYBRID" | "AI_SIM", maxPlayers: 2|3|4, biome?: string, seed?: string, aiSlots?: Array<{ persona, difficulty }> }`
  - **Response**: `{ matchId, joinCode, status: "LOBBY", seats: [...] }`
- `POST /api/matches/:matchId/join`
  - **Body**: `{ playerId, username, squadDraft: ["BASTION", "WEAVER"] }`
  - **Response**: `{ seatIndex, playerToken }`
- `POST /api/matches/:matchId/start`
  - **Response**: `{ status: "ACTIVE", initialState }`
- `GET /api/matches/:matchId/replay`
  - **Response**: `{ seed, initialState, actions: MatchAction[] }`

### 2.2 Shared Player & AI Action Interface
- `GET /api/matches/:matchId/state?playerId=...`
  - Returns `PlayerViewState` (sanitized view for that player).
- `GET /api/matches/:matchId/legal-actions?playerId=...`
  - Returns `LegalAction[]` computed authoritatively by `packages/engine`.
- `POST /api/matches/:matchId/simulate` *(Read-only dry-run; used by AI Tactical Agent and UI hover previews)*
  - **Body**: `{ playerId, action: ActionPayload }`
  - **Response**: `{ valid: boolean, reason?: string, delta: { damageDealt, rpDelta, aetherDelta, fallTriggered }, predictedStateHash, heuristicScore }`
- `POST /api/matches/:matchId/actions`
  - **Body**: `{ playerId, action: ActionPayload, reasoningSummary?: string }`
  - **Response (200)**: `{ accepted: true, sequenceNum, statePatch, winner? }`
  - **Response (400)**: `{ accepted: false, errorCode: "ILLEGAL_ACTION" | "NOT_YOUR_TURN" | "INSUFFICIENT_AETHER", message }`

---

## 3. Canonical `ActionPayload` Schema

```json
{
  "type": "MOVE | ATTACK | ABILITY | SHIFT_TILE | ANCHOR_TILE | OVERCLOCK | END_TURN",
  "unitId": "p1_strider",
  "targetHex": { "q": 1, "r": -2 },
  "secondaryHex": { "q": 2, "r": -2 },
  "abilityId": "BRIDGE_SHIFT",
  "shiftDelta": 1
}
```

---

## 4. WebSocket Protocol (`ws://.../ws/matches/:matchId`)

### Client → Server
- `JOIN_ROOM`: `{ matchId, playerId, token }`
- `SUBMIT_ACTION`: `{ action: ActionPayload }`
- `PING`: `{ ts }`

### Server → Client
- `STATE_SNAPSHOT`: Full `PlayerViewState` on connect/reconnect.
- `ACTION_APPLIED`: `{ sequenceNum, playerId, action, statePatch, aiReasoningSummary? }`
- `TURN_CHANGED`: `{ activePlayerId, round, cycleErosionWarning }`
- `MATCH_ENDED`: `{ winnerPlayerId, winReason, finalScores }`
- `ERROR`: `{ code, message }`

---

## 5. AI Service API (`apps/ai` — FastAPI)

- `POST /ai/turn`
  - Called by `apps/server` (or AI worker loop) when `activePlayerId` is an AI seat.
  - **Body**: `{ matchId, playerId, persona, difficulty }`
  - **Behavior**: Runs LangGraph workflow (`Memory` → `Orchestrator` → `Strategic/Tactical` → `submit_action` to `apps/server`), then triggers async `Reflection`.
  - **Response**: `{ status: "TURN_COMPLETED", actionsSubmitted: number, fallbackUsed: boolean }`
- `POST /ai/simulate-batch` *(Phase 8)*
  - Runs N headless AI-vs-AI matches and returns win-rate, average rounds, and blunder telemetry.
