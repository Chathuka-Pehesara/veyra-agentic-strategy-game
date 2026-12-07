# Testing and Evaluation Strategy — Veyra

## 1. Testing Pyramid

| Layer | Framework | Scope & Focus |
| :--- | :--- | :--- |
| **Game Engine (`packages/engine`)** | **Vitest** | 100% deterministic rule coverage: hex math, legal-action generation, abilities, knockback/Void shatter, Overclock stagger, Void Erosion, win conditions, and replay hash determinism. |
| **Match Server (`apps/server`)** | **Vitest / Supertest** | REST & WebSocket contract tests, turn-order enforcement, illegal-action rejection, room lifecycle, and reconnect state snapshots. |
| **Agentic AI (`apps/ai`)** | **Pytest** | LangGraph node unit tests, Pydantic schema validation, retry-on-illegal-action recovery, timeout heuristic fallback, memory retrieval, and mock-LLM turn integration. |
| **Frontend & 3D (`apps/web`)** | **Vitest + Playwright (Smoke)** | Zustand store tests, component smoke tests, and E2E browser verification of lobby → 3D board → turn execution. |

---

## 2. Deterministic Replay Verification

Every match records `(seed, squadDrafts, actions[])`. Our CI suite runs a **Replay Determinism Check**:
- Re-executes recorded matches through `packages/engine` from scratch.
- Asserts that `computeStateHash(state)` after every action matches the server-recorded `stateHash`.

---

## 3. Agentic AI Evaluation Metrics (Evaluation Agent)

To ensure the AI is genuinely strategic—not just legal—Phase 8 evaluates batches of AI-vs-AI and AI-vs-Baseline matches on:

1. **Legal-Action Compliance Rate**: % of first-pass LLM proposals that pass engine validation without needing retry (target: `>= 95%`).
2. **Fallback Rate**: % of turns falling back to deterministic heuristic due to timeout/error (target: `< 2%`).
3. **Win Rate vs. Heuristic Baseline**: Full LangGraph agent (`Strategic + Tactical + Memory`) vs. pure 1-ply greedy heuristic bot (target: `>= 65%` win rate).
4. **Strategic Coherence**:
   - Average RP gained per match.
   - Blunder rate (e.g., ending Sovereign turn on an unanchored Cracked tile on Erosion turn).
   - Terrain Shift utility (positive RP/combat swing within 2 turns of a `SHIFT_TILE` action).
5. **Latency & Cost Budget**:
   - Median turn latency (`<= 4.0s` per AI turn).
   - Average tokens per match (tracked per persona/difficulty).

---

## 4. Game Balance Telemetry (Self-Play)

Automated self-play batches output:
- **Seat Advantage**: Win rate by `seat_index` (0 vs 1 vs 2 vs 3) to verify start-order fairness.
- **Archetype Win Rate**: Win rate per Champion (`Bastion`, `Weaver`, `Strider`, `Artillerist`, `Warden`).
- **Win-Condition Split**: % Resonance Ascendancy vs. % Sovereign Elimination vs. % Round 24 Tiebreaker.
- **Average Match Length**: Target 10–18 rounds.
