import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Coins,
  KeyRound,
  LogOut,
  Mic,
  MicOff,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { AuthScreen } from './components/AuthScreen';
import { CanvasGrid, PendingPreview } from './components/CanvasGrid';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SettingsModal } from './components/SettingsModal';
import { GridRect, findFirstFreeSlot, resolveGridCollisions } from './core/gridLayout';
import {
  EngineSettings,
  getActiveEngineLabel,
  resolveUserIntent,
} from './core/llmClient';
import { PinnedWidget, WidgetPropsMap, WidgetType } from './core/schema';
import {
  AuthSession,
  loadActiveSession,
  loadEngineSettings,
  loadUserWidgets,
  logoutUser,
  saveEngineSettings,
  saveUserWidgets,
} from './core/storage';

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getFixedTimeParam(): number | null {
  if (typeof window === 'undefined') return null;
  const raw = new URLSearchParams(window.location.search).get('fixedTime');
  if (!raw) return null;
  const parsed = Date.parse(raw);
  return Number.isNaN(parsed) ? null : parsed;
}

export const App: React.FC = () => {
  const fixedTimeMs = useMemo(() => getFixedTimeParam(), []);
  const isLiveMode = fixedTimeMs === null;
  const [nowMs, setNowMs] = useState<number>(() => fixedTimeMs ?? Date.now());
  const [session, setSession] = useState<AuthSession | null>(() => loadActiveSession());
  const [widgets, setWidgets] = useState<PinnedWidget[]>(() => {
    const s = loadActiveSession();
    return s ? loadUserWidgets(s.username) : [];
  });
  const [engineSettings, setEngineSettings] = useState<EngineSettings>(() => loadEngineSettings());
  const [intentInput, setIntentInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [pendingPreview, setPendingPreview] = useState<PendingPreview | null>(null);
  const [activeRefineId, setActiveRefineId] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [modalState, setModalState] = useState<{ open: boolean; tab: 'engine' | 'economy' }>({
    open: false,
    tab: 'engine',
  });

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (fixedTimeMs !== null) {
      setNowMs(fixedTimeMs);
      return;
    }
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [fixedTimeMs]);

  useEffect(() => {
    if (!statusToast) return;
    const t = window.setTimeout(() => setStatusToast(null), 3600);
    return () => clearTimeout(t);
  }, [statusToast]);

  const persistWidgets = useCallback(
    (next: PinnedWidget[]) => {
      setWidgets(next);
      if (session) {
        saveUserWidgets(session.username, next);
      }
    },
    [session]
  );

  const handleAuthenticated = (nextSession: AuthSession) => {
    setSession(nextSession);
    setWidgets(loadUserWidgets(nextSession.username));
    setPendingPreview(null);
    setActiveRefineId(null);
    setErrorBanner(null);
  };

  const handleLogout = () => {
    logoutUser();
    setSession(null);
    setWidgets([]);
    setPendingPreview(null);
    setActiveRefineId(null);
    setErrorBanner(null);
  };

  const executeIntent = async (
    rawText: string,
    fault?: 'timeout' | 'malformed_json' | 'invalid_schema' | 'api_500'
  ) => {
    setErrorBanner(null);
    setIsLoading(true);
    try {
      const refIso = new Date(fixedTimeMs ?? Date.now()).toISOString();
      const result = await resolveUserIntent(rawText, widgets, engineSettings, {
        referenceTime: refIso,
        explicitTargetId: activeRefineId || undefined,
        simulateFault: fault,
      });

      const { decision } = result;

      let previewRect: GridRect = { x: 0, y: 0, w: 4, h: 2 };
      if (decision.action === 'update' && decision.targetWidgetId && decision.widget) {
        const existing = widgets.find((w) => w.id === decision.targetWidgetId);
        previewRect = existing
          ? {
              x: existing.x,
              y: existing.y,
              w: decision.widget.w,
              h: decision.widget.h,
            }
          : findFirstFreeSlot(widgets, decision.widget.w, decision.widget.h);
      } else if (decision.action === 'create' && decision.widget) {
        previewRect = findFirstFreeSlot(widgets, decision.widget.w, decision.widget.h);
      }

      setPendingPreview({
        decision,
        intentText: rawText,
        rect: previewRect,
        providerUsed: result.providerUsed,
        latencyMs: result.latencyMs,
      });
      setIntentInput('');
    } catch (err) {
      setErrorBanner(
        err instanceof Error
          ? err.message
          : 'Beklenmeyen bir hata oluştu; mevcut tuvaliniz güvende.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleIntentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    await executeIntent(intentInput);
  };

  const handleConfirmPreview = () => {
    if (!pendingPreview) return;
    const { decision, rect, intentText } = pendingPreview;
    const timestamp = new Date(fixedTimeMs ?? Date.now()).toISOString();

    if (decision.action === 'delete' && decision.targetWidgetId) {
      const next = widgets.filter((w) => w.id !== decision.targetWidgetId);
      persistWidgets(next);
      setStatusToast('Kutu tuvalden silindi.');
    } else if (decision.action === 'update' && decision.targetWidgetId && decision.widget) {
      const updatedList = widgets.map((w) =>
        w.id === decision.targetWidgetId
          ? {
              ...decision.widget!,
              id: w.id,
              x: rect.x,
              y: rect.y,
              w: decision.widget!.w,
              h: decision.widget!.h,
              pinnedAt: w.pinnedAt,
              updatedAt: timestamp,
              sourceIntent: intentText,
            }
          : w
      );
      const collisionFree = resolveGridCollisions(updatedList, decision.targetWidgetId, {
        x: rect.x,
        y: rect.y,
        w: decision.widget.w,
        h: decision.widget.h,
      });
      persistWidgets(collisionFree);
      setStatusToast(`"${decision.widget.title}" kutusu güncellendi.`);
    } else if (decision.widget) {
      const newId = `w-${Date.now()}-${widgets.length + 1}`;
      const newPinned = {
        ...decision.widget,
        id: newId,
        x: rect.x,
        y: rect.y,
        w: rect.w,
        h: rect.h,
        pinnedAt: timestamp,
        updatedAt: timestamp,
        sourceIntent: intentText,
      } as PinnedWidget;
      persistWidgets([...widgets, newPinned]);
      setStatusToast(`"${newPinned.title}" tuvale sabitlendi.`);
    }

    setPendingPreview(null);
    setActiveRefineId(null);
  };

  const handleRejectPreview = () => {
    setPendingPreview(null);
    setActiveRefineId(null);
    setStatusToast('Önizleme reddedildi; tuval değiştirilmedi.');
  };

  const handleMoveOrResize = useCallback(
    (id: string, nextRect: GridRect) => {
      const timestamp = new Date(fixedTimeMs ?? Date.now()).toISOString();
      const moved = resolveGridCollisions(widgets, id, nextRect).map((w) =>
        w.id === id ? { ...w, updatedAt: timestamp } : w
      );
      persistWidgets(moved);
    },
    [widgets, fixedTimeMs, persistWidgets]
  );

  const handleDeleteWidget = useCallback(
    (id: string) => {
      const target = widgets.find((w) => w.id === id);
      persistWidgets(widgets.filter((w) => w.id !== id));
      if (activeRefineId === id) setActiveRefineId(null);
      if (target) setStatusToast(`"${target.title}" silindi.`);
    },
    [widgets, activeRefineId, persistWidgets]
  );

  const handleUpdateWidgetProps = useCallback(
    <T extends WidgetType>(id: string, nextProps: WidgetPropsMap[T]) => {
      const timestamp = new Date(fixedTimeMs ?? Date.now()).toISOString();
      const next = widgets.map((w) =>
        w.id === id ? ({ ...w, props: nextProps, updatedAt: timestamp } as PinnedWidget) : w
      );
      persistWidgets(next);
    },
    [widgets, fixedTimeMs, persistWidgets]
  );

  const handleSelectRefine = (id: string) => {
    setActiveRefineId((prev) => (prev === id ? null : id));
    window.setTimeout(() => inputRef.current?.focus(), 40);
  };

  const toggleVoiceInput = () => {
    setErrorBanner(null);
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechCtor) {
      setErrorBanner(
        'Tarayıcınız Web Speech API sesli girişini desteklemiyor. Yazılı niyet çubuğunu kullanabilirsiniz.'
      );
      return;
    }

    try {
      const rec = new SpeechCtor();
      rec.lang = 'tr-TR';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          setIntentInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      rec.onerror = (event) => {
        setErrorBanner(`Ses tanıma hatası (${event.error}). Mikrofon iznini kontrol edin.`);
        setIsListening(false);
      };
      rec.onend = () => {
        setIsListening(false);
      };
      recognitionRef.current = rec;
      setIsListening(true);
      rec.start();
    } catch {
      setErrorBanner('Sesli giriş başlatılamadı.');
      setIsListening(false);
    }
  };

  const activeEngineBadge = getActiveEngineLabel(engineSettings);

  if (!session) {
    return (
      <ErrorBoundary fallbackTitle="Giriş Ekranı Güvenli Modu">
        <AuthScreen
          onAuthenticated={handleAuthenticated}
          onOpenApiModal={() => setModalState({ open: true, tab: 'engine' })}
          activeEngineBadge={activeEngineBadge}
        />
        <SettingsModal
          isOpen={modalState.open}
          initialTab={modalState.tab}
          settings={engineSettings}
          widgets={[]}
          onClose={() => setModalState((s) => ({ ...s, open: false }))}
          onSave={(next) => {
            setEngineSettings(next);
            saveEngineSettings(next);
          }}
        />
      </ErrorBoundary>
    );
  }

  const activeRefineWidget = activeRefineId
    ? widgets.find((w) => w.id === activeRefineId)
    : undefined;

  return (
    <ErrorBoundary fallbackTitle="Tuval Güvenli Modu">
      <div className="app-shell">
        <header className="topbar">
          <div className="topbar-brand">
            <div className="wedu-logo-box sm" aria-hidden="true">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
                <circle cx="6.5" cy="14.5" r="2.3" fill="#FFFFFF" />
                <path
                  d="M10.5 17.5L18.5 6.5"
                  stroke="#FFFFFF"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <span className="topbar-title">Senin Tuvalin</span>
            <span className="topbar-badge">
              {widgets.length === 0 ? 'Boş Tuval' : `${widgets.length} Kutu`}
            </span>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="btn-topbar"
              onClick={() => setModalState({ open: true, tab: 'economy' })}
              title="İsteğe bağlı piksel kiralama iş modeli"
            >
              <Coins size={14} />
              <span className="hide-sm">Tuval Ekonomisi</span>
            </button>

            <button
              type="button"
              className={`btn-topbar ${activeEngineBadge.isLive ? 'is-live-ai' : 'connect-ai'}`}
              data-testid="open-settings-btn"
              onClick={() => setModalState({ open: true, tab: 'engine' })}
            >
              <KeyRound size={14} />
              <span>{activeEngineBadge.label}</span>
            </button>

            <div className="user-pill" data-testid="active-user-pill">
              <span>@{session.displayName}</span>
              <button
                type="button"
                onClick={handleLogout}
                title="Oturumu Kapat"
                data-testid="logout-btn"
              >
                <LogOut size={14} />
              </button>
            </div>
          </div>
        </header>

        {errorBanner && (
          <div className="error-banner" role="alert" data-testid="error-banner">
            <AlertCircle size={17} />
            <span>{errorBanner}</span>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              aria-label="Hatayı Kapat"
            >
              <X size={15} />
            </button>
          </div>
        )}

        {statusToast && (
          <div className="status-toast" role="status" data-testid="status-toast">
            {statusToast}
          </div>
        )}

        <main className="canvas-viewport">
          <CanvasGrid
            widgets={widgets}
            pendingPreview={pendingPreview}
            activeRefineId={activeRefineId}
            nowMs={nowMs}
            isLiveMode={isLiveMode}
            onConfirmPreview={handleConfirmPreview}
            onRejectPreview={handleRejectPreview}
            onMoveOrResize={handleMoveOrResize}
            onSelectRefine={handleSelectRefine}
            onDeleteWidget={handleDeleteWidget}
            onUpdateWidgetProps={handleUpdateWidgetProps}
          />
        </main>

        <div className="intent-dock-wrapper">
          {activeRefineWidget && (
            <div className="refine-target-chip" data-testid="refine-target-chip">
              <Sparkles size={13} />
              <span>
                Hedef Kutu: <strong>{activeRefineWidget.title}</strong>
              </span>
              <button
                type="button"
                onClick={() => setActiveRefineId(null)}
                aria-label="Hedef seçimini kaldır"
              >
                <X size={13} />
              </button>
            </div>
          )}

          <form className="intent-dock" onSubmit={handleIntentSubmit}>
            <Search size={18} className="dock-search-icon" aria-hidden="true" />

            <input
              ref={inputRef}
              type="text"
              value={intentInput}
              onChange={(e) => setIntentInput(e.target.value)}
              disabled={isLoading}
              placeholder={
                activeRefineWidget
                  ? `"${activeRefineWidget.title}" için değişiklik yazın (örn. ilerleme çubuğu ekle, büyüt)...`
                  : 'Ne görmek istiyorsun? (Örn. Final sınavıma geri sayım koy, Samsun hava durumu, Canlı döviz kuru...)'
              }
              data-testid="intent-input"
            />

            <button
              type="button"
              className={`btn-mic ${isListening ? 'listening' : ''}`}
              onClick={toggleVoiceInput}
              title="Sesle niyet söyle (Web Speech API · tr-TR)"
              aria-label="Sesle söyle"
            >
              {isListening ? <MicOff size={17} /> : <Mic size={17} />}
            </button>

            <button
              type="submit"
              className="btn-send"
              disabled={isLoading || !intentInput.trim()}
              data-testid="intent-submit-btn"
            >
              <span>{isLoading ? 'Hazırlanıyor...' : activeRefineWidget ? 'İyileştir' : 'Oluştur'}</span>
            </button>
          </form>
        </div>

        <SettingsModal
          isOpen={modalState.open}
          initialTab={modalState.tab}
          settings={engineSettings}
          widgets={widgets}
          onClose={() => setModalState((s) => ({ ...s, open: false }))}
          onSave={(next) => {
            setEngineSettings(next);
            saveEngineSettings(next);
            setStatusToast('AI motor ve anahtar ayarları kaydedildi.');
          }}
          onTriggerFaultTest={(fault) => {
            void executeIntent('Z9 hata testi simülasyonu', fault);
          }}
          onQuickAddPixelWidget={() => {
            void executeIntent('Mikro sponsorluk piksel vitrini ekle');
          }}
        />
      </div>
    </ErrorBoundary>
  );
};
