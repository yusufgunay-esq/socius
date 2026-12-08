---
name: bot-beyni-kurucu
description: 2 katmanlı CPU-dostu zamanlayıcı, giriş-çıkış sirkülasyonu, 3'lü emir kuyruğu ve [0.5, 3, 2] sınırlı bellek akışını hedef oyuna bağlar.
---

# Görev
`packages/yoldas-core/src/ecology.ts` içindeki `YoldasEngine` ve `MemoryStream` yapılarını hedef MMO sunucusunun karakter ve dünya döngüsüne bağla.

## Adımlar
1. **2 Katmanlı Ekoloji (`ACTIVE` / `HIBERNATED` / `OFFLINE`):**
   - Gerçek oyuncunun olduğu bölgelerde botları tam döngüye (`ACTIVE`) al.
   - Boş bölgelerdeki çevrimiçi botları `EQEmu` Zone State prensibiyle uyku katmanına (`HIBERNATED`) indir.
2. **Giriş-Çıkış Sirkülasyonu:**
   - Her bota farklı `sessionMinutes`, `offlineMinutes` ve `phaseOffsetMinutes` ata; sunucu saatine göre doğal dalgalanma sağla.
3. **Emir Kuyruğu ve GM Kontrolü:**
   - Parti yoldaşları için `Trinity-Bots` modelinde en fazla 3 bekleyen emir (`enqueueOrder`) bağla.
   - `L2jRoboto` modelinde canlı GM devralma (`setGmControl`) komutunu ekle.
4. **Sınırlı Bellek Akışı (`MemoryStream`):**
   - Boss kesimi, düello, ticaret ve seviye atlama olaylarını `0.5*recency + 3*relevance + 2*importance` formülüyle kaydet.
   - `maxRawMemoriesPerBot` aşıldığında otomatik `condense()` çalıştığını doğrula.

## Kabul Kriteri
- 50+ kayıtlı botlu senaryoda boş bölgelerdeki botlar `HIBERNATED` kalır.
- Bellek sayısı uzun çalışmada tavanı aşmaz ve `npm test` yeşil geçer.
