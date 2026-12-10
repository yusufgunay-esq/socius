# Socius — Zero-API Living MMO Society & Player-Bot Engine

[![License](https://img.shields.io/badge/License-Source--Available-blue.svg)](LICENSE)
[![Node](https://img.shields.io/badge/Node-%3E%3D22.0.0-brightgreen.svg)](packages/socius-core/package.json)

**Socius** is a clean-room, zero-dependency, **zero-API** multi-agent society engine and universal AI-agent toolkit for single-player and small-community MMORPGs. Designed with **World of Warcraft (AzerothCore)** as its primary orchestration target and an adapter boundary for any MMO server (CMaNGOS, TrinityCore, EQEmu, L2J, Mineflayer, or custom Godot/Unity/Rust/C++ worlds), Socius simulates **how real MMO players actually behave** — forming friend-first parties, chasing item needs through dungeons or haggled peer trades, keeping irregular human schedules, and remembering past encounters and knowing only what they saw or heard, without requiring a GPU or paid LLM API.

> For formal models, mathematical formulations, and empirical references, see the technical paper in [`docs/PAPER.md`](docs/PAPER.md).

## Quick Start

Windows, from zero:

```powershell
scriptssocius-up.ps1 -Dir D:Gamessocius -Bots 50
```

Linux/WSL (Docker):

```bash
scripts/socius-up.sh ~/socius
```

What is verified today, and on what:

| Piece | Status |
| --- | --- |
| `@socius/core` (society, wire, A-Life, memory, relationships, autonomy, guilds) | verified by `npm test` (80 tests) and `npm run benchmark` |
| CMaNGOS friend-list sync (`sync:cmangos`) | verified against a local CMaNGOS test database (rows written, idempotent) |
| Mineflayer bridge | code complete; runtime needs a server whose owner accepted the EULA |
| `mod-socius` (AzerothCore) | source written against the cloned APIs; **not compiled yet** |
| `scripts/socius-up.ps1` | written; its end-to-end run needs the toolchain from the 005 report |

## Why Socius?

Existing open-source MMO bot ecosystems solve world population (`mod-playerbots`), auction-house seeding (`mod-ah-bot-plus`), and LLM dialogue (`mod-pbc`, `mod-ollama-chat`) in isolation. Running them together often produces conflicting chat hooks, robotic 24/7 static bot schedules, deterministic repetition, and zero social continuity across sessions.

Socius adds the social layer on top:
1. **Game-Agnostic Living Society Core (`@socius/core`):** Clean-room TypeScript engine with zero runtime dependencies.
2. **Conflict-Free AzerothCore Orchestrator (`init:azerothcore`):** Generates harmonized `.conf` files separating party/whisper RP (`mod-pbc`) from world/guild ambient chat (`mod-ollama-chat`) alongside `mod-playerbots` and `mod-ah-bot-plus`.
3. **Universal AI Coding Agent Suite (`AGENTS.md` + `agents/`):** Six role-scoped agent specifications enabling Claude Code, Cursor, Codex, or Gemini CLI to wire Socius into any MMO server.

## Core Architecture

| Subsystem | Module | Key Mechanism |
| :--- | :--- | :--- |
| **Non-Deterministic OS Entropy** | `src/entropy.ts` | True cryptographic OS entropy (`node:crypto`) by default — no two worlds or restarts replay the same robotic timeline. |
| **Multi-Tier LOD & Organic Cadences** | `src/ecology.ts`, `src/roster.ts` | SmartScale tick degradation (`ACTIVE -> COARSE -> HIBERNATED -> OFFLINE`), `HYPERFOCUS_BURST` (4–8d binge / 45–120d hiatus), `neverSolo` rule, and pre-existing friend cliques + solo newcomers. |
| **Friend-First Society & Help** | `src/social.ts` | Invites online friends before shouting LFG for missing roles; WTB direct item-need trades; friend-of-a-friend gossip vouching; loyalty-floored idle drift; natural player help responses. |
| **One Relationship Model** | `src/relationship.ts` | Directed affinity / trust / familiarity facets, named modifiers with stack limits and expiry, trait multipliers, archetype compatibility, weighted social encounters (92% chitchat / 7% deep talk / 1% friction), and a `legacyAffinity` view so parties and trades keep working. |
| **Word-of-Mouth Rumors** | `src/rumor.ts` | No global reputation: only witnesses know a deed. Friends retell it with a named source, less certain each time, for at most three hops. Nobody believes someone they dislike. |
| **Emergent Price-Belief Market** | `src/trade-engine.ts` | Per-bot `[low, high]` price beliefs, double-auction midpoint clearing, friend discounts, stranger midpoint haggling, dual-sided vendor arbitrage guards, and endgame item-level caps. |
| **4-Brake Conversation Governor** | `src/governor.ts` | Bots stay silent unless `world.talk = true`. Chain-depth decay, audience rule (0 chat spam in empty zones), 3-tier pacing + global RPM cap, Jaccard/3-gram + 3-token opener repetition filter, `-45%` party roll penalty, addon blacklist, and `N=5` state debouncer. |
| **Human MMO Micro-Behaviors** | `src/micro-behaviors.ts` | Zero-LLM iconic habits, emitted as wire intents a player can see: drive-by buffs, low-HP passerby rescue, AH↔mailbox sprints, hub fountain loops/jumps, duel spectating, gear inspection, and post-dungeon repair/campfire rest. |
| **Guild Politics & Chronicle** | `src/guild-politics.ts` | Guild formation, officer ranks, Server First tracking, ninja-loot blacklists & reputation fallout, mentorship trees, and emergent guild schisms/rivalries. |
| **Socius Wire v1 + Bridges** | `src/wire.ts`, `src/wire-transport.ts`, `bridges/azerothcore/socius_bridge.lua` | Versioned line-delimited JSON: the game sends events, the brain answers with intents, over a file pair or loopback TCP. The file bridge greets a returning player and remembers them. |
| **Benchmark Suite** | `src/benchmark.ts` | `npm run benchmark` measures tick latency with 500 bots over 7 simulated days on your machine. |
| **Community Realism & Storage** | `src/community.ts`, `src/storage.ts` | Proactive login greetings, anti-guild-stacking guard, short out-of-combat AFK, parallel leveling, and single-file atomic JSON persistence. Offline life belongs to A-Life (`src/alife.ts`). |


## Where Socius Fits

| | Socius | `mod-playerbots` | `mod-ollama-chat` |
| :--- | :---: | :---: | :---: |
| **Main job** | Social life of bots | Bots that play the game | Bot chat |
| **Needs a language model** | No (opt-in plug-in) | No | Yes |
| **Runs inside a live server today** | Yes (AzerothCore) | Yes | Yes |

Socius does not replace them. It is meant to sit beside them.

The AzerothCore row moved off "Experimental" on 2026-12-10: `mod-socius` was compiled into a real `worldserver.exe`, 50 bots were online, the wire connected, and the `befriend` / `invite` intents wrote real `character_social` and `group_member` rows. That is a verified short run, not a multi-hour soak; the Mineflayer bridge still waits on the owner accepting the Minecraft EULA.

## Quick Start (Node.js 22+, Zero Dependencies)

```bash
cd packages/socius-core
npm test                  # Run the test suite
npm run demo              # Run live 300-player 24h society simulation
npm run init:azerothcore  # Generate 4 conflict-free AzerothCore .conf files
npm run init:cmangos -- <aiplayerbot.conf>  # Human login/logout rhythm on CMaNGOS playerbots
npm run init:ikv -- <gameplay.json>         # Same for the IKV community server (not yet verified)
npm run benchmark         # Tick latency with 500 bots
npm run bridge -- <worldserver-dir> Name1,Name2
```

## Repository Layout

- `packages/socius-core/` — Zero-dependency clean-room TypeScript core, CLI, and unit/simulation tests.
- `docs/PAPER.md` — Formal architecture & research paper.
- `AGENTS.md` + `agents/` — Six universal AI coding subagents for porting Socius to any MMO.
- `templates/` — Starter world profile, `trTR`/`enUS` zero-API chatter packs, and character profile template.
- `LICENSE` + `NOTICE` + `CITATION.cff` — source-available license, third-party credits, and citation metadata.

## Citation

If you use Socius or its social/economic models in research or software, please cite:

```bibtex
@software{gunay2026socius,
  author  = {Gunay, Yusuf},
  title   = {Socius: A Subjective-Knowledge Society Engine for Game Bots},
  year    = {2026},
  version = {0.5.0},
  license = {Socius Source-Available License 1.0},
  url     = {https://github.com/yusufgunay-esq/socius}
}
```

## License

Source-available under the [Socius Source-Available License](LICENSE): free to read, cite, run on your own non-commercial server and contribute to ([CONTRIBUTING.md](CONTRIBUTING.md)). Copying the code into other projects, publishing modified versions, commercial use and AI training are not permitted without written permission. Third-party credits are in [NOTICE](NOTICE).
