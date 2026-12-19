import { compileIntentDeterministic } from './intentCompiler';
import {
  IntentDecision,
  PinnedWidget,
  WIDGET_TYPES,
  extractJsonObject,
  validateIntentDecision,
} from './schema';

export type EngineMode =
  | 'auto'
  | 'gemini'
  | 'openrouter'
  | 'groq'
  | 'openai'
  | 'proxy'
  | 'deterministic';

export interface EngineSettings {
  mode: EngineMode;
  geminiApiKey: string;
  geminiModel: string;
  openrouterApiKey: string;
  openrouterModel: string;
  groqApiKey: string;
  groqModel: string;
  openaiApiKey: string;
  openaiModel: string;
}

export const DEFAULT_ENGINE_SETTINGS: EngineSettings = {
  mode: 'auto',
  geminiApiKey: '',
  geminiModel: 'gemini-2.5-flash',
  openrouterApiKey: '',
  openrouterModel: 'google/gemini-2.0-flash-exp:free',
  groqApiKey: '',
  groqModel: 'llama-3.3-70b-versatile',
  openaiApiKey: '',
  openaiModel: 'gpt-4o-mini',
};

export interface ResolveIntentResult {
  decision: IntentDecision;
  providerUsed: string;
  isLiveLlm: boolean;
  latencyMs: number;
  estimatedCostUsd: number;
}

/**
 * Automatically recognizes pasted API key prefix so user can paste ANY key in 1 step!
 */
export function detectProviderFromKey(rawKey: string): 'gemini' | 'openrouter' | 'groq' | 'openai' | null {
  const k = rawKey.trim();
  if (!k) return null;
  if (k.startsWith('AIza')) return 'gemini';
  if (k.startsWith('sk-or-')) return 'openrouter';
  if (k.startsWith('gsk_')) return 'groq';
  if (k.startsWith('sk-')) return 'openai';
  return null;
}

export function hasConfiguredBrowserKey(s: EngineSettings): boolean {
  return Boolean(
    s.geminiApiKey.trim() ||
      s.openrouterApiKey.trim() ||
      s.groqApiKey.trim() ||
      s.openaiApiKey.trim()
  );
}

export function getActiveEngineLabel(s: EngineSettings): { label: string; isLive: boolean } {
  if (s.mode === 'deterministic') {
    return { label: 'Yerel Deterministik Motor', isLive: false };
  }
  if (s.mode === 'gemini' || (s.mode === 'auto' && s.geminiApiKey.trim())) {
    return { label: `Canlı AI · ${s.geminiModel || 'Gemini Flash'}`, isLive: true };
  }
  if (s.mode === 'groq' || (s.mode === 'auto' && s.groqApiKey.trim())) {
    return { label: `Canlı AI · Groq Llama 3.3`, isLive: true };
  }
  if (s.mode === 'openrouter' || (s.mode === 'auto' && s.openrouterApiKey.trim())) {
    return { label: `Canlı AI · OpenRouter`, isLive: true };
  }
  if (s.mode === 'openai' || (s.mode === 'auto' && s.openaiApiKey.trim())) {
    return { label: `Canlı AI · ${s.openaiModel || 'GPT-4o-mini'}`, isLive: true };
  }
  if (s.mode === 'proxy') {
    return { label: 'Canlı AI · Sunucu (.env)', isLive: true };
  }
  return { label: 'API Anahtarı Bağla', isLive: false };
}

export function buildSystemPrompt(referenceTime: string): string {
  return `Sen "Senin Tuvalin" adlı AI-native kişisel web tuvalinin deterministik kutu (widget) karar motorusun.
Temel kural ("Decision, not Generate"): ASLA serbest HTML, CSS veya JavaScript kodu üretme!
Yalnızca katalogdaki hazır bileşen türlerinden birini seç, kullanıcının isteğindeki gerçek detayları (şehir, görev maddeleri, sınav tarihi, grafik verileri, ağırlıklar vb.) çıkar ve katı JSON şemasına uygun TEK BİR JSON nesnesi döndür.

Referans Zaman (ISO-8601): ${referenceTime}
İzin Verilen Kutu Türleri (type): ${WIDGET_TYPES.join(', ')}
İzin Verilen Renk Temaları (accent): amber, emerald, rose, cyan, violet, indigo
Boyut Sınırları: w (1..12 sütun, standart 3 veya 4), h (1..6 satır, standart 2 veya 3)

JSON Çıktı Şeması:
{
  "action": "create" | "update" | "delete",
  "targetWidgetId": "yalnızca update veya delete için mevcut kutunun id değeri",
  "explanation": "Kullanıcıya Türkçe kısa açıklama (örn. 'Samsun 5 günlük canlı hava durumu kutusu hazırlandı.')",
  "widget": {
    "type": "countdown | todo | weather | currency | note | clock | pomodoro | chart | links | habit | calculator | pixel_wall",
    "title": "Kısa ve Özgün Türkçe Başlık",
    "w": 4,
    "h": 2,
    "accent": "amber",
    "props": { ... türe özel alanlar ... }
  }
}

Türe Özel props Alanları:
- countdown: { "targetDate": "2027-01-15T09:00:00.000Z", "startDate": "${referenceTime}", "showProgressBar": false, "subtitle": "Açıklama" }
- todo: { "items": [{ "id": "todo-1", "text": "Görev", "done": false, "priority": "high|normal" }], "showProgress": true }
- weather: { "city": "İstanbul", "tempC": 14, "condition": "sunny|cloudy|rainy|snowy|windy", "humidity": 68, "windKmh": 16, "showForecast": true, "forecast": [{ "day": "Pzt", "tempC": 14, "condition": "cloudy" }] }
- currency: { "baseCurrency": "USD|EUR|GBP", "amount": 100, "usdTry": 35.25, "eurTry": 37.1, "gbpTry": 44.6 }
- note: { "content": "Metin", "bullets": ["Madde 1"], "tag": "Not" }
- clock: { "timezone": "Europe/Istanbul", "cityLabel": "İstanbul", "format24h": true, "showSeconds": true, "showDate": true }
- pomodoro: { "workMinutes": 25, "breakMinutes": 5, "goalSessions": 4, "taskLabel": "Odak" }
- chart: { "chartType": "bar|line|donut", "labels": ["Pzt", "Sal", "Çar"], "values": [4, 6, 5], "unit": "saat" }
- links: { "links": [{ "label": "GitHub", "url": "https://github.com", "description": "Kod deposu" }] } (YALNIZCA http/https URL!)
- habit: { "habitName": "Alışkanlık", "targetText": "Günlük hedef", "days": [true, true, false, false, false, false, false], "streak": 2 }
- calculator: { "mode": "standard|grade|budget|bmi", "vizeWeight": 40, "finalWeight": 60, "passScore": 50, "currencyRate": 35.25 }
- pixel_wall: { "slotLabel": "10x10 Piksel Alanı", "pricePerBlock": 25, "currency": "USD|TRY", "sponsorName": "Sponsor", "occupiedBlocks": 24, "totalBlocks": 100 }`;
}

function summarizeExistingWidgets(widgets: PinnedWidget[]): string {
  if (widgets.length === 0) return 'Mevcut sabitlenmiş kutu yok (boş tuval).';
  return JSON.stringify(
    widgets.map((w) => ({
      id: w.id,
      type: w.type,
      title: w.title,
      w: w.w,
      h: w.h,
      accent: w.accent,
      props: w.props,
    }))
  );
}

function buildUserPayload(
  intent: string,
  existingWidgets: PinnedWidget[],
  explicitTargetId?: string
): string {
  return [
    `Kullanıcı İsteği: "${intent}"`,
    explicitTargetId ? `Seçili Hedef Kutu ID (bu kutuyu güncelle): "${explicitTargetId}"` : '',
    `Tuvaldeki Mevcut Kutular: ${summarizeExistingWidgets(existingWidgets)}`,
  ]
    .filter(Boolean)
    .join('\n');
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 15000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('İstek zaman aşımına uğradı (15 sn). Bağlantınızı kontrol edip tekrar deneyin.');
    }
    throw new Error('Ağ bağlantısı kurulamadı. LLM servisine erişilemiyor.');
  } finally {
    clearTimeout(timer);
  }
}

function parseAndValidateModelText(rawText: string): IntentDecision {
  const parsed = extractJsonObject(rawText);
  if (!parsed.ok) throw new Error(parsed.error);
  const validated = validateIntentDecision(parsed.data);
  if (!validated.ok) throw new Error(`Şema Doğrulama Hatası: ${validated.error}`);
  return validated.data;
}

async function callGeminiDirect(
  intent: string,
  existingWidgets: PinnedWidget[],
  settings: EngineSettings,
  referenceTime: string,
  explicitTargetId?: string
): Promise<IntentDecision> {
  const apiKey = settings.geminiApiKey.trim();
  if (!apiKey) {
    throw new Error('Gemini API anahtarı girilmemiş. Sağ üstteki "API Anahtarı Bağla" butonundan anahtarınızı yapıştırabilirsiniz.');
  }
  const model = settings.geminiModel.trim() || 'gemini-2.5-flash';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetchWithTimeout(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: buildSystemPrompt(referenceTime) }] },
      contents: [
        {
          role: 'user',
          parts: [{ text: buildUserPayload(intent, existingWidgets, explicitTargetId) }],
        },
      ],
      generationConfig: {
        temperature: 0,
        responseMimeType: 'application/json',
      },
    }),
  });

  const payload = (await res.json().catch(() => ({}))) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    error?: { message?: string };
  };

  if (!res.ok) {
    const detail = payload?.error?.message ? ` (${payload.error.message})` : '';
    if (res.status === 400 || res.status === 401 || res.status === 403) {
      throw new Error(`Gemini API anahtarı veya model hatası [HTTP ${res.status}]${detail}`);
    }
    if (res.status === 429) {
      throw new Error('Gemini API kota / hız sınırına ulaşıldı (HTTP 429). Birkaç saniye bekleyin.');
    }
    throw new Error(`Gemini API hatası [HTTP ${res.status}]${detail}`);
  }

  return parseAndValidateModelText(payload.candidates?.[0]?.content?.parts?.[0]?.text || '');
}

async function callOpenAiCompatibleDirect(
  endpointUrl: string,
  providerLabel: string,
  apiKey: string,
  model: string,
  intent: string,
  existingWidgets: PinnedWidget[],
  referenceTime: string,
  explicitTargetId?: string
): Promise<IntentDecision> {
  if (!apiKey.trim()) {
    throw new Error(`${providerLabel} API anahtarı girilmemiş. "API Anahtarı Bağla" penceresinden anahtarınızı girin.`);
  }

  const res = await fetchWithTimeout(endpointUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey.trim()}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0,
      seed: 42,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: buildSystemPrompt(referenceTime) },
        { role: 'user', content: buildUserPayload(intent, existingWidgets, explicitTargetId) },
      ],
    }),
  });

  const payload = (await res.json().catch(() => ({}))) as {
    choices?: Array<{ message?: { content?: string } }>;
    error?: { message?: string };
  };

  if (!res.ok) {
    const detail = payload?.error?.message ? ` (${payload.error.message})` : '';
    throw new Error(`${providerLabel} API hatası [HTTP ${res.status}]${detail}`);
  }

  return parseAndValidateModelText(payload.choices?.[0]?.message?.content || '');
}

async function callServerlessProxy(
  intent: string,
  existingWidgets: PinnedWidget[],
  referenceTime: string,
  explicitTargetId?: string
): Promise<{ decision: IntentDecision; provider: string } | null> {
  try {
    const res = await fetchWithTimeout(
      '/api/intent',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          intent,
          existingWidgets,
          referenceTime,
          explicitTargetId,
          systemPrompt: buildSystemPrompt(referenceTime),
          userPayload: buildUserPayload(intent, existingWidgets, explicitTargetId),
        }),
      },
      12000
    );

    if (res.status === 404 || res.status === 405 || res.status === 501) {
      return null;
    }
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return null;
    }

    const body = (await res.json()) as {
      ok?: boolean;
      noServerKey?: boolean;
      provider?: string;
      error?: string;
      decision?: unknown;
      rawText?: string;
    };

    if (body.noServerKey) {
      return null;
    }
    if (!res.ok || !body.ok) {
      throw new Error(body.error || `Sunucu vekili hatası (HTTP ${res.status}).`);
    }

    const decision = body.rawText
      ? parseAndValidateModelText(body.rawText)
      : (() => {
          const v = validateIntentDecision(body.decision);
          if (!v.ok) throw new Error(`Sunucu şema hatası: ${v.error}`);
          return v.data;
        })();

    return {
      decision,
      provider: body.provider || 'Canlı Sunucu LLM (temp=0)',
    };
  } catch (err) {
    if (err instanceof Error && (err.message.includes('HTTP') || err.message.includes('şema'))) {
      throw err;
    }
    return null;
  }
}

export async function testEngineConnection(
  settings: EngineSettings
): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  try {
    const res = await resolveUserIntent(
      'İstanbul hava durumu',
      [],
      settings,
      { referenceTime: new Date().toISOString() }
    );
    return {
      ok: true,
      message: `Canlı doğrulama başarılı! (${res.providerUsed} · ${res.latencyMs} ms · Üretilen şema: ${res.decision.widget?.type})`,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Bağlantı testi başarısız oldu.',
    };
  }
}

export async function resolveUserIntent(
  intent: string,
  existingWidgets: PinnedWidget[],
  settings: EngineSettings,
  options: {
    referenceTime?: string;
    explicitTargetId?: string;
    simulateFault?: 'timeout' | 'malformed_json' | 'invalid_schema' | 'api_500';
  } = {}
): Promise<ResolveIntentResult> {
  const start = performance.now();
  const referenceTime = options.referenceTime || new Date().toISOString();

  if (options.simulateFault) {
    if (options.simulateFault === 'timeout') {
      throw new Error('Z9 Testi · İstek zaman aşımına uğradı (15 sn Timeout). Mevcut tuval korundu.');
    }
    if (options.simulateFault === 'api_500') {
      throw new Error('Z9 Testi · LLM servisi geçici olarak yanıt veremiyor (HTTP 503). Mevcut tuval korundu.');
    }
    if (options.simulateFault === 'malformed_json') {
      const broken = extractJsonObject('Merhaba! İşte kutunuz: { bozuk_json: ??? ');
      if (!broken.ok) throw new Error(`Z9 Testi · ${broken.error}`);
    }
    if (options.simulateFault === 'invalid_schema') {
      const unsafe = validateIntentDecision({
        type: 'raw_html_xss_widget',
        title: '<script>alert(1)</script>',
        w: 99,
        h: -2,
      });
      if (!unsafe.ok) throw new Error(`Z9 Testi · ${unsafe.error}`);
    }
  }

  const runGemini = async (): Promise<ResolveIntentResult> => {
    const decision = await callGeminiDirect(
      intent,
      existingWidgets,
      settings,
      referenceTime,
      options.explicitTargetId
    );
    return {
      decision,
      providerUsed: `Gemini (${settings.geminiModel || 'gemini-2.5-flash'})`,
      isLiveLlm: true,
      latencyMs: Math.round(performance.now() - start),
      estimatedCostUsd: 0.00011,
    };
  };

  const runOpenRouter = async (): Promise<ResolveIntentResult> => {
    const model = settings.openrouterModel.trim() || 'google/gemini-2.0-flash-exp:free';
    const decision = await callOpenAiCompatibleDirect(
      'https://openrouter.ai/api/v1/chat/completions',
      'OpenRouter',
      settings.openrouterApiKey,
      model,
      intent,
      existingWidgets,
      referenceTime,
      options.explicitTargetId
    );
    return {
      decision,
      providerUsed: `OpenRouter (${model})`,
      isLiveLlm: true,
      latencyMs: Math.round(performance.now() - start),
      estimatedCostUsd: 0,
    };
  };

  const runGroq = async (): Promise<ResolveIntentResult> => {
    const model = settings.groqApiKey ? settings.groqModel.trim() || 'llama-3.3-70b-versatile' : '';
    const decision = await callOpenAiCompatibleDirect(
      'https://api.groq.com/openai/v1/chat/completions',
      'Groq',
      settings.groqApiKey,
      model,
      intent,
      existingWidgets,
      referenceTime,
      options.explicitTargetId
    );
    return {
      decision,
      providerUsed: `Groq (${model})`,
      isLiveLlm: true,
      latencyMs: Math.round(performance.now() - start),
      estimatedCostUsd: 0,
    };
  };

  const runOpenAi = async (): Promise<ResolveIntentResult> => {
    const model = settings.openaiModel.trim() || 'gpt-4o-mini';
    const decision = await callOpenAiCompatibleDirect(
      'https://api.openai.com/v1/chat/completions',
      'OpenAI',
      settings.openaiApiKey,
      model,
      intent,
      existingWidgets,
      referenceTime,
      options.explicitTargetId
    );
    return {
      decision,
      providerUsed: `OpenAI (${model})`,
      isLiveLlm: true,
      latencyMs: Math.round(performance.now() - start),
      estimatedCostUsd: 0.00015,
    };
  };

  if (settings.mode === 'gemini') return runGemini();
  if (settings.mode === 'openrouter') return runOpenRouter();
  if (settings.mode === 'groq') return runGroq();
  if (settings.mode === 'openai') return runOpenAi();

  if (settings.mode === 'proxy') {
    const proxyRes = await callServerlessProxy(
      intent,
      existingWidgets,
      referenceTime,
      options.explicitTargetId
    );
    if (!proxyRes) {
      throw new Error(
        'Sunucu (.env / Vercel) üzerinde API anahtarı bulunamadı. Lütfen arayüzden bir API anahtarı bağlayın veya .env dosyanıza GEMINI_API_KEY ekleyin.'
      );
    }
    return {
      decision: proxyRes.decision,
      providerUsed: proxyRes.provider,
      isLiveLlm: true,
      latencyMs: Math.round(performance.now() - start),
      estimatedCostUsd: 0.00011,
    };
  }

  if (settings.mode === 'deterministic') {
    const decision = compileIntentDeterministic(intent, existingWidgets, {
      referenceTime,
      seed: 42,
      explicitTargetId: options.explicitTargetId,
    });
    return {
      decision,
      providerUsed: 'Deterministik Motor (seed=42)',
      isLiveLlm: false,
      latencyMs: Math.max(1, Math.round(performance.now() - start)),
      estimatedCostUsd: 0,
    };
  }

  // 'auto' cascade: Browser Key -> Local/Vercel .env Proxy -> Deterministic Engine
  if (settings.geminiApiKey.trim()) return runGemini();
  if (settings.groqApiKey.trim()) return runGroq();
  if (settings.openrouterApiKey.trim()) return runOpenRouter();
  if (settings.openaiApiKey.trim()) return runOpenAi();

  const proxyRes = await callServerlessProxy(
    intent,
    existingWidgets,
    referenceTime,
    options.explicitTargetId
  );
  if (proxyRes) {
    return {
      decision: proxyRes.decision,
      providerUsed: proxyRes.provider,
      isLiveLlm: true,
      latencyMs: Math.round(performance.now() - start),
      estimatedCostUsd: 0.00011,
    };
  }

  const decision = compileIntentDeterministic(intent, existingWidgets, {
    referenceTime,
    seed: 42,
    explicitTargetId: options.explicitTargetId,
  });
  return {
    decision,
    providerUsed: 'Deterministik Motor (seed=42)',
    isLiveLlm: false,
    latencyMs: Math.max(1, Math.round(performance.now() - start)),
    estimatedCostUsd: 0,
  };
}
