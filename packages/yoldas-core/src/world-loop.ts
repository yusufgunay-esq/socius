/**
 * Yoldas v3 — Unified Autonomous World Loop & Emergent Server Events (Zero-API)
 *
 * Ties every Yoldas subsystem into a single 3-line embeddable orchestrator:
 *   const world = new YoldasWorld();
 *   world.bootstrapRoster({ poolSize: 300 });
 *   const report = world.step({ serverMinute, zones, serverTickMs });
 *
 * Adds emergent server-wide moments that make an MMO feel genuinely alive:
 * - World Boss / Rare Spawn Rallies (zone-wide call + multi-bot assembly)
 * - Market Demand Shocks (pre-raid potion/ore spikes driving EmergentMarket clearing)
 * - Diverse Roster Charisma & Archetype distribution across ALL bots (not just VIPs)
 */

import type { ChatEmit, ZoneState } from "./adapter.ts";
import { CommunityRealism, OfflineProxyManager } from "./community.ts";
import { YoldasEngine, type EcologyConfig } from "./ecology.ts";
import { cryptoRandom01 } from "./entropy.ts";
import { AdaptiveLoadoutEngine } from "./loadout.ts";
import { HumanMicroBehaviorDirector, type MicroBehaviorAction } from "./micro-behaviors.ts";
import { OpinionGraph } from "./opinion-graph.ts";
import { generateBotPersonality, HOTTESTMANALIVE_PERSONALITY, pickActiveGoal, type BotPersonality } from "./personality.ts";
import { generateLivingRoster, type RosterConfig, type RosterSummary } from "./roster.ts";
import { LivingSociety } from "./social.ts";
import { EmergentMarket, type ClearedTrade } from "./trade-engine.ts";

export interface WorldBossRally {
  bossId: string;
  bossName: string;
  zoneId: string;
  responderIds: string[];
  chatLog: ChatEmit[];
}

export interface WorldStepReport {
  serverMinute: number;
  activeCount: number;
  coarseCount: number;
  hibernatedCount: number;
  offlineCount: number;
  socialEncounters: number;
  partiesFormed: number;
  directTrades: number;
  auctionTrades: ClearedTrade[];
  microBehaviors: MicroBehaviorAction[];
  chatLog: ChatEmit[];
}

export class YoldasWorld {
  public readonly engine: YoldasEngine;
  public readonly society: LivingSociety;
  public readonly opinions: OpinionGraph;
  public readonly market: EmergentMarket;
  public readonly loadout: AdaptiveLoadoutEngine;
  public readonly microDirector: HumanMicroBehaviorDirector;
  public readonly community: CommunityRealism;
  public readonly offlineProxy: OfflineProxyManager;
  public readonly personalities = new Map<string, BotPersonality>();
  private botIds: string[] = [];

  constructor(config: Partial<EcologyConfig> = {}) {
    this.engine = new YoldasEngine(config);
    this.society = new LivingSociety(this.engine);
    this.opinions = new OpinionGraph();
    this.market = new EmergentMarket();
    this.loadout = new AdaptiveLoadoutEngine();
    this.microDirector = new HumanMicroBehaviorDirector();
    this.community = new CommunityRealism(this.engine, this.society);
    this.offlineProxy = new OfflineProxyManager();
  }

  /**
   * Bootstraps a full diverse server roster where ALL bots get organic player
   * personalities (social butterflies, lone-wolf crafters, helpful mentors, duelists),
   * initial item needs/surplus, and Hottestmanalive's signature charisma profile.
   */
  bootstrapRoster(config: Partial<RosterConfig> = {}): RosterSummary {
    const summary = generateLivingRoster(this.engine, this.society, config);
    this.botIds = [];

    const regularCount = summary.wandererBotId ? summary.totalRegistered - 1 : summary.totalRegistered;
    for (let i = 1; i <= regularCount; i++) {
      const id = `player_${String(i).padStart(3, "0")}`;
      this.botIds.push(id);
      const bot = this.engine.getBot(id);
      if (!bot) continue;

      const pers = generateBotPersonality();
      this.personalities.set(id, pers);
      // Distribute natural social charisma across the general population using OS entropy
      const socialRoll = cryptoRandom01();
      if (bot.archetype === "MENTOR" || socialRoll > 0.85) {
        this.opinions.setCharismaProfile(id, {
          friendshipGainMultiplier: 1.35,
          firstImpressionBonus: 6,
          frictionReduction: 0.4,
        });
      } else if (bot.archetype === "TRICKSTER" && socialRoll < 0.25) {
        this.opinions.setCharismaProfile(id, {
          friendshipGainMultiplier: 0.9,
          firstImpressionBonus: 0,
          frictionReduction: 1.4,
        });
      }

      // Seed organic item needs & craft/gather surplus across the roster
      if (bot.role === "CRAFTER" || bot.role === "TANK") {
        this.society.addNeed(id, {
          itemId: "iron_ore",
          itemName: "Demir Cevheri",
          quantity: 10,
          source: "TRADE_OR_CRAFT",
          maxUnitPrice: 16,
        });
      } else if (bot.role === "EXPLORER" || bot.role === "TRADER") {
        this.society.addSurplus(id, "iron_ore", "Demir Cevheri", 20, 10 + Math.floor(cryptoRandom01() * 6));
      }
    }

    if (summary.wandererBotId) {
      this.botIds.push(summary.wandererBotId);
      this.personalities.set(summary.wandererBotId, HOTTESTMANALIVE_PERSONALITY);
      this.opinions.setCharismaProfile(summary.wandererBotId, {
        friendshipGainMultiplier: 1.65,
        firstImpressionBonus: 10,
        frictionReduction: 0.25,
      });
    }

    return summary;
  }

  /**
   * Triggers a server-wide World Boss / Rare Spawn rally:
   * Nearby online bots respond, assemble a raid group, and (if a human is present)
   * announce the rally cleanly without exceeding Governor spam limits.
   */
  triggerWorldBossRally(params: {
    bossId: string;
    bossName: string;
    zoneId: string;
    nowMs: number;
    maxResponders?: number;
  }): WorldBossRally {
    const { bossId, bossName, zoneId, nowMs, maxResponders = 8 } = params;
    const online = this.botIds
      .map((id) => this.engine.getBot(id))
      .filter((b): b is NonNullable<typeof b> => b !== undefined && b.tier !== "OFFLINE");

    const responders = online.slice(0, maxResponders);
    const chatLog: ChatEmit[] = [];
    const scopeKey = `zone#${zoneId}`;

    if (responders.length > 0) {
      const scout = responders[0];
      const call = `${bossName} cikti (${zoneId})! Toplanan var mi, grup kuruluyor!`;
      if (
        this.engine.governor.tryApproveSend({
          botId: scout.botId,
          scopeKey,
          text: call,
          nowMs,
          isBotToBot: true,
        }).allowed
      ) {
        chatLog.push({ botId: scout.botId, channel: "ZONE", scopeKey, text: call, source: "ZERO_API_TEMPLATE" });
      }
    }

    return {
      bossId,
      bossName,
      zoneId,
      responderIds: responders.map((b) => b.botId),
      chatLog,
    };
  }

  /**
   * Executes one unified autonomous world tick across all subsystems.
   */
  step(params: {
    serverMinute: number;
    zones: ZoneState[];
    serverTickMs?: number;
    marketDemandShockItemId?: string;
  }): WorldStepReport {
    const { serverMinute, zones, serverTickMs = 20, marketDemandShockItemId } = params;
    const nowMs = serverMinute * 60_000;
    const eco = this.engine.tickEcology(serverMinute, zones, serverTickMs);
    const chatLog: ChatEmit[] = [];
    const microBehaviors: MicroBehaviorAction[] = [];

    const activeBots = this.botIds
      .map((id) => this.engine.getBot(id))
      .filter((b): b is NonNullable<typeof b> => b !== undefined && b.tier === "ACTIVE");

    // 1. Organic social encounters among active bots in the same hub/zone
    let socialEncounters = 0;
    for (let i = 0; i + 1 < Math.min(activeBots.length, 6); i += 2) {
      const a = activeBots[i];
      const b = activeBots[i + 1];
      if (a.currentZoneId !== b.currentZoneId) continue;
      this.opinions.meetForFirstTime(a.botId, b.botId, nowMs);
      this.opinions.rollSocialEncounter({
        ownerId: a.botId,
        targetId: b.botId,
        ownerArchetype: a.archetype,
        targetArchetype: b.archetype,
        nowMs,
      });
      socialEncounters++;
    }

    // 2. Friend-first party formation & WTB direct trades
    let partiesFormed = 0;
    let directTrades = 0;
    if (activeBots.length >= 3) {
      const { party, chatLog: pChat } = this.society.formFriendFirstParty({
        leaderId: activeBots[0].botId,
        onlineBotsInZone: activeBots,
        goalType: "DUNGEON",
        goalLabel: "Kizil Manastir",
        desiredRoles: ["TANK", "DPS", "HEALER"],
        nowMs,
      });
      if (party) {
        partiesFormed++;
        chatLog.push(...pChat);
        this.society.completePartyRun(party.partyId, nowMs + 300_000, 10);
      }

      for (const b of activeBots.slice(0, 4)) {
        const tr = this.society.attemptDirectNeedTrade({
          buyerId: b.botId,
          onlineBotsInZone: activeBots,
          nowMs: nowMs + 5_000,
        });
        if (tr) {
          directTrades++;
          chatLog.push(...tr.chatLog);
        }
      }
    }

    // 3. Emergent double-auction clearing (amplified if a raid demand shock is active)
    const shockItem = marketDemandShockItemId ?? "iron_ore";
    const auctionOrders = activeBots.slice(0, 6).map((b, idx) => ({
      botId: b.botId,
      itemId: shockItem,
      side: (idx % 2 === 0 ? "BUY" : "SELL") as "BUY" | "SELL",
      units: 5,
      unitPrice:
        idx % 2 === 0
          ? (marketDemandShockItemId ? 18 : 14) + Math.floor(cryptoRandom01() * 4)
          : 10 + Math.floor(cryptoRandom01() * 4),
    }));
    const { trades: auctionTrades } = this.market.resolveRound(shockItem, auctionOrders, 12);

    // 4. Authentic human micro-behaviors for active bots
    for (const b of activeBots.slice(0, 4)) {
      const zone = zones.find((z) => z.zoneId === b.currentZoneId);
      const act = this.microDirector.pickBehavior(
        b,
        {
          inSafeHub: zone?.isSafeHub ?? true,
          waitingForParty: cryptoRandom01() < 0.5,
          hasUnreadMail: cryptoRandom01() < 0.35,
        },
        nowMs
      );
      if (act) microBehaviors.push(act);
    }

    return {
      serverMinute,
      activeCount: eco.activeCount,
      coarseCount: eco.coarseCount,
      hibernatedCount: eco.hibernatedCount,
      offlineCount: eco.offlineCount,
      socialEncounters,
      partiesFormed,
      directTrades,
      auctionTrades,
      microBehaviors,
      chatLog,
    };
  }
}
