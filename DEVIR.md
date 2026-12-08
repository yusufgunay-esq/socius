# Handoff


## 2026-12-09, upstream sources (Claude Sonnet 5.5)
- Owner goal: Socius makes their name known (stars); "take everything we can, write our own where ours is better". 15 projects are in `upstream/` as submodules.
- Nothing is combined yet: no AzerothCore build, no society-to-bot bridge. Next: build AzerothCore + mod-playerbots + mod-ale (no cmake/boost/mysql on PATH yet) and run `socius_bridge.lua` there.
- 300 bots on the CMaNGOS copy: ~6.8 GB RAM, ~0.5 of 16 logical cores, avg tick 55-65 ms, no player connected.
- Owner can relay hard questions to Gemini 4 Neon (directly or via Drive).
## 2026-12-08, CMaNGOS live test (Claude Sonnet 5.5)
- `init:cmangos` verified on a copy of SPP Classics V2 (wotlk): 40 bots, timers 120-240 s, 118 logins / 117 logouts in 8 min. First start took 32 min (one-off equipment cache).
- Settings only: Socius memory/rumors are not inside the server. No game client, so nothing was checked in-game. `init:ikv` unverified.
- Offline duration reuses `Min/MaxRandomBotInWorldTime`.
- Test copy: `D:\Games\_socius-test` (MySQL on 3311, world on 8095). The original install is untouched.

## 2026-12-08 (Claude Sonnet 5.5)
- Yoldas pulled from Drive, renamed to Socius, repo created (private). `npm test` 44/44.
- Added `rumor.ts`; encounters now feed the affinity that parties and trades read; bots silent unless `world.talk`.
- Open: Lua bridge never run on a live AzerothCore server. Chat voice needs real chat samples.
- Drive `Projeler/Yoldas` still holds the old 0.4.0 tree; do not bisync without resolving that.
- Before going public: REA notes stay ignored; dual licensing means copying only permissive-licensed code.
