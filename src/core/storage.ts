import { clampGridRect } from './gridLayout';
import { DEFAULT_ENGINE_SETTINGS, EngineMode, EngineSettings } from './llmClient';
import { PinnedWidget, validateWidgetSpec } from './schema';

const SESSION_KEY = 'senintuvalin_session_v1';
const USERS_REGISTRY_KEY = 'senintuvalin_users_v1';
const CANVAS_PREFIX = 'senintuvalin_canvas_v1::';
const ENGINE_SETTINGS_KEY = 'senintuvalin_engine_v1';

export interface AuthSession {
  username: string;
  displayName: string;
  loggedInAt: string;
}

interface StoredUserRecord {
  username: string;
  displayName: string;
  pinHash?: string;
  createdAt: string;
}

export function normalizeUsername(raw: string): string {
  return raw
    .trim()
    .toLocaleLowerCase('tr-TR')
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_ğüşıöç.-]/gi, '')
    .slice(0, 32);
}

function simplePinFingerprint(pin: string): string {
  let h = 2166136261;
  for (let i = 0; i < pin.length; i++) {
    h ^= pin.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

function loadUsersRegistry(): Record<string, StoredUserRecord> {
  try {
    const raw = localStorage.getItem(USERS_REGISTRY_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveUsersRegistry(reg: Record<string, StoredUserRecord>): void {
  try {
    localStorage.setItem(USERS_REGISTRY_KEY, JSON.stringify(reg));
  } catch {
    // Ignore
  }
}

export function loginOrRegisterUser(
  rawDisplayName: string,
  optionalPin = ''
): { ok: true; session: AuthSession } | { ok: false; error: string } {
  const displayName = rawDisplayName.trim().slice(0, 40);
  const username = normalizeUsername(displayName);

  if (username.length < 2) {
    return {
      ok: false,
      error: 'Kullanıcı adı en az 2 karakter olmalıdır.',
    };
  }

  const registry = loadUsersRegistry();
  const existing = registry[username];
  const pinTrimmed = optionalPin.trim();

  if (existing && existing.pinHash) {
    if (!pinTrimmed || simplePinFingerprint(pinTrimmed) !== existing.pinHash) {
      return {
        ok: false,
        error: 'Bu kullanıcı hesabı parola korumalıdır. Lütfen doğru parolayı girin.',
      };
    }
  } else if (!existing) {
    registry[username] = {
      username,
      displayName,
      ...(pinTrimmed ? { pinHash: simplePinFingerprint(pinTrimmed) } : {}),
      createdAt: new Date().toISOString(),
    };
    saveUsersRegistry(registry);
  }

  const session: AuthSession = {
    username,
    displayName: existing?.displayName || displayName,
    loggedInAt: new Date().toISOString(),
  };

  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore
  }
  return { ok: true, session };
}

export function loadActiveSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    if (!parsed || typeof parsed.username !== 'string' || !parsed.username) {
      return null;
    }
    return {
      username: parsed.username,
      displayName: typeof parsed.displayName === 'string' ? parsed.displayName : parsed.username,
      loggedInAt:
        typeof parsed.loggedInAt === 'string' ? parsed.loggedInAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function logoutUser(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore
  }
}

export function listKnownUsers(): string[] {
  const reg = loadUsersRegistry();
  return Object.values(reg).map((u) => u.displayName);
}

export function loadUserWidgets(username: string): PinnedWidget[] {
  const key = `${CANVAS_PREFIX}${normalizeUsername(username)}`;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const validWidgets: PinnedWidget[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as Record<string, unknown>;
      const specCheck = validateWidgetSpec(rec);
      if (!specCheck.ok) continue;

      const rect = clampGridRect({
        x: Number(rec.x) || 0,
        y: Number(rec.y) || 0,
        w: specCheck.data.w,
        h: specCheck.data.h,
      });

      validWidgets.push({
        ...specCheck.data,
        id: typeof rec.id === 'string' && rec.id ? rec.id : `w-${validWidgets.length + 1}`,
        x: rect.x,
        y: rect.y,
        w: rect.w,
        h: rect.h,
        pinnedAt: typeof rec.pinnedAt === 'string' ? rec.pinnedAt : new Date().toISOString(),
        updatedAt: typeof rec.updatedAt === 'string' ? rec.updatedAt : new Date().toISOString(),
        sourceIntent: typeof rec.sourceIntent === 'string' ? rec.sourceIntent : specCheck.data.title,
      } as PinnedWidget);
    }
    return validWidgets;
  } catch {
    return [];
  }
}

export function saveUserWidgets(username: string, widgets: PinnedWidget[]): void {
  const key = `${CANVAS_PREFIX}${normalizeUsername(username)}`;
  try {
    localStorage.setItem(key, JSON.stringify(widgets));
  } catch {
    // Ignore
  }
}

const VALID_MODES: readonly EngineMode[] = [
  'auto',
  'gemini',
  'openrouter',
  'groq',
  'openai',
  'proxy',
  'deterministic',
];

export function loadEngineSettings(): EngineSettings {
  try {
    const raw = localStorage.getItem(ENGINE_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_ENGINE_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<EngineSettings>;
    return {
      mode:
        parsed.mode && (VALID_MODES as readonly string[]).includes(parsed.mode)
          ? parsed.mode
          : 'auto',
      geminiApiKey: typeof parsed.geminiApiKey === 'string' ? parsed.geminiApiKey : '',
      geminiModel:
        typeof parsed.geminiModel === 'string' && parsed.geminiModel
          ? parsed.geminiModel
          : DEFAULT_ENGINE_SETTINGS.geminiModel,
      openrouterApiKey: typeof parsed.openrouterApiKey === 'string' ? parsed.openrouterApiKey : '',
      openrouterModel:
        typeof parsed.openrouterModel === 'string' && parsed.openrouterModel
          ? parsed.openrouterModel
          : DEFAULT_ENGINE_SETTINGS.openrouterModel,
      groqApiKey: typeof parsed.groqApiKey === 'string' ? parsed.groqApiKey : '',
      groqModel:
        typeof parsed.groqModel === 'string' && parsed.groqModel
          ? parsed.groqModel
          : DEFAULT_ENGINE_SETTINGS.groqModel,
      openaiApiKey: typeof parsed.openaiApiKey === 'string' ? parsed.openaiApiKey : '',
      openaiModel:
        typeof parsed.openaiModel === 'string' && parsed.openaiModel
          ? parsed.openaiModel
          : DEFAULT_ENGINE_SETTINGS.openaiModel,
    };
  } catch {
    return { ...DEFAULT_ENGINE_SETTINGS };
  }
}

export function saveEngineSettings(settings: EngineSettings): void {
  try {
    localStorage.setItem(ENGINE_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}
