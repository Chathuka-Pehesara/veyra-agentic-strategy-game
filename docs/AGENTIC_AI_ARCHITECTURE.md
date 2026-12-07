# Agentic AI Architecture — Veyra

## 1. Design Philosophy

Veyra treats Agentic AI as a **structured, tool-using decision system**, not a chatbot.

1. **Strict Engine Independence**: Agents never mutate game state directly. They observe public/player-visible state via read-only tools and submit actions through the **exact same Action API** as human players.
2. **Practical Multi-Agent Topology**: Running 7 separate LLM calls for every single 1-AP move would be slow (15–30s/turn) and expensive. Instead, we implement a **LangGraph stateful multi-agent workflow** where specialized agent roles are distinct graph nodes—combining fast deterministic/heuristic tools with targeted LLM reasoning only where strategic judgment matters.
3. **Provider Abstraction**: Hosted LLM APIs (e.g., Gemini, OpenAI, Anthropic via LiteLLM or LangChain provider wrappers) are used initially for zero local RAM overhead, with a uniform interface supporting local models (Ollama/llama.cpp) later.

---

## 2. Multi-Agent Roles & LangGraph Topology

```mermaid
flowchart TD
    Start(["Turn / Event Trigger"]) --> Memory["Memory Agent Node<br/>(Retrieve similar board/opponent episodes)"]
    Memory --> Orch["Orchestrator Agent<br/>(Check plan validity, budget, persona)"]
    Orch -- "Plan valid & no surprise" --> Tact["Tactical Agent Node<br/>(Tool calls: get_legal_actions, simulate_action)"]
    Orch -- "New match / Plan invalidated" --> Strat["Strategic Agent Node<br/>(Multi-turn goal: RP rush vs Sovereign kill)"]
    Strat --> Tact
    Tact --> Guard{"Action Validator &<br/>Fallback Guard"}
    Guard -- "Valid Action" --> Submit["Submit Action to Game Server"]
    Guard -- "Invalid / Error (retry <= 2)" --> Tact
    Guard -- "Timeout / Fallback" --> Heuristic["Deterministic Heuristic Fallback"]
    Heuristic --> Submit
    Submit --> TurnEnd{"Turn Complete?"}
    TurnEnd -- "More AP left" --> Orch
    TurnEnd -- "Turn Ended" --> Reflect["Reflection Agent Node<br/>(Async: compare outcome vs expectation)"]
    Reflect --> Store["Store Episodic Memory"]
```

### Agent Responsibilities

| Agent Role | Execution Mode | Responsibility |
| :--- | :--- | :--- |
| **Orchestrator Agent** | Deterministic + lightweight router | Manages the turn loop (up to 3+ AP actions per turn), enforces latency budgets, checks whether the active multi-turn plan is still valid, and delegates to Strategic or Tactical nodes. |
| **Strategic Agent** | LLM (called at match start, every ~3 rounds, or when plan breaks) | Sets high-level win path (*Resonance Ascendancy* vs *Sovereign Shatter*), assigns unit roles (e.g., "Strider contests Core; Bastion holds Center Spire"), and updates the persistent **Plan State**. |
| **Tactical Agent** | LLM + Tool Calling | Evaluates immediate 1-turn action sequences using `get_legal_actions` and `simulate_action` (1-ply/2-ply lookahead), selects the best concrete action + target hex, and outputs structured JSON. |
| **Environment Agent** | Procedural + LLM-assisted (lobby/setup only) | Generates candidate board seeds, runs connectivity/fairness checks, and tunes biome modifiers for balanced or themed matches. |
| **Memory Agent** | Vector/Episodic Retrieval | Queries past match summaries and tactical lessons matching current board archetype, opponent persona, and round phase; stores new lessons post-match. |
| **Reflection Agent** | Async LLM (post-turn / post-match) | Compares predicted vs. actual board delta after opponent turns; identifies blunders (e.g., "Overextended Sovereign onto unanchored Cracked tile") and writes concise lessons to Long-Term Memory. |
| **Evaluation Agent** | Offline / Self-Play Batch | Scores agent matches across win rate, RP efficiency, blunder rate, and invalid-action rate; used in Phase 8 for automated balance & prompt regression testing. |

---

## 3. Explicit Agent Tool Interfaces

Agents interact with the game exclusively via strongly-typed tools:

1. `get_game_state(match_id, player_id)` → Returns sanitized `PlayerViewState` (board hexes, elevations, unit positions, Integrity, AP, Aether, RP, round, erosion countdown).
2. `get_legal_actions(match_id, player_id)` → Queries the Game Server / Engine for the exact list of valid actions (moves, attacks, abilities, shifts, anchors) for the current AP & Aether.
3. `simulate_action(match_id, player_id, action)` → Executes a dry-run on a cloned engine state to return exact predicted outcomes (damage dealt, knockback destination, fall/Void trigger, resulting RP/Aether, heuristic board score delta) **without mutating the live match**.
4. `query_memory(situation_summary, archetype_tags, top_k=3)` → Retrieves relevant past strategic lessons from the Memory Store.
5. `submit_action(match_id, player_id, action, reasoning_summary)` → Submits the chosen action through the **same HTTP/WebSocket endpoint** human players use.

---

## 4. Short-Term & Long-Term Memory

- **Short-Term Memory (Per-Match LangGraph State)**:
  - Current `StrategicPlan` (target win condition, priority hexes, threat unit).
  - Action history for the current turn (avoiding oscillating moves).
  - Expected opponent threat assessment for replanning checks.
- **Long-Term Memory (Persistent Store)**:
  - **Episodic Lessons**: Compact structured records (`board_biome`, `squad_composition`, `situation_tag`, `lesson_text`, `outcome_delta`, `embedding`).
  - Stored in SQLite (local dev) or PostgreSQL + `pgvector` (production) so agents improve across matches without retraining weights.

---

## 5. Controlled Execution, Error Handling & Recovery

1. **Strict Schema Validation**: Every Tactical Agent decision must parse into a Pydantic `ActionPayload` and exist in `get_legal_actions()`.
2. **Self-Correction Loop**: If the LLM proposes an illegal action or malformed JSON, the Guard node feeds the exact engine rejection reason back to the Tactical node (max 2 retries).
3. **Deterministic Heuristic Fallback**: If the LLM API times out (>10s), hits rate limits, or fails 2 retries, a fast deterministic scorer evaluates `get_legal_actions()` via `simulate_action()` and picks the highest-scoring legal move. **An AI player will never hang a multiplayer match.**
4. **Persona & Difficulty Scaling**:
   - *Novice*: Heuristic-only or shallow tactical prompt, no memory retrieval.
   - *Tactician*: Full Strategic + Tactical + `simulate_action` lookahead.
   - *Grandmaster*: Full multi-agent loop + Episodic Memory + post-turn Reflection.
