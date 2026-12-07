# System Architecture — Veyra

## 1. High-Level Architecture

Veyra uses a **4-component monorepo architecture** designed for strict separation between game rules, multiplayer state, AI reasoning, and 3D rendering:

1. **`packages/engine` (Pure TypeScript)**: Deterministic rules engine, hex math, procedural board generator, and action validator. Zero network, DOM, or Three.js dependencies.
2. **`apps/server` (Node.js + Fastify + `ws`)**: Authoritative match server. Hosts game rooms, runs `packages/engine` in-process, broadcasts state diffs via WebSockets, and persists matches/replays.
3. **`apps/ai` (Python + FastAPI + LangGraph)**: Dedicated Agentic AI service. Connects to `apps/server` as a first-class player client via the exact same Action API as humans.
4. **`apps/web` (Next.js + React Three Fiber + Zustand)**: 3D tabletop client. Renders the procedural board and characters, uses `packages/engine` locally for instant legal-move highlighting, and communicates with `apps/server` via WebSockets.

```mermaid
flowchart LR
    subgraph Client ["apps/web (Next.js + R3F)"]
        UI["3D Tabletop & HUD"]
        Zustand["Zustand Store"]
        LocalEngine["packages/engine (Preview & Replay)"]
    end

    subgraph MatchServer ["apps/server (Fastify + ws)"]
        RoomMgr["Room & Turn Manager"]
        AuthEngine["packages/engine (Authoritative)"]
        DBLayer["Persistence Adapter"]
    end

    subgraph AIService ["apps/ai (FastAPI + LangGraph)"]
        AgentAPI["AI Turn Webhook / Worker"]
        LangGraph["Multi-Agent Graph"]
        LLM["LLM Provider Abstraction"]
    end

    DB[("SQLite (Dev) / PostgreSQL + pgvector (Prod)")]

    UI <--> Zustand
    Zustand <--> LocalEngine
    Zustand <-- "WebSocket (State + Actions)" --> RoomMgr
    RoomMgr --> AuthEngine
    RoomMgr --> DBLayer
    DBLayer --> DB

    RoomMgr <-- "HTTP/WS (Same Action Contract)" --> AgentAPI
    AgentAPI --> LangGraph
    LangGraph --> LLM
    LangGraph --> DBLayer
```

---

## 2. Why This Architecture?

### 2.1 Zero Rule Duplication
Because `packages/engine` is pure TypeScript, **both** the authoritative `apps/server` and the `apps/web` UI import the exact same rule functions. The AI service (`apps/ai`) never re-implements game rules in Python; it calls `apps/server`'s `get_legal_actions` and `simulate_action` endpoints, guaranteeing 100% rule parity.

### 2.2 Fairness by Construction
Human players and AI agents submit actions to the exact same `POST /matches/{id}/actions` (or WS `ACTION_SUBMIT`) handler on `apps/server`. The server validates:
1. Is it this player's turn?
2. Does the player have sufficient AP and Aether?
3. Is the action legal according to `packages/engine.validateAction(state, action)`?

### 2.3 Lightweight Local Development (8 GB RAM)
- No Docker Desktop or heavy containers required.
- Local dev runs 3 lightweight native processes (`web`, `server`, `ai`) + embedded SQLite.
- Memory footprint in local dev stays well under ~1.5–2.0 GB total across all services.

---

## 3. Data Flow: Human vs AI Turn

```mermaid
sequenceDiagram
    participant Human as Human Client (apps/web)
    participant Server as Match Server (apps/server)
    participant AI as AI Service (apps/ai)

    Human->>Server: WS: SUBMIT_ACTION (Move Strider)
    Server->>Server: engine.applyAction(state, action)
    Server-->>Human: WS: STATE_PATCH + ACTION_APPLIED
    Server-->>AI: WS/HTTP: TURN_STARTED (playerId: ai_1)
    AI->>Server: GET /matches/{id}/legal-actions
    AI->>Server: POST /matches/{id}/simulate (top candidates)
    AI->>AI: LangGraph Strategic/Tactical reasoning
    AI->>Server: POST /matches/{id}/actions (Submit AI Action)
    Server->>Server: engine.applyAction(state, action)
    Server-->>Human: WS: STATE_PATCH + AI_REASONING_SUMMARY
```

---

## 4. Disconnection, Reconnection & AI Takeover

- **Human Reconnect**: Clients receive full `PlayerViewState` snapshot + missed action log on reconnect.
- **Hybrid AI Fill / Takeover**: If a human disconnects beyond a configurable grace period (e.g., 45s in online mode), the room can optionally assign an AI agent to control that slot until the human reconnects.
- **Spectator & Replay Mode**: Any completed match can be replayed deterministically from `(initialSeed, squadDrafts, actionLog[])` directly in `apps/web` without needing `apps/server`.
