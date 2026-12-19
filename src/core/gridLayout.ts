export const GRID_COLS = 12;
export const MAX_GRID_ROWS = 40;

export interface GridRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface GridItem extends GridRect {
  id: string;
}

export function clampGridRect(rect: GridRect): GridRect {
  const w = Math.min(GRID_COLS, Math.max(1, Math.round(rect.w)));
  const h = Math.min(6, Math.max(1, Math.round(rect.h)));
  const x = Math.min(GRID_COLS - w, Math.max(0, Math.round(rect.x)));
  const y = Math.min(MAX_GRID_ROWS, Math.max(0, Math.round(rect.y)));
  return { x, y, w, h };
}

export function rectsOverlap(a: GridRect, b: GridRect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function findFirstFreeSlot(existing: GridRect[], rawW: number, rawH: number): GridRect {
  const w = Math.min(GRID_COLS, Math.max(1, Math.round(rawW)));
  const h = Math.min(6, Math.max(1, Math.round(rawH)));

  for (let y = 0; y <= MAX_GRID_ROWS; y++) {
    for (let x = 0; x <= GRID_COLS - w; x++) {
      const candidate: GridRect = { x, y, w, h };
      const collides = existing.some((item) => rectsOverlap(candidate, item));
      if (!collides) {
        return candidate;
      }
    }
  }
  const maxY = existing.reduce((acc, item) => Math.max(acc, item.y + item.h), 0);
  return { x: 0, y: maxY, w, h };
}

export function resolveGridCollisions<T extends GridItem>(
  items: T[],
  activeId: string,
  desiredRect: GridRect
): T[] {
  const clamped = clampGridRect(desiredRect);
  const updated = items.map((item) =>
    item.id === activeId ? { ...item, ...clamped } : { ...item }
  );

  // Iteratively push down colliding non-active boxes so free 2D coordinates are preserved without overlap
  let changed = true;
  let guard = 0;
  while (changed && guard < 50) {
    changed = false;
    guard++;
    for (let i = 0; i < updated.length; i++) {
      for (let j = 0; j < updated.length; j++) {
        if (i === j) continue;
        const a = updated[i];
        const b = updated[j];
        if (rectsOverlap(a, b)) {
          // Active widget wins; push the other widget right below 'a'
          const mover = b.id === activeId ? a : b;
          const anchor = b.id === activeId ? b : a;
          const nextY = Math.min(MAX_GRID_ROWS, anchor.y + anchor.h);
          if (mover.y !== nextY) {
            mover.y = nextY;
            changed = true;
          }
        }
      }
    }
  }

  return updated;
}
