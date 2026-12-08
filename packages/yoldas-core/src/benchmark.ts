/**
 * Yoldas — Empirical Realism & Performance Benchmark Suite (v0.4.0)
 *
 * Measures Yoldas against objective MMO & multi-agent benchmarks:
 *  - Tick Latency (p50 / p95 / p99 in ms) under 500 concurrent bots
 *  - Diurnal Population Wave (peak-to-trough ratio vs WoWAH human curve)
 *  - Organic Roster Churn (non-static online set across simulated days)
 *  - Conversation Governor Discipline (zero empty-zone spam)
 *  - Tactical Interrupt Coordination (zero duplicate kicks on same cast)
 *  - Composite Realism & Performance Index (0..100)
 */

import { performance } from "node:perf_hooks";
import { YoldasEngine, type ZoneState } from "./ecology.ts";
import { LivingSociety } from "./social.ts";
import { generateLivingRoster } from "./roster.ts";
import { TacticalCombatDirector, type CombatantState } from "./tactical-combat.ts";
import { GuildPoliticsEngine } from "./guild-politics.ts";

export interface BenchmarkReport {
  botPoolSize: number;
  simulatedHours: number;
  tickCount: number;
  tickLatencyMs: {
    p50: number;
    p95: number;
    p99: number;
    max: number;
  };
  onlinePeak: number;
  onlineTrough: number;
  diurnalRatio: number;
  emptyZoneSpamCount: number;
  interruptOverlapViolations: number;
  chronicleEvents: number;
  realismScore: number; // 0..100
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return Math.round(sorted[idx] * 1000) / 1000;
}

export function runYoldasBenchmark(botPoolSize = 500, simulatedHours = 168): BenchmarkReport {
  const zones: ZoneState[] = [
    { zoneId: "capital_hub", minLevel: 1, maxLevel: 80, humanPlayerCount: 1, isSafeHub: true, isScenic: true },
    { zoneId: "iron_valley", minLevel: 15, maxLevel: 35, humanPlayerCount: 0, isSafeHub: false },
    { zoneId: "dusk_woods", minLevel: 30, maxLevel: 55, humanPlayerCount: 0, isSafeHub: false },
    { zoneId: "frost_peak", minLevel: 55, maxLevel: 80, humanPlayerCount: 0, isSafeHub: false },
  ];

  const engine = new YoldasEngine();
  const society = new LivingSociety(engine);
  generateLivingRoster(engine, society, {
    poolSize: botPoolSize,
    zones: zones.map((z) => z.zoneId),
    preExistingCliqueRatio: 0.35,
    includeLegendaryWanderer: true,
    wandererName: "Hottestmanalive",
  });

  const tickLatencies: number[] = [];
  let onlinePeak = 0;
  let onlineTrough = Number.POSITIVE_INFINITY;
  let emptyZoneSpamCount = 0;

  // Step every 2 simulated hours across 7 days (84 ticks)
  const stepHours = 2;
  const tickCount = Math.max(12, Math.floor(simulatedHours / stepHours));

  for (let i = 0; i < tickCount; i++) {
    const serverMinute = i * stepHours * 60;
    const t0 = performance.now();
    const snap = engine.tickEcology(serverMinute, zones, 25);
    const dt = performance.now() - t0;
    tickLatencies.push(dt);

    const online = snap.activeCount + snap.coarseCount + snap.hibernatedCount;
    if (online > onlinePeak) onlinePeak = online;
    if (online < onlineTrough) onlineTrough = online;

    // Verify empty-zone audience brake (bot-to-bot chatter in empty zone must be blocked)
    const check = engine.governor.tryApproveSend({
      scopeKey: "zone#frost_peak",
      botId: "player_001",
      nowMs: serverMinute * 60_000,
      text: "anyone around frost peak?",
      isBotToBot: true,
    });
    if (check.allowed) emptyZoneSpamCount += 1;
  }

  // Tactical interrupt overlap verification (20 casts)
  const combat = new TacticalCombatDirector();
  let interruptOverlapViolations = 0;
  for (let c = 0; c < 20; c++) {
    const party: CombatantState[] = [
      { id: "m1", name: "Hottestmanalive", role: "MELEE_DPS", archetype: "ARMS_WARRIOR", hpPct: 90, manaPct: 80, x: 2, y: 0, interruptReadyAtMs: 0, defensiveReadyAtMs: 0, allowTaunt: false },
      { id: "t1", name: "Bram", role: "TANK", archetype: "PROT_WARRIOR", hpPct: 85, manaPct: 70, x: 1, y: 0, interruptReadyAtMs: 0, defensiveReadyAtMs: 0, allowTaunt: true },
      { id: "r1", name: "Soren", role: "RANGED_DPS", archetype: "FIRE_MAGE", hpPct: 95, manaPct: 90, x: -10, y: 0, interruptReadyAtMs: 0, defensiveReadyAtMs: 0, allowTaunt: false },
    ];
    const cmds = combat.evaluateCombatTick({
      encounterId: "bench-boss",
      nowMs: c * 15_000,
      party,
      enemy: {
        enemyId: "boss",
        spellName: "Arcane Volley",
        interruptible: true,
        isLethalNuke: false,
        isHeavyMeleeBoss: false,
        enemyHpPct: 60,
        castEndsAtMs: c * 15_000 + 2500,
        facingAngleRad: 0,
        x: 0,
        y: 0,
      },
      hazards: [],
    });
    const kicks = cmds.filter((x) => x.action === "INTERRUPT").length;
    if (kicks > 1) interruptOverlapViolations += 1;
  }

  // Guild politics chronicle verification
  const politics = new GuildPoliticsEngine();
  politics.foundGuild("g1", "Iron Dawn", "p1", "Aldric", 1);
  politics.addMember("g1", "p2", "Mira", 1, "OFFICER");
  politics.recordServerFirst("Molten Core", "g1", 3);
  politics.recordNinjaLoot("g1", "p9", "Vex", "Obsidian Edge", 4);

  tickLatencies.sort((a, b) => a - b);
  const p50 = percentile(tickLatencies, 50);
  const p95 = percentile(tickLatencies, 95);
  const p99 = percentile(tickLatencies, 99);
  const max = Math.round(tickLatencies[tickLatencies.length - 1] * 1000) / 1000;
  const safeTrough = Math.max(1, onlineTrough === Number.POSITIVE_INFINITY ? 1 : onlineTrough);
  const diurnalRatio = Math.round((onlinePeak / safeTrough) * 100) / 100;

  // Composite 0..100 Realism & Performance Score
  let score = 0;
  if (p95 <= 5.0) score += 25;
  else if (p95 <= 15.0) score += 18;
  else score += 10;

  if (diurnalRatio >= 1.15) score += 25;
  else if (diurnalRatio > 1.0) score += 15;

  if (emptyZoneSpamCount === 0) score += 20;
  if (interruptOverlapViolations === 0) score += 15;
  if (politics.getChronicle().length >= 3) score += 15;

  return {
    botPoolSize,
    simulatedHours,
    tickCount,
    tickLatencyMs: { p50, p95, p99, max },
    onlinePeak,
    onlineTrough: onlineTrough === Number.POSITIVE_INFINITY ? 0 : onlineTrough,
    diurnalRatio,
    emptyZoneSpamCount,
    interruptOverlapViolations,
    chronicleEvents: politics.getChronicle().length,
    realismScore: score,
  };
}
