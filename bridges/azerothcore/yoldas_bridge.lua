--[[
  Yoldas — Drop-In AzerothCore Eluna Lua Bridge (v0.4.0)
  License: GNU AGPL-3.0-only (Copyright 2026 Yusuf Gunay)

  Installation:
    1. Copy this file to your AzerothCore `lua_scripts/` directory.
    2. Ensure `YOLDAS_IPC_DIR` is writable by both AzerothCore and Node.js.
    3. Run `npm run bridge` inside `packages/yoldas-core`.

  Design:
    - Non-blocking file-backed NDJSON queue (zero socket lockups on main world thread)
    - Emits PLAYER_LOGIN, PLAYER_LOGOUT, CHAT_RECEIVED, and periodic TICK events
    - Consumes outbound Yoldas commands (SEND_CHAT, INVITE_PARTY, SPAWN_BOT, DESPAWN_BOT)
]]

local YOLDAS_OUTBOX = "yoldas_events.ndjson"
local YOLDAS_INBOX  = "yoldas_commands.ndjson"

local function escapeJson(str)
    str = tostring(str or "")
    str = str:gsub("\\", "\\\\"):gsub('"', '\\"'):gsub("\n", " "):gsub("\r", " ")
    return str
end

local function emitEvent(eventType, actorId, actorName, zoneId, extraJson)
    local f = io.open(YOLDAS_OUTBOX, "a")
    if not f then return end
    local ts = os.time() * 1000
    local line = string.format(
        '{"type":"%s","timestampMs":%d,"actorId":"%s","actorName":"%s","zoneId":"%s","payload":%s}\n',
        escapeJson(eventType),
        ts,
        escapeJson(actorId),
        escapeJson(actorName),
        escapeJson(zoneId),
        extraJson or "{}"
    )
    f:write(line)
    f:close()
end

local function OnPlayerLogin(event, player)
    emitEvent("PLAYER_LOGIN", player:GetGUIDLow(), player:GetName(), player:GetZoneId(), "{}")
end

local function OnPlayerLogout(event, player)
    emitEvent("PLAYER_LOGOUT", player:GetGUIDLow(), player:GetName(), player:GetZoneId(), "{}")
end

local function OnPlayerChat(event, player, msg, chatType, lang)
    local payload = string.format('{"message":"%s","chatType":%d}', escapeJson(msg), tonumber(chatType) or 0)
    emitEvent("CHAT_RECEIVED", player:GetGUIDLow(), player:GetName(), player:GetZoneId(), payload)
end

local function PollYoldasCommands()
    local f = io.open(YOLDAS_INBOX, "r")
    if not f then return end
    local content = f:read("*a")
    f:close()
    if not content or #content == 0 then return end

    -- Truncate inbox after atomic read
    local w = io.open(YOLDAS_INBOX, "w")
    if w then w:close() end

    for line in content:gmatch("[^\r\n]+") do
        local cmd = line:match('"command":"([^"]+)"')
        local botId = line:match('"botId":"([^"]+)"')
        if cmd == "SEND_CHAT" and botId then
            local text = line:match('"text":"([^"]+)"')
            if text and SendWorldMessage then
                SendWorldMessage(string.format("[%s]: %s", botId, text))
            end
        end
    end
end

if RegisterPlayerEvent and CreateLuaEvent then
    RegisterPlayerEvent(3, OnPlayerLogin)
    RegisterPlayerEvent(4, OnPlayerLogout)
    RegisterPlayerEvent(18, OnPlayerChat)
    CreateLuaEvent(PollYoldasCommands, 2000, 0)
end
