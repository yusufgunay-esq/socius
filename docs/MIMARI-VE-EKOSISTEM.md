# Socius — Mimari ve Ekosistem Sentezi (v3)

## 1. Temel Sorun ve Çözüm
Tek oyunculu MMO sunucularında iki zıt uç görülür:
- **Ağır tam-oturum botları:** Yüzlerce bot aynı anda tam fizik/yol bulma çalıştırdığında ev bilgisayarının CPU/RAM'ini kilitler.
- **Ruhsuz statik botlar:** Hiç çıkmayan, pazara uğramayan, seni hatırlamayan botlar 15 dakika sonra sahte olduğunu belli eder.

Socius bunu **3 katmanlı ayrım** ile çözer:
1. **Zamanlayıcı ve A-Life Katmanı (`SociusEngine.tickEcology`, `ALife`):** Gerçek oyuncuya yakın botları çevrimiçi tutar; uzaktakiler bölge grafiğinde yolculuk eder, karşılaşır ve oyuncu yaklaşınca gerçek olur.
2. **Sosyal & Ekonomik Katman (`MemoryStream`, `RelationshipStore`, `evaluateMarketListing`):** Sınırlı bellek akışı, yönlü ilişki facet'leri (affinity/trust/familiarity) ve anti-enflasyonlu pazar kişilikleriyle yaşayan dünya hissi verir.
3. **Proto kol (`Socius Wire v1`):** Oyun olayları ve niyetler tek satırlık JSON olarak akar; dosya çifti ya da loopback TCP. Yerel LLM/`PAWA` yalnız arayüz olarak planlıdır, zorunlu değildir.

## 2. PAWA (Stuntdouble) ile Ayrım ve Birleşim
- **Socius:** Sunucu tarafı **çoklu-bot dünya ekolojisi** (kim ne zaman girer, nerede kasılır, pazarda ne alır, kimi hatırlar).
- **PAWA (`Stuntdouble`):** İstemci/avatar tarafı **tekil taktik savaş beyni** (16 slot context steering, GOAP, refleks parry, `Ext.Coach`).
- **Köprü Noktası:** Parti içindeki seçkin bir Socius botu savaşta `Stuntdouble` refleksini çalıştırır; `Ext.Coach` kaydını (`DEFLECT_COUNTER`, `%18 HP`) Socius'un sohbet ve bellek katmanına aktararak **sıfır LLM maliyetiyle** gerçekçi savaş sonrası yorum üretir.

## 3. Yol Haritası
- **Faz 1 (Hazır):** Oyun-bağımsız `packages/socius-core` çekirdeği, 6 uzman AI alt ajanı, genişletilmiş REA kataloğu ve profil şablonu.
- **Faz 2 (Sıradaki):** AzerothCore (`mod-playerbots` + `mod-ah-bot-plus` + `mod-pbc` + `mod-ollama-chat`) için tek tık yapılandırma üreticisi ve Docker Compose paketi.
- **Faz 3:** İkinci hedef adaptör (EQEmu veya Mineflayer / özel yerel MMO) + canlı telemetri paneli.
