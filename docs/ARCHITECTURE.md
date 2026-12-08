# Socius Architecture

Socius is built from the best open bot projects, not beside them. Each layer takes what already works, credits it, and adds what nobody has: bots that remember you, make friends and pass news around.

## Three layers

```
 ┌──────────────────────────────────────────────┐
 │ 1. Society brain   packages/socius-core      │  ours, dual license (AGPL-3.0 / commercial)
 │    memory stream, relationships, rumors,     │  ports permissive code: Generative Agents
 │    schedules, economy beliefs                │  (Apache-2.0), Neighborly, bazaarBot (MIT)
 └───────────────▲──────────────┬───────────────┘
        events   │              │  intents
 ┌───────────────┴──────────────▼───────────────┐
 │ 2. Socius Wire     NDJSON over TCP or files  │  ours, same license, documented in WIRE.md
 └───────────────▲──────────────┬───────────────┘
 ┌───────────────┴──────────────▼───────────────┐
 │ 3. Game adapters   bridges/<game>/           │  each under its host's license
 │    AzerothCore: mod-socius (C++ module)      │  GPL-2.0: may copy from mod-playerbots
 │    CMaNGOS: config + friend lists            │
 │    IKV, Mineflayer, your own MMO             │
 └──────────────────────────────────────────────┘
```

The game server keeps doing what it does best. On WoW, `mod-playerbots` fights, quests and paths; Socius decides who a bot likes, who it groups with, when it logs in and what it has heard.

## Rules

- The brain never links game code, so it stays ours and runs next to any server.
- An adapter may copy from its host's bot project when the licenses match. It ships with its own `LICENSE`.
- One protocol for every game. A new MMO needs an adapter, never a fork of the brain.
- Bots act like MMO players, not survivors: they chase gear, friends and rank, and dying is part of the game. Nothing in the brain rewards hiding.
- Zero API, zero GPU by default. Local LLMs are an optional plug-in.

## What we take from whom

| Piece | Taken from | How |
| --- | --- | --- |
| Playing the game (combat, quests, paths) | mod-playerbots, cmangos playerbots | Run as is; adapter may copy (GPL) |
| Memory stream, retrieval, reflection | Generative Agents, AI Town, Concordia | Port (Apache-2.0 / MIT) |
| Who knows what, rumors | Talk of the Town | Port (MIT) |
| Relationships, traits | Neighborly | Port (MIT) |
| Opinion modifiers that fade | Crusader Kings III, RimWorld | Idea only |
| Needs and choosing an activity | The Sims 4 autonomy, FreeSO, Crystal AI | Idea; Crystal AI port (MIT) |
| World alive while nobody watches | S.T.A.L.K.E.R. A-Life (OpenXRay) | Idea only |
| Prices and trading | bazaarBot | Port (MIT) |
| Other games | Mineflayer, L2jRoboto, EQEmu | Adapter on their API |

Study copies live in `_rea_kaynaklar/` and the shared REA pool (never committed). Credits are in `NOTICE`.
