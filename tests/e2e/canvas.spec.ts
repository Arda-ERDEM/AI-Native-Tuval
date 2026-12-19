import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const FIXED_URL = '/?fixedTime=2026-12-19T15:00:00.000Z';
const SCREENSHOT_DIR = path.resolve(process.cwd(), 'docs', 'screenshots');

test.describe('PrimerTuval · Z1–Z9 Uçtan Uca Kabul ve Deterministik Görsel Regresyon Testi', () => {
  test.beforeAll(() => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  });

  test('Z1–Z9 tüm zorunlu akışlar, kullanıcı izolasyonu ve toHaveScreenshot görsel doğrulaması', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto(FIXED_URL);
    await page.evaluate(() => localStorage.clear());
    await page.goto(FIXED_URL);

    // 1) Z1 Giriş & WeDu Tarzı Karşılama Ekranı
    await expect(page.getByTestId('auth-screen')).toBeVisible();
    await expect(page.getByTestId('auth-screen')).toContainText('Senin Tuvalin');
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '00-landing-hero.png'),
      fullPage: false,
    });
    await page.getByTestId('login-username-input').fill('arda');
    await page.getByTestId('login-submit-btn').click();

    // 2) Z2 İlk Girişte Bomboş Tuval (0 hazır kutu)
    await expect(page.getByTestId('active-user-pill')).toContainText('@arda');
    await expect(page.getByTestId('empty-canvas-state')).toBeVisible();
    await expect(page.getByTestId('pinned-widget')).toHaveCount(0);

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '01-empty-canvas.png'),
      fullPage: false,
    });
    await expect(page).toHaveScreenshot('01-empty-canvas.png', {
      maxDiffPixelRatio: 0.01,
    });

    // 3) Z3 & Z4 Niyetten Kutu Önizlemesi ve "Saklayayım mı?" Onayı
    const input = page.getByTestId('intent-input');
    const submit = page.getByTestId('intent-submit-btn');

    await input.fill('Final sınavıma geri sayım koy');
    await submit.click();

    const preview = page.getByTestId('widget-preview-card');
    await expect(preview).toBeVisible();
    await expect(preview).toContainText('Saklayayım mı?');
    // Henüz sabitlenmediği için pinned-widget hâlâ 0 olmalı
    await expect(page.getByTestId('pinned-widget')).toHaveCount(0);

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '02-preview-confirmation.png'),
      fullPage: false,
    });

    await page.getByTestId('confirm-preview-yes').click();
    await expect(page.getByTestId('pinned-widget')).toHaveCount(1);

    // 4) Z4 "Hayır" Reddi -> Kutu Kaybolmalı
    await input.fill('Tokyo dünya saati ekle');
    await submit.click();
    await expect(page.getByTestId('widget-preview-card')).toBeVisible();
    await page.getByTestId('confirm-preview-no').click();
    await expect(page.getByTestId('widget-preview-card')).toHaveCount(0);
    await expect(page.getByTestId('pinned-widget')).toHaveCount(1);

    // 5) Z6 Var Olan Kutuyu Yeni İstekle İyileştirme ("geri sayıma ilerleme çubuğu ekle")
    await input.fill('geri sayıma ilerleme çubuğu ekle');
    await submit.click();
    await expect(page.getByTestId('widget-preview-card')).toContainText(
      'Güncellemeyi saklayayım mı?'
    );
    await page.getByTestId('confirm-preview-yes').click();
    await expect(page.getByTestId('countdown-progress-bar')).toBeVisible();

    // 6) En az 4+ farklı kutuyla tuvali zenginleştirme + Silme testi
    const extraIntents = [
      'Bugünkü yapılacaklarım',
      'İstanbul 5 günlük hava durumu tahmini',
      'Haftalık çalışma saatlerim çubuk grafiği',
      'Vize %40 final %60 geçme notu hesaplayıcı koy',
      'Not al: Geçici deneme notu',
    ];

    for (const intent of extraIntents) {
      await input.fill(intent);
      await submit.click();
      await expect(page.getByTestId('widget-preview-card')).toBeVisible();
      await page.getByTestId('confirm-preview-yes').click();
    }

    await expect(page.getByTestId('pinned-widget')).toHaveCount(6);

    // Z6 Silme: Son eklenen geçici not kutusunu sil -> 5 kutu kalmalı
    const noteCard = page.locator('[data-testid="pinned-widget"][data-widget-type="note"]');
    await noteCard.getByTestId('widget-delete-btn').click();
    await expect(page.getByTestId('pinned-widget')).toHaveCount(5);

    // 7) Z5 Taşı (Drag) ve Boyutlandır (Resize) — 5 kutunun tamamı tek ekranda dengeli görünür
    const weatherCard = page.locator('[data-testid="pinned-widget"][data-widget-type="weather"]');
    const initialH = Number(await weatherCard.getAttribute('data-grid-h'));
    // Sağ alttaki hesaplayıcı kutusunu sürükleyerek orta-sağ boşluğa taşıyalım
    const calcCard = page.locator('[data-testid="pinned-widget"][data-widget-type="calculator"]');
    const dragHandle = calcCard.getByTestId('widget-drag-handle');
    const handleBox = await dragHandle.boundingBox();
    if (handleBox) {
      await page.mouse.move(handleBox.x + 25, handleBox.y + 10);
      await page.mouse.down();
      await page.mouse.move(handleBox.x + 130, handleBox.y + 10, { steps: 6 });
      await page.mouse.up();
    }

    // Grafik kutusunu yatayda 1 sütun büyütelim (w: 4 -> 5, todo y=0..2 bittiği için çakışmaz; ya da y=3'e yerleşir)
    const chartCard = page.locator('[data-testid="pinned-widget"][data-widget-type="chart"]');
    const initialW = Number(await chartCard.getAttribute('data-grid-w'));
    // Hava durumu kutusunu büyütelim (w: 4 -> 4, veya shrink/grow ile w: 3 <-> 4)
    await weatherCard.getByTestId('widget-shrink-btn').click();
    const shrunkW = Number(await weatherCard.getAttribute('data-grid-w'));
    expect(shrunkW).toBeLessThan(4);
    await weatherCard.getByTestId('widget-grow-btn').click();
    const restoredW = Number(await weatherCard.getAttribute('data-grid-w'));
    expect(restoredW).toBe(4);
    expect(initialH).toBeGreaterThanOrEqual(2);
    expect(initialW).toBe(4);

    const savedX = await calcCard.getAttribute('data-grid-x');
    const savedY = await calcCard.getAttribute('data-grid-y');

    // 8) Z7 Kalıcılık: Sayfa Yenilendiğinde Kutular Aynı Konumda ve Boyutta Kalmalı
    await page.reload();
    await expect(page.getByTestId('pinned-widget')).toHaveCount(5);
    const reloadedWeather = page.locator('[data-testid="pinned-widget"][data-widget-type="weather"]');
    const reloadedCalc = page.locator(
      '[data-testid="pinned-widget"][data-widget-type="calculator"]'
    );
    await expect(reloadedWeather).toHaveAttribute('data-grid-w', String(restoredW));
    await expect(reloadedCalc).toHaveAttribute('data-grid-x', String(savedX));
    await expect(reloadedCalc).toHaveAttribute('data-grid-y', String(savedY));

    // Toast kaybolması için kısa bekleme, ardından 5 kutulu dolu tuval ekran görüntüsü & snapshot
    await page.waitForTimeout(200);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '03-populated-canvas.png'),
      fullPage: false,
    });
    await expect(page).toHaveScreenshot('03-populated-canvas.png', {
      maxDiffPixelRatio: 0.01,
    });

    // 9) Z9 Güvenli Hata Yönetimi (Şema Dışı / XSS Çıktısı Geldiğinde Sayfa Çökmez)
    await page.getByTestId('open-settings-btn').click();
    await expect(page.getByTestId('settings-modal')).toBeVisible();
    await page.getByTestId('fault-btn-schema').click();

    const errBanner = page.getByTestId('error-banner');
    await expect(errBanner).toBeVisible();
    await expect(errBanner).toContainText('Desteklenmeyen kutu türü');
    // Mevcut 5 kutu zarar görmeden yerinde durmalı
    await expect(page.getByTestId('pinned-widget')).toHaveCount(5);

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '04-safe-error-handling.png'),
      fullPage: false,
    });

    // 10) Z1 Kullanıcı İzolasyonu: Farklı Kullanıcı Kendi Boş Tuvalini Görür
    await page.getByTestId('logout-btn').click();
    await expect(page.getByTestId('auth-screen')).toBeVisible();

    await page.getByTestId('login-username-input').fill('misafir');
    await page.getByTestId('login-submit-btn').click();
    await expect(page.getByTestId('active-user-pill')).toContainText('@misafir');
    await expect(page.getByTestId('pinned-widget')).toHaveCount(0);

    // Arda tekrar giriş yaptığında 5 kutusu korunduğu gibi yüklenir
    await page.getByTestId('logout-btn').click();
    await page.getByTestId('login-username-input').fill('arda');
    await page.getByTestId('login-submit-btn').click();
    await expect(page.getByTestId('pinned-widget')).toHaveCount(5);

    // Örtük Kahin (Implicit Oracle): Hiçbir yakalanmamış çalışma zamanı hatası olmamalı
    expect(pageErrors).toEqual([]);
  });
});
