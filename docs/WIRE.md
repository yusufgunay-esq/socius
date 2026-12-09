# Socius Wire v1

One protocol for every game. The game sends **events** (what happened) and the
brain answers with **intents** (what a bot wants to do next). One JSON object per
line, UTF-8, `\n`-separated. The same lines work over a file pair or a TCP socket,
so a 30-line adapter is enough to put Socius behind any server.

Every message carries:

| field | meaning |
| --- | --- |
| `v` | protocol version, always `1` |
| `t` | `"event"` (game to brain) or `"intent"` (brain to game) |
| `kind` | the message kind below |
| `at` | unix milliseconds |
| `actor` | character name the message is about |

Unknown extra fields are ignored, so a game can add its own data without
breaking the brain. A malformed line is dropped on its own; it never kills the
stream.

## Events (game to brain)

| kind | extra fields |
| --- | --- |
| `login` | `zone?` |
| `logout` | `zone?` |
| `zone` | `zone` |
| `seen` | `target`, `zone?` |
| `grouped` | `members: string[]` |
| `ungrouped` | — |
| `killed` | `target`, `targetKind: "player" \| "creature" \| "boss"` |
| `helped` | `target` |
| `traded` | `target`, `item?`, `gold?` |
| `chat` | `channel: "say" \| "whisper" \| "party" \| "guild"`, `target?`, `text` |
| `died` | `by?` |
| `player_near` | `zone` (a real player entered; A-Life wakes the neighbourhood) |
| `hit` | `target`, `targetEntry`, `school`, `dealt`, `resisted`, `absorbed` (aggregated, max one per bot+target per 10 s) |
| `took_hit` | `from`, `fromEntry`, `school`, `amount` |
| `engage` | `targetEntry`, `zone?` (a fight with a boss or elite starts) |
| `bags` | `items: [{entry, slot, schoolResists?, armor?, ilvl?, setId?}]` |
| `looted` | `item`, `quality`, `by`, `group: string[]` (a group member took something others needed) |

What the brain does with them:

- `seen` and a boss `killed` are `LEGEND_SIGHTED` deeds: the witness remembers.
- `grouped` / `ungrouped` are `SHARED_LOOT` / `ABANDONED_GROUP` between members.
- `helped` is `RESCUED`; `traded` is `SHARED_LOOT`.
- `login` makes the companion who knows the player best whisper them (same text
  and five-minute per-player cooldown as the file bridge). `silent` turns it off.

## Intents (brain to game)

| kind | extra fields |
| --- | --- |
| `whisper` | `target`, `text` |
| `invite` | `target` |
| `leave_group` | — |
| `follow` | `target` |
| `stay` | — |
| `befriend` | `target` |
| `unfriend` | `target` |
| `offer_trade` | `target`, `item?`, `gold?` |
| `logout_after` | `seconds` |
| `login_at` | `at` (the moment to log in; it reuses the envelope field) |
| `go_online` | `zone?` (A-Life says this bot is now near a player) |
| `go_offline` | — (A-Life says the bot is far away and can cost nothing) |
| `equip` | `item` (item entry already in the bags), `slot?` |
| `cast_on` | `target`, `castKind: "buff" | "heal"` |
| `emote` | `name` (wave, clap, nod, sit, cheer...) |
| `jump` | — |
| `move_to` | `zone?`, `x?`, `y?`, `z?`, `near?: "auction" | "mailbox" | "bank" | "inn" | "fountain"` |
| `afk` | `seconds` |
| `guild_invite` | `target` |
| `guild_leave` | — |
| `guild_create` | `name` |
| `activity` | `name` is one of dungeon, raid, quest, auction, gather, city, pvp, logout; `zone?` |

## Examples

Events, game to brain:

```json
{"v":1,"t":"event","kind":"login","at":1700000000000,"actor":"Aylin","zone":"Elwynn"}
{"v":1,"t":"event","kind":"helped","at":1700000005000,"actor":"Mira","target":"Aylin"}
{"v":1,"t":"event","kind":"killed","at":1700000010000,"actor":"Aylin","target":"Onyxia","targetKind":"boss"}
```

Intents, brain to game:

```json
{"v":1,"t":"intent","kind":"whisper","at":1700000000000,"actor":"Mira","target":"Aylin","text":"hos geldin Aylin"}
{"v":1,"t":"intent","kind":"invite","at":1700000001000,"actor":"Mira","target":"Aylin"}
{"v":1,"t":"intent","kind":"follow","at":1700000002000,"actor":"Baran","target":"Aylin"}
```

## Writing an adapter in 30 lines

Read lines from the game, hand them to `SociusWireSession.handle`, write the
intents back. Nothing else is required.

```ts
import { SociusEngine, SociusWireSession, parseWireLine, encodeWire } from "@socius/core";

const engine = new SociusEngine();
const session = new SociusWireSession(engine, { companions: ["Mira", "Baran"] });

// Your game's hook: call this for every event line it produces.
function onGameLine(line: string, send: (intentLine: string) => void) {
  const parsed = parseWireLine(line);
  if (!parsed.ok || parsed.msg.t !== "event") return;
  for (const intent of session.handle(parsed.msg)) send(encodeWire(intent));
}

// File pair: WireFileTransport(inbox, outbox) does the tailing for you.
// Socket:  new WireTcpServer({ port: 7878, onEvent: (ev) => session.handle(ev) }).start();
```

CLI:

```powershell
npm run wire -- <inbox.ndjson> <outbox.ndjson> [Companion1,Companion2]
npm run wire -- tcp 7878 [Companion1,Companion2]
```
