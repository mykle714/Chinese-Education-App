/**
 * balloonLayout — the geometry of the iOS-style key balloon: a keyhole-shaped silhouette
 * whose bottom lies exactly over a pressed key and whose head rises above it.
 *
 *        ╭──────────╮   ← head
 *        │          │
 *        ╰─╮      ╭─╯   ← neck: an S-curve with vertical tangents AND zero curvature at both ends
 *          │      │     ← the key's own footprint
 *          ╰──────╯
 *
 * The head is centred on the key, then clamped inside the frame; the neck's two S-curves are
 * drawn independently, so a clamped head makes the lopsided iOS balloon.
 *
 * G2 THROUGHOUT (theme/corners.ts): the head's corners are the app's superellipse corner; the
 * foot's corners use the engine's HTML corner (`HTML_CORNER_EXPONENT`) so they sit exactly
 * over the key's own corners (G2 where CSS `corner-shape` draws the key, round where it does
 * not); and each neck is a smootherstep S (6τ⁵ − 15τ⁴ + 10τ³), whose first AND second
 * derivatives vanish at both ends, so it leaves the head's side and meets the key's side
 * with zero curvature instead of the cubic Bézier's kink in curvature. The silhouette is a
 * polyline through those curves (sub-px chords).
 *
 * LAYER: shared UI util (pure functions + one DOM read, `ownTranslateY`). Knows nothing about
 * what the key does or how the balloon is painted; each caller paints the path in its key's
 * own look.
 * Caller: features/beginnerKeyboard/keyPreviewLayout.ts (the keyboard's key-press preview,
 * docs/BEGINNER_KEYBOARD.md § 6z-17). Its other caller, Sentence Tiles' delete balloon, was
 * removed 2026-12-02 (unsent tiles are now dragged back onto the rack).
 * Tests: src/__tests__/beginnerKeyboardKeyPreview.test.ts.
 */

import { CORNER_EXPONENT, HTML_CORNER_EXPONENT, cornerExponentFor, g2CornerPoints, type CornerPt } from '../../theme/corners';

// ── Geometry (px) ────────────────────────────────────────────────────────────
/** How far the head reaches past each side of the key, as a share of the key's width (iOS ≈ 0.3). */
const HEAD_FLARE_SHARE = 0.3;
/** Clamp on that flare, so a narrow key still gets a readable head and a wide chip no wings. */
const HEAD_FLARE_MIN = 9;
const HEAD_FLARE_MAX = 14;
/** The head's height: the key's height scaled, floored so the 40px glyph always fits. */
const HEAD_HEIGHT_SHARE = 1.15;
const HEAD_HEIGHT_MIN = 52;
/** Head corner radius — a little rounder than the key's 9, as the iOS balloon is. */
const HEAD_RADIUS = 12;
/** Points along each neck S-curve. */
const NECK_SEGMENTS = 16;
/** The neck's S-curve: from this far ABOVE the head's bottom to this far BELOW the key's top. */
const NECK_START_ABOVE_HEAD_BOTTOM = 4;
const NECK_END_BELOW_KEY_TOP = 4;
/** Vertical distance between the head's bottom and the key's top. */
const NECK_GAP = 10;
/** The balloon keeps at least this far inside the frame's left and right edges. */
const FRAME_MARGIN = 4;
/** A word's head width per character (heading size + a little air), plus side padding. */
const WORD_CHAR_PX = 30;
const WORD_PAD_PX = 20;

/** The key's current vertical press offset (its own transform's translateY), px. */
export function ownTranslateY(el: HTMLElement): number {
  const transform = getComputedStyle(el).transform;
  if (!transform || transform === 'none') return 0;
  try {
    return new DOMMatrixReadOnly(transform).m42;
  } catch {
    return 0;
  }
}

/** The balloon's box (viewport coordinates), its silhouette path (box coordinates) and head band. */
export interface BalloonGeometry {
  left: number;
  top: number;
  width: number;
  height: number;
  path: string;
  headHeight: number;
}

/**
 * Lays out the balloon for `key`. Pure geometry from the key's rect (the caller picks resting or held) + the frame's
 * rect; see the module header for the shape. `length` widens the head for a multi-character
 * word; `keyRadius` is the corner radius of the key's own footprint (the balloon's bottom).
 */
export function layoutBalloon(
  key: { left: number; top: number; width: number; height: number },
  frame: { left: number; right: number },
  length: number,
  keyRadius: number,
): BalloonGeometry {
  const keyLeft = key.left;
  const keyRight = key.left + key.width;
  const keyTop = key.top;
  const keyBottom = key.top + key.height;

  const flare = Math.min(HEAD_FLARE_MAX, Math.max(HEAD_FLARE_MIN, key.width * HEAD_FLARE_SHARE));
  const wordWidth = length > 1 ? length * WORD_CHAR_PX + WORD_PAD_PX : 0;
  const headWidth = Math.max(key.width + 2 * flare, wordWidth);
  const headHeight = Math.max(HEAD_HEIGHT_MIN, key.height * HEAD_HEIGHT_SHARE);

  // Centre on the key, then clamp inside the frame. The head must still span the whole key
  // (the neck's sides run up from the key's edges), so the clamp never cuts into it.
  let headLeft = keyLeft + key.width / 2 - headWidth / 2;
  headLeft = Math.min(headLeft, frame.right - FRAME_MARGIN - headWidth);
  headLeft = Math.max(headLeft, frame.left + FRAME_MARGIN);
  headLeft = Math.min(headLeft, keyLeft);
  const headRight = Math.max(headLeft + headWidth, keyRight);

  const headTop = keyTop - NECK_GAP - headHeight;
  const headBottom = headTop + headHeight;

  // Everything below in the balloon box's coordinates (origin = head's top-left).
  const ox = headLeft;
  const oy = headTop;
  const hl = 0;
  const hr = headRight - ox;
  const kl = keyLeft - ox;
  const kr = keyRight - ox;
  const kb = keyBottom - oy;
  const ys = headBottom - NECK_START_ABOVE_HEAD_BOTTOM - oy; // S-curve start (head side)
  const ye = keyTop + NECK_END_BELOW_KEY_TOP - oy; // S-curve end (key side)
  const rh = Math.min(HEAD_RADIUS, (hr - hl) / 2, headHeight / 2);
  const rk = Math.min(keyRadius, key.width / 2, key.height / 2);
  const nh = cornerExponentFor(hr - hl, headHeight, rh, CORNER_EXPONENT);
  const nk = cornerExponentFor(key.width, key.height, rk, HTML_CORNER_EXPONENT);
  const f = (n: number) => n.toFixed(2);

  // A neck from (xFrom, yFrom) to (xTo, yTo): x eases by smootherstep in y (see header).
  const neck = (xFrom: number, yFrom: number, xTo: number, yTo: number): CornerPt[] => {
    const pts: CornerPt[] = [];
    for (let i = 1; i <= NECK_SEGMENTS; i++) {
      const t = i / NECK_SEGMENTS;
      const s = t * t * t * (t * (6 * t - 15) + 10);
      pts.push({ x: xFrom + (xTo - xFrom) * s, y: yFrom + (yTo - yFrom) * t });
    }
    return pts;
  };

  // Clockwise from the head's top edge, just right of its top-left corner. Each corner runs
  // from its first tangent point to its second; straight runs are the gaps between them.
  const outline: CornerPt[] = [
    ...g2CornerPoints({ x: hr - rh, y: 0 }, { x: hr, y: 0 }, { x: hr, y: rh }, undefined, nh), // head top-right
    { x: hr, y: ys },
    ...neck(hr, ys, kr, ye), // right neck: head side → key's right edge
    ...g2CornerPoints({ x: kr, y: kb - rk }, { x: kr, y: kb }, { x: kr - rk, y: kb }, undefined, nk), // foot bottom-right
    ...g2CornerPoints({ x: kl + rk, y: kb }, { x: kl, y: kb }, { x: kl, y: kb - rk }, undefined, nk), // foot bottom-left
    { x: kl, y: ye },
    ...neck(kl, ye, hl, ys), // left neck: key's left edge → head side
    ...g2CornerPoints({ x: hl, y: rh }, { x: hl, y: 0 }, { x: hl + rh, y: 0 }, undefined, nh), // head top-left
  ];
  const path = `M ${f(hl + rh)} 0 ${outline.map((p) => `L ${f(p.x)} ${f(p.y)}`).join(' ')} Z`;

  return { left: headLeft, top: headTop, width: hr, height: kb, path, headHeight };
}
