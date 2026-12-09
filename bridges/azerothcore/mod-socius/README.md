# mod-socius — the AzerothCore adapter

Socius Wire v1 client for AzerothCore + mod-playerbots. The brain lives in
`packages/socius-core`; this module only reports what happens and executes what
the brain decides.

## Build

Drop the folder into `azerothcore-wotlk/modules/mod-socius` and rebuild. It links
AzerothCore (GPL-2.0), so it is GPL-2.0 (see `LICENSE`). `MOD_PLAYERBOTS` enables
the follow/stay/invite/logout commands; without it those intents are logged and
skipped.

## Run

```
cd packages/socius-core && npm run wire -- tcp 7878
```

Start the world server. The module connects to `Socius.Host:Socius.Port`,
reconnects every 5 seconds, and never blocks the world thread: socket I/O runs on
its own thread with two lock-protected queues; at most 50 intents execute per
world update.

## Events sent

`login`, `logout`, `zone` (PlayerScript), `grouped` (GroupScript), `chat`
(whisper and party). `seen` needs the 30-yard scan that mod-playerbots already
does; it is the next hook to add.

## Intents executed

`whisper` (`Player::Whisper`), `follow`/`stay`/`invite` (PlayerbotAI
`HandleCommand`), `befriend`/`unfriend` (`character_social` via PlayerSocial),
`logout_after` (PlayerbotAI `logout`). Unknown intents are logged once at debug.

## Status

Written against the AzerothCore and mod-playerbots APIs in `_rea_kaynaklar/`; it
has **not been compiled** on this machine because the 005 build toolchain is not
installed. Treat the first build as the acceptance gate.
