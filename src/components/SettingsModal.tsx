import React, { useEffect, useState } from 'react';
import { CheckCircle2, Coins, Cpu, KeyRound, ShieldAlert, X, Zap } from 'lucide-react';
import { GRID_COLS } from '../core/gridLayout';
import {
  EngineMode,
  EngineSettings,
  detectProviderFromKey,
  testEngineConnection,
} from '../core/llmClient';
import { PinnedWidget } from '../core/schema';

interface SettingsModalProps {
  isOpen: boolean;
  initialTab?: 'engine' | 'economy';
  settings: EngineSettings;
  widgets: PinnedWidget[];
  onClose: () => void;
  onSave: (next: EngineSettings) => void;
  onTriggerFaultTest?: (
    fault: 'timeout' | 'malformed_json' | 'invalid_schema' | 'api_500'
  ) => void;
  onQuickAddPixelWidget?: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  initialTab = 'engine',
  settings,
  widgets,
  onClose,
  onSave,
  onTriggerFaultTest,
  onQuickAddPixelWidget,
}) => {
  const [tab, setTab] = useState<'engine' | 'economy'>(initialTab);
  const [draft, setDraft] = useState<EngineSettings>(settings);
  const [quickPasteKey, setQuickPasteKey] = useState('');
  const [testState, setTestState] = useState<{
    loading: boolean;
    ok?: boolean;
    text?: string;
  }>({ loading: false });

  useEffect(() => {
    setDraft(settings);
    setTab(initialTab);
    setTestState({ loading: false });
  }, [isOpen, initialTab, settings]);

  if (!isOpen) return null;

  const handleQuickPaste = (val: string) => {
    setQuickPasteKey(val);
    const detected = detectProviderFromKey(val);
    if (detected === 'gemini') {
      setDraft((prev) => ({ ...prev, mode: 'gemini', geminiApiKey: val.trim() }));
    } else if (detected === 'openrouter') {
      setDraft((prev) => ({ ...prev, mode: 'openrouter', openrouterApiKey: val.trim() }));
    } else if (detected === 'groq') {
      setDraft((prev) => ({ ...prev, mode: 'groq', groqApiKey: val.trim() }));
    } else if (detected === 'openai') {
      setDraft((prev) => ({ ...prev, mode: 'openai', openaiApiKey: val.trim() }));
    }
  };

  const handleLiveTest = async () => {
    setTestState({ loading: true });
    const res = await testEngineConnection(draft);
    if (res.ok) {
      setTestState({ loading: false, ok: true, text: res.message });
      onSave(draft);
    } else {
      setTestState({ loading: false, ok: false, text: res.error });
    }
  };

  const totalCanvasCells = GRID_COLS * 8;
  const usedCells = widgets.reduce((acc, w) => acc + w.w * w.h, 0);
  const freeCells = Math.max(0, totalCanvasCells - usedCells);
  const virtualPixelsPerCell = Math.round(1_000_000 / totalCanvasCells);
  const potentialMonthlyUsd = freeCells * 25;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
    onClose();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-panel" data-testid="settings-modal">
        <header className="modal-header">
          <div className="modal-tabs">
            <button
              type="button"
              className={tab === 'engine' ? 'active' : ''}
              onClick={() => setTab('engine')}
            >
              <Cpu size={15} /> Canlı AI Anahtarı &amp; Z9
            </button>
            <button
              type="button"
              className={tab === 'economy' ? 'active' : ''}
              onClick={() => setTab('economy')}
            >
              <Coins size={15} /> Tuval Ekonomisi
            </button>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Kapat">
            <X size={18} />
          </button>
        </header>

        {tab === 'engine' ? (
          <form onSubmit={handleSubmit} className="modal-body">
            <div className="quick-key-box">
              <div className="quick-key-title">
                <KeyRound size={16} />
                <strong>Tek Adımda Canlı API Anahtarı Bağla</strong>
              </div>
              <p>
                Gemini (<code>AIza...</code>), OpenRouter (<code>sk-or-...</code>), Groq (<code>gsk_...</code>) veya OpenAI (<code>sk-...</code>) anahtarınızı aşağıya yapıştırın; sağlayıcı otomatik algılanır ve yalnızca kendi tarayıcınızın <code>localStorage</code> alanında tutulur:
              </p>
              <div className="quick-key-row">
                <input
                  type="password"
                  value={quickPasteKey}
                  onChange={(e) => handleQuickPaste(e.target.value)}
                  placeholder="API anahtarınızı buraya yapıştırın (AIza... / sk-or-... / gsk_...)"
                  data-testid="quick-api-key-input"
                />
                <button
                  type="button"
                  className="btn-wedu-yellow sm"
                  onClick={() => void handleLiveTest()}
                  disabled={testState.loading}
                >
                  <Zap size={14} />
                  <span>{testState.loading ? 'Test Ediliyor...' : 'Canlı Test Et'}</span>
                </button>
              </div>

              {testState.text && (
                <div className={`test-feedback ${testState.ok ? 'ok' : 'err'}`}>
                  {testState.ok && <CheckCircle2 size={15} />}
                  <span>{testState.text}</span>
                </div>
              )}
            </div>

            <div className="modal-grid-2">
              <label className="modal-field">
                <span>Aktif Çalışma Modu</span>
                <select
                  value={draft.mode}
                  onChange={(e) => setDraft({ ...draft, mode: e.target.value as EngineMode })}
                  data-testid="engine-mode-select"
                >
                  <option value="auto">Otomatik (Bağlı Anahtar → .env Proxy → Deterministik)</option>
                  <option value="gemini">Google Gemini Flash (Canlı LLM · temp=0)</option>
                  <option value="openrouter">OpenRouter (Ücretsiz Modeller · temp=0)</option>
                  <option value="groq">Groq Llama 3.3 70B (Ultra Hızlı · temp=0)</option>
                  <option value="openai">OpenAI GPT-4o-mini (temp=0)</option>
                  <option value="proxy">Sunucu Vekili (.env / Vercel /api/intent)</option>
                  <option value="deterministic">Yerel Deterministik Motor (Anahtarsız · seed=42)</option>
                </select>
              </label>

              <label className="modal-field">
                <span>Model Adı</span>
                {draft.mode === 'openrouter' ? (
                  <input
                    type="text"
                    value={draft.openrouterModel}
                    onChange={(e) => setDraft({ ...draft, openrouterModel: e.target.value })}
                  />
                ) : draft.mode === 'groq' ? (
                  <input
                    type="text"
                    value={draft.groqModel}
                    onChange={(e) => setDraft({ ...draft, groqModel: e.target.value })}
                  />
                ) : draft.mode === 'openai' ? (
                  <input
                    type="text"
                    value={draft.openaiModel}
                    onChange={(e) => setDraft({ ...draft, openaiModel: e.target.value })}
                  />
                ) : (
                  <input
                    type="text"
                    value={draft.geminiModel}
                    onChange={(e) => setDraft({ ...draft, geminiModel: e.target.value })}
                  />
                )}
              </label>
            </div>

            <div className="modal-grid-2">
              <label className="modal-field">
                <span>Gemini API Key</span>
                <input
                  type="password"
                  value={draft.geminiApiKey}
                  onChange={(e) => setDraft({ ...draft, geminiApiKey: e.target.value })}
                  placeholder="AIzaSy..."
                />
              </label>
              <label className="modal-field">
                <span>OpenRouter / Groq API Key</span>
                <input
                  type="password"
                  value={draft.groqApiKey || draft.openrouterApiKey}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (v.startsWith('gsk_')) {
                      setDraft({ ...draft, groqApiKey: v, mode: 'groq' });
                    } else {
                      setDraft({ ...draft, openrouterApiKey: v });
                    }
                  }}
                  placeholder="sk-or-v1-... veya gsk_..."
                />
              </label>
            </div>

            {onTriggerFaultTest && (
              <div className="fault-box">
                <div className="fault-title">
                  <ShieldAlert size={15} />
                  <span>Z9 Güvenli Hata Yönetimi Simülatörü</span>
                </div>
                <div className="fault-buttons">
                  <button
                    type="button"
                    className="btn-ghost-sm"
                    data-testid="fault-btn-timeout"
                    onClick={() => {
                      onClose();
                      onTriggerFaultTest('timeout');
                    }}
                  >
                    Zaman Aşımı (Timeout)
                  </button>
                  <button
                    type="button"
                    className="btn-ghost-sm"
                    data-testid="fault-btn-malformed"
                    onClick={() => {
                      onClose();
                      onTriggerFaultTest('malformed_json');
                    }}
                  >
                    Bozuk JSON Çıktısı
                  </button>
                  <button
                    type="button"
                    className="btn-ghost-sm"
                    data-testid="fault-btn-schema"
                    onClick={() => {
                      onClose();
                      onTriggerFaultTest('invalid_schema');
                    }}
                  >
                    Şema Dışı / XSS Reddi
                  </button>
                </div>
              </div>
            )}

            <footer className="modal-footer">
              <button type="button" className="btn-confirm-no" onClick={onClose}>
                Kapat
              </button>
              <button type="submit" className="btn-wedu-black sm">
                Kaydet ve Uygula
              </button>
            </footer>
          </form>
        ) : (
          <div className="modal-body">
            <div className="quick-key-box">
              <div className="quick-key-title">
                <Coins size={16} />
                <strong>Tuval Ekonomisi (Alex Tew &amp; Shayla Wolfe İlhamı)</strong>
              </div>
              <p>
                <em>The Million Dollar Homepage</em> ($1/piksel) ve Shayla Wolfe&apos;un kiralık duvar ($25/kare) modelinden esinlenerek, tuvalinizin boş kalan karelerini mikro-sponsorluk veya FDE portföy vitrini olarak değerlendirebilirsiniz.
              </p>
            </div>

            <div className="economy-stats-grid">
              <div className="eco-stat">
                <span>Dolu Alan</span>
                <strong>
                  {usedCells} Kare ({(usedCells * virtualPixelsPerCell).toLocaleString('tr-TR')} px)
                </strong>
              </div>
              <div className="eco-stat">
                <span>Kiralanabilir Alan</span>
                <strong>
                  {freeCells} Kare ({(freeCells * virtualPixelsPerCell).toLocaleString('tr-TR')} px)
                </strong>
              </div>
              <div className="eco-stat">
                <span>Potansiyel Değer ($25/kare)</span>
                <strong>${potentialMonthlyUsd.toLocaleString('tr-TR')} / ay</strong>
              </div>
            </div>

            {onQuickAddPixelWidget && (
              <footer className="modal-footer">
                <button
                  type="button"
                  className="btn-wedu-yellow sm"
                  onClick={() => {
                    onClose();
                    onQuickAddPixelWidget();
                  }}
                >
                  Örnek Piksel Sponsorluk Kutusu Önizle
                </button>
              </footer>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
