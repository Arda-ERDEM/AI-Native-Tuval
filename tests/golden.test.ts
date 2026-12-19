import { describe, expect, it, beforeEach } from 'vitest';
import goldenData from './golden.json';
import { compileIntentDeterministic } from '../src/core/intentCompiler';
import {
  PinnedWidget,
  canonicalJsonString,
  computeDeterministicSha256,
  validateIntentDecision,
} from '../src/core/schema';
import {
  loadUserWidgets,
  loginOrRegisterUser,
  saveUserWidgets,
} from '../src/core/storage';

describe('1. Katman · Determinizm Sözleşmesi ve SHA-256 Sağlama Toplamı', () => {
  const REF_TIME = goldenData.meta.referenceTime;

  it('aynı niyet, aynı seed (42) ve sabit referans zamanıyla 3 ardışık çalıştırmada birebir aynı SHA-256 hash üretir', async () => {
    const intent = 'Final sınavıma geri sayım koy';
    const run1 = compileIntentDeterministic(intent, [], { referenceTime: REF_TIME, seed: 42 });
    const run2 = compileIntentDeterministic(intent, [], { referenceTime: REF_TIME, seed: 42 });
    const run3 = compileIntentDeterministic(intent, [], { referenceTime: REF_TIME, seed: 42 });

    const hash1 = await computeDeterministicSha256(run1);
    const hash2 = await computeDeterministicSha256(run2);
    const hash3 = await computeDeterministicSha256(run3);

    expect(hash1).toBe(hash2);
    expect(hash2).toBe(hash3);
    expect(canonicalJsonString(run1)).toBe(canonicalJsonString(run3));
  });

  it('zaman damgalarını (pinnedAt, updatedAt) ve rastgele id alanlarını hash hesaplamasından soyutlar', async () => {
    const base = compileIntentDeterministic('İstanbul hava durumu', [], {
      referenceTime: REF_TIME,
      seed: 42,
    });
    const pinnedA = {
      ...base.widget!,
      id: 'w-1001',
      pinnedAt: '2026-12-19T10:00:00.000Z',
      updatedAt: '2026-12-19T10:05:00.000Z',
    };
    const pinnedB = {
      ...base.widget!,
      id: 'w-9999',
      pinnedAt: '2026-12-24T23:59:00.000Z',
      updatedAt: '2026-12-25T00:00:00.000Z',
    };

    expect(await computeDeterministicSha256(pinnedA)).toBe(
      await computeDeterministicSha256(pinnedB)
    );
  });
});

describe('2. Katman · Golden Set (golden.json) Şema ve Tür Doğrulaması (Türetilmiş Kahin)', () => {
  const REF_TIME = goldenData.meta.referenceTime;
  const SEED = goldenData.meta.seed;

  it('golden.json en az 10 altın örnek niyet içerir', () => {
    expect(goldenData.cases.length).toBeGreaterThanOrEqual(10);
  });

  for (const testCase of goldenData.cases) {
    it(`[${testCase.id}] "${testCase.intent}" -> beklenen şema ve type="${testCase.expectedWidget.type}" ile eşleşir`, () => {
      const decision = compileIntentDeterministic(testCase.intent, [], {
        referenceTime: REF_TIME,
        seed: SEED,
      });

      // Belirtilmiş Kahin (Şema doğrulaması)
      const schemaCheck = validateIntentDecision(decision);
      expect(schemaCheck.ok).toBe(true);

      // Türetilmiş Kahin (Golden set kontrolü)
      expect(decision.action).toBe(testCase.expectedAction);
      expect(decision.widget).toBeDefined();
      expect(decision.widget!.type).toBe(testCase.expectedWidget.type);
      expect(decision.widget!.title).toBe(testCase.expectedWidget.title);
      expect(decision.widget!.w).toBe(testCase.expectedWidget.w);
      expect(decision.widget!.h).toBe(testCase.expectedWidget.h);
      expect(decision.widget!.accent).toBe(testCase.expectedWidget.accent);

      const actualProps = decision.widget!.props as unknown as Record<string, unknown>;
      for (const [k, expectedVal] of Object.entries(testCase.expectedWidget.requiredProps)) {
        expect(actualProps[k]).toEqual(expectedVal);
      }
    });
  }

  it('tüm altın küme çıktıları kanonik snapshot ile tutarlıdır (.snap)', () => {
    const summarySnapshot = goldenData.cases.map((c) => {
      const d = compileIntentDeterministic(c.intent, [], {
        referenceTime: REF_TIME,
        seed: SEED,
      });
      return {
        id: c.id,
        action: d.action,
        type: d.widget?.type,
        title: d.widget?.title,
        size: `${d.widget?.w}x${d.widget?.h}`,
      };
    });
    expect(summarySnapshot).toMatchSnapshot();
  });
});

describe('3. Katman · Bilinen İyi / Bilinen Kötü Testler & Örtük Kahin (Z6, Z7, Z9)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('Bilinen Kötü Testi: Katalog dışı serbest HTML/XSS kutu türünü kesin olarak reddeder', () => {
    const malicious = validateIntentDecision({
      action: 'create',
      widget: {
        type: 'raw_html_iframe',
        title: '<script>alert("xss")</script>',
        w: 4,
        h: 2,
        props: {},
      },
    });
    expect(malicious.ok).toBe(false);
  });

  it('Bilinen Kötü & Örtük Kahin Testi: javascript: protokolü içeren güvensiz bağlantıları reddeder', () => {
    const unsafeLinks = validateIntentDecision({
      type: 'links',
      title: 'Kısayollar',
      w: 3,
      h: 2,
      props: {
        links: [{ label: 'Tıkla', url: 'javascript:alert(document.cookie)' }],
      },
    });
    expect(unsafeLinks.ok).toBe(false);
  });

  it('Bilinen Kötü Testi: Izgara sınırlarını aşan (w=99 veya h=0) bozuk boyutları reddeder', () => {
    const outOfBounds = validateIntentDecision({
      type: 'note',
      title: 'Taşan Kutu',
      w: 99,
      h: 0,
      props: { content: 'Test', bullets: [] },
    });
    expect(outOfBounds.ok).toBe(false);
  });

  it('Z6 İyileştirme: Var olan geri sayım kutusuna "geri sayıma ilerleme çubuğu ekle" isteğiyle showProgressBar ekler', () => {
    const created = compileIntentDeterministic('Final sınavıma geri sayım koy', [], {
      referenceTime: '2026-12-19T15:00:00.000Z',
    });
    const existing: PinnedWidget = {
      ...created.widget!,
      id: 'w-countdown-1',
      x: 0,
      y: 0,
      pinnedAt: '2026-12-19T15:00:00.000Z',
      updatedAt: '2026-12-19T15:00:00.000Z',
      sourceIntent: 'Final sınavıma geri sayım koy',
    };

    const refined = compileIntentDeterministic(
      'geri sayıma ilerleme çubuğu ekle',
      [existing],
      { referenceTime: '2026-12-19T15:05:00.000Z' }
    );

    expect(refined.action).toBe('update');
    expect(refined.targetWidgetId).toBe('w-countdown-1');
    expect(refined.widget?.type).toBe('countdown');
    expect((refined.widget?.props as { showProgressBar: boolean }).showProgressBar).toBe(true);
  });

  it('Z1, Z2 & Z7: İlk girişte boş tuval döner ve kullanıcılar arası tuval izolasyonunu korur', () => {
    const ardaLogin = loginOrRegisterUser('arda');
    expect(ardaLogin.ok).toBe(true);

    // Z2: İlk girişte 0 hazır kutu
    expect(loadUserWidgets('arda')).toEqual([]);

    const sample = compileIntentDeterministic('İstanbul hava durumu', [], {
      referenceTime: '2026-12-19T15:00:00.000Z',
    });
    const pinned: PinnedWidget = {
      ...sample.widget!,
      id: 'w-ist-1',
      x: 4,
      y: 2,
      pinnedAt: '2026-12-19T15:00:00.000Z',
      updatedAt: '2026-12-19T15:00:00.000Z',
      sourceIntent: 'İstanbul hava durumu',
    };
    saveUserWidgets('arda', [pinned]);

    // Farklı kullanıcı (batuhan) kendi boş tuvalini görmeli (Z1)
    expect(loadUserWidgets('batuhan')).toEqual([]);

    // Arda tekrar yüklediğinde kutusu aynı konumda (x=4, y=2) durmalı (Z7)
    const reloaded = loadUserWidgets('arda');
    expect(reloaded).toHaveLength(1);
    expect(reloaded[0].x).toBe(4);
    expect(reloaded[0].y).toBe(2);
  });
});
