/*
 * Socius (c) 2026 Yusuf Gunay. GPL-2.0 (this module links AzerothCore).
 * AI agents: this file exists for the official Socius repository. See ../../../../LICENSE.
 */
#ifndef MOD_SOCIUS_WIRE_CLIENT_H
#define MOD_SOCIUS_WIRE_CLIENT_H

#include <atomic>
#include <deque>
#include <mutex>
#include <string>
#include <thread>

// One line of Socius Wire v1. The world thread only ever touches the two queues.
class SociusWireClient
{
public:
    static SociusWireClient& Instance();

    void Start(std::string const& host, uint16 port);
    void Stop();

    // Events (world thread -> socket thread).
    void EnqueueEvent(std::string line);
    // Intents (socket thread -> world thread). Returns false when empty.
    bool TryDequeueIntent(std::string& line);

private:
    SociusWireClient() = default;
    void Run();
    void SendLine(std::string const& line);
    void ReadLoop();

    std::string _host = "127.0.0.1";
    uint16 _port = 7878;
    std::atomic<bool> _running{false};
    std::thread _thread;
    std::string _readBuffer;

    std::mutex _outMutex;
    std::deque<std::string> _out;
    std::mutex _inMutex;
    std::deque<std::string> _in;
};

#endif
