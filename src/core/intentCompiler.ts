import {
  AccentColor,
  IntentDecision,
  PinnedWidget,
  WeatherCondition,
  WeatherForecastDay,
  WidgetSpec,
  WidgetType,
  isSafeHttpUrl,
  validateIntentDecision,
} from './schema';

export interface CompileOptions {
  referenceTime?: string;
  seed?: number;
  explicitTargetId?: string;
}

const CITY_WEATHER_CACHE: Record<
  string,
  {
    display: string;
    tempC: number;
    condition: WeatherCondition;
    humidity: number;
    windKmh: number;
    forecast: WeatherForecastDay[];
  }
> = {
  istanbul: {
    display: 'İstanbul',
    tempC: 12,
    condition: 'cloudy',
    humidity: 72,
    windKmh: 19,
    forecast: [
      { day: 'Pzt', tempC: 12, condition: 'cloudy' },
      { day: 'Sal', tempC: 10, condition: 'rainy' },
      { day: 'Çar', tempC: 11, condition: 'rainy' },
      { day: 'Per', tempC: 14, condition: 'sunny' },
      { day: 'Cum', tempC: 15, condition: 'sunny' },
    ],
  },
  ankara: {
    display: 'Ankara',
    tempC: 5,
    condition: 'sunny',
    humidity: 54,
    windKmh: 11,
    forecast: [
      { day: 'Pzt', tempC: 5, condition: 'sunny' },
      { day: 'Sal', tempC: 3, condition: 'cloudy' },
      { day: 'Çar', tempC: 1, condition: 'snowy' },
      { day: 'Per', tempC: 2, condition: 'snowy' },
      { day: 'Cum', tempC: 6, condition: 'sunny' },
    ],
  },
  izmir: {
    display: 'İzmir',
    tempC: 17,
    condition: 'sunny',
    humidity: 61,
    windKmh: 16,
    forecast: [
      { day: 'Pzt', tempC: 17, condition: 'sunny' },
      { day: 'Sal', tempC: 18, condition: 'sunny' },
      { day: 'Çar', tempC: 16, condition: 'cloudy' },
      { day: 'Per', tempC: 15, condition: 'rainy' },
      { day: 'Cum', tempC: 17, condition: 'sunny' },
    ],
  },
  samsun: {
    display: 'Samsun',
    tempC: 13,
    condition: 'rainy',
    humidity: 78,
    windKmh: 21,
    forecast: [
      { day: 'Pzt', tempC: 13, condition: 'rainy' },
      { day: 'Sal', tempC: 12, condition: 'cloudy' },
      { day: 'Çar', tempC: 14, condition: 'sunny' },
      { day: 'Per', tempC: 13, condition: 'cloudy' },
      { day: 'Cum', tempC: 11, condition: 'rainy' },
    ],
  },
  antalya: {
    display: 'Antalya',
    tempC: 20,
    condition: 'sunny',
    humidity: 58,
    windKmh: 12,
    forecast: [
      { day: 'Pzt', tempC: 20, condition: 'sunny' },
      { day: 'Sal', tempC: 21, condition: 'sunny' },
      { day: 'Çar', tempC: 19, condition: 'sunny' },
      { day: 'Per', tempC: 18, condition: 'cloudy' },
      { day: 'Cum', tempC: 20, condition: 'sunny' },
    ],
  },
  bursa: {
    display: 'Bursa',
    tempC: 11,
    condition: 'cloudy',
    humidity: 68,
    windKmh: 14,
    forecast: [
      { day: 'Pzt', tempC: 11, condition: 'cloudy' },
      { day: 'Sal', tempC: 9, condition: 'rainy' },
      { day: 'Çar', tempC: 10, condition: 'cloudy' },
      { day: 'Per', tempC: 13, condition: 'sunny' },
      { day: 'Cum', tempC: 14, condition: 'sunny' },
    ],
  },
  trabzon: {
    display: 'Trabzon',
    tempC: 12,
    condition: 'rainy',
    humidity: 81,
    windKmh: 18,
    forecast: [
      { day: 'Pzt', tempC: 12, condition: 'rainy' },
      { day: 'Sal', tempC: 11, condition: 'rainy' },
      { day: 'Çar', tempC: 13, condition: 'cloudy' },
      { day: 'Per', tempC: 14, condition: 'sunny' },
      { day: 'Cum', tempC: 12, condition: 'cloudy' },
    ],
  },
  dublin: {
    display: 'Dublin',
    tempC: 9,
    condition: 'rainy',
    humidity: 84,
    windKmh: 26,
    forecast: [
      { day: 'Pzt', tempC: 9, condition: 'rainy' },
      { day: 'Sal', tempC: 8, condition: 'windy' },
      { day: 'Çar', tempC: 10, condition: 'cloudy' },
      { day: 'Per', tempC: 9, condition: 'rainy' },
      { day: 'Cum', tempC: 11, condition: 'cloudy' },
    ],
  },
  london: {
    display: 'Londra',
    tempC: 10,
    condition: 'cloudy',
    humidity: 76,
    windKmh: 17,
    forecast: [
      { day: 'Pzt', tempC: 10, condition: 'cloudy' },
      { day: 'Sal', tempC: 9, condition: 'rainy' },
      { day: 'Çar', tempC: 11, condition: 'cloudy' },
      { day: 'Per', tempC: 12, condition: 'sunny' },
      { day: 'Cum', tempC: 10, condition: 'rainy' },
    ],
  },
  tokyo: {
    display: 'Tokyo',
    tempC: 14,
    condition: 'sunny',
    humidity: 52,
    windKmh: 13,
    forecast: [
      { day: 'Pzt', tempC: 14, condition: 'sunny' },
      { day: 'Sal', tempC: 15, condition: 'sunny' },
      { day: 'Çar', tempC: 13, condition: 'cloudy' },
      { day: 'Per', tempC: 12, condition: 'rainy' },
      { day: 'Cum', tempC: 15, condition: 'sunny' },
    ],
  },
};

export function normalizeTurkishFold(raw: string): string {
  return raw
    .replace(/İ/g, 'i')
    .replace(/I/g, 'i')
    .replace(/ı/g, 'i')
    .toLocaleLowerCase('tr-TR')
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^\p{L}\p{N}\s:%./+-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function seededNumber(seed: number, min: number, max: number): number {
  const x = Math.sin(seed) * 10000;
  const frac = x - Math.floor(x);
  return Math.floor(frac * (max - min + 1)) + min;
}

function detectAccent(folded: string, fallback: AccentColor): AccentColor {
  if (/\b(yesil|zumrut|emerald|green)\b/.test(folded)) return 'emerald';
  if (/\b(sari|turuncu|altin|amber|orange|gold)\b/.test(folded)) return 'amber';
  if (/\b(kirmizi|mercan|rose|red|coral)\b/.test(folded)) return 'rose';
  if (/\b(mavi|gokyuzu|turkuaz|cyan|blue)\b/.test(folded)) return 'cyan';
  if (/\b(pembe|mor|eflatun|violet|purple|pink)\b/.test(folded)) return 'violet';
  if (/\b(indigo|lacivert)\b/.test(folded)) return 'indigo';
  return fallback;
}

function findMatchingExistingWidget(
  folded: string,
  existingWidgets: PinnedWidget[],
  explicitTargetId?: string
): PinnedWidget | undefined {
  if (explicitTargetId) {
    const found = existingWidgets.find((w) => w.id === explicitTargetId);
    if (found) return found;
  }
  if (existingWidgets.length === 0) return undefined;

  const typeKeywords: Record<WidgetType, RegExp> = {
    countdown: /\b(geri\s*say\w*|countdown|sinav|final|vize|teslim)\b/,
    todo: /\b(yapil\w*\s*list\w*|yapilacak\w*|todo|gorev\w*)\b/,
    weather: /\b(hava\s*durum\w*|weather|tahmin|sicaklik)\b/,
    currency: /\b(doviz|dolar|euro|kur\b|kuru|currency)\b/,
    note: /\b(not\b|notu|nota|notum\w*|note)\b/,
    clock: /\b(saat\w*|clock|zaman)\b/,
    pomodoro: /\b(pomod\w*|odak\s*sayac\w*|timer)\b/,
    chart: /\b(grafik|grafig\w*|chart|tablo)\b/,
    links: /\b(link\w*|baglanti\w*|kisayol\w*)\b/,
    habit: /\b(aliskanlik\w*|zincir\w*|habit|streak)\b/,
    calculator: /\b(hesap\s*mak\w*|hesaplayic\w*|calculator)\b/,
    pixel_wall: /\b(piksel|sponsor\w*|duvar|reklam)\b/,
  };

  for (const w of existingWidgets) {
    const titleFold = normalizeTurkishFold(w.title);
    if (titleFold.length >= 4 && folded.includes(titleFold)) {
      return w;
    }
  }

  for (const [type, regex] of Object.entries(typeKeywords) as [WidgetType, RegExp][]) {
    if (regex.test(folded)) {
      const candidate = [...existingWidgets].reverse().find((w) => w.type === type);
      if (candidate) return candidate;
    }
  }

  return existingWidgets[existingWidgets.length - 1];
}

function isDeleteIntent(folded: string): boolean {
  return (
    /\b(kutuyu\s*sil|kutusunu\s*sil|sil\b|kaldir\b|yok\s*et|temizle|remove|delete)\b/.test(folded) &&
    !/\b(ekle|olustur|koy|yap)\b/.test(folded)
  );
}

function isUpdateIntent(folded: string, hasExplicitTarget: boolean): boolean {
  if (hasExplicitTarget) return true;
  return /\b(ilerleme\s*cubug\w*|progress\s*bar|guncelle|iyilestir|degistir|buyut|kucult|genislet|daralt|cevir|rengini|madde\s*ekle|tahmin\w*\s*ekle|suresini)\b/.test(
    folded
  );
}

function extractCityFromWeatherIntent(rawIntent: string, folded: string): {
  cityDisplay: string;
  cached?: (typeof CITY_WEATHER_CACHE)[string];
} {
  for (const [key, entry] of Object.entries(CITY_WEATHER_CACHE)) {
    if (folded.includes(key)) {
      return { cityDisplay: entry.display, cached: entry };
    }
  }
  const cleaned = rawIntent
    .replace(
      /\b(hava\s*durumu\w*|5\s*günlük|5\s*gunluk|haftalık|haftalik|tahmin\w*|sıcaklık|sicaklik|ekle|koy|göster|goster|nasıl|nasil|için|icin|canlı|canli)\b/gi,
      ' '
    )
    .replace(/[?!.,:;]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.length >= 2 && cleaned.length <= 36) {
    const titled = cleaned
      .split(' ')
      .map((part) => part.charAt(0).toLocaleUpperCase('tr-TR') + part.slice(1).toLocaleLowerCase('tr-TR'))
      .join(' ');
    return { cityDisplay: titled };
  }
  return { cityDisplay: 'İstanbul', cached: CITY_WEATHER_CACHE.istanbul };
}

function extractCustomTodos(rawIntent: string): string[] | null {
  const colonIdx = rawIntent.indexOf(':');
  if (colonIdx !== -1 && colonIdx < rawIntent.length - 3) {
    const listPart = rawIntent.slice(colonIdx + 1);
    const parts = listPart
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 2);
    if (parts.length >= 2) return parts.slice(0, 12);
  }
  return null;
}

function extractCustomChartSeries(rawIntent: string): { labels: string[]; values: number[] } | null {
  const pairs = [...rawIntent.matchAll(/([A-Za-zÇĞİÖŞÜçğıöşü]{2,18})\s*[:=]?\s*(\d+(?:[.,]\d+)?)/g)];
  const filtered = pairs.filter(
    (m) => !/^(saat|gün|gun|hafta|ay|yıl|yil|grafik|çubuk|cubuk)$/i.test(m[1])
  );
  if (filtered.length >= 2) {
    return {
      labels: filtered.slice(0, 10).map((m) => m[1]),
      values: filtered.slice(0, 10).map((m) => Number(m[2].replace(',', '.'))),
    };
  }
  return null;
}

function applyRefinementToWidget(
  target: PinnedWidget,
  rawIntent: string,
  folded: string,
  refIso: string
): WidgetSpec {
  let w = target.w;
  let h = target.h;
  if (/\b(buyut|genislet|daha\s*buyuk|enlarge|wider)\b/.test(folded)) {
    w = Math.min(12, target.w + 2);
    h = Math.min(6, target.h + 1);
  } else if (/\b(kucult|daralt|daha\s*kucuk|shrink|smaller)\b/.test(folded)) {
    w = Math.max(2, target.w - 1);
    h = Math.max(1, target.h - 1);
  }

  const accent = detectAccent(folded, target.accent);

  switch (target.type) {
    case 'countdown': {
      const p = target.props;
      const wantsProgress =
        /\b(ilerleme\s*cubug\w*|progress|cubuk|yuzde)\b/.test(folded) ? true : p.showProgressBar;
      const daysMatch = folded.match(/(\d+)\s*gun/);
      let targetDate = p.targetDate;
      if (daysMatch) {
        const d = new Date(Date.parse(refIso));
        d.setUTCDate(d.getUTCDate() + Number(daysMatch[1]));
        targetDate = d.toISOString();
      }
      return {
        type: 'countdown',
        title: target.title,
        w: wantsProgress && h < 2 ? Math.max(w, 4) : w,
        h: wantsProgress ? Math.max(h, 2) : h,
        accent,
        props: {
          ...p,
          targetDate,
          startDate: p.startDate || refIso,
          showProgressBar: wantsProgress,
          subtitle: wantsProgress
            ? p.subtitle || 'İlerleme çubuğu aktif · Hedefe kalan süre'
            : p.subtitle,
        },
      };
    }

    case 'todo': {
      const p = target.props;
      const quoted = rawIntent.match(/["'“”]([^"'“”]+)["'“”]/);
      const addMatch = rawIntent.match(/(?:listeye|yapılacaklara|yapilacaklara)\s+(.+?)\s+ekle/i);
      const newItemText = quoted?.[1]?.trim() || addMatch?.[1]?.trim();
      const items = newItemText
        ? [
            ...p.items,
            {
              id: `todo-${p.items.length + 1}`,
              text: newItemText,
              done: false,
              priority: /\b(acil|onemli|kritik)\b/.test(folded) ? ('high' as const) : ('normal' as const),
            },
          ]
        : p.items;
      return {
        type: 'todo',
        title: target.title,
        w,
        h: items.length > 4 ? Math.max(h, 3) : h,
        accent,
        props: {
          items,
          showProgress: true,
        },
      };
    }

    case 'weather': {
      const p = target.props;
      const showForecast =
        /\b(tahmin\w*|5\s*gun\w*|haftalik|detay\w*|forecast)\b/.test(folded)
          ? true
          : p.showForecast;
      return {
        type: 'weather',
        title: target.title,
        w: showForecast ? Math.max(w, 4) : w,
        h: showForecast ? Math.max(h, 2) : h,
        accent,
        props: {
          ...p,
          showForecast,
        },
      };
    }

    case 'pomodoro': {
      const p = target.props;
      const minMatch = folded.match(/(\d+)\s*(?:dk|dakika|min)/);
      const workMinutes = minMatch
        ? Math.min(180, Math.max(1, Number(minMatch[1])))
        : p.workMinutes;
      return {
        type: 'pomodoro',
        title: target.title,
        w,
        h,
        accent,
        props: {
          ...p,
          workMinutes,
        },
      };
    }

    case 'chart': {
      const p = target.props;
      let chartType = p.chartType;
      if (/\b(cizgi|line)\b/.test(folded)) chartType = 'line';
      else if (/\b(halka|pasta|donut|pie)\b/.test(folded)) chartType = 'donut';
      else if (/\b(cubuk|sutun|bar)\b/.test(folded)) chartType = 'bar';
      return {
        type: 'chart',
        title: target.title,
        w,
        h,
        accent,
        props: {
          ...p,
          chartType,
        },
      };
    }

    case 'note': {
      const p = target.props;
      const appended = rawIntent.trim();
      return {
        type: 'note',
        title: target.title,
        w,
        h,
        accent,
        props: {
          ...p,
          bullets: [...p.bullets, appended].slice(0, 10),
        },
      };
    }

    default: {
      return {
        type: target.type,
        title: target.title,
        w,
        h,
        accent,
        props: target.props,
      } as WidgetSpec;
    }
  }
}

function parseTargetDateFromIntent(folded: string, refIso: string): string {
  const baseMs = Date.parse(refIso);
  const isoMatch = folded.match(/\b(202\d)-(\d{2})-(\d{2})\b/);
  if (isoMatch) {
    return new Date(`${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}T09:00:00.000Z`).toISOString();
  }

  const daysAhead = folded.match(/(\d+)\s*gun\s*sonra/);
  if (daysAhead) {
    const d = new Date(baseMs);
    d.setUTCDate(d.getUTCDate() + Number(daysAhead[1]));
    return d.toISOString();
  }

  const monthMap: Record<string, number> = {
    ocak: 0,
    subat: 1,
    mart: 2,
    nisan: 3,
    mayis: 4,
    haziran: 5,
    temmuz: 6,
    agustos: 7,
    eylul: 8,
    ekim: 9,
    kasim: 10,
    aralik: 11,
  };

  for (const [mName, mIdx] of Object.entries(monthMap)) {
    const mRegex = new RegExp(`\\b(\\d{1,2})\\s+${mName}(?:\\s+(202\\d))?\\b`);
    const match = folded.match(mRegex);
    if (match) {
      const day = Number(match[1]);
      const refDate = new Date(baseMs);
      let year = match[2] ? Number(match[2]) : refDate.getUTCFullYear();
      const candidate = Date.UTC(year, mIdx, day, 9, 0, 0);
      if (!match[2] && candidate <= baseMs) {
        year += 1;
      }
      return new Date(Date.UTC(year, mIdx, day, 9, 0, 0)).toISOString();
    }
  }

  if (/\b(yilbasi|yeni\s*yil)\b/.test(folded)) {
    const refYear = new Date(baseMs).getUTCFullYear();
    return new Date(Date.UTC(refYear + 1, 0, 1, 0, 0, 0)).toISOString();
  }

  if (/\b(odev|teslim)\b/.test(folded)) {
    const refYear = new Date(baseMs).getUTCFullYear();
    const dec24 = Date.UTC(refYear, 11, 24, 20, 59, 0);
    if (dec24 > baseMs) return new Date(dec24).toISOString();
  }

  const refD = new Date(baseMs);
  return new Date(
    Date.UTC(refD.getUTCFullYear(), refD.getUTCMonth(), refD.getUTCDate() + 27, 9, 0, 0)
  ).toISOString();
}

export function compileIntentDeterministic(
  rawIntent: string,
  existingWidgets: PinnedWidget[] = [],
  options: CompileOptions = {}
): IntentDecision {
  const refIso = options.referenceTime || '2026-12-19T15:00:00.000Z';
  const seed = options.seed ?? 42;
  const trimmed = (rawIntent || '').trim();

  if (!trimmed) {
    throw new Error('Lütfen tuvalde görmek istediğiniz kutuyu kısaca yazın veya söyleyin.');
  }
  if (trimmed.length > 600) {
    throw new Error('İstek metni çok uzun (maksimum 600 karakter). Lütfen daha öz ifade edin.');
  }

  const folded = normalizeTurkishFold(trimmed);
  if (!folded) {
    throw new Error('Geçerli bir niyet ifadesi algılanamadı.');
  }

  if (existingWidgets.length > 0 && isDeleteIntent(folded)) {
    const target = findMatchingExistingWidget(folded, existingWidgets, options.explicitTargetId);
    if (target) {
      return {
        action: 'delete',
        targetWidgetId: target.id,
        explanation: `"${target.title}" kutusunu tuvalden kaldırmak istiyor musunuz?`,
      };
    }
  }

  if (existingWidgets.length > 0 && isUpdateIntent(folded, Boolean(options.explicitTargetId))) {
    const target = findMatchingExistingWidget(folded, existingWidgets, options.explicitTargetId);
    if (target) {
      const updatedSpec = applyRefinementToWidget(target, trimmed, folded, refIso);
      const res = validateIntentDecision({
        action: 'update',
        targetWidgetId: target.id,
        explanation: `"${target.title}" kutusu isteğinize göre güncellendi. Değişikliği saklayayım mı?`,
        widget: updatedSpec,
      });
      if (!res.ok) throw new Error(res.error);
      return res.data;
    }
  }

  let spec: WidgetSpec;

  // A) COUNTDOWN
  if (
    /\b(geri\s*say\w*|countdown|kalan\s*sure|sinav\w*|final\w*|mezuniyet|yilbasi)\b/.test(folded) &&
    !/\b(hesap\w*|ortalama|gecme\s*not\w*)\b/.test(folded)
  ) {
    const wantsProgress = /\b(ilerleme\s*cubug\w*|progress|cubuk)\b/.test(folded);
    const isFinal = /\b(final)\b/.test(folded);
    const isOdev = /\b(odev|teslim)\b/.test(folded);
    const title = isFinal
      ? 'Final Sınavı Geri Sayım'
      : isOdev
      ? 'YZM301 Ödev Teslim Geri Sayım'
      : 'Hedef Geri Sayım';
    spec = {
      type: 'countdown',
      title,
      w: 4,
      h: 2,
      accent: detectAccent(folded, 'amber'),
      props: {
        targetDate: parseTargetDateFromIntent(folded, refIso),
        startDate: refIso,
        showProgressBar: wantsProgress,
        subtitle: isFinal
          ? 'YZM301 · Yazılım Mühendisliği Final Dönemi'
          : 'Hedef tarihe kalan süre',
      },
    };
  }
  // B) WEATHER (Live Open-Meteo backed for any city!)
  else if (/\b(hava\s*durum\w*|weather|sicaklik|yagmur|gunesli|meteoroloji|derece)\b/.test(folded)) {
    const { cityDisplay, cached } = extractCityFromWeatherIntent(trimmed, folded);
    const fallback = cached || CITY_WEATHER_CACHE.istanbul;
    const showForecast = /\b(5\s*gun\w*|tahmin\w*|haftalik|detay\w*|forecast)\b/.test(folded);
    spec = {
      type: 'weather',
      title: `${cityDisplay} Hava Durumu`,
      w: showForecast ? 4 : 3,
      h: 2,
      accent: detectAccent(folded, 'cyan'),
      props: {
        city: cityDisplay,
        tempC: fallback.tempC,
        condition: fallback.condition,
        humidity: fallback.humidity,
        windKmh: fallback.windKmh,
        showForecast,
        forecast: fallback.forecast,
      },
    };
  }
  // C) LIVE CURRENCY / EXCHANGE RATES
  else if (
    /\b(doviz|dolar\s*kur\w*|euro\s*kur\w*|canli\s*kur\w*|dolar\s*kac|exchange\s*rate|usd\s*try|eur\s*try|sterlin)\b/.test(
      folded
    )
  ) {
    const baseCurrency = /\b(euro|eur)\b/.test(folded)
      ? 'EUR'
      : /\b(sterlin|gbp)\b/.test(folded)
      ? 'GBP'
      : 'USD';
    spec = {
      type: 'currency',
      title: 'Canlı Döviz & Kur Takibi',
      w: 4,
      h: 2,
      accent: detectAccent(folded, 'emerald'),
      props: {
        baseCurrency,
        amount: 100,
        usdTry: 35.25,
        eurTry: 37.1,
        gbpTry: 44.6,
      },
    };
  }
  // D) TODO LIST
  else if (/\b(yapil\w*|todo|to\s*do|gorev\w*|listem|is\s*listesi|checklist|planim)\b/.test(folded)) {
    const customList = extractCustomTodos(trimmed);
    const isStudy = /\b(ders|sinav|calisma|okul|odev)\b/.test(folded);
    const items = customList
      ? customList.map((txt, idx) => ({
          id: `todo-${idx + 1}`,
          text: txt,
          done: false,
          priority: idx === 0 ? ('high' as const) : ('normal' as const),
        }))
      : isStudy
      ? [
          { id: 'todo-1', text: 'Metamorfik test slaytlarını tekrar et', done: false, priority: 'high' as const },
          { id: 'todo-2', text: 'Golden set (golden.json) doğrulamasını çalıştır', done: true, priority: 'normal' as const },
          { id: 'todo-3', text: 'FDE başvuru videosunu YouTube liste dışı yükle', done: false, priority: 'high' as const },
        ]
      : [
          { id: 'todo-1', text: 'Senin Tuvalin canlı yayın linkini doğrula', done: false, priority: 'high' as const },
          { id: 'todo-2', text: '1-3 dakikalık demo videosunu kaydet', done: false, priority: 'high' as const },
          { id: 'todo-3', text: 'Teslim formunu gizli sekmede kontrol et', done: false, priority: 'normal' as const },
        ];
    spec = {
      type: 'todo',
      title: isStudy ? 'Ders & Sınav Yapılacaklar' : 'Bugünkü Yapılacaklarım',
      w: 4,
      h: 3,
      accent: detectAccent(folded, 'emerald'),
      props: {
        items,
        showProgress: true,
      },
    };
  }
  // E) POMODORO
  else if (/\b(pomod\w*|odak\w*|kronometre|calisma\s*sayac\w*|focus\s*timer|25\s*dk)\b/.test(folded)) {
    const minMatch = folded.match(/(\d+)\s*(?:dk|dakika|min)/);
    const workMinutes = minMatch ? Math.min(180, Math.max(1, Number(minMatch[1]))) : 25;
    spec = {
      type: 'pomodoro',
      title: 'Derin Odak (Pomodoro)',
      w: 3,
      h: 2,
      accent: detectAccent(folded, 'rose'),
      props: {
        workMinutes,
        breakMinutes: workMinutes >= 45 ? 10 : 5,
        goalSessions: 4,
        taskLabel: 'AI-Native Geliştirme & Odak',
      },
    };
  }
  // F) CLOCK
  else if (
    /\b(saat\w*|clock|dunya\s*saati|timezone|zaman\s*dilimi)\b/.test(folded) &&
    !/\b(grafi\w*|chart|istatistik)\b/.test(folded)
  ) {
    let timezone = 'Europe/Istanbul';
    let cityLabel = 'İstanbul';
    if (/\b(tokyo|japonya)\b/.test(folded)) {
      timezone = 'Asia/Tokyo';
      cityLabel = 'Tokyo';
    } else if (/\b(londra|london)\b/.test(folded)) {
      timezone = 'Europe/London';
      cityLabel = 'Londra';
    } else if (/\b(dublin|irlanda)\b/.test(folded)) {
      timezone = 'Europe/Dublin';
      cityLabel = 'Dublin';
    } else if (/\b(new\s*york|amerika|abd)\b/.test(folded)) {
      timezone = 'America/New_York';
      cityLabel = 'New York';
    } else if (/\b(berlin|almanya)\b/.test(folded)) {
      timezone = 'Europe/Berlin';
      cityLabel = 'Berlin';
    } else if (/\b(utc)\b/.test(folded)) {
      timezone = 'UTC';
      cityLabel = 'UTC';
    }
    spec = {
      type: 'clock',
      title: `${cityLabel} Canlı Saat`,
      w: 3,
      h: 2,
      accent: detectAccent(folded, 'violet'),
      props: {
        timezone,
        cityLabel,
        format24h: true,
        showSeconds: true,
        showDate: true,
      },
    };
  }
  // G) CHART
  else if (/\b(grafi\w*|chart|istatistik|harca\w*|butce\s*dagilim\w*|calisma\s*saat\w*)\b/.test(folded)) {
    const customSeries = extractCustomChartSeries(trimmed);
    const isBudget = /\b(butce|harcama|gider|maliyet|para|tl|dolar)\b/.test(folded);
    const chartType: 'bar' | 'line' | 'donut' = /\b(cizgi|line)\b/.test(folded)
      ? 'line'
      : /\b(pasta|halka|donut|dagilim)\b/.test(folded)
      ? 'donut'
      : 'bar';
    spec = {
      type: 'chart',
      title: customSeries
        ? 'Özel Veri Grafiği'
        : isBudget
        ? 'Aylık Bütçe Dağılımı'
        : 'Haftalık Odak Saatleri',
      w: 4,
      h: 2,
      accent: detectAccent(folded, 'amber'),
      props: customSeries
        ? {
            chartType,
            labels: customSeries.labels,
            values: customSeries.values,
            unit: isBudget ? '₺' : '',
          }
        : isBudget
        ? {
            chartType,
            labels: ['Kira', 'Gıda', 'Kitap/AI', 'Ulaşım', 'Birikim'],
            values: [45, 25, 12, 8, 10],
            unit: '%',
          }
        : {
            chartType,
            labels: ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'],
            values: [3.5, 4.0, 5.5, 4.5, 6.0, 3.0, 2.5],
            unit: 'saat',
          },
    };
  }
  // H) LINKS
  else if (/\b(link\w*|baglanti\w*|kisayol\w*|yer\s*im\w*|bookmark\w*|github|kaynaklar)\b/.test(folded)) {
    const urlMatches = [...trimmed.matchAll(/https?:\/\/[^\s,;]+/gi)]
      .map((m) => m[0])
      .filter(isSafeHttpUrl);
    spec = {
      type: 'links',
      title: 'Hızlı Geliştirici Bağlantıları',
      w: 3,
      h: 2,
      accent: detectAccent(folded, 'cyan'),
      props: {
        links:
          urlMatches.length > 0
            ? urlMatches.map((u, idx) => ({
                label: new URL(u).hostname.replace(/^www\./, '') || `Bağlantı ${idx + 1}`,
                url: u,
                description: u,
              }))
            : [
                {
                  label: 'GitHub Profilim',
                  url: 'https://github.com/Arda-ERDEM',
                  description: 'Açık kaynak projeler ve repolar',
                },
                {
                  label: 'FDE İş İlanları (Indeed)',
                  url: 'https://tr.indeed.com/q-forward-deployed-is-ilanlari.html',
                  description: 'Forward Deployed Engineer fırsatları',
                },
                {
                  label: 'YZM301 Teslim Formu',
                  url: 'https://forms.gle/f16vjfiVSrNJi1ph6',
                  description: 'Ödev ve bonus teslim matrisi',
                },
              ],
      },
    };
  }
  // I) HABIT TRACKER
  else if (
    /\b(aliskanlik\w*|zincir\w*|habit|streak|su\s*ic\w*|spor|egzersiz|okuma\s*takib\w*)\b/.test(folded)
  ) {
    const isWater = /\b(su\b|litre)\b/.test(folded);
    const isCode = /\b(kod|commit|github|algoritma)\b/.test(folded);
    spec = {
      type: 'habit',
      title: isWater
        ? 'Günlük Su İçme Zinciri'
        : isCode
        ? 'Her Gün Commit Zinciri'
        : 'Alışkanlık Takipçisi',
      w: 4,
      h: 2,
      accent: detectAccent(folded, 'emerald'),
      props: {
        habitName: isWater
          ? '2.5 Litre Su Hedefi'
          : isCode
          ? 'Günlük Kod & Test Pratiği'
          : 'Zinciri Kırma',
        targetText: '7 günlük seri hedefi',
        days: [true, true, true, true, false, false, false],
        streak: 4,
      },
    };
  }
  // J) CALCULATOR
  else if (
    /\b(hesap\s*mak\w*|hesaplayic\w*|calculator|vize\s*final|not\s*hesap\w*|ortalama\s*hesap\w*|kur\s*hesap\w*|vki|bmi)\b/.test(
      folded
    )
  ) {
    const isGrade = /\b(vize|final|not|gecme|ortalama|ders)\b/.test(folded);
    const isCurrency = /\b(kur|dolar|euro|doviz|butce)\b/.test(folded);
    const isBmi = /\b(bmi|vki|kilo|boy)\b/.test(folded);
    const vizeMatch = folded.match(/vize\s*%?\s*(\d{2})/);
    const vizeWeight = vizeMatch ? Math.min(90, Math.max(10, Number(vizeMatch[1]))) : 40;
    spec = {
      type: 'calculator',
      title: isGrade
        ? 'Kişisel Vize-Final Hesaplayıcı'
        : isCurrency
        ? 'Döviz & Maliyet Hesaplayıcı'
        : isBmi
        ? 'VKİ Sağlık Hesaplayıcı'
        : 'Akıllı Hesap Makinesi',
      w: 3,
      h: 3,
      accent: detectAccent(folded, 'violet'),
      props: {
        mode: isGrade ? 'grade' : isCurrency ? 'budget' : isBmi ? 'bmi' : 'standard',
        vizeWeight,
        finalWeight: 100 - vizeWeight,
        passScore: 50,
        currencyRate: 35.25,
      },
    };
  }
  // K) PIXEL WALL
  else if (
    /\b(piksel|sponsor\w*|reklam\s*alani|million\s*dollar|kiralik\s*duvar|vitrin|gelir\s*modeli)\b/.test(
      folded
    )
  ) {
    spec = {
      type: 'pixel_wall',
      title: 'Mikro-Sponsorluk Piksel Vitrini',
      w: 4,
      h: 2,
      accent: detectAccent(folded, 'amber'),
      props: {
        slotLabel: 'Alex Tew & Shayla Wolfe İlhamlı Kiralık Kutu',
        pricePerBlock: 25,
        currency: 'USD',
        sponsorName: 'Açık FDE Portföy Vitrini',
        sponsorUrl: 'https://github.com/Arda-ERDEM',
        occupiedBlocks: seededNumber(seed, 18, 42),
        totalBlocks: 100,
      },
    };
  }
  // L) SMART NOTE
  else {
    const cleanContent =
      trimmed.replace(/^(not\s*ekle|not\s*al|yaz|ekle)\s*[:;-]?\s*/i, '').trim() || trimmed;
    spec = {
      type: 'note',
      title: cleanContent.length <= 36 ? cleanContent : 'Kişisel Hızlı Not',
      w: 3,
      h: 2,
      accent: detectAccent(folded, 'violet'),
      props: {
        content: cleanContent,
        bullets: ['Niyetten otomatik yapılandırıldı', 'Kart üzerinden doğrudan düzenlenebilir'],
        tag: 'Not',
      },
    };
  }

  const decision: IntentDecision = {
    action: 'create',
    explanation: `"${spec.title}" (${spec.type}) kutusu hazırlandı. Tuvale sabitleyip saklayayım mı?`,
    widget: spec,
  };

  const validated = validateIntentDecision(decision);
  if (!validated.ok) {
    throw new Error(validated.error);
  }
  return validated.data;
}
