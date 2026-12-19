# SPEC.md — Belirtilmiş Kahin (Specified Oracle) ve Determinizm Sözleşmesi

> **Proje:** Senin Tuvalin — Düşün. Söyle. Şekillensin.  
> **Ders:** YZM301 · AI-Native Uygulamalar ve Değerlendirme (Eval)  
> **İlke:** *"Üretme, Seç!" (Decision, not Generate)* + Deterministik Çıktı Doğrulaması

---

## 1. Zorunlu Kabul Ölçütleri (Z1 – Z9)

| Kod | Özellik | Ölçülebilir Kabul Kuralı (Belirtilmiş Kahin) | Doğrulama Yöntemi |
|---|---|---|---|
| **Z1** | Giriş (Login) | Kullanıcı adıyla oturum açılır; her kullanıcı yalnızca `senintuvalin_canvas_v1::<kullanici>` anahtarındaki kendi izole tuvalini görür. | `tests/golden.test.ts` + Playwright E2E |
| **Z2** | Boş Tuval | İlk kez giriş yapan kullanıcının tuvalinde `pinned-widget` sayısı tam olarak `0` olmalıdır. | Playwright `01-empty-canvas.png` |
| **Z3** | Niyetten Kutu | Doğal dilde yazılan veya Web Speech API (`tr-TR`) ile söylenen istekten yapılandırılmış JSON kutu tanımı üretilir. | `golden.json` (13 senaryo) |
| **Z4** | Onay Kapısı | Kutu doğrudan kaydedilmez; önce **"Saklayayım mı?"** önizlemesi olarak belirir. `Evet` → sabitlenir, `Hayır` → silinir ve tuval değişmez. | Playwright E2E |
| **Z5** | Pin, Taşı, Boyutlandır | Kutular 12 sütunluk 2B tuvalde `(x, y)` koordinatına sabitlenir, sürüklenerek taşınır ve `(w, h)` boyutları büyütülüp küçültülür. | Playwright Pointer Drag & Resize |
| **Z6** | Düzenle ve Sil | Var olan kutu yeni bir doğal dil isteğiyle (örn. *"geri sayıma ilerleme çubuğu ekle"*) güncellenir veya silinir. | `golden.test.ts` + Playwright E2E |
| **Z7** | Kalıcılık | Sayfa yenilendiğinde (`F5`) veya oturum kapatılıp tekrar açıldığında tüm kutular aynı `(x, y, w, h)` konum ve boyutunda kalır. | Playwright `page.reload()` |
| **Z8** | Canlı Yayın | Göreli varlık yollarıyla (`base: './'`) hem **GitHub Pages** hem **Vercel** (`/api/intent` vekili dahil) üzerinde çalışır. | `.github/workflows/deploy-pages.yml` + `vercel.json` |
| **Z9** | Güvenli Hata Yönetimi | API zaman aşımı (15 sn), HTTP hatası, bozuk JSON veya şema/XSS ihlali geldiğinde sayfa çökmez; kullanıcıya Türkçe hata mesajı gösterilir. | `ErrorBoundary` + Z9 Simülatörü |

---

## 2. Güvenlik ve 12 Bileşenli Katalog Şeması

Modelden **asla** serbest HTML, CSS veya çalıştırılabilir JavaScript kabul edilmez. Yalnızca şu 12 hazır katalog bileşeninden biri seçilebilir:

- `countdown`, `todo`, `weather`, `currency`, `note`, `clock`, `pomodoro`, `chart`, `links`, `habit`, `calculator`, `pixel_wall`
- Boyut sınırları: `1 <= w <= 12`, `1 <= h <= 6`
- Bağlantı kısıtı (Örtük Kahin & XSS Koruması): Tüm URL alanları yalnızca `https:` veya `http:` protokolüne sahip geçerli bağlantılar olabilir.
- Canlı API Determinizm Koruması: Gerçek kullanıcı oturumlarında `weather` (Open-Meteo) ve `currency` (ExchangeRate) canlı ağdan beslenirken, `?fixedTime=` görsel test modunda ağ değişkenliği kilitlenerek %100 piksel determinizmi korunur.
