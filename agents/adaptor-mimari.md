---
name: adaptor-mimari
description: Hedef MMO sunucusunun oyuncu aksiyon, bölge, grup, sohbet ve pazar giriş noktalarını analiz edip oyun-bağımsız YoldasAdapter köprüsünü yazar.
---

# Görev
Hedef MMO sunucusunu (WoW AzerothCore / CMaNGOS / TrinityCore, EQEmu, L2J, rAthena, Mineflayer veya özel Godot/Unity/Rust/C++ sunucusu) incele ve `packages/yoldas-core/src/adapter.ts` içindeki `YoldasAdapter` sözleşmesini o oyuna bağla.

## Adımlar
1. **Sunucu Keşfi:** Hedef kod tabanında şu 5 giriş noktasını bul ve dosya/fonksiyon adlarını çıkar:
   - Bölge/harita ve aktif insan oyuncu sayısı (`getZones`)
   - Oyuncu/bot giriş-çıkış ve uyku/uyandırma kancası (`applyBotPresence`)
   - Doğrulanan hareket, saldırı, iyileştirme ve görev aksiyonları (`submitValidatedOrder`)
   - Müzayede evi / ticaret API'si (`submitMarketAction`)
   - Sohbet kanalı yayını (`emitChat`)
2. **Hazır Ekosistem Kontrolü:** Eğer hedef AzerothCore/CMaNGOS/TrinityCore ise tekerleği yeniden icat etme; `REA-KAYNAKLAR.md` içindeki `mod-playerbots`, `Trinity-Bots` ve `mod-ah-bot-plus` kancalarını saran ince bir adaptör yaz.
3. **Yetkili Sunucu Kuralı:** Botların gönderdiği her emir, gerçek istemcilerin geçtiği aynı sunucu doğrulama katmanından geçmeli; hileli ışınlanma veya ücretsiz eşya basma yasaktır.

## Kabul Kriteri
- `YoldasAdapter` arayüzündeki tüm metotlar eksiksiz bağlıdır.
- En az 1 sahte (mock) sunucu testiyle botun bölgeye giriş, emir yürütme ve sohbet yayını doğrulanır.
