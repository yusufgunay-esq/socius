/*
 * Socius (c) 2026 Yusuf Gunay. GPL-2.0 (this module links AzerothCore).
 *
 * Hooks the Lua bridge never had: login/zone/group/chat events out, and the
 * intent executor in the world thread (max 50 intents per update).
 */
#include "Chat.h"
#include "Config.h"
#include "Group.h"
#include "Log.h"
#include "ObjectAccessor.h"
#include "Player.h"
#include "ScriptMgr.h"
#include "SocialMgr.h"
#include "WorldSession.h"
#include "SociusWireClient.h"

#ifdef MOD_PLAYERBOTS
#include "PlayerbotAI.h"
#include "PlayerbotMgr.h"
#endif

#include <chrono>
#include <unordered_map>
#include <sstream>
#include <unordered_map>

namespace
{
    uint64 NowMs()
    {
        using namespace std::chrono;
        return duration_cast<milliseconds>(system_clock::now().time_since_epoch()).count();
    }

    std::string Escape(std::string text)
    {
        std::string out;
        out.reserve(text.size() + 8);
        for (char c : text)
        {
            if (c == 34 || c == 92)
                out.push_back(92);
            if (c == 10 || c == 13)
                out.push_back(32);
            else
                out.push_back(c);
        }
        return out;
    }

    void EmitEvent(std::string const& kind, Player* player, std::string const& extra = "")
    {
        if (!player)
            return;
        std::ostringstream line;
        line << "{\"v\":1,\"t\":\"event\",\"kind\":\"" << kind << "\",\"at\":" << NowMs()
             << ",\"actor\":\"" << Escape(player->GetName()) << "\"";
        line << extra << "}";
        SociusWireClient::Instance().EnqueueEvent(line.str());
    }

    std::string IntentField(std::string const& line, std::string const& key)
    {
        std::string needle = "\"" + key + "\":\"";
        size_t start = line.find(needle);
        if (start == std::string::npos)
            return "";
        start += needle.size();
        size_t end = line.find('"', start);
        return end == std::string::npos ? "" : line.substr(start, end - start);
    }

    Player* FindPlayerByName(std::string const& name)
    {
        return ObjectAccessor::FindPlayerByName(name);
    }


    // seen: nearest non-self player within 30 yards, at most once per pair per 5 minutes.
    void ScanSeen()
    {
        static std::unordered_map<uint64, uint32> lastSeen;
        uint32 now = getMSTime();
        auto const& players = ObjectAccessor::GetPlayers();
        for (auto const& pair : players)
        {
            Player* player = pair.second;
            if (!player || !player->IsInWorld())
                continue;
            Player* nearest = nullptr;
            float best = 30.0f;
            for (auto const& other : players)
            {
                Player* candidate = other.second;
                if (!candidate || candidate == player || !candidate->IsInWorld() || candidate->GetMapId() != player->GetMapId())
                    continue;
                float distance = player->GetDistance(candidate);
                if (distance < best)
                {
                    best = distance;
                    nearest = candidate;
                }
            }
            if (!nearest)
                continue;
            uint64 key = (uint64(player->GetGUID().GetCounter()) << 32) | nearest->GetGUID().GetCounter();
            auto found = lastSeen.find(key);
            if (found != lastSeen.end() && now - found->second < 300000)
                continue;
            lastSeen[key] = now;
            std::ostringstream extra;
            extra << ",\"target\":\"" << Escape(nearest->GetName()) << "\",\"zone\":\"" << player->GetZoneId() << "\"";
            EmitEvent("seen", player, extra.str());
        }
    }

    void ExecuteIntent(std::string const& line)
    {
        std::string kind = IntentField(line, "kind");
        std::string actor = IntentField(line, "actor");
        Player* bot = FindPlayerByName(actor);
        if (!bot)
        {
            LOG_DEBUG("server.loading", "[Socius] intent for offline actor {}", actor);
            return;
        }

        if (kind == "whisper")
        {
            std::string text = IntentField(line, "text");
            if (Player* receiver = FindPlayerByName(IntentField(line, "target")))
                bot->Whisper(text, LANG_UNIVERSAL, receiver);
            return;
        }
        if (kind == "follow" || kind == "stay")
        {
#ifdef MOD_PLAYERBOTS
            if (PlayerbotAI* ai = sPlayerbotsMgr.GetPlayerbotAI(bot))
                ai->HandleCommand(CHAT_MSG_WHISPER, kind, bot);
#else
            LOG_DEBUG("server.loading", "[Socius] {} needs mod-playerbots", kind);
#endif
            return;
        }
        if (kind == "invite")
        {
            // Bots cannot accept a CMSG invite from another bot, so form the group directly.
            Player* target = FindPlayerByName(IntentField(line, "target"));
            if (target && target != bot && !target->GetGroup())
            {
                Group* group = bot->GetGroup();
                if (!group)
                {
                    group = new Group();
                    if (!group->Create(bot))
                    {
                        delete group;
                        return;
                    }
                }
                group->AddMember(target);
            }
            return;
        }
        if (kind == "befriend" || kind == "unfriend")
        {
            if (Player* target = FindPlayerByName(IntentField(line, "target")))
            {
                if (kind == "befriend")
                    bot->GetSocial()->AddToSocialList(target->GetGUID(), SOCIAL_FLAG_FRIEND);
                else
                    bot->GetSocial()->RemoveFromSocialList(target->GetGUID(), SOCIAL_FLAG_FRIEND);
                bot->GetSocial()->SendSocialList(bot, SOCIAL_FLAG_FRIEND);
            }
            return;
        }
        if (kind == "logout_after")
        {
#ifdef MOD_PLAYERBOTS
            if (PlayerbotAI* ai = sPlayerbotsMgr.GetPlayerbotAI(bot))
                ai->HandleCommand(CHAT_MSG_WHISPER, "logout", bot);
#endif
            return;
        }
        LOG_DEBUG("server.loading", "[Socius] intent {} not executable here", kind);
    }
}

class SociusPlayerScript : public PlayerScript
{
public:
    SociusPlayerScript() : PlayerScript("SociusPlayerScript") { }

    void OnPlayerLogin(Player* player) override { EmitEvent("login", player); }
    void OnPlayerLogout(Player* player) override { EmitEvent("logout", player); }

    void OnPlayerUpdateZone(Player* player, uint32 newZone, uint32 /*newArea*/) override
    {
        std::ostringstream extra;
        extra << ",\"zone\":\"" << newZone << "\"";
        EmitEvent("zone", player, extra.str());
    }

    bool OnPlayerCanUseChat(Player* player, uint32 type, uint32 /*language*/, std::string& msg, Player* receiver) override
    {
        if (type == CHAT_MSG_WHISPER && receiver)
        {
            std::ostringstream extra;
            extra << ",\"channel\":\"whisper\",\"target\":\"" << Escape(receiver->GetName())
                  << "\",\"text\":\"" << Escape(msg) << "\"";
            EmitEvent("chat", player, extra.str());
        }
        return true;
    }

    bool OnPlayerCanUseChat(Player* player, uint32 type, uint32 /*language*/, std::string& msg, Group* /*group*/) override
    {
        if (type == CHAT_MSG_PARTY || type == CHAT_MSG_PARTY_LEADER)
        {
            std::ostringstream extra;
            extra << ",\"channel\":\"party\",\"text\":\"" << Escape(msg) << "\"";
            EmitEvent("chat", player, extra.str());
        }
        return true;
    }
};

class SociusGroupScript : public GroupScript
{
public:
    SociusGroupScript() : GroupScript("SociusGroupScript") { }

    void OnAddMember(Group* group, ObjectGuid guid) override
    {
        Player* player = ObjectAccessor::FindPlayer(guid);
        if (!player)
            return;
        std::ostringstream extra;
        extra << ",\"members\":[";
        bool first = true;
        for (GroupReference* ref = group->GetFirstMember(); ref; ref = ref->next())
        {
            if (Player* member = ref->GetSource())
            {
                if (!first)
                    extra << ",";
                extra << "\"" << Escape(member->GetName()) << "\"";
                first = false;
            }
        }
        extra << "]";
        EmitEvent("grouped", player, extra.str());
    }
};

class SociusWorldScript : public WorldScript
{
public:
    SociusWorldScript() : WorldScript("SociusWorldScript") { }

    void OnStartup() override
    {
        if (!sConfigMgr->GetOption<bool>("Socius.Enable", true))
            return;
        SociusWireClient::Instance().Start(
            sConfigMgr->GetOption<std::string>("Socius.Host", "127.0.0.1"),
            uint16(sConfigMgr->GetOption<int32>("Socius.Port", 7878)));
    }

    void OnShutdown() override { SociusWireClient::Instance().Stop(); }

    void OnUpdate(uint32 diff) override
    {
        static uint32 seenTimer = 0;
        seenTimer += diff;
        if (seenTimer >= 30000)
        {
            seenTimer = 0;
            ScanSeen();
        }
        std::string line;
        int executed = 0;
        while (executed < 50 && SociusWireClient::Instance().TryDequeueIntent(line))
        {
            ExecuteIntent(line);
            ++executed;
        }
    }
};

void Addmod_sociusScripts()
{
    new SociusPlayerScript();
    new SociusGroupScript();
    new SociusWorldScript();
}
