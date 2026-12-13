import type { CPCDSize } from "../../components/ForeignText";

/**
 * imposterRevealLayout — where the role reveal's pieces land (docs/IMPOSTER_GAME.md § 2a
 * "The role reveal"). Pure geometry, no React: ImposterRoleReveal measures each piece, then asks
 * this module for a random, tilted, non-overlapping spot for it inside the reveal's square box.
 *
 * Model: a piece is a w×h rectangle rotated by `angle` degrees about its centre. What must fit
 * (inside the box, apart from the other pieces) is its rotated AXIS-ALIGNED bounding box, so the
 * check is a plain rectangle test. A piece wider than the box after rotation is scaled down.
 *
 * Placement is rejection sampling: draw a centre uniformly where the piece's box stays inside
 * the square, keep it if it clears every placed piece by `PIECE_GAP_PX`. Pieces already placed
 * keep their spot when a later piece arrives (the dd lands a beat after the role, when its
 * lookup misses the server's cache) unless the newcomer cannot fit, which re-places them all.
 * The last resort is a vertical stack in the given order, still tilted.
 * `allowOverlap` (a lab option) skips the apart test, so only the box bounds the pieces.
 *
 * Referenced by: src/features/imposter/ImposterRoleReveal.tsx.
 */

/**
 * The reveal's tunables, in one literal so the "Imposter reveal lab" artifact's Copy settings
 * output pastes straight over it (docs/IMPOSTER_GAME.md § 2a "The reveal lab"). Font sizes are
 * px here only because the lab slides them; once settled they should map to theme/scale.ts SIZE
 * tokens (18 = SIZE.subtitle, 16 = SIZE.bodyLg, 14 = SIZE.body). ⚠️ The lab carries its own COPY of
 * layoutRevealPieces: a change to the algorithm here must be ported to the artifact too.
 */
export interface RevealTuning {
    /** The square box's side, as a share of the page's width. */
    boxShare: number;
    /** The largest tilt either way, degrees. */
    maxTiltDeg: number;
    /** The least space between two pieces' rotated bounding boxes, px. */
    gapPx: number;
    /** Let pieces overlap (placement then only keeps them inside the box). A lab option. */
    allowOverlap: boolean;
    /** The word's cpcd size; "auto" = the largest whose columns fit `wordFitShare` of the box. */
    wordSize: CPCDSize | "auto";
    /** "auto" word size: the share of the box's side the word's columns may fill. */
    wordFitShare: number;
    roleFontPx: number;
    ddFontPx: number;
    /** The dd wraps past this share of the box's side. */
    ddMaxShare: number;
}

export const REVEAL_DEFAULTS: RevealTuning = {
    boxShare: 0.4,
    maxTiltDeg: 12,
    gapPx: 10,
    allowOverlap: false,
    wordSize: "auto",
    // Owner 2026-12-12: "increase the font size of everything in the box" (was 0.85 / 14 / 13).
    wordFitShare: 1,
    roleFontPx: 18, // = SIZE.subtitle
    ddFontPx: 16, // = SIZE.bodyLg
    ddMaxShare: 0.75,
};

/** Kept for callers that only need the default tilt and gap. */
export const MAX_TILT_DEG = REVEAL_DEFAULTS.maxTiltDeg;
export const PIECE_GAP_PX = REVEAL_DEFAULTS.gapPx;
const TRIES_PER_PIECE = 300;
const FRESH_LAYOUT_TRIES = 30;

export interface RevealPiece {
    key: string;
    /** Unrotated size, px (offsetWidth / offsetHeight: transforms do not change them). */
    w: number;
    h: number;
    /** Tilt, degrees. Chosen once per piece by the caller, so a re-layout keeps it. */
    angle: number;
}

export interface PlacedPiece extends RevealPiece {
    /** Centre inside the box, px from its top-left. */
    cx: number;
    cy: number;
    /** Shrink applied when the rotated piece is larger than the box (1 = none). */
    scale: number;
}

/** A tilt in [-1, 1]; the reveal multiplies it by `maxTiltDeg`. */
export function randomTiltUnit(random: () => number = Math.random): number {
    return random() * 2 - 1;
}

export function randomTilt(random: () => number = Math.random, maxDeg: number = MAX_TILT_DEG): number {
    return randomTiltUnit(random) * maxDeg;
}

export interface LayoutOptions {
    gapPx?: number;
    allowOverlap?: boolean;
}

/** The rotated, scaled piece's axis-aligned bounding box size. */
function boundsOf(piece: RevealPiece, scale: number): { W: number; H: number } {
    const rad = (piece.angle * Math.PI) / 180;
    const cos = Math.abs(Math.cos(rad));
    const sin = Math.abs(Math.sin(rad));
    return { W: (piece.w * cos + piece.h * sin) * scale, H: (piece.w * sin + piece.h * cos) * scale };
}

function fitScale(piece: RevealPiece, side: number): number {
    const { W, H } = boundsOf(piece, 1);
    return Math.min(1, side / Math.max(W, 1), side / Math.max(H, 1));
}

function overlaps(a: PlacedPiece, b: PlacedPiece, gap: number): boolean {
    const A = boundsOf(a, a.scale);
    const B = boundsOf(b, b.scale);
    return Math.abs(a.cx - b.cx) * 2 < A.W + B.W + gap * 2 && Math.abs(a.cy - b.cy) * 2 < A.H + B.H + gap * 2;
}

function tryPlace(piece: RevealPiece, side: number, placed: readonly PlacedPiece[], random: () => number, opts: Required<LayoutOptions>): PlacedPiece | null {
    const scale = fitScale(piece, side);
    const { W, H } = boundsOf(piece, scale);
    for (let i = 0; i < TRIES_PER_PIECE; i++) {
        const candidate: PlacedPiece = {
            ...piece,
            scale,
            cx: W / 2 + random() * Math.max(0, side - W),
            cy: H / 2 + random() * Math.max(0, side - H),
        };
        if (opts.allowOverlap || placed.every((other) => !overlaps(candidate, other, opts.gapPx))) return candidate;
    }
    return null;
}

/** Every piece stacked down the box's middle, in order, evenly spread. Never fails. */
function stack(pieces: readonly RevealPiece[], side: number): PlacedPiece[] {
    const scaled = pieces.map((piece) => ({ piece, scale: fitScale(piece, side) }));
    const heights = scaled.map(({ piece, scale }) => boundsOf(piece, scale).H);
    const total = heights.reduce((sum, h) => sum + h, 0);
    // If even the stack overflows, shrink everything to fit it.
    const squeeze = Math.min(1, side / Math.max(total, 1));
    const gap = Math.max(0, (side - total * squeeze) / (pieces.length + 1));
    let y = gap;
    return scaled.map(({ piece, scale }, i) => {
        const h = heights[i] * squeeze;
        const placed = { ...piece, scale: scale * squeeze, cx: side / 2, cy: y + h / 2 };
        y += h + gap;
        return placed;
    });
}

/**
 * Lay out `pieces` in a `side`×`side` box. `previous` holds the last layout: a piece found there
 * with the same size and tilt keeps its spot. Returns one placement per piece, in input order.
 */
export function layoutRevealPieces(
    pieces: readonly RevealPiece[],
    side: number,
    previous: readonly PlacedPiece[] = [],
    random: () => number = Math.random,
    options: LayoutOptions = {},
): PlacedPiece[] {
    const opts: Required<LayoutOptions> = { gapPx: options.gapPx ?? PIECE_GAP_PX, allowOverlap: options.allowOverlap ?? false };
    const kept = new Map<string, PlacedPiece>();
    for (const old of previous) {
        const now = pieces.find((p) => p.key === old.key);
        if (now && now.w === old.w && now.h === old.h && now.angle === old.angle) kept.set(old.key, old);
    }

    const placeAll = (start: Map<string, PlacedPiece>): PlacedPiece[] | null => {
        const placed = [...start.values()];
        for (const piece of pieces) {
            if (start.has(piece.key)) continue;
            const spot = tryPlace(piece, side, placed, random, opts);
            if (!spot) return null;
            placed.push(spot);
        }
        return pieces.map((piece) => placed.find((p) => p.key === piece.key)!);
    };

    const incremental = kept.size > 0 ? placeAll(kept) : null;
    if (incremental) return incremental;
    for (let i = 0; i < FRESH_LAYOUT_TRIES; i++) {
        const fresh = placeAll(new Map());
        if (fresh) return fresh;
    }
    return stack(pieces, side);
}
