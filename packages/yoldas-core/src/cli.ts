/**
 * Yoldas CLI — Zero-Dependency Live Simulation Demo, Benchmark, Bridge & AzerothCore Config Generator
 *
 * Usage:
 *   node --experimental-strip-types src/cli.ts demo
 *   node --experimental-strip-types src/cli.ts benchmark [poolSize] [hours]
 *   node --experimental-strip-types src/cli.ts bridge
 *   node --experimental-strip-types src/cli.ts init:azerothcore [outDir]
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  YoldasEngine,
  LivingSociety,
  generateLivingRoster,
  generateAzerothCoreConfigs,
  runYoldasBenchmark,
  YoldasBridgeProtocol,
  type ZoneState,
} from "./index.ts";

function runDemo(): void {
  const zones: ZoneState[] = [
    { zoneId: "capital_hub", minLevel: 1, maxLevel: 80, humanPlayerCount: 1, isSafeHub: true, isScenic: true },
    { zoneId: "iron_valley", minLevel: 15, maxLevel: 35, humanPlayerCount: 0, isSafeHub: false },
    { zoneId: "dusk_woods", minLevel: 30, maxLevel: 55, humanPlayerCount: 0, isSafeHub: false },
    { zoneId: "frost_peak", minLevel: 55, maxLevel: 80, humanPlayerCount: 0, isSafeHub: false },
  ];

  const engine = new YoldasEngine({ governor: { scopeCooldownMs: 2_000, botCooldownMs: 5_000 } });
  const society = new LivingSociety(engine);
  const roster = generateLivingRoster(engine, society, {
    poolSize: 300,
    zones: zones.map((z) => z.zoneId),
    preExistingCliqueRatio: 0.35,
    includeLegendaryWanderer: true,
    wandererName: "Hottestmanalive",
  });

  for (let i = 1; i <= 20; i++) {
    const id = `player_${String(i).padStart(3, "0")}`;
    society.addNeed(id, {
      itemId: "iron_ore",
      itemName: "Demir Cevheri",
      quantity: 10,
      source: "TRADE_OR_CRAFT",
      maxUnitPrice: 15,
    });
  }
  for (let i = 21; i <= 40; i++) {
    const id = `player_${String(i).padStart(3, "0")}`;
    society.addSurplus(id, "iron_ore", "Demir Cevheri", 25, 11 + (i % 4));
  }

  let totalParties = 0;
  let totalTrades = 0;
  const sampleChats: string[] = [];

  for (let step = 0; step < 12; step++) {
    const serverMinute = step * 120 + 900;
    const nowMs = serverMinute * 60_000;
    const snap = engine.tickEcology(serverMinute, zones, 25);
    engine.governor.noteHumanMessage("zone#capital_hub", nowMs);

    const hubBots = [];
    for (let i = 1; i <= 299; i++) {
      const b = engine.getBot(`player_${String(i).padStart(3, "0")}`);
      if (b && b.tier !== "OFFLINE" && b.currentZoneId === "capital_hub") hubBots.push(b);
    }

    if (hubBots.length >= 3) {
      const { party, chatLog } = society.formFriendFirstParty({
        leaderId: hubBots[0].botId,
        onlineBotsInZone: hubBots,
        goalType: "ITEM_FARM",
        goalLabel: ["Kizil Manastir", "Golge Kalesi", "Buzul Magara", "Demir Madeni"][step % 4],
        targetItemId: "sun_blade",
        desiredRoles: ["TANK", "DPS", "HEALER"],
        nowMs,
      });
      if (party) {
        totalParties++;
        for (const c of chatLog) {
          const botName = engine.getBot(c.botId)?.name ?? c.botId;
          if (sampleChats.length < 8) sampleChats.push(`[${c.channel}] ${botName}: ${c.text}`);
        }
        society.completePartyRun(party.partyId, nowMs + 600_000, 10);
      }

      for (const b of hubBots.slice(0, 6)) {
        const trade = society.attemptDirectNeedTrade({
          buyerId: b.botId,
          onlineBotsInZone: hubBots,
          nowMs: nowMs + 15_000,
        });
        if (trade) {
          totalTrades++;
          for (const c of trade.chatLog) {
            const botName = engine.getBot(c.botId)?.name ?? c.botId;
            if (sampleChats.length < 8) sampleChats.push(`[${c.channel}] ${botName}: ${c.text}`);
          }
        }
      }
    }

    if (step === 0) {
      console.log(
        `[Yoldas Demo] Pool=${roster.totalRegistered} (cliques=${roster.preSeededCliqueCount}, friendsAtStart=${roster.botsStartingWithFriends}, soloAtStart=${roster.botsStartingSolo})`
      );
      console.log(
        `[Yoldas Demo] Tick0 -> ACTIVE=${snap.activeCount}, COARSE=${snap.coarseCount}, HIBERNATED=${snap.hibernatedCount}, OFFLINE=${snap.offlineCount}`
      );
    }
  }

  console.log(`[Yoldas Demo] 24h Summary -> PartiesFormed=${totalParties}, DirectTrades=${totalTrades}`);
  console.log(`[Yoldas Demo] Governor Blocks -> ${JSON.stringify(engine.governor.stats)}`);
  if (sampleChats.length > 0) {
    console.log("[Yoldas Demo] Sample Zero-API Social Chatter:");
    for (const line of sampleChats) console.log(`  ${line}`);
  }
}

function runBenchmark(poolArg?: string, hoursArg?: string): void {
  const poolSize = poolArg ? Number(poolArg) : 500;
  const hours = hoursArg ? Number(hoursArg) : 168;
  const report = runYoldasBenchmark(poolSize, hours);
  console.log(JSON.stringify(report, null, 2));
}

function runBridgeDryRun(): void {
  const bridge = new YoldasBridgeProtocol();
  bridge.on("PLAYER_LOGIN", (ev) => [
    {
      command: "SEND_CHAT",
      botId: "friend_001",
      params: { text: `wb ${ev.actorName ?? "friend"}!` },
    },
  ]);
  const sample = JSON.stringify({
    type: "PLAYER_LOGIN",
    timestampMs: Date.now(),
    actorId: "1",
    actorName: "Hottestmanalive",
    zoneId: "Stormwind",
  });
  const res = bridge.processNdjsonBatch(sample);
  console.log(`[Yoldas Bridge] Ready (NDJSON IPC). Dry-run output:\n${bridge.serializeCommands(res.commands)}`);
}

function runInitAzerothCore(outDir: string): void {
  mkdirSync(outDir, { recursive: true });
  const files = generateAzerothCoreConfigs({
    minRandomBots: 120,
    maxRandomBots: 200,
    enablePbcPartyRp: true,
    enableOllamaWorldChat: true,
    enableAhBot: true,
  });
  for (const [name, content] of Object.entries(files)) {
    writeFileSync(join(outDir, name), content + "\n", "utf8");
  }
  console.log(`[Yoldas] Wrote ${Object.keys(files).length} conflict-free AzerothCore configs to ${outDir}`);
}

const cmd = process.argv[2] ?? "demo";
if (cmd === "demo") {
  runDemo();
} else if (cmd === "benchmark") {
  runBenchmark(process.argv[3], process.argv[4]);
} else if (cmd === "bridge") {
  runBridgeDryRun();
} else if (cmd === "init:azerothcore") {
  runInitAzerothCore(process.argv[3] ?? "./out/azerothcore-conf");
} else {
  console.error(`Unknown command: ${cmd}. Use "demo", "benchmark", "bridge", or "init:azerothcore [outDir]".`);
  process.exit(1);
}
