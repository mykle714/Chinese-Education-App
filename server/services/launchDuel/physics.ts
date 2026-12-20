/**
 * Launch physics — PURE geometry (docs/LAUNCH_GAME.md § 3c, § 3d, § 8).
 *
 * LAYER: service internals; no timers, no state, no I/O.
 *
 * FRAME. Everything is in ONE side's own frame: x in [0, W], y = 0 at the partition, y = H at
 * that side's bench. A word arriving from the enemy starts at negative y. The two frames are a
 * half turn apart (`toOtherSide`), and a plain box is identical after a half turn, so a word
 * keeps its tilt when it crosses and both phones agree on every collision.
 *
 * Words collide as plain rotated boxes (characters × font size), not as ink: ink differs per
 * device font and is not symmetric under the half turn.
 *
 * Used by: server/services/launchDuel/LaunchDuelRoom.ts.
 */

export interface FieldSize {
  width: number;
  height: number;
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Degrees. */
  tilt: number;
}

/** A corner of a path: the position, the distance travelled so far, and the x direction leaving it. */
export interface PathCorner {
  x: number;
  y: number;
  distance: number;
  dirX: number;
}

export interface Flight {
  corners: PathCorner[];
  /** Constant: nothing reflects the y direction. */
  dirY: number;
}

/** March step, units. Landing precision; also the largest gap left between touching words. */
const STEP = 2;
/** Words closer than this count as touching. Must exceed the gap a landing can leave. */
export const TOUCH_GAP = STEP * 1.5;

const rad = (deg: number) => (deg * Math.PI) / 180;

/** Half the width and height of the box's upright bounding rectangle. */
export function halfExtents(b: Pick<Box, 'w' | 'h' | 'tilt'>): { hx: number; hy: number } {
  const c = Math.abs(Math.cos(rad(b.tilt)));
  const s = Math.abs(Math.sin(rad(b.tilt)));
  return { hx: (b.w * c + b.h * s) / 2, hy: (b.w * s + b.h * c) / 2 };
}

/** Whether two rotated boxes are less than `gap` apart (separating-axis test). */
export function boxesTouch(a: Box, b: Box, gap = 0): boolean {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const ca = Math.cos(rad(a.tilt)), sa = Math.sin(rad(a.tilt));
  const cb = Math.cos(rad(b.tilt)), sb = Math.sin(rad(b.tilt));
  const reach = (w: number, h: number, c: number, s: number, ax: number, ay: number) =>
    (w / 2) * Math.abs(c * ax + s * ay) + (h / 2) * Math.abs(-s * ax + c * ay);
  for (const [ax, ay] of [[ca, sa], [-sa, ca], [cb, sb], [-sb, cb]]) {
    const apart = Math.abs(dx * ax + dy * ay);
    if (apart >= reach(a.w, a.h, ca, sa, ax, ay) + reach(b.w, b.h, cb, sb, ax, ay) + gap) return false;
  }
  return true;
}

/** A position in this side's frame, seen from the other side's. Its own inverse. */
export function toOtherSide(x: number, y: number, field: FieldSize): { x: number; y: number } {
  return { x: field.width - x, y: -y };
}

/** Whether the box reaches the bench. */
function onBench(b: Box, field: FieldSize, gap = 0): boolean {
  return b.y + halfExtents(b).hy + gap >= field.height;
}

/** Whether any part of the box is across the partition — the losing condition at rest. */
export function overPartition(b: Box): boolean {
  return b.y - halfExtents(b).hy < 0;
}

/**
 * Fly `start` along (dirX, dirY), bouncing off the side walls, until it meets one of `stuck` or
 * the bench. `dirY` must be positive, which is also why a word can never come back across the
 * partition and why the march always ends.
 */
export function fly(start: Box, dirX: number, dirY: number, stuck: readonly Box[], field: FieldSize): Flight {
  const { hx, hy } = halfExtents(start);
  const minX = Math.min(hx, field.width / 2);
  const maxX = field.width - minX;
  const b: Box = { ...start, x: Math.min(maxX, Math.max(minX, start.x)) };
  const vy = Math.max(0.05, dirY);
  let vx = dirX;
  let travelled = 0;
  const corners: PathCorner[] = [{ x: b.x, y: b.y, distance: 0, dirX: vx }];
  const blocked = (x: number, y: number) => {
    const probe = { ...b, x, y };
    return y + hy >= field.height || stuck.some((o) => boxesTouch(probe, o));
  };
  while (!blocked(b.x, b.y)) {
    let nx = b.x + vx * STEP;
    const ny = b.y + vy * STEP;
    let bounced = false;
    if (nx < minX || nx > maxX) {
      nx = nx < minX ? minX : maxX;
      bounced = true;
    }
    // Rest at the last clear position, never inside what it hit.
    if (blocked(nx, ny)) break;
    travelled += Math.hypot(nx - b.x, ny - b.y);
    b.x = nx;
    b.y = ny;
    if (bounced) {
      vx = -vx;
      corners.push({ x: b.x, y: b.y, distance: travelled, dirX: vx });
    }
  }
  corners.push({ x: b.x, y: b.y, distance: travelled, dirX: vx });
  return { corners, dirY: vy };
}

/** Ids of the boxes joined to the bench, directly or through others. */
export function connectedToBench<T extends Box & { id: number }>(words: readonly T[], field: FieldSize): Set<number> {
  const joined = new Set<number>();
  const frontier = words.filter((w) => onBench(w, field, TOUCH_GAP));
  for (const w of frontier) joined.add(w.id);
  for (let w = frontier.pop(); w; w = frontier.pop()) {
    for (const o of words) {
      if (joined.has(o.id) || !boxesTouch(w, o, TOUCH_GAP)) continue;
      joined.add(o.id);
      frontier.push(o);
    }
  }
  return joined;
}

/**
 * Where every unsupported word comes to rest: id → new y. Each floating cluster falls straight
 * down as ONE rigid piece, so it never overlaps or reshuffles itself. The cluster with the
 * shortest fall settles first and then holds up the others.
 */
export function settle<T extends Box & { id: number }>(words: readonly T[], field: FieldSize): Map<number, number> {
  const moved = new Map<number, number>();
  const joined = connectedToBench(words, field);
  const resting: Box[] = words.filter((w) => joined.has(w.id));
  const floating = new Set(words.filter((w) => !joined.has(w.id)));

  const clusters: T[][] = [];
  while (floating.size > 0) {
    const [seed] = floating;
    floating.delete(seed);
    const cluster = [seed];
    for (let i = 0; i < cluster.length; i++) {
      for (const o of [...floating]) {
        if (!boxesTouch(cluster[i], o, TOUCH_GAP)) continue;
        floating.delete(o);
        cluster.push(o);
      }
    }
    clusters.push(cluster);
  }

  const fallOf = (cluster: readonly T[]): number => {
    for (let d = 0; ; d += STEP) {
      const next = cluster.map((w) => ({ ...w, y: w.y + d + STEP }));
      if (next.some((w) => onBench(w, field) || resting.some((r) => boxesTouch(w, r)))) return d;
    }
  };

  while (clusters.length > 0) {
    let best = 0;
    let bestFall = Infinity;
    clusters.forEach((c, i) => {
      const d = fallOf(c);
      if (d < bestFall) [best, bestFall] = [i, d];
    });
    for (const w of clusters.splice(best, 1)[0]) {
      moved.set(w.id, w.y + bestFall);
      resting.push({ ...w, y: w.y + bestFall });
    }
  }
  return moved;
}

/**
 * Drop `boxes` one at a time into an empty side, each at the lowest of a few random spots, and
 * stop at the first that cannot stay within `fill` of the side's height. Returns those placed.
 */
export function fillSide<T extends Pick<Box, 'w' | 'h' | 'tilt'>>(
  boxes: readonly T[],
  fill: number,
  field: FieldSize,
  random: () => number,
): Array<T & Box> {
  const placed: Array<T & Box> = [];
  const ceiling = field.height * (1 - fill);
  for (const box of boxes) {
    const { hx, hy } = halfExtents(box);
    let best: (T & Box) | null = null;
    for (let i = 0; i < 4; i++) {
      const start = { ...box, x: hx + random() * Math.max(0, field.width - 2 * hx), y: -hy };
      const { x, y } = fly(start, 0, 1, placed, field).corners.at(-1)!;
      if (!best || y - hy > best.y - halfExtents(best).hy) best = { ...box, x, y };
    }
    if (!best || best.y - hy < ceiling) break;
    placed.push(best);
  }
  return placed;
}
