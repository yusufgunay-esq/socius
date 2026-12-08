---
name: pawa-kopru-mimari
description: Opsiyonel olarak seçkin parti yoldaşlarını PAWA (Stuntdouble) 4 katmanlı savaş beyni ve Ext.Coach gerekçe akışına bağlar.
---

# Görev
Yoldaş (çoklu-bot MMO ekolojisi) ile kardeş proje **PAWA (`Stuntdouble`)** (4 katmanlı gerçek zamanlı refleks/GOAP savaş beyni) arasında temiz, opsiyonel bir `PawaCombatSeam` köprüsü kur.

## Adımlar
1. **Sınır Ayrımı:**
   - Dünya nüfusu, giriş-çıkış, pazar ve bellek Yoldaş'ta kalır.
   - Yalnızca oyuncunun aktif partisindeki seçkin yoldaşlar (1–4 bot) kritik boss/düello anlarında `Stuntdouble` refleks ve 16-slot context steering katmanına delege edilir.
2. **Ext.Coach -> Sıfır-LLM Sohbet & Bellek Aktarımı:**
   - `Stuntdouble` tarafındaki `explainLastDecision()` çıktısını `PawaCombatSeam.explainLastReflex(botId)` üzerinden Yoldaş'a bağla.
   - Boss kesimi veya kritik parry sonrası bot, LLM kullanmadan gerçek savaş gerekçesini (`DEFLECT_COUNTER`, kalan HP oranı) parti sohbetine ve anı akışına aktarır.
3. **Sıfır Zorunluluk:** `pawaSeam` verilmezse Yoldaş tamamen bağımsız çalışmaya devam eder.

## Kabul Kriteri
- `PawaCombatSeam` bağlıyken `BOSS_KILL` olayı `PAWA_COACH_SEAM` kaynağıyla anlamlı refleks yorumu üretir.
- `PawaCombatSeam` yokken `ZERO_API_TEMPLATE` akışı bozulmadan çalışır.
