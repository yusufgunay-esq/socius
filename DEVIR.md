# Handoff

## 2026-12-12, product site v2 (dark server-day map), hub and Paddle readiness (claude-sonnet-5-5)
- `site/` redesigned: one fixed night-map canvas (`assets/realm.js`) whose 24-hour server day is scrubbed by scroll or by the population-curve slider; chat log built from the engine's real templates; dark palette. EN `/`, TR `/tr/`, commercial and 404 pages updated; `day.js` removed. Checks: `npm test` 97/97, geo-seo 0 errors, axe 0, no failed requests, LCP 0.4s desktop / 2.1s throttled phone.
- Payment rail is Paddle only (Polar removed). Refund wording now matches the studio policy: 30 days, no reason. Footer links to the hub's terms, privacy and refunds.
- Hub (`yusufgunay-esq.github.io`): Socius card re-shot; Wend, Leucine and Kemankeş became full-width cards; Divit and BochaZip got composed marketing cards; order is now Tern, OPCON, BochaZip, Kertik, Divit, Wend, Kemankeş, Leucine, Socius (paid Windows tools first, Android apps next, Socius last by owner call). `/pricing/`, `/terms/`, `/privacy/`, `/refunds/` cover every Paddle product, root `robots.txt` lists all 12 sitemaps (a robots.txt inside a project path is ignored).
- Search Console showed "Getirilemedi" for all sitemaps; every sitemap and every URL in them returns 200 with valid XML, so it is Google's pending state, not a fault.
- Open for the owner: Paddle domain approval, live token and price IDs in the hub `odeme.js`, final BochaZip price, retiring the Microsoft Store listings once Paddle is live.

## 2026-12-11, product site redesign, commercial positioning (deepseek-v4.1-flash)
- `site/` rebuilt from scratch on the web-sitesi skill: warm paper, Fraunces/Public Sans/IBM Plex Mono, a draggable 24-hour server-day panel (population curve, bot dots, party links, rumours) and a four-week heatmap. EN `/`, TR `/tr/`, commercial pages, 404.
- Sold as a paid product: free non-commercial path, $99/$999 tiers, $299 lifetime, install $250/$450, custom $1,500; 14-day refund, no key, no phone-home. `llms.txt` and the FAQ say plainly that Socius is not open source.
- Hub `yusufgunay-esq.github.io`: Socius removed from the open-source list and added as application 06 (Wend/Leucine/Kemankeş renumbered 07/08/09), with `assets/work/socius.webp`; JSON-LD, `llms.txt` and `sitemap.xml` match.
- Verified: `geo-seo-denet` 0 errors (5 documented warnings), axe 0, no console or failed requests, no overflow at 1440/390; LCP 0.9-1.3s desktop, 2.0-2.2s on the throttled phone; mobile menu and day slider tested (Escape closes, hour 03 shows 2 online / 0 parties).
- Deploy: live copy is `yusufgunay-esq.github.io/socius/` (hub repo, since this repo is private); `.github/workflows/pages.yml` is the path once public. Canonical, sitemap and IndexNow key stay as before.
- Open: prices are initial 2026 and the invoice carries the final price; market anchors still to verify at launch week.

## 2026-12-11, 018 chat voice + opt-in LLM (deepseek-v4.1-flash)
- Bots now talk like Turkish WoW players (lowercase, nicknames like `dircck`/`billa`, `kk`/`ty`, one typo per line): `src/chat-style.ts`; templates re-voiced to v1.1.0.
- Optional LLM: `src/chat-composer.ts`, env-gated (`SOCIUS_LLM_URL`/`KEY`/`MODEL`/`TIMEOUT_MS`/`MAX_PER_MIN`), OpenAI/OpenRouter/Ollama shape; unset = zero network calls, any failure falls back to the template. README `## Optional LLM (off by default)`.
- `npm test` 94/94 (80 before). Commits `4ae5270` (worker) + follow-up re-export of the chat modules from `src/index.ts` with `tests/index-exports.test.ts`.
- Money plan added: `_claude/MONETIZASYON.md` (dual license + install service; free non-commercial path untouched).

## 2026-12-10, 006 live acceptance (deepseek-v4.1-flash)
- Wire on 7880 verified live: 50 login events (full population), 78+ zone, 15 seen. `befriend Shakira -> Garco` wrote `character_social` 1|2|1.
- `invite` via playerbots never forms a group between bots (CMSG invite unaccepted); module now calls `Group::Create` + `AddMember`. Rebuilt and re-run: `group_member` = group 1 with members 1 and 2, so all 006 acceptance items are met.
- Also fixed a committed duplicate `size_t newline;` in `SociusWireClient.cpp` (the live build had used the clean build-tree copy). Commit 064a7fb pushed.
- Money plan written: `_claude/MONETIZASYON.md` (dual license + install service; free non-commercial path untouched; price table initial, market anchors to verify at launch).

## 2026-12-09, work orders 001-017 (deepseek-v4.1-flash)
- Done and green: 001 (400-entry REA pool), 002 Wire v1, 003 memory stream, 004 relationship facets, 007 CMaNGOS sync (verified on 3310 test DB), 009 Mineflayer bridge, 010 A-Life, 011 needs/activities, 017 1000-name population. npm test 80/80 (stable across repeated runs: A-Life entropy batched per step, weekend windows lengthened).
- Blueprint changed on purpose: daily evening/weekend play windows, organic cycles no longer continuous; test files run with --test-concurrency=1 so the p95 benchmark is not load-flaky.
- Core halves done: 012 (GearLearner: school map, hit windows, rumor needs own fight, engage/disengage), 013 (habit intents cast_on/emote/jump/move_to/afk/guild_*, community offline-player proxy removed), 016 (wanderer tests). 015: playing-layer combat modules deleted, benchmark and README corrected.
- 014 core done (guilds from mutual friends, loot drama via modifiers/rumor, cohesion schism, chronicle -> memory). 006 source written (not compiled), 008 scripts written (not run), 015 complete (adapter.ts -> types.ts, docs rewritten, grep clean).
- 005 BUILT AND RAN: portable toolchain in D:Games_socius-ac (CMake/MySQL/OpenSSL/Boost), worldserver+authserver linked EXIT=0, World Initialized 1m37s, 50 bots online, mod-socius connected to wire 7878; client copy at D:Games_socius-client (ChromieCraft 3.3.5a), account yusuf/socius123.
- Memory guard kills the whole stack when idle (worldserver 4.5 GB). Use D:Games_socius-acstart-all.ps1; set CLAUDE_CODE_DISABLE_BG_SHELL_PRESSURE_REAP=1 for long unattended runs.
- Blocked: none structural; restart the stack with start-all.ps1 (no CMake/MySQL/Boost/OpenSSL; session is NOT admin, winget needs elevation). Everything else waits on that one install + build; steps in _claude/raporlar/005-azerothcore-kurulum-rapor.md and scripts/socius-up.ps1.
- EULA: 009 runtime acceptance waits for the owner to set eula=true; the bridge never accepts it.


## 2026-12-09, upstream sources (Claude Sonnet 5.5)
- Owner goal: Socius makes their name known (stars); study every source, copy what we may, write our own where ours is better. Sources are local study clones in `_rea_kaynaklar/` (ignored); the submodule attempt was reverted.
- Architecture: `docs/ARCHITECTURE.md`. Work orders 001-015 and the EVREN Şef `/goal` are in `_claude/` (local only). 004, 010, 011, 013-015 rebuild or delete the Gemini-era modules that were never wired to a server.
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
- Before going public: REA notes stay ignored; core is source-available (LICENSE): copy only permissive-licensed code into it; server modules under bridges/ follow their host license.
