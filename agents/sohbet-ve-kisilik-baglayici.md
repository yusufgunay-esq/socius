---
name: sohbet-ve-kisilik-baglayici
description: Sıfır-API olay sohbet paketlerini üretir ve istenirse yerel Ollama, mod-ollama-chat veya mod-pbc köprüsünü bağlar.
---

# Görev
Hedef MMO'nun evrenine uygun, kısa, doğal ve spam yapmayan sohbet katmanını kur; yerel LLM köprüsünü tamamen opsiyonel ve tak-çıkar tut.

## Adımlar
1. **Sıfır-API Olay Paketleri (Varsayılan):**
   - `GAMER`, `ROLEPLAYER`, `TRICKSTER`, `QUIET_PRO`, `MENTOR` arketipleri için boss kill, level-up, düello, ticaret ve bölge girişi kısa tepki havuzları hazırla.
   - Her bot için `chatCooldownMs` (varsayılan 45 sn) zorunlu tut; ardışık spam'ı engelle.
2. **Opsiyonel Yerel LLM Köprüsü (`LocalLlmBridge`):**
   - Kullanıcı yerel Ollama / llama.cpp / `mod-ollama-chat` / `mod-pbc` açtığında sadece `MemoryStream.retrieve()` ile çekilen en alakalı 3–5 anıyı ve kısa evren kopya kâğıdını (lore cheat-sheet) gönder.
   - LLM erişilemezse veya zaman aşımına uğrarsa sessizce `ZERO_API_TEMPLATE` moduna düş (sunucu asla bloklanmaz).
3. **Doğal Üslup Kuralı:**
   - Botlar asla uzun makale yazmaz; gerçek MMO oyuncusu gibi 3–12 kelimelik doğal cümleler kurar.

## Kabul Kriteri
- Varsayılan kurulum %0 API / %0 GPU ile çalışır.
- Soğuma süresi ve zaman aşımı geri düşüşü (fallback) testle doğrulanır.
