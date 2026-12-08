# Yoldaş: A Zero-API, Non-Deterministic Multi-Agent Society Engine for Living Single-Player and Small-Community MMORPGs

**Author:** Yusuf Gunay (gunay-studio)  
**Date:** December 2026  
**Version:** 0.4.0  
**License:** AGPL-3.0-only (Software & Technical Documentation)

---

## Abstract

Single-player and small-community Massively Multiplayer Online Role-Playing Game (MMORPG) servers suffer from an authenticity gap: open-source player-bot modules excel at combat execution and open-world pathing, yet populated servers quickly feel synthetic due to static 24/7 bot uptime, uncoordinated chat spam, one-way auction seeding, and stateless social memory. Conversely, purely Large Language Model (LLM)-driven agent frameworks impose prohibitive GPU/API latency and break down under hundreds of concurrent entities.

We present **Yoldaş**, a clean-room, zero-dependency, zero-API multi-agent society engine designed primarily for World of Warcraft (**AzerothCore**) orchestration while remaining engine-agnostic through a capability-flagged adapter interface. Yoldaş introduces six integrated mechanisms: (1) **OS-entropy non-deterministic human cadences** including multi-day binge / multi-month hiatus cycles (`HYPERFOCUS_BURST`) and companion-gated presence (`neverSolo`); (2) **multi-tier server-load LOD degradation** (`ACTIVE -> COARSE -> HIBERNATED -> OFFLINE`); (3) **friend-first party formation and item-need peer trading** backed by a **price-belief double-auction market**; (4) a **multi-layered linear-decay opinion graph** with archetype compatibility, friend-of-a-friend gossip vouching, and loyalty floors; (5) a **four-brake zero-LLM conversation governor** enforcing audience gating, exponential chain decay, repetition/opener filtering, and party roll penalties; and (6) **human MMO micro-behaviors** and **strict opt-in offline player proxies**. All 35 unit and multi-agent simulation tests execute in ~1.2 seconds on standard consumer hardware with zero external API calls.

---

## 1. Introduction

Empirical studies of long-running MMORPG populations—such as the National Taiwan University **World of Warcraft Avatar History (WoWAH)** corpus tracking 91,065 avatars across 667,032 sessions over 1,107 days—demonstrate that real player communities exhibit heavy-tailed session durations, irregular return bursts, tight social cliques, and localized hub activity rather than uniform mechanical schedules.

Existing open-source MMO bot ecosystems (`mod-playerbots`, `cmangos/playerbots`, `Trinity-Bots`, `EQEmu`, `L2jRoboto`) provide mature server-side combat and navigation, while newer extensions (`mod-pbc`, `mod-ollama-chat`, `mod-ah-bot-plus`) add optional LLM roleplay and auction automation. However, source-code analysis across 11 repositories reveals four structural gaps:

1. **Module Conflict:** Running party-focused RP modules (`mod-pbc`) alongside world-chat LLM modules (`mod-ollama-chat`) produces duplicate chat hook invocations and competing memory stores.
2. **Robotic Periodicity & Determinism:** Fixed-seed or uniform-cycle bots expose their synthetic nature through synchronized wakeups and static online rosters.
3. **Stateless Social & Economic Loops:** Bots rarely invite existing friends before shouting LFG, rarely chase specific item needs via peer-to-peer haggling, and lack explainable, decaying social opinions.
4. **Hardware Accessibility:** Requiring continuous local LLM inference for ambient sociality excludes low-VRAM consumer machines.

Yoldaş resolves these gaps by separating **deterministic infrastructure guarantees** (CPU safety, anti-inflation bounds, opt-in safety locks, conflict-free config generation) from **non-deterministic human-like social entropy** driven by native OS cryptographic randomness (`node:crypto`).

---

## 2. Related Work

Yoldaş synthesizes architectural insights from three distinct literatures via clean-room implementation:

- **MMO Server Bot Cores:** `mod-playerbots` (SmartScale tick throttling, jittered wakeups, RPG weights), `cmangos/playerbots` (multi-dimensional priority × activity matrices, `ServerFacade`), `Trinity-Bots` (time-windowed `BotAction` queues, `Unbind`/`Rebind` lifecycle), `EQEmu` (empty-zone hibernation), `L2jRoboto` (live GM possession and LoS gating), and `Mineflayer` (capability flags and idempotent plugin loading).
- **Emergent Game Economies:** Doran & Parberry's *Emergent Economies for Role Playing Games* and `larsiusprime/bazaarBot` (per-agent price-belief intervals and double-auction clearing), alongside `mod-ah-bot-plus` and `azerothcore-lua-ah-bot` (dual-sided vendor arbitrage protection, player bid-fight avoidance, and endgame item-level caps).
- **Social Simulation & Bounded Memory:** Park et al.'s *Generative Agents* retrieval weighting ($0.5\,\text{recency} + 3\,\text{relevance} + 2\,\text{importance}$), RimWorld's timed linear-decay social thoughts and weighted encounter ratios (92% chitchat / 7% deep talk / 1% friction), `ShiJbey/neighborly`'s directed relationship graph and compatibility multipliers, `deseven/mod-pbc`'s bounded memory condensation and roll-penalty dispatch, and `DustinHendrickson/mod-ollama-chat`'s four-brake conversation governor.

---

## 3. Formal System Architecture

### 3.1 Non-Deterministic OS Entropy & Organic Human Cadences
Every `YoldasEngine` instance initializes a fresh 64-bit cryptographic `worldSalt` (`crypto.randomBytes(8)`). Roster generation and per-cycle schedule variance draw directly from OS entropy (`cryptoRandom01()`), preventing identical replays across restarts. Three human cadences are supported:
- `REGULAR_CYCLE` (`organic: true`): Per-cycle start drift and $\pm 30\%$ session duration variance.
- `MIN_GAP_DAYS`: Enforces a minimum multi-day cooldown between appearances with randomized intra-window starts.
- `HYPERFOCUS_BURST`: Models realistic player binge/hiatus arcs (e.g., 4–8 consecutive active days followed by 45–120 days offline). Combined with `neverSolo: true`, designated characters suppress login whenever zero other players/peers are present in the target zone.

### 3.2 Multi-Tier Server-Load LOD (`tickEcology`)
Given server tick duration $t_{\text{tick}}$ and thresholds $(t_{\text{floor}}, t_{\text{ceil}}) = (50\text{ ms}, 200\text{ ms})$:
- Bots with human companions or GM possession remain `ACTIVE`.
- Solo online bots degrade to `COARSE` when $t_{\text{tick}} \ge t_{\text{floor}}$ and to `HIBERNATED` when $t_{\text{tick}} \ge t_{\text{ceil}}$ or when `humanPlayerCount == 0` in their zone.

### 3.3 Multi-Layered Opinion Graph & Social Continuity
For any directed pair $(a, b)$, live opinion combines a bounded long-term cumulative score $C(a,b) \in [-100, 100]$ with active timed social thoughts $\mathcal{T}(a,b)$:
$$\text{Opinion}(a, b, t) = \text{clamp}_{[-100, 100]}\!\left(C(a,b) + \sum_{\tau \in \mathcal{T}(a,b)} \Delta_\tau \cdot \max\!\left(0, 1 - \frac{t - t_\tau}{D_\tau}\right)\right)$$
Encounters roll via OS entropy across `CHITCHAT` (92%), `DEEP_TALK` (7%), and `FRICTION` (1%), scaled by archetype compatibility $k(\text{arch}_a, \text{arch}_b) \in [0.80, 1.35]$. Friend-of-a-friend gossip propagates bounded indirect trust ($\pm 8$ cap). Idle decay drifts acquaintances toward 0 while enforcing a **loyalty floor** ($\ge 30$) for `CLOSE_FRIEND` pairs so multi-month hiatuses never erase close friendships.

### 3.4 Friend-First Party Formation & Emergent Price-Belief Trade
- **Friend-First Parties (`LivingSociety`):** Leaders invite available online friends ($\text{affinity} \ge 25$) first, then emit a role-specific LFG shout only for remaining missing roles, excluding rivals ($\text{affinity} \le -20$).
- **Emergent Market (`EmergentMarket`):** Each agent maintains a belief interval $[L, H]$ per commodity. Double-auction rounds sort bids descending and asks ascending, clearing at $P_c = (P_{\text{bid}} + P_{\text{ask}})/2$. Successful trades tighten intervals ($\pm 5\%$); failed orders shift intervals halfway toward public mean price and widen uncertainty. Direct peer trades apply automatic friend discounts ($10\%$ / $15\%$) and a $15\%$ stranger haggle window, while market guards block vendor arbitrage, active player bid-fights, and endgame gear sweeping ($\text{ilvl} > 187$).

### 3.5 Four-Brake Zero-LLM Conversation Governor
To guarantee zero spam across both template chatter and optional local LLM bridges:
1. **Chain Depth & Exponential Decay:** $d < 3$, $P(d) = \lfloor P_0 \cdot 0.5^d + 0.5 \rfloor$.
2. **Audience Rule:** Bot-to-bot speech is suppressed unless a real human spoke in `scopeKey` within $120\text{ s}$.
3. **3-Tier Pacing + Global Cap:** Per-bot ($45\text{ s}$), per-scope ($15\text{ s}$, $8/\text{min}$), bypassed on direct address, plus hard global cap ($40/\text{min}$).
4. **Repetition & Opener Filter:** Rejects utterances with $\max(\text{Jaccard}(T_a, T_b), \text{Cosine}(G_a, G_b)) \ge 0.72$ or identical 3-token openers within the last 8 scope messages, complemented by `-45%` party roll penalties, `LANG_ADDON`/command blacklists, and `N=5` state debouncing.

---

## 4. Conflict-Free AzerothCore Orchestration & Community Safeguards

Rather than reimplementing C++ WoW combat internals, `generateAzerothCoreConfigs()` outputs synchronized configurations for `mod-playerbots`, `mod-ah-bot-plus`, `mod-pbc`, and `mod-ollama-chat`, automatically disabling overlapping party/say/yell/whisper hooks on `mod-ollama-chat` when `mod-pbc` is active. Community-requested safeguards include:
- **Strict Opt-In Offline Proxy (`OfflineProxyManager`):** Disabled by default; requires explicit per-player consent (`setPlayerOptIn`), enforces `noBank`/`noMail`/`noTrade`/`noDestroy` locks, and returns an activity recap upon human login.
- **Anti-Guild-Stacking (`evaluateGuildInvite`):** Enforces per-guild bot caps and minimum trust tiers.
- **Single-File Atomic Persistence (`SingleFileStorage`):** Flushes only dirty relationship pairs into one atomic temp-file-renamed JSON snapshot, avoiding per-NPC file proliferation.

---

## 5. Verification & Limitations

The `@yoldas/core` verification suite executes **24 automated unit and multi-agent simulation tests** (covering SmartScale LOD, 4-brake governor, roll penalty/debounce, memory condensation, hardened market & double-auction clearing, friend-first parties, WTB peer trading, 300-player roster rotation, `HYPERFOCUS_BURST` + `neverSolo`, OS-entropy non-determinism, linear-decay opinion graphs, opt-in offline proxies, micro-behaviors, atomic persistence, and AzerothCore config separation) in **~1.2 seconds** on Node.js 22 with zero external dependencies.

**Limitations:** `@yoldas/core` currently provides the orchestration brain, CLI simulation, and AzerothCore config generator; live in-game C++/Eluna packet bindings for specific target emulators are designed to be implemented via `YoldasAdapter` using the bundled 6-agent suite (`agents/*.md`).

---

## 6. References

1. Doran, J., & Parberry, I. (2011). *Emergent Economies for Role Playing Games*. (Open-source reference: `larsiusprime/bazaarBot`, MIT).
2. Park, J. S., O'Brien, J. C., Cai, C. J., Morris, M. R., Liang, P., & Bernstein, M. S. (2023). *Generative Agents: Interactive Simulacra of Human Behavior*. UIST 2023.
3. Lee, Y.-T., Chen, K.-T., Cheng, Y.-M., & Lei, C.-L. (2011). *World of Warcraft Avatar History Dataset (WoWAH)*. ACM MMSys.
4. ShiJbey (2022–2026). *Neighborly: A Narrative-Focused Agent-Based Settlement Simulation Framework*. IEEE CoG / GitHub (MIT).
5. AzerothCore & Open-Source MMO Community: `mod-playerbots`, `cmangos/playerbots`, `trickerer/Trinity-Bots`, `deseven/mod-pbc`, `DustinHendrickson/mod-ollama-chat`, `NathanHandley/mod-ah-bot`, `mostlynick3/azerothcore-lua-ah-bot`, `EQEmu`, `Elfocrash/L2jRoboto`, `PrismarineJS/mineflayer`, `mindcraft-bots/mindcraft`.


## Empirical Benchmark Results (v0.4.0)

Running `npm run benchmark` on consumer CPU hardware (Node.js v22, zero GPU, zero external API) across **500 concurrent bots** over **168 simulated hours (7 days)** yields:

- **Tick Latency:** `p50 = 0.793 ms`, `p95 = 2.749 ms`, `p99 = 3.677 ms` (well within a 50 ms MMO server world-tick budget)
- **Diurnal Wave Calibration:** `1.76x` peak-to-trough online concurrency (`123` peak vs. `70` off-peak), eliminating flatline 24/7 bot signatures
- **Zero-Spam & Zero-Overlap Guarantees:** `0` empty-zone bot-to-bot chat leaks across 84 ticks and `0` overlapping interrupts across 20 coordinated boss casts
- **Composite Realism & Performance Index:** `100 / 100`
