# Socius — Zero-API Living MMO Society & Player-Bot Engine

*Socius* is Latin for companion and the root of *society*. In Turkish: *yoldaş*.

[![License](https://img.shields.io/badge/License-AGPL_3.0-blue.svg)](LICENSE)
[![Node](https://img.shields.io/badge/Node-%3E%3D22.0.0-brightgreen.svg)](packages/socius-core/package.json)

**Socius** is a clean-room, zero-dependency, **zero-API** multi-agent society engine and universal AI-agent toolkit for single-player and small-community MMORPGs. Designed with **World of Warcraft (AzerothCore)** as its primary orchestration target and an adapter boundary for any MMO server (CMaNGOS, TrinityCore, EQEmu, L2J, Mineflayer, or custom Godot/Unity/Rust/C++ worlds), Socius simulates **how real MMO players actually behave** — forming friend-first parties, chasing item needs through dungeons or haggled peer trades, keeping irregular human schedules, and remembering past encounters and knowing only what they saw or heard, without requiring a GPU or paid LLM API.

> For formal models, mathematical formulations, and empirical references, see the technical paper in [`docs/PAPER.md`](docs/PAPER.md).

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
| **Multi-Layer Opinion Graph** | `src/opinion-graph.ts` | Timed `SocialThought` linear decay ($\Delta \cdot (1 - \text{age}/\text{duration})$), weighted social encounters (92% chitchat / 7% deep talk / 1% friction), archetype compatibility, and zero-LLM `explainOpinion()`. |
| **Word-of-Mouth Rumors** | `src/rumor.ts` | No global reputation: only witnesses know a deed. Friends retell it with a named source, less certain each time, for at most three hops. Nobody believes someone they dislike. |
| **Emergent Price-Belief Market** | `src/trade-engine.ts` | Per-bot `[low, high]` price beliefs, double-auction midpoint clearing, friend discounts, stranger midpoint haggling, dual-sided vendor arbitrage guards, and endgame item-level caps. |
| **4-Brake Conversation Governor** | `src/governor.ts` | Bots stay silent unless `world.talk = true`. Chain-depth decay, audience rule (0 chat spam in empty zones), 3-tier pacing + global RPM cap, Jaccard/3-gram + 3-token opener repetition filter, `-45%` party roll penalty, addon blacklist, and `N=5` state debouncer. |
| **Human MMO Micro-Behaviors** | `src/micro-behaviors.ts` | Zero-LLM iconic habits: drive-by buffs, low-HP passerby rescue, AH↔mailbox sprints, hub fountain loops/jumps, duel spectating, gear inspection, and post-dungeon repair/campfire rest. |
| **Tactical Combat Director** | `src/tactical-combat.ts` | Staggered zero-overlap interrupts, AoE hazard dodging, melee rear flanking, healer mana triage, wipe-learning phase adaptation. Library code, not yet connected to a game. |
| **Guild Politics & Chronicle** | `src/guild-politics.ts` | Guild formation, officer ranks, Server First tracking, ninja-loot blacklists & reputation fallout, mentorship trees, and emergent guild schisms/rivalries. |
| **Live Server Bridge (NDJSON/Lua)** | `src/bridge-runner.ts`, `bridges/azerothcore/socius_bridge.lua` | Experimental AzerothCore Eluna bridge: a companion whispers you at login and remembers you. Not yet verified on a live server. |
| **Benchmark Suite** | `src/benchmark.ts` | `npm run benchmark` measures tick latency with 500 bots over 7 simulated days on your machine. |
| **Community Realism & Storage** | `src/community.ts`, `src/storage.ts` | Strict opt-in offline player proxy with bank/mail/trade/destroy locks, proactive login greetings, anti-guild-stacking guard, short out-of-combat AFK, parallel leveling, and single-file atomic JSON persistence. |


## Where Socius Fits

| | Socius | `mod-playerbots` | `mod-ollama-chat` |
| :--- | :---: | :---: | :---: |
| **Main job** | Social life of bots | Bots that play the game | Bot chat |
| **Needs a language model** | No | No | Yes |
| **Runs inside a live server today** | Experimental | Yes | Yes |

Socius does not replace them. It is meant to sit beside them.

## Included Projects

The projects Socius builds on come with it as git submodules, each under its own authors and license:

```bash
git submodule update --init --depth 1
```

| Folder in `upstream/` | Project | License |
| :--- | :--- | :--- |
| `wow/azerothcore` | [AzerothCore, Playerbot branch](https://github.com/mod-playerbots/azerothcore-wotlk) | GPL-2.0 |
| `wow/mod-playerbots` | [mod-playerbots](https://github.com/mod-playerbots/mod-playerbots) | GPL-2.0 |
| `wow/mod-ale` | [AzerothCore Lua Engine](https://github.com/azerothcore/mod-ale) | GPL-3.0 |
| `wow/mod-pbc` | [mod-pbc](https://github.com/deseven/mod-pbc) | Unlicense |
| `wow/mod-ollama-chat` | [mod-ollama-chat](https://github.com/DustinHendrickson/mod-ollama-chat) | AGPL-3.0 |
| `wow/mod-ah-bot-plus` | [mod-ah-bot-plus](https://github.com/NathanHandley/mod-ah-bot-plus) | none declared |
| `wow/cmangos-playerbots` | [CMaNGOS playerbots](https://github.com/cmangos/playerbots) | none declared |
| `wow/trinity-bots` | [Trinity-Bots](https://github.com/trickerer/Trinity-Bots) | none declared |
| `other-games/eqemu` | [EQEmu](https://github.com/EQEmu/EQEmu) | GPL-3.0 |
| `other-games/l2jroboto` | [L2jRoboto](https://github.com/Elfocrash/L2jRoboto) | MIT |
| `other-games/mineflayer` | [Mineflayer](https://github.com/PrismarineJS/mineflayer) | MIT |
| `other-games/mindcraft` | [Mindcraft](https://github.com/mindcraft-bots/mindcraft) | MIT |
| `society/generative-agents` | [Generative Agents](https://github.com/joonspk-research/generative_agents) | Apache-2.0 |
| `society/bazaarbot` | [bazaarBot](https://github.com/larsiusprime/bazaarBot) | MIT |
| `society/neighborly` | [Neighborly](https://github.com/ShiJbey/neighborly) | MIT |

The Socius license covers Socius only, not these folders.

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
- `LICENSE` + `NOTICE` + `CITATION.cff` — **AGPL-3.0-only** license, clean-room acknowledgments, and citation metadata.

## Citation

If you use Socius or its social/economic models in research or software, please cite:

```bibtex
@software{gunay2026socius,
  author  = {Gunay, Yusuf},
  title   = {Socius: A Subjective-Knowledge Society Engine for Game Bots},
  year    = {2026},
  version = {0.5.0},
  license = {AGPL-3.0-only},
  url     = {https://github.com/yusufgunay-esq/socius}
}
```

## License

Dual licensed: open source under the [GNU Affero General Public License v3.0 (AGPL-3.0-only)](LICENSE), or a separate commercial license from the author for closed-source games. See [NOTICE](NOTICE) for copyright and architectural acknowledgments.
