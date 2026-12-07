# Tech Stack Decisions — Veyra

Every technology choice is evaluated against: **(1) Maintainability**, **(2) Performance on an i5-1335U / 8 GB RAM / Integrated Graphics laptop**, and **(3) Avoidance of unnecessary complexity**.

---

## 1. Decision Summary

| Layer | Selected Technology | Rejected / Deferred Alternative | Rationale |
| :--- | :--- | :--- | :--- |
| **Monorepo** | `pnpm` workspaces + `pyproject.toml` (`apps/ai`) | Turborepo / Nx + Docker Compose | `pnpm` is already installed (`10.33.0`), fast, and zero-overhead. Docker Desktop consumes 2–3 GB RAM on Windows 11, which is too heavy for 8 GB RAM. |
| **Frontend & 3D** | **Next.js (App Router, TypeScript)** + **Three.js** + **React Three Fiber (R3F)** + **Drei** + **Zustand** | Raw WebGL / Babylon.js / Redux | R3F + Drei enables clean declarative 3D scenes with instanced meshes for hexes. Zustand avoids React re-render overhead during 60 FPS animations. |
| **Game Engine** | **Pure TypeScript (`packages/engine`) + Vitest** | Python engine / Rust WASM | Sharing `packages/engine` between `apps/server` and `apps/web` gives zero-duplication rule parity and instant UI legal-move previews. Vitest is sub-second. |
| **Multiplayer Server** | **Node.js + Fastify + `ws`** | FastAPI as multiplayer server | Putting multiplayer WebSockets in Fastify lets the authoritative TypeScript engine run **in-process** with zero IPC/subprocess overhead. |
| **Agentic AI** | **Python 3.14 + FastAPI + LangGraph** | Pure TypeScript LangChain.js | Python has the strongest LangGraph/agentic ecosystem, Pydantic structured outputs, and async evaluation tooling. |
| **LLM Provider** | **Hosted APIs (Gemini / OpenAI) via provider abstraction** | Local 7B+ LLMs (Ollama) in dev | 8 GB RAM cannot comfortably run local LLMs alongside Next.js + Fastify + Chrome. The abstraction allows swapping in local models later. |
| **Database (Dev)** | **SQLite** (zero-config local file) | Mandatory local Docker Postgres | Zero RAM overhead in local dev; schema mirrors PostgreSQL cleanly. |
| **Database (Prod)** | **PostgreSQL + `pgvector`** | MongoDB / DynamoDB | Relational match/action integrity + vector similarity search for AI episodic memory in one database. |

---

## 2. Performance Guardrails for Integrated Graphics (Intel Iris Xe / UHD)

1. **Instanced Rendering**: Render all 61–91 hex tiles using `THREE.InstancedMesh` (1–3 draw calls total instead of 90+ draw calls).
2. **Low-Poly Procedural Geometry**: Target `< 15,000` triangles total for the entire tabletop scene.
3. **Lightweight Lighting**: 1 directional shadow-casting light (1024×1024 shadow map) + 1 hemisphere ambient light; avoid expensive screen-space reflections (SSR) or heavy bloom passes by default (offer a "Low/High Graphics" toggle).
4. **DPR Cap**: Cap Canvas `dpr={[1, 1.5]}` so high-DPI laptops don't render 4x pixels unnecessarily.
