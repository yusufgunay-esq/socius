# Socius on Minecraft (Mineflayer)

The same Socius brain that drives WoW bots plays Minecraft as an MMO. This
package is only an adapter: it turns game events into Socius Wire lines and
Wire intents into Mineflayer calls.

## Run

1. Start a local Java server with `online-mode=false`.
2. Start the brain: `cd packages/socius-core && npm run wire -- tcp 7878`
3. Start the bots: `node bridges/mineflayer/index.js --server 127.0.0.1:25565 --bots 5 --wire 127.0.0.1:7878`

Dependencies are `mineflayer` (MIT) and `mineflayer-pathfinder` (MIT) only.

## EULA

A Minecraft Java server refuses to start until its owner accepts Mojang's EULA.
**This adapter never accepts it for you.** If `eula.txt` says `eula=false`, the
server will not start and you must accept it yourself in that file.

## What maps to what

| Socius activity | Minecraft |
| --- | --- |
| `dungeon`, `raid`, `pvp` | walk to the nearest hostile and fight it; explore outward if none |
| `city` | go to spawn and stay around it |
| `gather` | walk to the nearest log/ore and mine |
| `auction` | walk to the nearest villager |
| `logout` | leave the game |

There is no "stay safe" mode. Night is not a reason to dig in: bots keep doing
their activity, exactly like players.

## Wire behaviour

Sent: `login`, `logout`, `chat` (say), `seen` (a player within 16 blocks, at most
once per pair per 5 minutes), `helped` (a mob killed next to a player), `died`.

Executed: `whisper` (`/msg`), `follow` (pathfinder), `stay`, `activity`,
`go_online`, `go_offline`. `invite`, `befriend`, `unfriend`, `leave_group` are
stored by the brain only and logged once, because Minecraft has no parties or
friend list.
