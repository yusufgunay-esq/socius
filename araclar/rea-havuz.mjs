// Build a searchable code pool from the local study clones (work order 001).
// Usage: node araclar/rea-havuz.mjs
import fs from "node:fs";
import path from "node:path";

const ROOT = "D:/Projelerim/Yoldas/_rea_kaynaklar";
const SHARED = "D:/Ortak/rea";
const OUT = path.join(ROOT, "kodlar");
const INVENTORY = path.join(ROOT, "veri", "siniflar_envanteri.json");

const SOURCES = [
  { id: "mod-playerbots", root: `${ROOT}/mod-playerbots`, license: "GPL-2.0" },
  { id: "azerothcore", root: `${ROOT}/azerothcore`, license: "GPL-2.0" },
  { id: "cmangos-playerbots", root: `${ROOT}/cmangos-playerbots`, license: "none" },
  { id: "trinity-bots", root: `${ROOT}/trinity-bots`, license: "none" },
  { id: "eqemu", root: `${ROOT}/eqemu`, license: "GPL-3.0" },
  { id: "l2jroboto", root: `${ROOT}/l2jroboto`, license: "MIT" },
  { id: "mineflayer", root: `${ROOT}/mineflayer`, license: "MIT" },
  { id: "mindcraft", root: `${ROOT}/mindcraft`, license: "MIT" },
  { id: "generative-agents", root: `${ROOT}/generative-agents`, license: "Apache-2.0" },
  { id: "bazaarbot", root: `${ROOT}/bazaarbot`, license: "MIT" },
  { id: "neighborly", root: `${ROOT}/neighborly`, license: "MIT" },
  { id: "ai-town", root: `${ROOT}/ai-town`, license: "MIT" },
  { id: "concordia", root: `${ROOT}/concordia`, license: "Apache-2.0" },
  { id: "voyager", root: `${ROOT}/voyager`, license: "MIT" },
  { id: "genagents", root: `${ROOT}/genagents`, license: "MIT" },
  { id: "mod-pbc", root: `${ROOT}/mod-pbc`, license: "Unlicense" },
  { id: "mod-ah-bot-plus", root: `${ROOT}/mod-ah-bot-plus`, license: "none" },
  { id: "mod-ollama-chat", root: `${ROOT}/mod-ollama-chat`, license: "AGPL-3.0" },
  { id: "mod-ale", root: `${ROOT}/mod-ale`, license: "GPL-3.0" },
  { id: "mod-dungeon-clear", root: `${ROOT}/mod-dungeon-clear`, license: "none" },
  { id: "mod-llm-chatter", root: `${ROOT}/mod-llm-chatter`, license: "AGPL-3.0" },
  { id: "mod-player-bot-level-brackets", root: `${ROOT}/mod-player-bot-level-brackets`, license: "none" },
  { id: "multibot", root: `${ROOT}/multibot`, license: "GPL-3.0" },
  { id: "metin2-playerbots", root: `${ROOT}/metin2-playerbots`, license: "CC-BY-NC-ND-4.0" },
  { id: "ortak/openxray-alife", root: `${SHARED}/openxray-alife`, license: "none", shared: "openxray-alife" },
  { id: "ortak/crystal-ai", root: `${SHARED}/crystal-ai`, license: "MIT", shared: "crystal-ai" },
  { id: "ortak/sims4", root: `${SHARED}/sims4`, license: "none", shared: "sims4" },
  { id: "ortak/rimworld", root: `${SHARED}/rimworld`, license: "none", shared: "rimworld" },
  { id: "ortak/stardew", root: `${SHARED}/stardew`, license: "none", shared: "stardew" },
  { id: "ortak/fluid-htn", root: `${SHARED}/fluid-htn`, license: "MIT", shared: "fluid-htn" },
  { id: "ortak/crashkonijn-goap", root: `${SHARED}/crashkonijn-goap`, license: "check-LICENSE", shared: "crashkonijn-goap" },
  { id: "ortak/talktown", root: `${SHARED}/talktown`, license: "MIT", shared: "talktown" },
];

const COPYABLE = new Set(["MIT", "BSD", "Apache-2.0", "Unlicense"]);

const CATEGORIES = {
  lifecycle: /(RandomBot(Login|Logout|Mgr)|PlayerbotLoginMgr|loginmgr|logout|sessionrotation|randomplayerbot)/i,
  "decision-engine": /(strategy|trigger|multiplier|engine|consideration|goap|planner|btnode|behavior)/i,
  "group-and-social": /(group|party|invite|follow|friend|social|guild|recruit)/i,
  chat: /(chat|whisper|say|commandhandler|handlecommand|talk)/i,
  economy: /(auction|market|price|bid|trade|economy|bazaar)/i,
  memory: /(memory|retrieve|reflect|perceive|embedding|history|reminisc)/i,
  relationships: /(relationship|trust|affinity|trait|friendliness|opinion)/i,
  "fake-player": /(fakeplayer|roboto|fakeclient|botclient)/i,
  "server-hooks": /(scriptmgr|playerscript|worldscript|groupscript|onplayerlogin|hook)/i,
  "adapter-js": /(plugin|mineflayer|agent\.|inject|bot\.on|adapter)/i,
  alife: /(alife|offline|switchmanager|simulator|simboard|motive|autonom)/i,
  autonomy: /(autonom|utility|consideration|motive|need|goal|decisionmaker)/i,
  opinion: /(opinion|thought|socialfight|social_?interaction|relationships?def|memorythought)/i,
};

const SKIP = /(node_modules|\.git|dist[\/]|build[\/]|data[\/]|\.github|vendor|third_party|Dependencies)/i;
const EXT = /\.(cpp|hpp|h|cc|c|py|js|mjs|ts|java|cs|lua|hx)$/i;

function* walk(dir, depth = 0) {
  if (depth > 12) return;
  let entries;
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (SKIP.test(full)) continue;
    if (entry.isDirectory()) yield* walk(full, depth + 1);
    else if (EXT.test(entry.name)) yield full;
  }
}

function definitions(file, lines) {
  const out = [];
  const patterns = [
    /^\s*(?:export\s+)?(?:async\s+)?function\s+([A-Za-z_]\w*)\s*\(/,
    /^\s*(?:export\s+)?(?:const|let)\s+([A-Za-z_]\w*)\s*=\s*(?:async\s*)?\(/,
    /^\s*def\s+([A-Za-z_]\w*)\s*\(/,
    /^\s*(?:public|private|protected|internal|static|final|\s)+[\w<>\[\],.? ]+\s+([A-Za-z_]\w*)\s*\([^;]*\)\s*\{?\s*$/,
    /^\s*[A-Za-z_][\w:<>,*&\s]*?\s+([A-Za-z_]\w*)::([A-Za-z_]\w*)\s*\(/,
    /^\s*function\s+([A-Za-z_]\w*)\s*\(/,
    /^\s*([A-Za-z_]\w*)\s*\([^)]*\)\s*\{\s*$/,
  ];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    for (const pattern of patterns) {
      const match = line.match(pattern);
      if (match) {
        const symbol = match[2] ?? match[1];
        if (!symbol || symbol.length < 3) continue;
        if (["if", "for", "while", "switch", "catch", "return", "constructor"].includes(symbol)) continue;
        let end = i;
        let depth = 0;
        let seen = false;
        for (let j = i; j < Math.min(lines.length, i + 160); j++) {
          for (const ch of lines[j]) {
            if (ch === "{") { depth++; seen = true; }
            else if (ch === "}") depth--;
          }
          end = j;
          if (seen && depth <= 0) break;
        }
        out.push({ symbol, start: i + 1, end: Math.min(lines.length, end + 1) });
        break;
      }
    }
    if (out.length >= 6) break;
  }
  return out;
}
const entries = [];
const usedFiles = new Set();
const categoryFiles = new Map(Object.keys(CATEGORIES).map((c) => [c, new Set()]));
let excerptCount = 0;

for (const source of SOURCES) {
  if (!fs.existsSync(source.root)) {
    console.log(`skip missing source: ${source.id}`);
    continue;
  }
  let scanned = 0;
  let sourceEntries = 0;
  for (const file of walk(source.root)) {
    if (scanned++ > 1500) break;
    if (entries.length >= 400 || sourceEntries >= 60) break;
    const rel = path.relative(source.root, file).replaceAll("\\", "/");
    let content;
    try { content = fs.readFileSync(file, "utf8"); } catch { continue; }
    if (content.length < 200) continue;
    const lines = content.split(/\r?\n/);
    const head = lines.slice(0, 400);

    let best = null;
    let bestScore = 0;
    for (const [category, pattern] of Object.entries(CATEGORIES)) {
      const hits = (rel.match(new RegExp(pattern.source, "gi")) ?? []).length * 3 + (head.join("\n").match(new RegExp(pattern.source, "gi")) ?? []).length;
      if (hits > bestScore) { bestScore = hits; best = category; }
    }
    if (!best || bestScore === 0) continue;

    const defs = definitions(file, lines).slice(0, 3);
    if (defs.length === 0) continue;

    const categoryCount = entries.filter((entry) => entry.category === best).length;
    if (categoryCount >= 30) continue;
    for (const def of defs) {
      if (entries.length >= 400) break;
      entries.push({
        category: best,
        source: source.id,
        license: source.license,
        path: rel,
        symbol: def.symbol,
        lines: [def.start, def.end],
        summary: `${def.symbol} in ${path.basename(rel)}`,
        copyable: COPYABLE.has(source.license),
      });
      sourceEntries++;
    }

    if (!usedFiles.has(file) && categoryFiles.get(best).size < 12) {
      const dir = path.join(OUT, best);
      fs.mkdirSync(dir, { recursive: true });
      const safe = `${source.id.replaceAll("/", "__")}__${path.basename(rel)}`;
      const header = [
        `// source: ${rel}`,
        `// source-id: ${source.id}`,
        `// lines: 1-${head.length}`,
        `// license: ${source.license} (copyable: ${COPYABLE.has(source.license)})`,
        "// Verbatim excerpt for REA study. Do not commit this folder.",
        "",
      ].join("\n");
      fs.writeFileSync(path.join(dir, safe), header + head.join("\n") + "\n", "utf8");
      usedFiles.add(file);
      categoryFiles.get(best).add(safe);
      excerptCount++;
    }
  }
}

fs.mkdirSync(path.dirname(INVENTORY), { recursive: true });
fs.writeFileSync(INVENTORY, JSON.stringify(entries, null, 2) + "\n", "utf8");

const byCategory = {};
for (const entry of entries) byCategory[entry.category] = (byCategory[entry.category] ?? 0) + 1;
console.log(JSON.stringify({ entries: entries.length, excerpts: excerptCount, byCategory }, null, 2));
for (const [category, files] of categoryFiles) {
  if (files.size < 2) console.log(`WARN category under 2 excerpts: ${category} (${files.size})`);
}
