/*
 * Socius (c) 2026 Yusuf Gunay. GPL-2.0 (this module links AzerothCore).
 */
#include "SociusWireClient.h"
#include "Log.h"
#include <chrono>

#ifdef _WIN32
#include <winsock2.h>
#include <ws2tcpip.h>
#pragma comment(lib, "ws2_32.lib")
using socket_t = SOCKET;
#define SOCIUS_INVALID_SOCKET INVALID_SOCKET
#else
#include <arpa/inet.h>
#include <netinet/in.h>
#include <sys/socket.h>
#include <unistd.h>
using socket_t = int;
#define SOCIUS_INVALID_SOCKET (-1)
#endif

namespace
{
    void CloseSocket(socket_t sock)
    {
#ifdef _WIN32
        closesocket(sock);
#else
        close(sock);
#endif
    }
}

SociusWireClient& SociusWireClient::Instance()
{
    static SociusWireClient instance;
    return instance;
}

void SociusWireClient::Start(std::string const& host, uint16 port)
{
    if (_running.exchange(true))
        return;
    _host = host;
    _port = port;
    _thread = std::thread(&SociusWireClient::Run, this);
}

void SociusWireClient::Stop()
{
    if (!_running.exchange(false))
        return;
    if (_thread.joinable())
        _thread.join();
}

void SociusWireClient::EnqueueEvent(std::string line)
{
    std::lock_guard<std::mutex> lock(_outMutex);
    if (_out.size() > 10000) // never grow without bound if the brain is down
        _out.pop_front();
    _out.push_back(std::move(line));
}

bool SociusWireClient::TryDequeueIntent(std::string& line)
{
    std::lock_guard<std::mutex> lock(_inMutex);
    if (_in.empty())
        return false;
    line = std::move(_in.front());
    _in.pop_front();
    return true;
}

void SociusWireClient::Run()
{
#ifdef _WIN32
    WSADATA wsa;
    WSAStartup(MAKEWORD(2, 2), &wsa);
#endif
    while (_running)
    {
        socket_t sock = ::socket(AF_INET, SOCK_STREAM, IPPROTO_TCP);
        if (sock == SOCIUS_INVALID_SOCKET)
        {
            std::this_thread::sleep_for(std::chrono::seconds(5));
            continue;
        }

        sockaddr_in addr{};
        addr.sin_family = AF_INET;
        addr.sin_port = htons(_port);
        inet_pton(AF_INET, _host.c_str(), &addr.sin_addr);

        if (::connect(sock, reinterpret_cast<sockaddr*>(&addr), sizeof(addr)) != 0)
        {
            CloseSocket(sock);
            std::this_thread::sleep_for(std::chrono::seconds(5));
            continue;
        }
        LOG_INFO("server.loading", "[Socius] wire connected to {}:{}", _host, _port);

        while (_running)
        {
            std::deque<std::string> pending;
            {
                std::lock_guard<std::mutex> lock(_outMutex);
                pending.swap(_out);
            }
            if (sock == SOCIUS_INVALID_SOCKET)
                break;
            for (auto const& line : pending)
            {
                std::string payload = line + "\n";
                if (::send(sock, payload.c_str(), int(payload.size()), 0) <= 0)
                {
                    CloseSocket(sock);
                    sock = SOCIUS_INVALID_SOCKET;
                    break;
                }
            }

            fd_set readSet;
            FD_ZERO(&readSet);
            FD_SET(sock, &readSet);
            timeval timeout{0, 50000}; // 50 ms, world-friendly
            int ready = ::select(int(sock) + 1, &readSet, nullptr, nullptr, &timeout);
            if (ready > 0)
            {
                char buffer[4096];
                int received = ::recv(sock, buffer, sizeof(buffer), 0);
                if (received <= 0)
                    break;
                _readBuffer.append(buffer, size_t(received));
                std::lock_guard<std::mutex> lock(_inMutex);
                size_t newline;
                size_t newline;
                while ((newline = _readBuffer.find('\n')) != std::string::npos)
                {
                    _in.emplace_back(_readBuffer.substr(0, newline));
                    _readBuffer.erase(0, newline + 1);
                }
            }
        }

        if (sock != SOCIUS_INVALID_SOCKET)
            CloseSocket(sock);
        _readBuffer.clear();
        LOG_INFO("server.loading", "[Socius] wire disconnected; retrying in 5 s");
        std::this_thread::sleep_for(std::chrono::seconds(5));
    }
}
