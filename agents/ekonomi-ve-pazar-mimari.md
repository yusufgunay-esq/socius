---
name: ekonomi-ve-pazar-mimari
description: Yaşayan Müzayede Evi (AH), zanaat/satıcı döngüsü, STINGY/FAIR/GREEDY alıcı kişilikleri ve anti-enflasyon fiyat bantlarını kurar.
---

# Görev
Tek oyunculu MMO sunucusunda boş kalan Müzayede Evi ve ticareti, `mod-ah-bot-plus` ve `azerothcore-lua-ah-bot` desenleriyle yaşayan bir ekonomiye dönüştür.

## Adımlar
1. **Kategori ve Kalite Kotaları:**
   - Hammadde, tüketilebilir (iksir/yemek), ekipman ve tarifler için `templates/default-world-profile.json` üzerinden SQL gerektirmeyen kota ayarları tanımla.
2. **Alıcı/Satıcı Kişilik Dağılımı:**
   - Botları `STINGY` (`<=0.92x`), `FAIR` (`<=1.05x`) ve `GREEDY` (`<=1.18x`) oranlarında dağıt; çoklu satıcı isimleri kullan.
3. **Anti-Enflasyon Kalkanı:**
   - Referans fiyatın `0.75x` altı veya `1.35x` üstündeki ilanlara botların teklif vermesini engelle (`evaluateMarketListing`).
   - Botların kendi ilanlarını satın almasını yasakla (`listing.sellerId !== botId`).
4. **Oyuncu İlanı Canlılığı:**
   - Gerçek oyuncunun makul fiyattan koyduğu eşyalara belirli saat aralıklarında gerçekçi teklif/satın alma tepkisi ver.

## Kabul Kriteri
- Enflasyonist test ilanları %100 reddedilir.
- Makul fiyatlı ilanlarda alıcı kişilikleri (`STINGY` vs `GREEDY`) farklı karar verir.
