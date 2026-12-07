# Database Design — Veyra

## 1. Strategy: Dev Lightness, Prod Power

- **Local Development (`apps/server` & `apps/ai`)**: Uses **SQLite** (stored in `./data/veyra.db`) with vector similarity computed in Python (`numpy` cosine similarity over stored JSON/BLOB embeddings) — zero external services, zero Docker RAM overhead.
- **Production / Staging**: Uses **PostgreSQL 16 + `pgvector`** for concurrent multiplayer writes and indexed vector retrieval (`ivfflat` / `hnsw`).

---

## 2. Entity-Relationship Diagram

```mermaid
erDiagram
    PLAYERS ||--o{ MATCH_PARTICIPANTS : joins
    MATCHES ||--o{ MATCH_PARTICIPANTS : has
    MATCHES ||--o{ MATCH_ACTIONS : logs
    MATCHES ||--o{ AI_EPISODIC_MEMORY : generates
    PLAYERS {
        uuid id PK
        text username
        boolean is_ai
        text ai_persona
        timestamp created_at
    }
    MATCHES {
        uuid id PK
        text mode
        text status
        text seed
        text biome
        int round_count
        uuid winner_player_id FK
        text win_reason
        jsonb initial_state
        timestamp created_at
        timestamp finished_at
    }
    MATCH_PARTICIPANTS {
        uuid id PK
        uuid match_id FK
        uuid player_id FK
        int seat_index
        jsonb squad_draft
        int final_rp
        boolean is_ai
        text ai_difficulty
    }
    MATCH_ACTIONS {
        uuid id PK
        uuid match_id FK
        int sequence_num
        int round_num
        uuid player_id FK
        text action_type
        jsonb action_payload
        jsonb state_hash
        text ai_reasoning_summary
        timestamp created_at
    }
    AI_EPISODIC_MEMORY {
        uuid id PK
        uuid source_match_id FK
        text persona
        text biome
        text situation_tag
        text lesson_text
        float outcome_score
        vector embedding
        timestamp created_at
    }
```

---

## 3. Core Tables & Purposes

### 3.1 `players`
Stores both human profiles (guest/auth) and registered AI agent personas (`Architect`, `Vanguard`, `Harvester`, `Balanced`).

### 3.2 `matches`
Stores match metadata, deterministic `seed`, `biome`, `initial_state` snapshot, `status` (`LOBBY`, `ACTIVE`, `FINISHED`, `ABORTED`), and `win_reason` (`RESONANCE_ASCENDANCY`, `SOVEREIGN_ELIMINATION`, `ROUND_CAP_TIEBREAKER`).

### 3.3 `match_actions`
Append-only deterministic event log (`sequence_num` 1..N).
- Enables **exact deterministic replay** from `initial_state + match_actions`.
- `state_hash` (SHA-256 of canonical engine state) catches any desync between client/server/replay.
- `ai_reasoning_summary` stores concise post-action explanation for the optional Inspector UI.

### 3.4 `ai_episodic_memory`
Stores distilled tactical/strategic lessons written by the **Reflection Agent**.
- Indexed by `persona`, `biome`, and `embedding` (1536-dim or 768-dim depending on embedding model).
- Queried by the **Memory Agent** at match start and strategic replanning checkpoints.
