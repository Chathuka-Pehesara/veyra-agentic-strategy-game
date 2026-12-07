# Project Vision — Veyra: The Shifting Meridian

## 1. Executive Summary

**Veyra** is an original, replayable, multiplayer 3D strategy board game built around a **procedurally shifting tabletop world** and a **genuine multi-agent AI architecture**.

Rather than treating AI as a tacked-on chatbot or a random move generator, Agentic AI is a first-class engineering pillar of Veyra. Autonomous AI opponents plan multi-turn strategies, evaluate tactical threats, invoke explicit game-engine tools, recall past match experiences via persistent memory, reflect on outcomes, and adapt to shifting board geometries—while obeying the exact same authoritative rules and action interfaces as human players.

---

## 2. Core Pillars

### 2.1 Procedural 3D Tabletop Craft
- **Top-down 3D perspective**: Elevated isometric-style camera with full orbit/zoom/tilt within comfortable tabletop bounds, showcasing 3D tile elevation, shadows, and spatial depth.
- **Zero external 3D/2D asset pipelines**: All board geometry, hex elevations, terrain effects, stylized characters, and procedural animations are generated programmatically in Three.js / React Three Fiber. No Blender, Maya, Photoshop, or paid asset packs required.
- **Tactile tabletop feel**: A floating stone-and-aether archipelago suspended over an abyssal void, with physicalized elevation tiers, glowing resonance conduits, and crisp visual feedback for legal moves, line-of-sight, and terrain shifts.

### 2.2 Original Strategic Gameplay
- **Not a clone**: Avoids static chess grids, Monopoly roll-and-move loops, traditional card-deck RNG, or flat Risk-style territory painting.
- **Terrain as a Weapon and Resource**: Players manipulate the board itself—raising Spires for high-ground advantage, collapsing Lowlands to sever enemy routes, and anchoring crumbling outer tiles before Void Erosion consumes them.
- **Dual Win-Condition Tension**: Matches balance **Resonance Ascendancy** (economic/territorial convergence) against **Sovereign Shatter** (direct tactical elimination), preventing passive turtling and rewarding dynamic adaptation.

### 2.3 Agentic AI as a Core System
- **Engine-Independent Fairness**: The deterministic game engine owns 100% of rules and state transitions. AI agents observe state, plan, and submit actions through the **exact same action API** used by human players.
- **Multi-Agent Reasoning**: Combines fast deterministic/heuristic evaluation with structured LLM-driven planning, tactical tool calling, episodic memory retrieval, and post-turn/post-match reflection.
- **Cost & Hardware Conscious**: Designed to run smoothly on an 8 GB RAM Windows 11 laptop using hosted LLM APIs (with a clean provider abstraction for local models later) and lightweight procedural 3D rendering.

---

## 3. Supported Game Modes

| Mode | Description | Primary Purpose |
| :--- | :--- | :--- |
| **Human vs AI** | 1 human vs 1–3 autonomous AI agents (configurable difficulty/personas) | Core solo strategic experience |
| **Human vs Human (Online)** | 2–4 human players connected via WebSockets in real-time/turn-based rooms | Competitive multiplayer |
| **Human vs Multiple AI** | 1 human against a coalition or free-for-all of distinct AI agent personas | Asymmetric/multi-threat challenge |
| **Hybrid (Human + AI Fill)** | 2+ humans with AI agents seamlessly filling empty lobby slots (or taking over disconnected players) | Reliable matchmaking & party play |
| **AI-Only Simulation** | Headless or spectated 2–4 AI agent matches | Strategy evaluation, balance testing, and memory generation |

---

## 4. Target Quality Bar

1. **Deterministic & Testable**: Every match can be deterministically replayed from its initial seed and action log.
2. **Responsive on Modest Hardware**: 60 FPS target on integrated graphics via instanced hex rendering, low-poly procedural character rigs, and minimal post-processing overhead.
3. **Observable AI**: Players (and developers) can inspect an optional "Agent Reasoning Drawer" post-turn or in spectator mode to see the AI's strategic intent, tool calls, and confidence—without leaking hidden info during competitive play.
4. **Clean Separation of Concerns**: `engine` (rules) ↔ `server` (authoritative rooms & persistence) ↔ `ai` (LangGraph multi-agent reasoning) ↔ `web` (3D tabletop UI).
