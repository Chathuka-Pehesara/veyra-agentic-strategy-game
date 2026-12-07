# Game Design Document (GDD) — Veyra: The Shifting Meridian

> [!IMPORTANT]
> **Status: Proposed for Review.** Per project guidelines, major gameplay parameters (marked in Section 13) await explicit user approval before Phase 1 implementation begins.

---

## 1. High-Concept Summary

**Veyra** is a 2-to-4 player turn-based 3D tactical-economic strategy board game set on a **procedurally generated, multi-elevation hex archipelago** ("The Shifting Meridian"). Each player commands a **3-unit Vanguard** (1 **Sovereign** + 2 **Champions** drafted from distinct archetypes) to harvest **Aether**, reshape tile elevations in 3D, control **Sanctum Spires**, and achieve either **12 Resonance Points (RP)** or **Sovereign Elimination** before Void Erosion collapses the arena.

---

## 2. Players, Match Duration & Termination

- **Player Count**: 2, 3, or 4 players (any mix of Human and AI Agents).
- **Match Duration**: Target **15–25 minutes** (typically **10–18 rounds**).
- **Turn Timer (Online/Optional)**: Configurable 60s–90s per turn (with AI fallback/auto-pass on timeout).
- **Anti-Stall / Natural Termination**:
  - Every **3 rounds (1 Cycle)**, **Void Erosion** cracks the outermost active ring of tiles; 1 Cycle later, unanchored cracked tiles collapse into the Void.
  - Maximum hard cap of **24 rounds**: if no player has won by Round 24, the player with the highest **Resonance Points** (tiebreakers: total remaining unit Integrity, then Aether) wins.

---

## 3. Board Topology & Adaptive Generation

### 3.1 Hex Grid & Elevation Tiers
- **Topology**: Axial hex grid `(q, r)`, default radius `R = 4` (61 hexes for 2–3 players) or `R = 5` (91 hexes for 4 players).
- **Elevation Tiers (3D Height)**:
  - **Tier 0 — Abyssal Void**: Impassable; units knocked into Void take **4 Shatter Damage** and respawn adjacent to their Sovereign (or are eliminated if Sovereign).
  - **Tier 1 — Lowland (`h = 0.2`)**: Standard traversable terrain.
  - **Tier 2 — Terrace (`h = 0.6`)**: Elevated ground; grants **+1 Defense** against attacks from Lowland.
  - **Tier 3 — Spire (`h = 1.1`)**: High ground; grants **+1 Attack Damage** against lower tiers and **+1 Vision/Range** for ranged abilities.
- **Movement Rule**: Units can step between adjacent tiles with an elevation difference `|Δh| <= 1`. Climbing/dropping across `|Δh| == 2` requires **Vault/Shift** abilities or spending **1 Aether** to traverse.

### 3.2 Tile Types
1. **Basalt (Neutral)**: Standard ground.
2. **Aether Vein**: Generates **+2 Aether** when occupied at turn start.
3. **Sanctum Spire**: Contested Tier 3 objective (1 center Spire + 2–3 outer Spires); grants **+2 Resonance Points (RP)** at the start of the controlling player's turn.
4. **Forge Pad**: Grants **+1 Shield** or **+1 Repair** to a friendly unit ending its turn on it.
5. **Fissure**: Unstable tile; units ending their turn on a Fissure take **1 Burn Damage**, but **Aether Cores** (+3 RP when delivered to any Sanctum) periodically spawn here.

### 3.3 Adaptive Procedural Generation (Environment Agent / Seeded Generator)
- Maps are generated from a **deterministic seed** with **rotational/axial symmetry** so no player starts with an unfair terrain advantage.
- The **Environment Agent** (or procedural generator) validates every generated board for:
  - **Connectedness**: Every player's starting bastion has ≥ 2 valid paths to the central Sanctum.
  - **Resource Balance**: Equalized distance to nearest Aether Veins and Forge Pads.
  - **Biome Modifiers** (optional per match): *Tectonic* (more Fissures), *Highland* (more Terraces/Spires), *Aether Storm* (faster Aether income).

---

## 4. Character Roster & Stylized Procedural Identities

Each player fields **3 units**: **1 Sovereign** (core leader; losing it eliminates the player) + **2 Champions** (drafted or selected from 5 archetypes; duplicates allowed or unique per squad—open decision).

All characters are rendered as distinct **procedural 3D silhouettes** (geometric armor, floating sigils, glowing cores, idle bobbing, and lunge/channel animations):

| Unit | Role | Integrity (HP) | Move Cost | Base Attack | Unique Abilities |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **The Sovereign** (Mandatory Leader) | Anchor & Commander | 14 | 1 AP / hex | 2 (Range 1) | **Tectonic Decree (2 AP, 2 Aether)**: Raise or lower any tile within range 2 by 1 tier.<br>**Sovereign Aura (Passive)**: Adjacent allies gain +1 Defense. |
| **1. Bastion** (Vanguard Tank) | Frontline & Knockback | 12 | 1 AP / hex | 3 (Range 1) | **Seismic Slam (2 AP, 2 Aether)**: Deals 3 dmg and knocks target 1 hex back (triggers fall/Void damage!).<br>**Anchor Stance (1 AP)**: Immune to knockback and anchors current tile against Void Erosion. |
| **2. Weaver** (Aether Manipulator) | Economy & Terrain Control | 8 | 1 AP / hex | 2 (Range 2) | **Siphon Pulse (1 AP)**: Steal 2 Aether from an enemy within range 2 or harvest +3 from a Vein.<br>**Bridge Shift (2 AP, 1 Aether)**: Swap elevations of two target tiles within range 3. |
| **3. Strider** (Skirmisher) | Mobility & Core Runner | 9 | 1 AP / 2 hexes | 2 (Range 1) | **Phase Step (1 AP, 2 Aether)**: Teleport up to 3 hexes, ignoring elevation.<br>**Core Snatch (Passive)**: +1 Move when carrying an Aether Core. |
| **4. Artillerist** (Siege) | High-Ground Ranged | 8 | 1 AP / hex | 3 (Range 2–3) | **Arc Mortar (2 AP, 2 Aether)**: Lobbed attack ignoring line-of-sight; +2 dmg if fired from a Spire.<br>**Crater (Passive)**: Mortar cracks target tile (Cracked state). |
| **5. Warden** (Support/Disruptor) | Shielding & Denial | 10 | 1 AP / hex | 2 (Range 2) | **Aegis Link (1 AP, 1 Aether)**: Grant +3 Shield to an ally within range 2.<br>**Nullify Field (2 AP, 2 Aether)**: Lock a target tile; no abilities or shifts can target it for 1 round. |

---

## 5. Core Gameplay Loop

```mermaid
flowchart TD
    A["Start of Turn: Income & Upkeep"] --> B["Resolve Tile Effects (Sanctums +2 RP, Veins +2 Aether, Fissures 1 dmg)"]
    B --> C["Action Phase: Spend 3 Action Points (AP) + Aether"]
    C --> D{"More AP or Overclock?"}
    D -- Yes --> C
    D -- No --> E["End of Turn: Check Win Conditions"]
    E --> F{"Round % 3 == 0?"}
    F -- Yes --> G["Void Erosion Tick (Outer tiles Crack / Collapse)"]
    F -- No --> H["Advance to Next Player"]
    G --> H
```

### Turn Structure
1. **Start of Turn**:
   - Gain **3 Action Points (AP)** (does not carry over).
   - Gain **+2 base Aether** + bonuses from controlled Aether Veins.
   - Controlled **Sanctum Spires** grant **+2 Resonance Points (RP)** each.
   - Clear expired temporary buffs/staggers.
2. **Action Phase** (any order, using AP + Aether):
   - **Move (1 AP)**: Move 1 unit to an adjacent reachable hex (`|Δh| <= 1`, or pay 1 Aether for `|Δh| == 2`).
   - **Basic Strike (1 AP)**: Attack an enemy within base range.
   - **Use Ability (1–2 AP + Aether)**: Trigger unit's signature active ability.
   - **Terraform / Shift (2 AP + 2 Aether)**: Any Sovereign or Weaver can raise/lower a tile by 1 tier (creating choke points, blocking climbs, or dropping foes).
   - **Anchor Tile (1 AP + 1 Aether)**: Stabilize a Cracked tile back to normal, preventing Void collapse.
   - **Overclock (Free, Risky)**: Gain **+1 bonus AP** this turn; unit suffers **2 Integrity Burn** immediately and is **Staggered (-1 AP next turn)**.
3. **End of Turn**:
   - Check Win Conditions.
   - If all players have acted, increment Round; every 3 rounds, trigger **Void Erosion** on the outermost ring.

---

## 6. Resources, Economy, Rewards & Penalties

### Resources
- **Action Points (AP)**: 3 per turn; tactical tempo budget.
- **Aether**: Persistent energy pool (max 12); fuels abilities, terrain shifts, and steep climbs.
- **Resonance Points (RP)**: Victory track (0 → 12); earned from Sanctum Spires and Aether Core deliveries.
- **Integrity (HP) & Shield**: Unit health; Shields absorb damage first and decay at turn start (unless permanent Forge Shield).

### Rewards & Penalties
- **High Ground Reward**: +1 Attack Damage when attacking from higher elevation; +1 Defense when defending on higher elevation.
- **Knockback / Fall Penalty**: Pushing a unit off a height difference `>= 2` deals **+2 Fall Damage**; pushing into Void deals **4 Shatter Damage** (and eliminates non-Sovereigns or forces Sovereign emergency recall at 50% HP loss).
- **Overclock Penalty**: +1 AP burst now in exchange for **2 self-damage** and **Stagger** next turn.
- **Fissure Risk**: Stepping onto Fissures risks 1 Burn damage, but claiming an **Aether Core** (+3 RP on Sanctum delivery) can swing a losing match.

---

## 7. Win Conditions

A player wins immediately when **either** condition is met:
1. **Resonance Ascendancy**: Reach **12 Resonance Points (RP)** at the start of their turn (or immediately upon delivering an Aether Core that reaches 12 RP).
2. **Sovereign Supremacy**: All opposing **Sovereigns** are reduced to 0 Integrity (eliminated).
3. *(Fallback)* **Round 24 Tiebreaker**: Highest RP → Total Integrity → Total Aether.

---

## 8. Example Gameplay Sequence (3-Turn Snippet)

1. **Player 1 (Human)** moves their **Strider** onto an outer **Aether Vein** (1 AP), uses **Sovereign's Tectonic Decree** (2 AP, 2 Aether) to raise an adjacent **Terrace** into a **Spire** blocking Player 2's **Bastion** from climbing directly.
2. **Player 2 (AI Agent)** evaluates the blocked path: its **Tactical Agent** calls `get_legal_actions()` and `simulate_action()`, notices the elevated Spire, and chooses to have its **Weaver** cast **Bridge Shift** (2 AP, 1 Aether) to swap the Spire's elevation with a Lowland—collapsing Player 1's high ground—then advances **Bastion** onto the newly leveled tile (1 AP).
3. **Player 1** responds by Overclocking **Artillerist** (+1 AP, -2 Integrity) to fire **Arc Mortar** onto Player 2's **Weaver**, cracking the tile beneath it right before the Round 3 **Void Erosion** tick!

---

## 9. Replayability & Balancing

- **Procedural Map Seeds + Biome Modifiers**: Every match has a fresh spatial puzzle.
- **Squad Drafting**: 5 Champion archetypes yield 15+ distinct 2-Champion combinations per Sovereign.
- **AI Personas**: *Architect* (terrain-heavy), *Vanguard* (aggressive knockback), *Harvester* (Aether/RP rush), *Balanced*.
- **Automated Balance Telemetry (Phase 8)**: AI-only self-play batches track win rates by archetype, first-player advantage, average match length, and win-condition split (Resonance vs Elimination) to tune constants cleanly.
