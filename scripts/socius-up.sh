#!/usr/bin/env bash
# Socius on Linux/WSL via AzerothCore's official docker-compose.
# Usage: scripts/socius-up.sh [dir]
set -euo pipefail
DIR="${1:-$HOME/socius}"
mkdir -p "$DIR"
if [ ! -d "$DIR/azerothcore-wotlk" ]; then
  git clone --depth 1 https://github.com/azerothcore/azerothcore-wotlk.git "$DIR/azerothcore-wotlk"
fi
MODULES="$DIR/azerothcore-wotlk/modules"
mkdir -p "$MODULES"
[ -d "$MODULES/mod-playerbots" ] || git clone --depth 1 https://github.com/mod-playerbots/mod-playerbots.git "$MODULES/mod-playerbots"
[ -d "$MODULES/mod-socius" ] || cp -r "$(dirname "$0")/../bridges/azerothcore/mod-socius" "$MODULES/mod-socius"
cd "$DIR/azerothcore-wotlk"
docker compose up -d --build
echo "DONE. Realmlist: 127.0.0.1. Brain: cd packages/socius-core && npm run wire -- tcp 7878"
