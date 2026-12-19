# Senin Tuvalin — Düşün. Söyle. Şekillensin.

> **Ders:** YZM301 — Yazılım Mühendisliği Gerçekleme ve Test (Dr. Nurettin ŞENYER)  
> **Proje:** **Senin Tuvalin** · Niyetle Olgunlaşan AI-Native Kişisel Web Sayfası  
> **Mimari İlke:** *"Üretme, Seç!" (Decision, not Generate)* · Katı JSON Şeması · 12 Canlı Katalog Bileşeni · 4 Katmanlı Deterministik Eval & Görsel Regresyon Test Takımı

---

## 🔗 Bağlantılar (Teslim Özeti)

- **Canlı Yayın (GitHub Pages / Vercel):** https://arda-erdem.github.io/AI-Native-Tuval/
- **GitHub Reposu:** https://github.com/Arda-ERDEM/AI-Native-Tuval
- **Demo Videosu (YouTube · 1–3 dk):** `[YouTube Demo Video Linki Buraya Eklenecek]`
- **Belirtilmiş Kahin & Determinizm Sözleşmesi:** [`SPEC.md`](./SPEC.md)
- **Altın Değerli Test Kümesi (Golden Set):** [`tests/golden.json`](./tests/golden.json)

---

## 💡 Fikir ve Tasarım Felsefesi

Klasik web ve mobil uygulamalar fabrika ayarlıdır; kim açarsa açsın herkese aynı ekranı gösterir. Claude'un *Home Screen Widget* duyurusundan, okuruyla birlikte olgunlaşan *The Primer* kitabından ve *Cep Herkülü (Naim)* metaforundan ilham alan **Senin Tuvalin**, yalın editoryal arayüzüyle kullanıcının ihtiyaçlarıyla birlikte şekillenir:

1. Kullanıcı giriş yaptığında onu **bomboş bir tuval** karşılar; sayfada hiçbir hazır kutu bulunmaz (**Z1, Z2**).
2. Ne görmek istediğini yazar ya da **Web Speech API (`tr-TR`)** ile sesli söyler: *"Final sınavıma geri sayım koy"*, *"Samsun 5 günlük hava durumu"*, *"Canlı dolar ve euro döviz kuru kutusu ekle"*, *"Vize %40 final %60 geçme notu hesaplayıcı koy"* (**Z3**).
3. Yapay zekâ bu niyeti katı JSON şemasına dönüştürür, tuvalde önizlemesini gösterir ve **"Saklayayım mı?"** diye sorar. **Evet, Sabitle** denirse kutu tuvale sabitlenir (*pin*); **Hayır** denirse kaybolur (**Z4**).
4. Kullanıcı konuştukça yeni kutular eklenir; mevcut kutular doğal dille **iyileştirilir** (*"geri sayıma ilerleme çubuğu ekle"*), **sürüklenerek taşınır**, **boyutlandırılır** veya **silinir** (**Z5, Z6**). Sayfa yenilendiğinde tüm kutular aynı konum ve boyutta korunur (**Z7**).

### 🔑 Gerçek Canlı LLM & Gerçek Zamanlı Veri Entegrasyonu

- **Tek Adımda API Anahtarı Bağlama:** Üst bardaki **"API Anahtarı Bağla"** penceresine **Google Gemini (`AIza...`)**, **OpenRouter (`sk-or-...`)**, **Groq (`gsk_...`)** veya **OpenAI (`sk-...`)** anahtarınızı yapıştırdığınız anda sağlayıcı otomatik algılanır, **"Canlı Test Et"** butonuyla gerçek bağlantı ve milisaniye gecikmesi doğrulanır. Anahtar yalnızca tarayıcınızın `localStorage` alanında tutulur (veya yerelde `.env` / Vercel'de `/api/intent` sunucusuz vekiliyle istemciden tamamen gizlenir).
- **Canlı Hava Durumu & Canlı Döviz API'leri:** `weather` bileşeni dünya üzerindeki herhangi bir şehir için **Open-Meteo Geocoding + Forecast API** üzerinden anlık gerçek sıcaklık, nem, rüzgâr ve 5 günlük tahmini çeker; `currency` bileşeni ise **gerçek zamanlı USD/TRY, EUR/TRY, GBP/TRY** kurlarını canlı çeker.

### 💎 İsteğe Bağlı İş Modeli: Tuval Ekonomisi (Piksel & Mikro-Sponsorluk Vitrini)

Alex Tew'in *The Million Dollar Homepage* (`$1/piksel`) ve Shayla Wolfe'un kiralık duvar (`$25/kare`) modelinden esinlenerek, kullanıcı dilerse **Tuval Ekonomisi** panelinden boş kalan ızgara karelerinin sanal piksel karşılığını (`1.000.000 px`) görebilir ve `pixel_wall` bileşeniyle mikro-sponsorluk vitrini oluşturabilir.

---

## 🏗️ Mimari Şema ("Decision, not Generate")

```mermaid
flowchart LR
    U["Kullanıcı Niyeti\n(Yazı veya Ses tr-TR)"] --> E["Canlı LLM / Karar Motoru\nGemini · OpenRouter · Groq · Deterministik\n(temp=0, seed=42)"]
    E --> V{"Katı JSON Şema &\nÖrtük Kahin Doğrulayıcı\n(src/core/schema.ts)"}
    V -- "Geçersiz / Şema Dışı / XSS" --> Z9["Z9 Güvenli Hata Bandı\n(Tuval Çökmez)"]
    V -- "Geçerli IntentDecision" --> P["Tuval Önizlemesi\n'Saklayayım mı?' (Z4)"]
    P -- "Hayır" --> D["Önizleme İptal Edilir"]
    P -- "Evet, Sabitle" --> C["12 Sütunlu 2B Tuval\nSürükle & Boyutlandır (Z5)"]
    C <--> S["Kullanıcı Bazlı İzole Kalıcılık\nsenintuvalin_canvas_v1::kullanici (Z1, Z7)"]
```

---

## 🖼️ Ekran Görüntüleri

### 1. Karşılama ve Kullanıcı Giriş Ekranı (Z1)
![Karşılama ve Giriş](./docs/screenshots/00-landing-hero.png)

### 2. İlk Girişte Bomboş Tuval (Z2)
![Boş Tuval](./docs/screenshots/01-empty-canvas.png)

### 3. Niyetten Önizleme ve "Saklayayım mı?" Onay Kapısı (Z3 & Z4)
![Önizleme Onayı](./docs/screenshots/02-preview-confirmation.png)

### 4. Kişiselleşmiş 5 Kutulu Dolu Tuval — Taşınmış, Boyutlandırılmış ve İyileştirilmiş (Z5, Z6, Z7)
![Dolu Tuval](./docs/screenshots/03-populated-canvas.png)

### 5. Z9 Güvenli Hata Yönetimi — Şema Dışı / XSS Çıktı Reddi (Sayfa Çökmez)
![Güvenli Hata Yönetimi](./docs/screenshots/04-safe-error-handling.png)

---

## 🛠️ Kullanılan Teknolojiler ve Sorgu Başına Maliyet

- **Önyüz & Tuval:** React 18, TypeScript 5.6, Vite 6, 12 sütunlu çarpışma-çözümlü 2B Pointer Events Izgara Motoru, Open-Meteo Live Weather API, ExchangeRate Live API, Web Speech API (`tr-TR`).
- **Test & Eval:** Vitest, JSDOM, Web Crypto SHA-256, Playwright (`toHaveScreenshot` görsel regresyon).

### Sorgu Başına Yaklaşık LLM Maliyeti

| Sağlayıcı | Model | Ücretsiz Katman | Sorgu Başına Yaklaşık Maliyet |
|---|---|---|---|
| **Google Gemini Flash** | `gemini-2.5-flash` (`temp=0`) | Google AI Studio ücretsiz katman | **~$0.00011 / sorgu** (Ücretsiz katmanda **$0**) |
| **OpenRouter Free** | `google/gemini-2.0-flash-exp:free` (`temp=0, seed=42`) | Açık ücretsiz katman | **$0.00000 / sorgu** |
| **Groq** | `llama-3.3-70b-versatile` (`temp=0, seed=42`) | Groq ücretsiz geliştirici katmanı | **$0.00000 / sorgu** |
| **Yerel Deterministik Motor** | Türkçe Morfoloji & Kural Derleyicisi (`seed=42`) | Tamamen çevrimdışı | **$0.00000 / sorgu** (<2 ms) |

---

## 🧪 Eval, Determinizm ve Test Sonuçları (18 Aralık Dersi Uygulaması)

| Katman | Test Türü & Kahin (Oracle) | Dosya | Sonuç |
|---|---|---|---|
| **1. Katman (En Ucuz/Sık)** | Determinizm (3 ardışık koşu SHA-256 eşitliği, zaman damgası ayıklama), Bilinen İyi / Bilinen Kötü Şema & XSS Testleri, Kullanıcı İzolasyonu | `tests/golden.test.ts` | **8 / 8 Geçti** |
| **2. Katman (Türetilmiş Kahin)** | **Golden Set (`golden.json`)**: 13 örnek niyet üzerinde JSON şema, `type`, boyut ve özellik doğrulaması + Vitest `.snap` kontrolü | `tests/golden.json`, `tests/golden.test.ts` | **14 / 14 Geçti** |
| **3. Katman (Metamorfik İlişki)** | Boşluk pertürbasyonu (10 boşluk), Türkçe `İ/I/ı/i` büyük/küçük harf, `???!!!` noktalama, ASCII varyasyonu ve büyüt/küçült alan monotonluğu | `tests/metamorphic.test.ts` | **5 / 5 Geçti** |
| **4. Katman (Görsel Regresyon)** | Sabitlenmiş zamanla (`?fixedTime=2026-12-19T15:00:00.000Z`) Z1–Z9 uçtan uca akış + Playwright `toHaveScreenshot` piksel karşılaştırması | `tests/e2e/canvas.spec.ts` | **1 / 1 Geçti (Piksel Eşleşmesi)** |

---

## 🚀 Kurulum ve Çalıştırma

```bash
npm install
npm test
npm run dev
```
