export const WIDGET_TYPES = [
  'countdown',
  'todo',
  'weather',
  'currency',
  'note',
  'clock',
  'pomodoro',
  'chart',
  'links',
  'habit',
  'calculator',
  'pixel_wall',
] as const;

export type WidgetType = (typeof WIDGET_TYPES)[number];

export const ACCENT_COLORS = [
  'amber',
  'emerald',
  'rose',
  'cyan',
  'violet',
  'indigo',
] as const;

export type AccentColor = (typeof ACCENT_COLORS)[number];

export type WeatherCondition = 'sunny' | 'cloudy' | 'rainy' | 'snowy' | 'windy';

export interface CountdownProps {
  targetDate: string; // ISO-8601
  startDate?: string; // ISO-8601
  showProgressBar: boolean;
  subtitle?: string;
}

export interface TodoItem {
  id: string;
  text: string;
  done: boolean;
  priority?: 'normal' | 'high';
}

export interface TodoProps {
  items: TodoItem[];
  showProgress: boolean;
}

export interface WeatherForecastDay {
  day: string;
  tempC: number;
  condition: WeatherCondition;
}

export interface WeatherProps {
  city: string;
  tempC: number;
  condition: WeatherCondition;
  humidity: number;
  windKmh: number;
  showForecast: boolean;
  forecast: WeatherForecastDay[];
}

export interface CurrencyProps {
  baseCurrency: 'USD' | 'EUR' | 'GBP';
  amount: number;
  usdTry: number;
  eurTry: number;
  gbpTry: number;
}

export interface NoteProps {
  content: string;
  bullets: string[];
  tag?: string;
}

export interface ClockProps {
  timezone: string;
  cityLabel: string;
  format24h: boolean;
  showSeconds: boolean;
  showDate: boolean;
}

export interface PomodoroProps {
  workMinutes: number;
  breakMinutes: number;
  goalSessions: number;
  taskLabel: string;
}

export interface ChartProps {
  chartType: 'bar' | 'line' | 'donut';
  labels: string[];
  values: number[];
  unit: string;
}

export interface LinkItem {
  label: string;
  url: string;
  description?: string;
}

export interface LinksProps {
  links: LinkItem[];
}

export interface HabitProps {
  habitName: string;
  targetText: string;
  days: boolean[];
  streak: number;
}

export interface CalculatorProps {
  mode: 'standard' | 'grade' | 'budget' | 'bmi';
  vizeWeight: number;
  finalWeight: number;
  passScore: number;
  currencyRate: number;
}

export interface PixelWallProps {
  slotLabel: string;
  pricePerBlock: number;
  currency: 'USD' | 'TRY';
  sponsorName: string;
  sponsorUrl?: string;
  occupiedBlocks: number;
  totalBlocks: number;
}

export type WidgetPropsMap = {
  countdown: CountdownProps;
  todo: TodoProps;
  weather: WeatherProps;
  currency: CurrencyProps;
  note: NoteProps;
  clock: ClockProps;
  pomodoro: PomodoroProps;
  chart: ChartProps;
  links: LinksProps;
  habit: HabitProps;
  calculator: CalculatorProps;
  pixel_wall: PixelWallProps;
};

export interface WidgetSpecBase<T extends WidgetType> {
  type: T;
  title: string;
  w: number; // grid columns (1..12)
  h: number; // grid rows (1..6)
  accent: AccentColor;
  props: WidgetPropsMap[T];
}

export type WidgetSpec = {
  [K in WidgetType]: WidgetSpecBase<K>;
}[WidgetType];

export type PinnedWidget = {
  [K in WidgetType]: WidgetSpecBase<K> & {
    id: string;
    x: number;
    y: number;
    pinnedAt: string;
    updatedAt: string;
    sourceIntent: string;
  };
}[WidgetType];

export type IntentAction = 'create' | 'update' | 'delete';

export interface IntentDecision {
  action: IntentAction;
  targetWidgetId?: string;
  explanation: string;
  widget?: WidgetSpec;
}

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

const WEATHER_CONDITIONS: readonly WeatherCondition[] = [
  'sunny',
  'cloudy',
  'rainy',
  'snowy',
  'windy',
];

export function isSafeHttpUrl(rawUrl: string): boolean {
  if (typeof rawUrl !== 'string' || rawUrl.trim().length === 0 || rawUrl.length > 500) {
    return false;
  }
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function sanitizeText(val: unknown, maxLen = 400): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, maxLen);
}

export function extractJsonObject(raw: string): ValidationResult<unknown> {
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    return { ok: false, error: 'Model boş bir yanıt döndürdü.' };
  }
  const trimmed = raw.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;

  try {
    return { ok: true, data: JSON.parse(candidate) };
  } catch {
    const firstBrace = candidate.indexOf('{');
    const lastBrace = candidate.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return { ok: true, data: JSON.parse(candidate.slice(firstBrace, lastBrace + 1)) };
      } catch {
        return { ok: false, error: 'Model çıktısı geçerli bir JSON şeması değil.' };
      }
    }
    return { ok: false, error: 'Model çıktısı JSON formatında ayrıştırılamadı.' };
  }
}

export function validateWidgetSpec(input: unknown): ValidationResult<WidgetSpec> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, error: 'Kutu tanımı (widget) geçerli bir JSON nesnesi değil.' };
  }

  const obj = input as Record<string, unknown>;
  const rawType = obj.type;

  if (typeof rawType !== 'string' || !(WIDGET_TYPES as readonly string[]).includes(rawType)) {
    return {
      ok: false,
      error: `Desteklenmeyen kutu türü: "${String(rawType)}". İzin verilen katalog türleri: ${WIDGET_TYPES.join(', ')}.`,
    };
  }
  const type = rawType as WidgetType;

  const title = sanitizeText(obj.title, 90);
  if (!title) {
    return { ok: false, error: 'Kutu başlığı (title) boş olamaz.' };
  }

  const rawW = Number(obj.w);
  const rawH = Number(obj.h);
  if (!Number.isFinite(rawW) || !Number.isFinite(rawH) || rawW < 1 || rawW > 12 || rawH < 1 || rawH > 6) {
    return {
      ok: false,
      error: `Geçersiz kutu boyutu (w=${String(obj.w)}, h=${String(obj.h)}). w: 1..12, h: 1..6 aralığında olmalıdır.`,
    };
  }
  const w = Math.round(rawW);
  const h = Math.round(rawH);

  const rawAccent = typeof obj.accent === 'string' ? obj.accent : 'amber';
  const accent: AccentColor = (ACCENT_COLORS as readonly string[]).includes(rawAccent)
    ? (rawAccent as AccentColor)
    : 'amber';

  const rawProps =
    obj.props && typeof obj.props === 'object' && !Array.isArray(obj.props)
      ? (obj.props as Record<string, unknown>)
      : {};

  switch (type) {
    case 'countdown': {
      const targetStr = sanitizeText(rawProps.targetDate ?? obj.target, 64);
      const parsedTarget = Date.parse(targetStr);
      if (!targetStr || Number.isNaN(parsedTarget)) {
        return { ok: false, error: 'Geri sayım kutusu için geçerli bir ISO tarih (targetDate) zorunludur.' };
      }
      const startStr = sanitizeText(rawProps.startDate, 64);
      const validStart = startStr && !Number.isNaN(Date.parse(startStr)) ? startStr : undefined;
      const props: CountdownProps = {
        targetDate: new Date(parsedTarget).toISOString(),
        ...(validStart ? { startDate: new Date(Date.parse(validStart)).toISOString() } : {}),
        showProgressBar: Boolean(rawProps.showProgressBar),
        ...(rawProps.subtitle ? { subtitle: sanitizeText(rawProps.subtitle, 120) } : {}),
      };
      return { ok: true, data: { type, title, w, h, accent, props } };
    }

    case 'todo': {
      if (!Array.isArray(rawProps.items)) {
        return { ok: false, error: 'Yapılacaklar kutusu için items dizisi zorunludur.' };
      }
      const items: TodoItem[] = rawProps.items
        .map((item, idx): TodoItem | null => {
          if (typeof item === 'string') {
            const text = sanitizeText(item, 160);
            return text ? { id: `todo-${idx + 1}`, text, done: false, priority: 'normal' } : null;
          }
          if (item && typeof item === 'object') {
            const rec = item as Record<string, unknown>;
            const text = sanitizeText(rec.text, 160);
            if (!text) return null;
            return {
              id: sanitizeText(rec.id, 40) || `todo-${idx + 1}`,
              text,
              done: Boolean(rec.done),
              priority: rec.priority === 'high' ? 'high' : 'normal',
            };
          }
          return null;
        })
        .filter((x): x is TodoItem => x !== null)
        .slice(0, 25);

      return {
        ok: true,
        data: {
          type,
          title,
          w,
          h,
          accent,
          props: {
            items,
            showProgress: rawProps.showProgress !== undefined ? Boolean(rawProps.showProgress) : true,
          },
        },
      };
    }

    case 'weather': {
      const city = sanitizeText(rawProps.city, 60);
      if (!city) {
        return { ok: false, error: 'Hava durumu kutusu için şehir (city) alanı zorunludur.' };
      }
      const tempC = Number.isFinite(Number(rawProps.tempC)) ? Math.round(Number(rawProps.tempC)) : 14;
      const condRaw = String(rawProps.condition || 'sunny');
      const condition: WeatherCondition = (WEATHER_CONDITIONS as readonly string[]).includes(condRaw)
        ? (condRaw as WeatherCondition)
        : 'sunny';
      const humidity = Number.isFinite(Number(rawProps.humidity))
        ? Math.min(100, Math.max(0, Math.round(Number(rawProps.humidity))))
        : 60;
      const windKmh = Number.isFinite(Number(rawProps.windKmh))
        ? Math.min(200, Math.max(0, Math.round(Number(rawProps.windKmh))))
        : 14;
      const forecastRaw = Array.isArray(rawProps.forecast) ? rawProps.forecast : [];
      const forecast: WeatherForecastDay[] = forecastRaw
        .map((f): WeatherForecastDay | null => {
          if (!f || typeof f !== 'object') return null;
          const rec = f as Record<string, unknown>;
          const day = sanitizeText(rec.day, 20);
          if (!day) return null;
          const cRaw = String(rec.condition || condition);
          return {
            day,
            tempC: Number.isFinite(Number(rec.tempC)) ? Math.round(Number(rec.tempC)) : tempC,
            condition: (WEATHER_CONDITIONS as readonly string[]).includes(cRaw)
              ? (cRaw as WeatherCondition)
              : condition,
          };
        })
        .filter((x): x is WeatherForecastDay => x !== null)
        .slice(0, 5);

      return {
        ok: true,
        data: {
          type,
          title,
          w,
          h,
          accent,
          props: {
            city,
            tempC,
            condition,
            humidity,
            windKmh,
            showForecast: Boolean(rawProps.showForecast),
            forecast,
          },
        },
      };
    }

    case 'currency': {
      const baseRaw = String(rawProps.baseCurrency || 'USD').toUpperCase();
      const baseCurrency: CurrencyProps['baseCurrency'] =
        baseRaw === 'EUR' || baseRaw === 'GBP' ? baseRaw : 'USD';
      const amount = Number.isFinite(Number(rawProps.amount))
        ? Math.max(1, Number(rawProps.amount))
        : 100;
      return {
        ok: true,
        data: {
          type,
          title,
          w,
          h,
          accent,
          props: {
            baseCurrency,
            amount,
            usdTry: Number.isFinite(Number(rawProps.usdTry)) ? Number(rawProps.usdTry) : 35.25,
            eurTry: Number.isFinite(Number(rawProps.eurTry)) ? Number(rawProps.eurTry) : 37.1,
            gbpTry: Number.isFinite(Number(rawProps.gbpTry)) ? Number(rawProps.gbpTry) : 44.6,
          },
        },
      };
    }

    case 'note': {
      const content = sanitizeText(rawProps.content, 1200);
      const bullets = Array.isArray(rawProps.bullets)
        ? rawProps.bullets.map((b) => sanitizeText(b, 180)).filter(Boolean).slice(0, 12)
        : [];
      if (!content && bullets.length === 0) {
        return { ok: false, error: 'Not kutusu en az bir metin (content) veya madde (bullets) içermelidir.' };
      }
      return {
        ok: true,
        data: {
          type,
          title,
          w,
          h,
          accent,
          props: {
            content,
            bullets,
            ...(rawProps.tag ? { tag: sanitizeText(rawProps.tag, 32) } : {}),
          },
        },
      };
    }

    case 'clock': {
      const timezone = sanitizeText(rawProps.timezone, 64) || 'Europe/Istanbul';
      try {
        Intl.DateTimeFormat('tr-TR', { timeZone: timezone });
      } catch {
        return { ok: false, error: `Geçersiz saat dilimi (timezone): "${timezone}".` };
      }
      return {
        ok: true,
        data: {
          type,
          title,
          w,
          h,
          accent,
          props: {
            timezone,
            cityLabel: sanitizeText(rawProps.cityLabel, 48) || 'İstanbul',
            format24h: rawProps.format24h !== undefined ? Boolean(rawProps.format24h) : true,
            showSeconds: rawProps.showSeconds !== undefined ? Boolean(rawProps.showSeconds) : true,
            showDate: rawProps.showDate !== undefined ? Boolean(rawProps.showDate) : true,
          },
        },
      };
    }

    case 'pomodoro': {
      const workMinutes = Number.isFinite(Number(rawProps.workMinutes))
        ? Math.min(180, Math.max(1, Math.round(Number(rawProps.workMinutes))))
        : 25;
      const breakMinutes = Number.isFinite(Number(rawProps.breakMinutes))
        ? Math.min(60, Math.max(1, Math.round(Number(rawProps.breakMinutes))))
        : 5;
      const goalSessions = Number.isFinite(Number(rawProps.goalSessions))
        ? Math.min(16, Math.max(1, Math.round(Number(rawProps.goalSessions))))
        : 4;
      return {
        ok: true,
        data: {
          type,
          title,
          w,
          h,
          accent,
          props: {
            workMinutes,
            breakMinutes,
            goalSessions,
            taskLabel: sanitizeText(rawProps.taskLabel, 80) || 'Derin Odak Oturumu',
          },
        },
      };
    }

    case 'chart': {
      if (!Array.isArray(rawProps.labels) || !Array.isArray(rawProps.values)) {
        return { ok: false, error: 'Grafik kutusu için labels ve values dizileri zorunludur.' };
      }
      const len = Math.min(rawProps.labels.length, rawProps.values.length, 12);
      if (len < 2) {
        return { ok: false, error: 'Grafik kutusu en az 2 veri noktası içermelidir.' };
      }
      const labels: string[] = [];
      const values: number[] = [];
      for (let i = 0; i < len; i++) {
        const lbl = sanitizeText(rawProps.labels[i], 32) || `#${i + 1}`;
        const val = Number(rawProps.values[i]);
        if (!Number.isFinite(val)) {
          return { ok: false, error: 'Grafik değerleri (values) sayısal olmalıdır.' };
        }
        labels.push(lbl);
        values.push(Number(val.toFixed(2)));
      }
      const rawChartType = String(rawProps.chartType || 'bar');
      const chartType: 'bar' | 'line' | 'donut' =
        rawChartType === 'line' || rawChartType === 'donut' ? rawChartType : 'bar';

      return {
        ok: true,
        data: {
          type,
          title,
          w,
          h,
          accent,
          props: {
            chartType,
            labels,
            values,
            unit: sanitizeText(rawProps.unit, 20),
          },
        },
      };
    }

    case 'links': {
      if (!Array.isArray(rawProps.links) || rawProps.links.length === 0) {
        return { ok: false, error: 'Bağlantılar kutusu en az bir geçerli bağlantı içermelidir.' };
      }
      const links: LinkItem[] = [];
      for (const item of rawProps.links.slice(0, 12)) {
        if (!item || typeof item !== 'object') continue;
        const rec = item as Record<string, unknown>;
        const label = sanitizeText(rec.label, 60);
        const url = typeof rec.url === 'string' ? rec.url.trim() : '';
        if (!label || !isSafeHttpUrl(url)) {
          return {
            ok: false,
            error: `Güvenlik ve örtük kahin kuralı ihlali: "${url}" geçerli bir http/https bağlantısı değil.`,
          };
        }
        links.push({
          label,
          url,
          ...(rec.description ? { description: sanitizeText(rec.description, 100) } : {}),
        });
      }
      if (links.length === 0) {
        return { ok: false, error: 'Geçerli hiçbir bağlantı bulunamadı.' };
      }
      return { ok: true, data: { type, title, w, h, accent, props: { links } } };
    }

    case 'habit': {
      const habitName = sanitizeText(rawProps.habitName, 70) || title;
      const daysRaw = Array.isArray(rawProps.days) ? rawProps.days : [];
      const days = Array.from({ length: 7 }, (_, i) => Boolean(daysRaw[i]));
      const streak = Number.isFinite(Number(rawProps.streak))
        ? Math.max(0, Math.round(Number(rawProps.streak)))
        : days.filter(Boolean).length;
      return {
        ok: true,
        data: {
          type,
          title,
          w,
          h,
          accent,
          props: {
            habitName,
            targetText: sanitizeText(rawProps.targetText, 80) || 'Her gün düzenli tamamla',
            days,
            streak,
          },
        },
      };
    }

    case 'calculator': {
      const rawMode = String(rawProps.mode || 'standard');
      const mode: CalculatorProps['mode'] =
        rawMode === 'grade' || rawMode === 'budget' || rawMode === 'bmi' ? rawMode : 'standard';
      const vizeWeight = Number.isFinite(Number(rawProps.vizeWeight))
        ? Math.min(90, Math.max(10, Math.round(Number(rawProps.vizeWeight))))
        : 40;
      const finalWeight = 100 - vizeWeight;
      const passScore = Number.isFinite(Number(rawProps.passScore))
        ? Math.min(100, Math.max(30, Math.round(Number(rawProps.passScore))))
        : 50;
      const currencyRate = Number.isFinite(Number(rawProps.currencyRate))
        ? Math.max(0.01, Number(rawProps.currencyRate))
        : 35.25;
      return {
        ok: true,
        data: {
          type,
          title,
          w,
          h,
          accent,
          props: { mode, vizeWeight, finalWeight, passScore, currencyRate },
        },
      };
    }

    case 'pixel_wall': {
      const sponsorUrlRaw = typeof rawProps.sponsorUrl === 'string' ? rawProps.sponsorUrl.trim() : '';
      if (sponsorUrlRaw && !isSafeHttpUrl(sponsorUrlRaw)) {
        return { ok: false, error: 'Sponsor bağlantısı yalnızca güvenli http/https URL olabilir.' };
      }
      const totalBlocks = Number.isFinite(Number(rawProps.totalBlocks))
        ? Math.min(1000, Math.max(10, Math.round(Number(rawProps.totalBlocks))))
        : 100;
      const occupiedBlocks = Number.isFinite(Number(rawProps.occupiedBlocks))
        ? Math.min(totalBlocks, Math.max(0, Math.round(Number(rawProps.occupiedBlocks))))
        : 24;
      return {
        ok: true,
        data: {
          type,
          title,
          w,
          h,
          accent,
          props: {
            slotLabel: sanitizeText(rawProps.slotLabel, 70) || '10×10 Mikro-Sponsorluk Alanı',
            pricePerBlock: Number.isFinite(Number(rawProps.pricePerBlock))
              ? Math.max(1, Number(rawProps.pricePerBlock))
              : 25,
            currency: rawProps.currency === 'TRY' ? 'TRY' : 'USD',
            sponsorName: sanitizeText(rawProps.sponsorName, 60) || 'Açık Piksel Rezervasyonu',
            ...(sponsorUrlRaw ? { sponsorUrl: sponsorUrlRaw } : {}),
            occupiedBlocks,
            totalBlocks,
          },
        },
      };
    }
  }
}

export function validateIntentDecision(input: unknown): ValidationResult<IntentDecision> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, error: 'AI yanıtı geçerli bir JSON karar nesnesi değil.' };
  }
  const obj = input as Record<string, unknown>;

  if (!obj.action && typeof obj.type === 'string') {
    const specRes = validateWidgetSpec(obj);
    if (!specRes.ok) return specRes;
    return {
      ok: true,
      data: {
        action: 'create',
        explanation: `"${specRes.data.title}" kutusu oluşturuldu.`,
        widget: specRes.data,
      },
    };
  }

  const actionRaw = String(obj.action || 'create');
  if (actionRaw !== 'create' && actionRaw !== 'update' && actionRaw !== 'delete') {
    return { ok: false, error: `Geçersiz eylem türü (action): "${actionRaw}".` };
  }
  const action = actionRaw as IntentAction;
  const explanation =
    sanitizeText(obj.explanation, 220) ||
    (action === 'delete' ? 'Kutu silme isteği algılandı.' : 'Niyetinize uygun kutu hazırlandı.');
  const targetWidgetId = obj.targetWidgetId ? sanitizeText(obj.targetWidgetId, 80) : undefined;

  if (action === 'delete') {
    if (!targetWidgetId) {
      return { ok: false, error: 'Silme eylemi için hedef kutu kimliği (targetWidgetId) eksik.' };
    }
    return { ok: true, data: { action: 'delete', targetWidgetId, explanation } };
  }

  if (action === 'update' && !targetWidgetId) {
    return { ok: false, error: 'Güncelleme eylemi için hedef kutu kimliği (targetWidgetId) eksik.' };
  }

  const specRes = validateWidgetSpec(obj.widget ?? obj);
  if (!specRes.ok) return specRes;

  return {
    ok: true,
    data: {
      action,
      ...(targetWidgetId ? { targetWidgetId } : {}),
      explanation,
      widget: specRes.data,
    },
  };
}

const VOLATILE_KEYS = new Set(['id', 'pinnedAt', 'updatedAt']);

export function canonicalizeForDeterminism(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(canonicalizeForDeterminism);
  }
  if (value && typeof value === 'object') {
    const rec = value as Record<string, unknown>;
    const sortedKeys = Object.keys(rec)
      .filter((k) => !VOLATILE_KEYS.has(k))
      .sort();
    const out: Record<string, unknown> = {};
    for (const k of sortedKeys) {
      if (rec[k] !== undefined) {
        out[k] = canonicalizeForDeterminism(rec[k]);
      }
    }
    return out;
  }
  return value;
}

export function canonicalJsonString(value: unknown): string {
  return JSON.stringify(canonicalizeForDeterminism(value));
}

export async function computeDeterministicSha256(value: unknown): Promise<string> {
  const canonical = canonicalJsonString(value);
  const bytes = new TextEncoder().encode(canonical);
  if (globalThis.crypto?.subtle) {
    const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < bytes.length; i++) {
    h1 ^= bytes[i];
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= bytes[i] + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}
