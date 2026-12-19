import React, { useRef, useState } from 'react';
import { KeyRound, Layers, Lock, ShieldCheck, Sparkles } from 'lucide-react';
import { AuthSession, listKnownUsers, loginOrRegisterUser } from '../core/storage';
import { HeroIllustration } from './HeroIllustration';

interface AuthScreenProps {
  onAuthenticated: (session: AuthSession) => void;
  onOpenApiModal: () => void;
  activeEngineBadge: { label: string; isLive: boolean };
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  onAuthenticated,
  onOpenApiModal,
  activeEngineBadge,
}) => {
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [showCatalogStrip, setShowCatalogStrip] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const knownUsers = listKnownUsers();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const targetName = username.trim();
    const res = loginOrRegisterUser(targetName, pin);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onAuthenticated(res.session);
  };

  const focusLogin = () => {
    inputRef.current?.focus();
  };

  return (
    <div className="landing-root" data-testid="auth-screen">
      {/* Top WeDu-Style Editorial Navbar */}
      <header className="landing-nav">
        <div className="landing-brand">
          <div className="wedu-logo-box" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <circle cx="6.5" cy="14.5" r="2.2" fill="#FFFFFF" />
              <path
                d="M10.5 17.5L18.5 6.5"
                stroke="#FFFFFF"
                strokeWidth="3.4"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div className="brand-text-col">
            <span className="brand-name">Senin Tuvalin</span>
            <span className="brand-tagline">Düşün. Söyle. Şekillensin.</span>
          </div>
        </div>

        <nav className="landing-links">
          <button
            type="button"
            className={`nav-link ${!showCatalogStrip ? 'active' : ''}`}
            onClick={() => setShowCatalogStrip(false)}
          >
            Ana Sayfa
          </button>
          <button
            type="button"
            className={`nav-link ${showCatalogStrip ? 'active' : ''}`}
            onClick={() => setShowCatalogStrip((s) => !s)}
          >
            12 Kutu Kataloğu
          </button>
          <button type="button" className="nav-link" onClick={onOpenApiModal}>
            {activeEngineBadge.isLive ? `● ${activeEngineBadge.label}` : 'API Anahtarı Bağla'}
          </button>

          <button type="button" className="nav-login-trigger" onClick={focusLogin}>
            <span className="user-circle-icon" aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 20C4 16.6863 7.58172 14 12 14C16.4183 14 20 16.6863 20 20" />
              </svg>
            </span>
            <span>Giriş Yap</span>
          </button>

          <button type="button" className="btn-wedu-yellow" onClick={focusLogin}>
            Hemen Başla
          </button>
        </nav>
      </header>

      {showCatalogStrip && (
        <section className="catalog-showcase-strip">
          <span>Hazır Şema Bileşenleri (&ldquo;Üretme, Seç!&rdquo;):</span>
          <div className="catalog-tags">
            {[
              'Geri Sayım',
              'Yapılacaklar',
              'Canlı Hava Durumu',
              'Canlı Döviz Kuru',
              'Vize-Final Hesaplayıcı',
              'Veri Grafiği',
              'Pomodoro',
              'Dünya Saati',
              'Alışkanlık Zinciri',
              'Hızlı Bağlantılar',
              'Akıllı Not',
              'Piksel Vitrini',
            ].map((item) => (
              <span key={item} className="cat-pill">
                {item}
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Main Split Hero */}
      <main className="landing-hero">
        <div className="hero-left">
          <h1 className="hero-headline">
            Düşün.
            <br />
            Söyle. Şekillensin.
          </h1>

          <p className="hero-subtext">
            <strong>Senin Tuvalin</strong>, hazır kutular olmadan <strong>bomboş bir tuvalle</strong> başlar. Ne görmek istediğini yaz ya da sesle söyle; yapay zekâ kutunu önerip önizletsin, sen onayladıkça sayfan sana özel şekillensin.
          </p>

          <form onSubmit={handleSubmit} className="hero-auth-form">
            <div className="hero-auth-row">
              <input
                ref={inputRef}
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Kullanıcı adın (örn. arda)"
                required
                autoFocus
                data-testid="login-username-input"
              />
              {showPin && (
                <input
                  type="password"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="PIN (isteğe bağlı)"
                  className="pin-small-input"
                  data-testid="login-pin-input"
                />
              )}
              <button
                type="submit"
                className="btn-wedu-black"
                data-testid="login-submit-btn"
              >
                Tuvalimi Aç
              </button>
            </div>

            <div className="hero-auth-meta">
              <button
                type="button"
                className="text-link-btn"
                onClick={() => setShowPin((p) => !p)}
              >
                <Lock size={12} />
                <span>{showPin ? 'PIN alanını gizle' : 'İsteğe bağlı PIN ekle'}</span>
              </button>

              <button
                type="button"
                className="text-link-btn"
                onClick={onOpenApiModal}
              >
                <KeyRound size={12} />
                <span>
                  {activeEngineBadge.isLive
                    ? activeEngineBadge.label
                    : 'Gemini / OpenRouter / Groq Key Bağla'}
                </span>
              </button>
            </div>

            {error && (
              <div className="auth-error" role="alert" data-testid="auth-error">
                {error}
              </div>
            )}

            {knownUsers.length > 0 && (
              <div className="known-users-bar">
                <span>Kayıtlı tuvaller:</span>
                {knownUsers.map((u) => (
                  <button
                    key={u}
                    type="button"
                    className="known-user-chip"
                    onClick={() => setUsername(u)}
                  >
                    @{u}
                  </button>
                ))}
              </div>
            )}
          </form>

          {/* Bottom 3 Feature Pillars (WeDu Style) */}
          <div className="hero-pillars">
            <div className="pillar-item">
              <div className="pillar-icon-box">
                <ShieldCheck size={20} />
              </div>
              <div className="pillar-label">
                <span>Hız &amp;</span>
                <span>Güvenlik</span>
              </div>
            </div>

            <div className="pillar-item">
              <div className="pillar-icon-box">
                <Layers size={20} />
              </div>
              <div className="pillar-label">
                <span>Esnek 2B &amp;</span>
                <span>Kalıcı Tuval</span>
              </div>
            </div>

            <div className="pillar-item">
              <div className="pillar-icon-box">
                <Sparkles size={20} />
              </div>
              <div className="pillar-label">
                <span>Canlı AI &amp;</span>
                <span>Gerçek Veri</span>
              </div>
            </div>
          </div>
        </div>

        <div className="hero-right">
          <HeroIllustration />
        </div>
      </main>
    </div>
  );
};
