import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Cloud,
  CloudRain,
  CloudSnow,
  ExternalLink,
  Flame,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Sun,
  Wind,
} from 'lucide-react';
import {
  CalculatorProps,
  ChartProps,
  ClockProps,
  CountdownProps,
  CurrencyProps,
  HabitProps,
  LinksProps,
  NoteProps,
  PixelWallProps,
  PomodoroProps,
  TodoProps,
  WeatherCondition,
  WeatherForecastDay,
  WeatherProps,
  WidgetPropsMap,
  WidgetSpec,
  WidgetType,
} from '../core/schema';

interface RendererProps {
  widget: WidgetSpec;
  nowMs: number;
  isLiveMode: boolean;
  isPreview?: boolean;
  onUpdateProps?: <T extends WidgetType>(nextProps: WidgetPropsMap[T]) => void;
}

function mapWmoToCondition(code: number): WeatherCondition {
  if (code === 0 || code === 1) return 'sunny';
  if (code >= 71 && code <= 86) return 'snowy';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95) return 'rainy';
  return 'cloudy';
}

function WeatherIcon({ condition, size = 28 }: { condition: WeatherCondition; size?: number }) {
  switch (condition) {
    case 'sunny':
      return <Sun size={size} className="weather-icon sunny" />;
    case 'rainy':
      return <CloudRain size={size} className="weather-icon rainy" />;
    case 'snowy':
      return <CloudSnow size={size} className="weather-icon snowy" />;
    case 'windy':
      return <Wind size={size} className="weather-icon windy" />;
    default:
      return <Cloud size={size} className="weather-icon cloudy" />;
  }
}

const CONDITION_TR: Record<WeatherCondition, string> = {
  sunny: 'Açık & Güneşli',
  cloudy: 'Parçalı Bulutlu',
  rainy: 'Yağmurlu',
  snowy: 'Kar Yağışlı',
  windy: 'Rüzgârlı',
};

function CountdownWidget({ props, nowMs }: { props: CountdownProps; nowMs: number }) {
  const targetMs = Date.parse(props.targetDate);
  const diffMs = Math.max(0, targetMs - nowMs);
  const totalSec = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;

  let progressPct = 0;
  if (props.showProgressBar) {
    const startMs = props.startDate ? Date.parse(props.startDate) : targetMs - 30 * 86400 * 1000;
    const span = Math.max(1000, targetMs - startMs);
    const rawPct = ((nowMs - startMs) / span) * 100;
    progressPct = Math.min(100, Math.max(14, Math.round(rawPct || 18)));
  }

  const formattedTarget = new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Istanbul',
  }).format(new Date(targetMs));

  return (
    <div className="w-countdown">
      <div className="countdown-grid">
        <div className="cd-cell">
          <span className="cd-num">{String(days).padStart(2, '0')}</span>
          <span className="cd-lbl">GÜN</span>
        </div>
        <div className="cd-cell">
          <span className="cd-num">{String(hours).padStart(2, '0')}</span>
          <span className="cd-lbl">SAAT</span>
        </div>
        <div className="cd-cell">
          <span className="cd-num">{String(mins).padStart(2, '0')}</span>
          <span className="cd-lbl">DK</span>
        </div>
        <div className="cd-cell">
          <span className="cd-num">{String(secs).padStart(2, '0')}</span>
          <span className="cd-lbl">SN</span>
        </div>
      </div>

      {props.showProgressBar && (
        <div className="cd-progress-wrap" data-testid="countdown-progress-bar">
          <div className="cd-progress-meta">
            <span>Dönem İlerlemesi</span>
            <strong>%{progressPct}</strong>
          </div>
          <div className="cd-progress-track">
            <div className="cd-progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
      )}

      <div className="cd-footer">
        <span>{props.subtitle || 'Hedef Zaman'}</span>
        <span className="cd-date-pill">{formattedTarget}</span>
      </div>
    </div>
  );
}

function TodoWidget({
  props,
  isPreview,
  onChange,
}: {
  props: TodoProps;
  isPreview?: boolean;
  onChange?: (next: TodoProps) => void;
}) {
  const [draft, setDraft] = useState('');
  const doneCount = props.items.filter((i) => i.done).length;
  const pct = props.items.length > 0 ? Math.round((doneCount / props.items.length) * 100) : 0;

  const toggleItem = (id: string) => {
    if (isPreview || !onChange) return;
    onChange({
      ...props,
      items: props.items.map((it) => (it.id === id ? { ...it, done: !it.done } : it)),
    });
  };

  const addItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (isPreview || !onChange || !draft.trim()) return;
    onChange({
      ...props,
      items: [
        ...props.items,
        {
          id: `todo-${Date.now()}`,
          text: draft.trim().slice(0, 140),
          done: false,
          priority: 'normal',
        },
      ],
    });
    setDraft('');
  };

  return (
    <div className="w-todo">
      {props.showProgress && (
        <div className="todo-progress-row">
          <div className="cd-progress-track">
            <div className="cd-progress-fill" style={{ width: `${pct}%` }} />
          </div>
          <span className="todo-count-badge">
            {doneCount}/{props.items.length}
          </span>
        </div>
      )}

      <ul className="todo-list">
        {props.items.map((item) => (
          <li
            key={item.id}
            className={`todo-item ${item.done ? 'done' : ''}`}
            onClick={() => toggleItem(item.id)}
          >
            {item.done ? (
              <CheckCircle2 size={16} className="todo-check checked" />
            ) : (
              <Circle size={16} className="todo-check" />
            )}
            <span className="todo-text">{item.text}</span>
            {item.priority === 'high' && !item.done && <span className="prio-tag">Önemli</span>}
          </li>
        ))}
      </ul>

      {!isPreview && onChange && (
        <form className="todo-add-form" onSubmit={addItem}>
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Yeni görev yazıp Enter'a bas..."
            aria-label="Yeni görev ekle"
          />
          <button type="submit" aria-label="Görev Ekle">
            <Plus size={15} />
          </button>
        </form>
      )}
    </div>
  );
}

function WeatherWidget({
  props,
  isLiveMode,
}: {
  props: WeatherProps;
  isLiveMode: boolean;
}) {
  const [liveData, setLiveData] = useState<{
    city: string;
    tempC: number;
    condition: WeatherCondition;
    humidity: number;
    windKmh: number;
    forecast: WeatherForecastDay[];
    isLive: boolean;
  }>({
    city: props.city,
    tempC: props.tempC,
    condition: props.condition,
    humidity: props.humidity,
    windKmh: props.windKmh,
    forecast: props.forecast,
    isLive: false,
  });
  const [fetching, setFetching] = useState(false);

  const fetchOpenMeteo = useCallback(async () => {
    if (!isLiveMode) return;
    setFetching(true);
    try {
      const geoRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          props.city
        )}&count=1&language=tr&format=json`
      );
      if (!geoRes.ok) return;
      const geoJson = (await geoRes.json()) as {
        results?: Array<{ name: string; latitude: number; longitude: number }>;
      };
      const loc = geoJson.results?.[0];
      if (!loc) return;

      const wxRes = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max&timezone=auto&forecast_days=5`
      );
      if (!wxRes.ok) return;
      const wxJson = (await wxRes.json()) as {
        current?: {
          temperature_2m?: number;
          relative_humidity_2m?: number;
          weather_code?: number;
          wind_speed_10m?: number;
        };
        daily?: {
          time?: string[];
          weather_code?: number[];
          temperature_2m_max?: number[];
        };
      };

      const cur = wxJson.current;
      if (!cur) return;

      const dayFmt = new Intl.DateTimeFormat('tr-TR', { weekday: 'short' });
      const forecast: WeatherForecastDay[] = (wxJson.daily?.time || [])
        .slice(0, 5)
        .map((isoDay, idx) => ({
          day: dayFmt.format(new Date(`${isoDay}T12:00:00`)),
          tempC: Math.round(wxJson.daily?.temperature_2m_max?.[idx] ?? cur.temperature_2m ?? 15),
          condition: mapWmoToCondition(wxJson.daily?.weather_code?.[idx] ?? 0),
        }));

      setLiveData({
        city: loc.name || props.city,
        tempC: Math.round(cur.temperature_2m ?? props.tempC),
        condition: mapWmoToCondition(cur.weather_code ?? 0),
        humidity: Math.round(cur.relative_humidity_2m ?? props.humidity),
        windKmh: Math.round(cur.wind_speed_10m ?? props.windKmh),
        forecast: forecast.length > 0 ? forecast : props.forecast,
        isLive: true,
      });
    } catch {
      // Offline fallback keeps cached props cleanly
    } finally {
      setFetching(false);
    }
  }, [isLiveMode, props]);

  useEffect(() => {
    setLiveData({
      city: props.city,
      tempC: props.tempC,
      condition: props.condition,
      humidity: props.humidity,
      windKmh: props.windKmh,
      forecast: props.forecast,
      isLive: false,
    });
    void fetchOpenMeteo();
  }, [props.city, fetchOpenMeteo]);

  return (
    <div className="w-weather">
      <div className="weather-main">
        <div className="weather-temp-group">
          <WeatherIcon condition={liveData.condition} size={34} />
          <div>
            <div className="weather-temp">{liveData.tempC}°C</div>
            <div className="weather-cond">
              {CONDITION_TR[liveData.condition]}
              {liveData.isLive && <span className="live-dot-badge">● Canlı</span>}
            </div>
          </div>
        </div>
        <div className="weather-stats">
          <div>
            Nem: <strong>%{liveData.humidity}</strong>
          </div>
          <div>
            Rüzgâr: <strong>{liveData.windKmh} km/s</strong>
          </div>
          {isLiveMode && (
            <button
              type="button"
              className="btn-inline-refresh"
              onClick={() => void fetchOpenMeteo()}
              title="Canlı veriyi yenile"
            >
              <RefreshCw size={11} className={fetching ? 'spin' : ''} /> Yenile
            </button>
          )}
        </div>
      </div>

      {props.showForecast && liveData.forecast.length > 0 && (
        <div className="weather-forecast" data-testid="weather-forecast">
          {liveData.forecast.map((f, idx) => (
            <div key={`${f.day}-${idx}`} className="wf-day">
              <span>{f.day}</span>
              <WeatherIcon condition={f.condition} size={15} />
              <strong>{f.tempC}°</strong>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function CurrencyWidget({
  props,
  isLiveMode,
}: {
  props: CurrencyProps;
  isLiveMode: boolean;
}) {
  const [amount, setAmount] = useState(String(props.amount || 100));
  const [base, setBase] = useState<'USD' | 'EUR' | 'GBP'>(props.baseCurrency);
  const [rates, setRates] = useState({
    USD: props.usdTry,
    EUR: props.eurTry,
    GBP: props.gbpTry,
    isLive: false,
  });

  useEffect(() => {
    if (!isLiveMode) return;
    let active = true;
    (async () => {
      try {
        const res = await fetch('https://open.er-api.com/v6/latest/USD');
        if (!res.ok) return;
        const data = (await res.json()) as { rates?: Record<string, number> };
        const tryRate = data.rates?.TRY;
        const eurPerUsd = data.rates?.EUR;
        const gbpPerUsd = data.rates?.GBP;
        if (active && tryRate && eurPerUsd && gbpPerUsd) {
          setRates({
            USD: Number(tryRate.toFixed(2)),
            EUR: Number((tryRate / eurPerUsd).toFixed(2)),
            GBP: Number((tryRate / gbpPerUsd).toFixed(2)),
            isLive: true,
          });
        }
      } catch {
        // Keep fallback
      }
    })();
    return () => {
      active = false;
    };
  }, [isLiveMode]);

  const converted = (Number(amount) || 0) * rates[base];

  return (
    <div className="w-currency">
      <div className="currency-rates-strip">
        <div className="rate-chip">
          <span>USD/TRY</span>
          <strong>{rates.USD.toFixed(2)} ₺</strong>
        </div>
        <div className="rate-chip">
          <span>EUR/TRY</span>
          <strong>{rates.EUR.toFixed(2)} ₺</strong>
        </div>
        <div className="rate-chip">
          <span>GBP/TRY</span>
          <strong>{rates.GBP.toFixed(2)} ₺</strong>
        </div>
      </div>
      <div className="currency-converter-row">
        <input
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          aria-label="Miktar"
        />
        <select
          value={base}
          onChange={(e) => setBase(e.target.value as 'USD' | 'EUR' | 'GBP')}
          aria-label="Para birimi"
        >
          <option value="USD">USD ($)</option>
          <option value="EUR">EUR (€)</option>
          <option value="GBP">GBP (£)</option>
        </select>
        <div className="currency-total">
          = {converted.toLocaleString('tr-TR', { maximumFractionDigits: 2 })} ₺
        </div>
      </div>
    </div>
  );
}

function NoteWidget({
  props,
  isPreview,
  onChange,
}: {
  props: NoteProps;
  isPreview?: boolean;
  onChange?: (next: NoteProps) => void;
}) {
  return (
    <div className="w-note">
      {props.tag && <span className="note-tag">{props.tag}</span>}
      {isPreview || !onChange ? (
        <p className="note-body">{props.content}</p>
      ) : (
        <textarea
          className="note-editor"
          value={props.content}
          onChange={(e) => onChange({ ...props, content: e.target.value })}
          rows={3}
          aria-label="Not içeriği"
        />
      )}
      {props.bullets.length > 0 && (
        <ul className="note-bullets">
          {props.bullets.map((b, i) => (
            <li key={i}>{b}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ClockWidget({ props, nowMs }: { props: ClockProps; nowMs: number }) {
  const dateObj = new Date(nowMs);
  const timeStr = new Intl.DateTimeFormat('tr-TR', {
    timeZone: props.timezone,
    hour: '2-digit',
    minute: '2-digit',
    ...(props.showSeconds ? { second: '2-digit' } : {}),
    hour12: !props.format24h,
  }).format(dateObj);

  const dateStr = new Intl.DateTimeFormat('tr-TR', {
    timeZone: props.timezone,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(dateObj);

  return (
    <div className="w-clock">
      <div className="clock-city">
        {props.cityLabel} · {props.timezone}
      </div>
      <div className="clock-digits">{timeStr}</div>
      {props.showDate && <div className="clock-date">{dateStr}</div>}
    </div>
  );
}

function PomodoroWidget({ props }: { props: PomodoroProps }) {
  const [secondsLeft, setSecondsLeft] = useState(props.workMinutes * 60);
  const [running, setRunning] = useState(false);
  const [isBreak, setIsBreak] = useState(false);

  useEffect(() => {
    setSecondsLeft(props.workMinutes * 60);
    setRunning(false);
    setIsBreak(false);
  }, [props.workMinutes]);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          const nextBreak = !isBreak;
          setIsBreak(nextBreak);
          return (nextBreak ? props.breakMinutes : props.workMinutes) * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [running, isBreak, props.workMinutes, props.breakMinutes]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  return (
    <div className="w-pomodoro">
      <div className="pomo-meta">
        <span className="pomo-badge">{isBreak ? 'Mola Zamanı' : 'Odak Oturumu'}</span>
        <span className="pomo-task">{props.taskLabel}</span>
      </div>
      <div className="pomo-time">
        {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
      </div>
      <div className="pomo-controls">
        <button
          type="button"
          className="btn-pomo-primary"
          onClick={() => setRunning((r) => !r)}
        >
          {running ? <Pause size={14} /> : <Play size={14} />}
          <span>{running ? 'Duraklat' : 'Başlat'}</span>
        </button>
        <button
          type="button"
          className="btn-pomo-reset"
          onClick={() => {
            setRunning(false);
            setIsBreak(false);
            setSecondsLeft(props.workMinutes * 60);
          }}
          aria-label="Sıfırla"
        >
          <RotateCcw size={14} />
        </button>
      </div>
    </div>
  );
}

function ChartWidget({ props }: { props: ChartProps }) {
  const maxVal = Math.max(...props.values, 1);
  const total = props.values.reduce((a, b) => a + Math.max(0, b), 0) || 1;

  if (props.chartType === 'line') {
    const points = props.values
      .map((val, idx) => {
        const x = 18 + (idx / Math.max(1, props.values.length - 1)) * 224;
        const y = 76 - (val / maxVal) * 58;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

    return (
      <div className="w-chart">
        <svg viewBox="0 0 260 95" className="chart-svg">
          <polyline
            fill="none"
            stroke="#141414"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={points}
          />
          {props.values.map((val, idx) => {
            const x = 18 + (idx / Math.max(1, props.values.length - 1)) * 224;
            const y = 76 - (val / maxVal) * 58;
            return (
              <g key={idx}>
                <circle cx={x} cy={y} r="4.2" fill="#FFC629" stroke="#141414" strokeWidth="1.8" />
                <text x={x} y="91" textAnchor="middle" className="svg-lbl">
                  {props.labels[idx]}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    );
  }

  if (props.chartType === 'donut') {
    return (
      <div className="w-chart donut-list">
        {props.values.map((v, i) => {
          const pct = Math.round((Math.max(0, v) / total) * 100);
          return (
            <div key={i} className="donut-row">
              <span className="donut-lbl">{props.labels[i]}</span>
              <div className="cd-progress-track">
                <div className="cd-progress-fill" style={{ width: `${pct}%` }} />
              </div>
              <strong className="donut-val">
                {v}
                {props.unit}
              </strong>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="w-chart">
      <div className="bar-chart-cols">
        {props.values.map((val, idx) => {
          const hPct = Math.max(10, Math.round((val / maxVal) * 100));
          return (
            <div key={idx} className="bar-col">
              <span className="bar-val">{val}</span>
              <div className="bar-track">
                <div className="bar-fill" style={{ height: `${hPct}%` }} />
              </div>
              <span className="bar-lbl">{props.labels[idx]}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function LinksWidget({ props }: { props: LinksProps }) {
  return (
    <div className="w-links">
      {props.links.map((lnk, idx) => (
        <a
          key={idx}
          href={lnk.url}
          target="_blank"
          rel="noopener noreferrer"
          className="link-row"
        >
          <div>
            <div className="link-title">{lnk.label}</div>
            {lnk.description && <div className="link-desc">{lnk.description}</div>}
          </div>
          <ExternalLink size={14} />
        </a>
      ))}
    </div>
  );
}

function HabitWidget({
  props,
  isPreview,
  onChange,
}: {
  props: HabitProps;
  isPreview?: boolean;
  onChange?: (next: HabitProps) => void;
}) {
  const dayNames = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

  const toggleDay = (idx: number) => {
    if (isPreview || !onChange) return;
    const nextDays = props.days.map((d, i) => (i === idx ? !d : d));
    onChange({
      ...props,
      days: nextDays,
      streak: nextDays.filter(Boolean).length,
    });
  };

  return (
    <div className="w-habit">
      <div className="habit-top">
        <div>
          <div className="habit-name">{props.habitName}</div>
          <div className="habit-sub">{props.targetText}</div>
        </div>
        <div className="habit-streak">
          <Flame size={16} />
          <strong>{props.streak} gün</strong>
        </div>
      </div>
      <div className="habit-days">
        {dayNames.map((dName, idx) => (
          <button
            key={dName}
            type="button"
            className={`habit-day-btn ${props.days[idx] ? 'active' : ''}`}
            onClick={() => toggleDay(idx)}
          >
            <span>{dName}</span>
            <span className="habit-dot" />
          </button>
        ))}
      </div>
    </div>
  );
}

function CalculatorWidget({ props }: { props: CalculatorProps }) {
  const [a, setA] = useState(props.mode === 'grade' ? '55' : props.mode === 'bmi' ? '74' : '100');
  const [b, setB] = useState(props.mode === 'grade' ? '70' : props.mode === 'bmi' ? '178' : '25');
  const [op, setOp] = useState<'+' | '-' | '*' | '/'>('+');

  const summary = useMemo(() => {
    const numA = Number(a) || 0;
    const numB = Number(b) || 0;

    if (props.mode === 'grade') {
      const avg = (numA * props.vizeWeight) / 100 + (numB * props.finalWeight) / 100;
      const neededFinal = Math.max(
        0,
        Math.ceil(((props.passScore - (numA * props.vizeWeight) / 100) * 100) / props.finalWeight)
      );
      return {
        headline: `Ortalama: ${avg.toFixed(1)}`,
        detail:
          avg >= props.passScore
            ? `Geçti (Baraj ${props.passScore})`
            : `Geçmek için finalde en az ${neededFinal} gerekli`,
      };
    }

    if (props.mode === 'budget') {
      const converted = numA * props.currencyRate;
      return {
        headline: `${converted.toLocaleString('tr-TR', { maximumFractionDigits: 2 })} ₺`,
        detail: `Kur çarpanı: ${props.currencyRate} · Ek bütçe: +${numB} USD`,
      };
    }

    if (props.mode === 'bmi') {
      const hMeters = Math.max(0.5, numB / 100);
      const bmi = numA / (hMeters * hMeters);
      return {
        headline: `VKİ: ${bmi.toFixed(1)}`,
        detail: bmi < 25 ? 'Normal Aralık' : 'Takip Önerilir',
      };
    }

    let res = 0;
    if (op === '+') res = numA + numB;
    else if (op === '-') res = numA - numB;
    else if (op === '*') res = numA * numB;
    else res = numB !== 0 ? numA / numB : 0;

    return {
      headline: `= ${Number(res.toFixed(4))}`,
      detail: 'Özelleştirilebilir Hesap Kutusu',
    };
  }, [a, b, op, props]);

  return (
    <div className="w-calc">
      <div className="calc-inputs">
        <label>
          <span>
            {props.mode === 'grade'
              ? `Vize (%${props.vizeWeight})`
              : props.mode === 'bmi'
              ? 'Kilo (kg)'
              : 'Değer 1'}
          </span>
          <input type="number" value={a} onChange={(e) => setA(e.target.value)} />
        </label>

        {props.mode === 'standard' && (
          <div className="calc-ops">
            {(['+', '-', '*', '/'] as const).map((sym) => (
              <button
                key={sym}
                type="button"
                className={op === sym ? 'active' : ''}
                onClick={() => setOp(sym)}
              >
                {sym}
              </button>
            ))}
          </div>
        )}

        <label>
          <span>
            {props.mode === 'grade'
              ? `Final (%${props.finalWeight})`
              : props.mode === 'bmi'
              ? 'Boy (cm)'
              : 'Değer 2'}
          </span>
          <input type="number" value={b} onChange={(e) => setB(e.target.value)} />
        </label>
      </div>

      <div className="calc-result">
        <strong>{summary.headline}</strong>
        <span>{summary.detail}</span>
      </div>
    </div>
  );
}

function PixelWallWidget({ props }: { props: PixelWallProps }) {
  const cells = Array.from(
    { length: 40 },
    (_, i) => i < Math.round((props.occupiedBlocks / props.totalBlocks) * 40)
  );
  const revenue = props.occupiedBlocks * props.pricePerBlock;
  const sym = props.currency === 'USD' ? '$' : '₺';

  return (
    <div className="w-pixel-wall">
      <div className="pw-header">
        <span>{props.slotLabel}</span>
        <strong>
          {sym}
          {revenue.toLocaleString('tr-TR')} gelir
        </strong>
      </div>
      <div className="pw-grid" aria-hidden="true">
        {cells.map((active, i) => (
          <span key={i} className={`pw-cell ${active ? 'sold' : ''}`} />
        ))}
      </div>
      <div className="pw-footer">
        <span>
          {props.occupiedBlocks}/{props.totalBlocks} kare dolu ({sym}
          {props.pricePerBlock}/kare)
        </span>
        {props.sponsorUrl ? (
          <a href={props.sponsorUrl} target="_blank" rel="noopener noreferrer">
            {props.sponsorName} ↗
          </a>
        ) : (
          <span>{props.sponsorName}</span>
        )}
      </div>
    </div>
  );
}

export const WidgetRenderer: React.FC<RendererProps> = ({
  widget,
  nowMs,
  isLiveMode,
  isPreview,
  onUpdateProps,
}) => {
  switch (widget.type) {
    case 'countdown':
      return <CountdownWidget props={widget.props} nowMs={nowMs} />;
    case 'todo':
      return (
        <TodoWidget
          props={widget.props}
          isPreview={isPreview}
          onChange={onUpdateProps ? (p) => onUpdateProps<'todo'>(p) : undefined}
        />
      );
    case 'weather':
      return <WeatherWidget props={widget.props} isLiveMode={isLiveMode} />;
    case 'currency':
      return <CurrencyWidget props={widget.props} isLiveMode={isLiveMode} />;
    case 'note':
      return (
        <NoteWidget
          props={widget.props}
          isPreview={isPreview}
          onChange={onUpdateProps ? (p) => onUpdateProps<'note'>(p) : undefined}
        />
      );
    case 'clock':
      return <ClockWidget props={widget.props} nowMs={nowMs} />;
    case 'pomodoro':
      return <PomodoroWidget props={widget.props} />;
    case 'chart':
      return <ChartWidget props={widget.props} />;
    case 'links':
      return <LinksWidget props={widget.props} />;
    case 'habit':
      return (
        <HabitWidget
          props={widget.props}
          isPreview={isPreview}
          onChange={onUpdateProps ? (p) => onUpdateProps<'habit'>(p) : undefined}
        />
      );
    case 'calculator':
      return <CalculatorWidget props={widget.props} />;
    case 'pixel_wall':
      return <PixelWallWidget props={widget.props} />;
  }
};
