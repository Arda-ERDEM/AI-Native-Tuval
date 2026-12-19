import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Code2,
  GripHorizontal,
  Maximize2,
  Minimize2,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { GRID_COLS, GridRect, clampGridRect } from '../core/gridLayout';
import {
  IntentDecision,
  PinnedWidget,
  WidgetPropsMap,
  WidgetSpec,
  WidgetType,
  canonicalJsonString,
  computeDeterministicSha256,
} from '../core/schema';
import { ErrorBoundary } from './ErrorBoundary';
import { WidgetRenderer } from './WidgetRenderer';

const ROW_HEIGHT_PX = 152;
const GRID_GAP_PX = 18;

export interface PendingPreview {
  decision: IntentDecision;
  intentText: string;
  rect: GridRect;
  providerUsed: string;
  latencyMs: number;
}

interface CanvasGridProps {
  widgets: PinnedWidget[];
  pendingPreview: PendingPreview | null;
  activeRefineId: string | null;
  nowMs: number;
  isLiveMode: boolean;
  onConfirmPreview: () => void;
  onRejectPreview: () => void;
  onMoveOrResize: (id: string, rect: GridRect) => void;
  onSelectRefine: (id: string) => void;
  onDeleteWidget: (id: string) => void;
  onUpdateWidgetProps: <T extends WidgetType>(id: string, nextProps: WidgetPropsMap[T]) => void;
}

interface DragInteraction {
  id: string;
  mode: 'move' | 'resize';
  startClientX: number;
  startClientY: number;
  initialRect: GridRect;
  liveRect: GridRect;
}

const TYPE_LABELS_TR: Record<WidgetType, string> = {
  countdown: 'Geri Sayım',
  todo: 'Yapılacaklar',
  weather: 'Hava Durumu',
  currency: 'Canlı Döviz',
  note: 'Akıllı Not',
  clock: 'Saat',
  pomodoro: 'Pomodoro',
  chart: 'Grafik',
  links: 'Bağlantılar',
  habit: 'Alışkanlık',
  calculator: 'Hesaplayıcı',
  pixel_wall: 'Piksel Vitrini',
};

export const CanvasGrid: React.FC<CanvasGridProps> = ({
  widgets,
  pendingPreview,
  activeRefineId,
  nowMs,
  isLiveMode,
  onConfirmPreview,
  onRejectPreview,
  onMoveOrResize,
  onSelectRefine,
  onDeleteWidget,
  onUpdateWidgetProps,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState(1260);
  const [interaction, setInteraction] = useState<DragInteraction | null>(null);
  const [inspectedId, setInspectedId] = useState<string | null>(null);
  const [hashes, setHashes] = useState<Record<string, string>>({});

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateWidth = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 200) {
        setContainerWidth(rect.width);
      }
    };
    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const next: Record<string, string> = {};
      for (const w of widgets) {
        next[w.id] = (await computeDeterministicSha256(w)).slice(0, 12);
      }
      if (pendingPreview?.decision.widget) {
        next['__preview__'] = (
          await computeDeterministicSha256(pendingPreview.decision.widget)
        ).slice(0, 12);
      }
      if (active) setHashes(next);
    })();
    return () => {
      active = false;
    };
  }, [widgets, pendingPreview]);

  const isMobileStack = containerWidth < 760;
  const colWidthPx = Math.max(
    60,
    (containerWidth - GRID_GAP_PX * (GRID_COLS - 1)) / GRID_COLS
  );

  useEffect(() => {
    if (!interaction) return;

    const handlePointerMove = (e: PointerEvent) => {
      const dx = e.clientX - interaction.startClientX;
      const dy = e.clientY - interaction.startClientY;
      const stepX = colWidthPx + GRID_GAP_PX;
      const stepY = ROW_HEIGHT_PX + GRID_GAP_PX;
      const deltaCols = Math.round(dx / stepX);
      const deltaRows = Math.round(dy / stepY);

      const rawNext: GridRect =
        interaction.mode === 'move'
          ? {
              ...interaction.initialRect,
              x: interaction.initialRect.x + deltaCols,
              y: interaction.initialRect.y + deltaRows,
            }
          : {
              ...interaction.initialRect,
              w: Math.max(2, interaction.initialRect.w + deltaCols),
              h: Math.max(1, interaction.initialRect.h + deltaRows),
            };

      setInteraction((prev) =>
        prev ? { ...prev, liveRect: clampGridRect(rawNext) } : null
      );
    };

    const handlePointerUp = () => {
      setInteraction((prev) => {
        if (prev) {
          onMoveOrResize(prev.id, prev.liveRect);
        }
        return null;
      });
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [interaction, colWidthPx, onMoveOrResize]);

  const rectToStyle = (rect: GridRect): React.CSSProperties => {
    if (isMobileStack) {
      return { position: 'relative', width: '100%', minHeight: rect.h * 140 };
    }
    const left = rect.x * (colWidthPx + GRID_GAP_PX);
    const top = rect.y * (ROW_HEIGHT_PX + GRID_GAP_PX);
    const width = rect.w * colWidthPx + (rect.w - 1) * GRID_GAP_PX;
    const height = rect.h * ROW_HEIGHT_PX + (rect.h - 1) * GRID_GAP_PX;
    return {
      position: 'absolute',
      left: `${Math.round(left)}px`,
      top: `${Math.round(top)}px`,
      width: `${Math.round(width)}px`,
      height: `${Math.round(height)}px`,
    };
  };

  const maxRowUsed = Math.max(
    4,
    ...widgets.map((w) => w.y + w.h),
    pendingPreview ? pendingPreview.rect.y + pendingPreview.rect.h + 1 : 0,
    interaction ? interaction.liveRect.y + interaction.liveRect.h + 1 : 0
  );

  const canvasMinHeight = isMobileStack
    ? undefined
    : Math.max(600, maxRowUsed * (ROW_HEIGHT_PX + GRID_GAP_PX) + 120);

  const isEmpty = widgets.length === 0 && !pendingPreview;

  const renderPreviewCard = () => {
    if (!pendingPreview) return null;
    const { decision, rect, providerUsed } = pendingPreview;

    if (decision.action === 'delete') {
      const target = widgets.find((w) => w.id === decision.targetWidgetId);
      const delRect = target
        ? { x: target.x, y: target.y, w: target.w, h: target.h }
        : rect;
      return (
        <div
          className="widget-card preview-card preview-delete accent-rose"
          style={rectToStyle(delRect)}
          data-testid="widget-preview-card"
        >
          <div className="preview-confirm-banner">
            <div className="preview-question">
              <Trash2 size={15} />
              <span>{decision.explanation}</span>
            </div>
            <div className="preview-actions">
              <button
                type="button"
                className="btn-confirm-yes danger"
                onClick={onConfirmPreview}
                data-testid="confirm-preview-yes"
              >
                <Check size={14} /> Evet, Sil
              </button>
              <button
                type="button"
                className="btn-confirm-no"
                onClick={onRejectPreview}
                data-testid="confirm-preview-no"
              >
                <X size={14} /> Hayır, Kalsın
              </button>
            </div>
          </div>
        </div>
      );
    }

    const spec: WidgetSpec | undefined = decision.widget;
    if (!spec) return null;

    const isUpdate = decision.action === 'update';

    return (
      <div
        className={`widget-card preview-card accent-${spec.accent}`}
        style={rectToStyle(rect)}
        data-testid="widget-preview-card"
        data-widget-type={spec.type}
      >
        <div className="preview-confirm-banner">
          <div className="preview-question">
            <Sparkles size={15} />
            <strong>{isUpdate ? 'Güncellemeyi saklayayım mı?' : 'Saklayayım mı?'}</strong>
            <span className="preview-provider-tag">{providerUsed}</span>
          </div>
          <div className="preview-actions">
            <button
              type="button"
              className="btn-confirm-yes"
              onClick={onConfirmPreview}
              data-testid="confirm-preview-yes"
            >
              <Check size={14} /> Evet, {isUpdate ? 'Güncelle' : 'Sabitle'}
            </button>
            <button
              type="button"
              className="btn-confirm-no"
              onClick={onRejectPreview}
              data-testid="confirm-preview-no"
            >
              <X size={14} /> Hayır
            </button>
          </div>
        </div>

        <div className="widget-header preview-header">
          <div className="widget-title-wrap">
            <span className="widget-type-pill">{TYPE_LABELS_TR[spec.type]}</span>
            <h3 className="widget-title">{spec.title}</h3>
          </div>
          <span className="hash-pill" title="Deterministik SHA-256 Özeti">
            #{hashes['__preview__'] || '...'}
          </span>
        </div>

        <div className="widget-body">
          <ErrorBoundary fallbackTitle="Önizleme Hatası">
            <WidgetRenderer
              widget={spec}
              nowMs={nowMs}
              isLiveMode={isLiveMode}
              isPreview
            />
          </ErrorBoundary>
        </div>
      </div>
    );
  };

  return (
    <section
      ref={containerRef}
      className={`canvas-surface ${isEmpty ? 'is-empty' : ''} ${
        isMobileStack ? 'mobile-stack' : ''
      }`}
      style={{ minHeight: canvasMinHeight }}
      data-testid="canvas-surface"
      data-widget-count={widgets.length}
      aria-label="Senin Tuvalin Kişisel Çalışma Alanı"
    >
      {isEmpty && (
        <div className="empty-canvas-watermark" data-testid="empty-canvas-state">
          <div className="watermark-ring" />
          <p className="watermark-title">Senin Tuvalin şu an bomboş.</p>
          <p className="watermark-sub">
            Aşağıdaki niyet çubuğuna ne görmek istediğini yaz ya da mikrofonla söyle; sayfan seninle birlikte şekillensin.
          </p>
        </div>
      )}

      {interaction && !isMobileStack && (
        <div
          className="grid-drop-ghost"
          style={rectToStyle(interaction.liveRect)}
          aria-hidden="true"
        />
      )}

      {widgets.map((widget) => {
        const isBeingUpdatedInPreview =
          pendingPreview?.decision.action === 'update' &&
          pendingPreview.decision.targetWidgetId === widget.id;
        if (isBeingUpdatedInPreview) {
          return null;
        }

        const effectiveRect: GridRect =
          interaction?.id === widget.id
            ? interaction.liveRect
            : { x: widget.x, y: widget.y, w: widget.w, h: widget.h };

        const isRefineTarget = activeRefineId === widget.id;
        const isInspected = inspectedId === widget.id;

        return (
          <article
            key={widget.id}
            className={`widget-card pinned-card accent-${widget.accent} ${
              interaction?.id === widget.id ? 'is-dragging' : ''
            } ${isRefineTarget ? 'is-refine-target' : ''}`}
            style={rectToStyle(effectiveRect)}
            data-testid="pinned-widget"
            data-widget-id={widget.id}
            data-widget-type={widget.type}
            data-grid-x={effectiveRect.x}
            data-grid-y={effectiveRect.y}
            data-grid-w={effectiveRect.w}
            data-grid-h={effectiveRect.h}
          >
            <header className="widget-header">
              <div
                className="widget-drag-handle"
                title="Sürükleyip taşı"
                data-testid="widget-drag-handle"
                onPointerDown={(e) => {
                  if (isMobileStack) return;
                  e.preventDefault();
                  setInteraction({
                    id: widget.id,
                    mode: 'move',
                    startClientX: e.clientX,
                    startClientY: e.clientY,
                    initialRect: { x: widget.x, y: widget.y, w: widget.w, h: widget.h },
                    liveRect: { x: widget.x, y: widget.y, w: widget.w, h: widget.h },
                  });
                }}
              >
                <GripHorizontal size={15} className="drag-grip-icon" />
                <span className="widget-type-pill">{TYPE_LABELS_TR[widget.type]}</span>
                <h3 className="widget-title">{widget.title}</h3>
              </div>

              <div className="widget-toolbar">
                <button
                  type="button"
                  className={`icon-btn ${isRefineTarget ? 'active' : ''}`}
                  title="Bu kutuyu yeni bir istekle iyileştir (Z6)"
                  data-testid="widget-refine-btn"
                  onClick={() => onSelectRefine(widget.id)}
                >
                  <Sparkles size={13} />
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  title="Kutuyu küçült (Z5)"
                  data-testid="widget-shrink-btn"
                  onClick={() =>
                    onMoveOrResize(widget.id, {
                      x: widget.x,
                      y: widget.y,
                      w: Math.max(2, widget.w - 1),
                      h: Math.max(1, widget.h - (widget.w <= 3 ? 1 : 0)),
                    })
                  }
                >
                  <Minimize2 size={13} />
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  title="Kutuyu büyüt (Z5)"
                  data-testid="widget-grow-btn"
                  onClick={() =>
                    onMoveOrResize(widget.id, {
                      x: widget.x,
                      y: widget.y,
                      w: Math.min(GRID_COLS, widget.w + 1),
                      h: Math.min(5, widget.h + (widget.w >= 4 ? 1 : 0)),
                    })
                  }
                >
                  <Maximize2 size={13} />
                </button>
                <button
                  type="button"
                  className={`icon-btn ${isInspected ? 'active' : ''}`}
                  title="Yapılandırılmış JSON Şeması ve SHA-256 Özeti"
                  onClick={() => setInspectedId(isInspected ? null : widget.id)}
                >
                  <Code2 size={13} />
                </button>
                <button
                  type="button"
                  className="icon-btn danger"
                  title="Kutuyu sil (Z6)"
                  data-testid="widget-delete-btn"
                  onClick={() => onDeleteWidget(widget.id)}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </header>

            <div className="widget-body">
              {isInspected ? (
                <div className="json-inspector">
                  <div className="json-inspector-meta">
                    <span>SHA-256: #{hashes[widget.id] || '...'}</span>
                    <span>
                      Konum: ({widget.x},{widget.y}) · Boyut: {widget.w}×{widget.h}
                    </span>
                  </div>
                  <pre>{JSON.stringify(JSON.parse(canonicalJsonString(widget)), null, 2)}</pre>
                </div>
              ) : (
                <ErrorBoundary
                  fallbackTitle="Kutu Bileşeni Hatası"
                  onReset={() => onDeleteWidget(widget.id)}
                >
                  <WidgetRenderer
                    widget={widget}
                    nowMs={nowMs}
                    isLiveMode={isLiveMode}
                    onUpdateProps={(nextProps) => onUpdateWidgetProps(widget.id, nextProps)}
                  />
                </ErrorBoundary>
              )}
            </div>

            {!isMobileStack && (
              <div
                className="widget-resize-handle"
                title="Boyutlandırmak için sürükle"
                data-testid="widget-resize-handle"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setInteraction({
                    id: widget.id,
                    mode: 'resize',
                    startClientX: e.clientX,
                    startClientY: e.clientY,
                    initialRect: { x: widget.x, y: widget.y, w: widget.w, h: widget.h },
                    liveRect: { x: widget.x, y: widget.y, w: widget.w, h: widget.h },
                  });
                }}
              >
                <span className="resize-dim-badge">
                  {effectiveRect.w}×{effectiveRect.h}
                </span>
              </div>
            )}
          </article>
        );
      })}

      {renderPreviewCard()}
    </section>
  );
};
