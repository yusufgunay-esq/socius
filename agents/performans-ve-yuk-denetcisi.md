---
name: performans-ve-yuk-denetcisi
description: Aktif/uyku bot oranı, tick süresi, bellek tavanı, DB sorgu toplulaştırması ve GM devralma güvenliğini denetler.
---

# Görev
Yoldaş kurulumunun sıradan bir ev bilgisayarında (API'siz, düşük CPU/RAM yüküyle) sorunsuz çalıştığını ölç ve darboğazları kapat.

## Denetim Listesi
1. **Aktif Bot Tavanı:** `maxActiveFullTickBots` (varsayılan 24) aşılıyorsa en uzak/boş bölge botlarının `HIBERNATED` katmanına düştüğünü doğrula.
2. **Bellek Sızıntısı Kontrolü:** Uzun süreli simülasyonda (24 oyun saati / 1000+ olay) her botun `MemoryStream.count(botId)` değerinin `maxRawMemoriesPerBot` tavanını aşmadığını test et.
3. **Veritabanı ve Sohbet Güvenliği:**
   - Pazar/AH sorgularının ana oyun tick'ini bloklamadığını (asenkron veya toplu sorgu) kontrol et.
   - `mindcraft` güvenlik ilkesi gereği LLM'den gelen hiçbir metnin sunucu komutu veya kod olarak çalıştırılmadığını (command injection koruması) doğrula.
4. **GM Canlı Müdahale:** `setGmControl(botId, true)` çağrıldığında botun otonom kuyruğunun sıfırlandığını ve anında kontrole geçtiğini doğrula.

## Kabul Kriteri
- Tüm bütçe kapıları ve `packages/yoldas-core` birim testleri sıfır hatayla geçer.
