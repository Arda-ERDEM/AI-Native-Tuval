import { describe, expect, it } from 'vitest';
import { compileIntentDeterministic } from '../src/core/intentCompiler';
import { PinnedWidget, computeDeterministicSha256 } from '../src/core/schema';

const REF_TIME = '2026-12-19T15:00:00.000Z';

describe('Metamorfik İlişki Testleri (YZM301 Slayt 17 · Girdi Değişince Çıktı İlişkisi Korunmalı)', () => {
  it('MR-1 (Boşluk Pertürbasyonu): Kelimeler arasına 10 boşluk eklense de birebir aynı çıktıyı ve hash değerini üretir', async () => {
    const base = compileIntentDeterministic('Final sınavıma geri sayım koy', [], {
      referenceTime: REF_TIME,
    });
    const noisy = compileIntentDeterministic(
      '   Final          sınavıma       geri     sayım          koy   ',
      [],
      { referenceTime: REF_TIME }
    );

    expect(noisy.widget?.type).toBe(base.widget?.type);
    expect(await computeDeterministicSha256(noisy.widget)).toBe(
      await computeDeterministicSha256(base.widget)
    );
  });

  it('MR-2 (Türkçe İ/I/ı/i ve Büyük-Küçük Harf Pertürbasyonu): Farklı harf kasalarında aynı şehir hava durumunu üretir', async () => {
    const variants = [
      'İstanbul hava durumu',
      'İSTANBUL HAVA DURUMU',
      'istanbul hava durumu',
      'ISTANBUL HAVA DURUMU',
      'ıstanbul hava durumu',
    ];

    const baseline = compileIntentDeterministic(variants[0], [], { referenceTime: REF_TIME });
    const baselineHash = await computeDeterministicSha256(baseline.widget);

    for (const v of variants.slice(1)) {
      const candidate = compileIntentDeterministic(v, [], { referenceTime: REF_TIME });
      expect(candidate.widget?.type).toBe('weather');
      expect(await computeDeterministicSha256(candidate.widget)).toBe(baselineHash);
    }
  });

  it('MR-3 (Noktalama Gürültüsü): Sonuna ???!!! eklendiğinde yapılacaklar kutusu ilişkisi korunur', async () => {
    const clean = compileIntentDeterministic('Bugünkü yapılacaklarım', [], {
      referenceTime: REF_TIME,
    });
    const punctuated = compileIntentDeterministic('Bugünkü yapılacaklarım???!!!...', [], {
      referenceTime: REF_TIME,
    });

    expect(punctuated.widget?.type).toBe('todo');
    expect(await computeDeterministicSha256(punctuated.widget)).toBe(
      await computeDeterministicSha256(clean.widget)
    );
  });

  it('MR-4 (Türkçe Karakter / ASCII Varyasyonu): Türkçe karakterler olmadan yazılan iyileştirme komutu aynı güncellemeyi yapar', () => {
    const initial = compileIntentDeterministic('Final sınavıma geri sayım koy', [], {
      referenceTime: REF_TIME,
    });
    const existing: PinnedWidget = {
      ...initial.widget!,
      id: 'w-meta-1',
      x: 0,
      y: 0,
      pinnedAt: REF_TIME,
      updatedAt: REF_TIME,
      sourceIntent: 'Final sınavıma geri sayım koy',
    };

    const trUpdate = compileIntentDeterministic(
      'Geri sayıma ilerleme çubuğu ekle!',
      [existing],
      { referenceTime: REF_TIME }
    );
    const asciiUpdate = compileIntentDeterministic(
      'geri sayima ilerleme cubugu ekle',
      [existing],
      { referenceTime: REF_TIME }
    );

    expect(trUpdate.action).toBe('update');
    expect(asciiUpdate.action).toBe('update');
    expect(asciiUpdate.widget?.props).toEqual(trUpdate.widget?.props);
  });

  it('MR-5 (Yönlü Alan İlişkisi): "Kutuyu büyüt" alanı artırır, "kutuyu küçült" alanı azaltır', () => {
    const initial = compileIntentDeterministic('İstanbul hava durumu', [], {
      referenceTime: REF_TIME,
    });
    const baseBox: PinnedWidget = {
      ...initial.widget!,
      id: 'w-size-1',
      x: 0,
      y: 0,
      pinnedAt: REF_TIME,
      updatedAt: REF_TIME,
      sourceIntent: 'İstanbul hava durumu',
    };
    const baseArea = baseBox.w * baseBox.h;

    const grown = compileIntentDeterministic('Hava durumu kutusunu büyüt', [baseBox], {
      referenceTime: REF_TIME,
    });
    const grownArea = grown.widget!.w * grown.widget!.h;
    expect(grownArea).toBeGreaterThan(baseArea);

    const grownPinned: PinnedWidget = { ...baseBox, w: grown.widget!.w, h: grown.widget!.h };
    const shrunk = compileIntentDeterministic('Hava durumu kutusunu küçült', [grownPinned], {
      referenceTime: REF_TIME,
    });
    const shrunkArea = shrunk.widget!.w * shrunk.widget!.h;
    expect(shrunkArea).toBeLessThan(grownArea);
  });
});
