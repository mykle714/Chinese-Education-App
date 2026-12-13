import type { CPCDSize } from "../../components/ForeignText";

/**
 * imposterRevealLayout — where the role reveal's pieces land and how big they grow
 * (docs/IMPOSTER_GAME.md § 2a "The role reveal"). Pure geometry, no React: ImposterRoleReveal
 * measures each piece at its BASE size, then asks this module for a scale, a random tilted spot
 * and a no-overlap check for it inside the reveal page.
 *
 * Model (owner, 2026-12-13): the centred square box (`boxShare` of the page's width) bounds the
 * pieces' CENTRES — their spawn points — not the pieces themselves. A piece may reach out of the
 * box as far as the page's edge (less `edgePx`). What must fit (inside the page, apart from the
 * other pieces) is a piece's rotated AXIS-ALIGNED bounding box, so the checks are plain
 * rectangle tests.
 *
 * Size: the pieces share one GROW factor, searched from `maxGrow` downward; the first grow at
 * which a random layout fits wins, so the text fills as much of the page as the box and the
 * no-overlap rule allow. A piece too large for the page at that grow is capped at the page
 * (its own `scale` < grow), so a long role line does not hold the others back.
 *
 * Placement is rejection sampling: draw a centre uniformly in the box (narrowed so the piece
 * stays on the page), keep it if it clears every placed piece by `gapPx`. Pieces already placed
 * keep their spot and grow when a later piece arrives (the dd lands a beat after the role, when
 * its lookup misses the server's cache) unless the newcomer cannot fit at that grow, which
 * re-lays them all. The last resort, below `minGrow`, is a vertical stack down the page's middle.
 * `allowOverlap` (a lab option) skips the apart test.
 *
 * Referenced by: src/features/imposter/ImposterRoleReveal.tsx.
 */

/**
 * The reveal's tunables, in one literal so the "Imposter reveal lab" artifact's Copy settings
 * output pastes straight over it (docs/IMPOSTER_GAME.md § 2a "The reveal lab"). Font sizes are
 * the BASE sizes the grow factor multiplies. ⚠️ The lab carries its own COPY of
 * layoutRevealPieces: a change to the algorithm here must be ported to the artifact too.
 */
export interface RevealTuning {
    /** The square box the pieces' CENTRES fall in, as a share of the page's width. */
    boxShare: number;
    /** The largest tilt either way, degrees. */
    maxTiltDeg: number;
    /** The least space between two pieces' rotated bounding boxes, px. */
    gapPx: number;
    /** The least space between a piece's rotated bounding box and the page's edge, px. */
    edgePx: number;
    /** Let pieces overlap (placement then only keeps them on the page). A lab option. */
    allowOverlap: boolean;
    /** The largest grow factor tried (1 = the base sizes below). */
    maxGrow: number;
    /** Below this grow the layout gives up on random spots and stacks the pieces. */
    minGrow: number;
    /** The word's BASE cpcd size (the grow factor scales it up from there, as a transform). */
    wordSize: CPCDSize;
    /** Base font of the role line, px. */
    roleFontPx: number;
    /** Base font of the dd, px. */
    ddFontPx: number;
    /** The dd wraps past this many em (scale-free, so it wraps the same at any grow). */
    ddMaxEm: number;
}

export const REVEAL_DEFAULTS: RevealTuning = {
    boxShare: 0.4,
    maxTiltDeg: 12,
    gapPx: 10,
    edgePx: 20,
    allowOverlap: false,
    // Owner 2026-12-13: "drastically increase the font size to use up all the space". The grow
    // search does the filling; these bases only fix the three pieces' size RATIO.
    maxGrow: 4,
    minGrow: 0.35,
    wordSize: "xl", // cpcd's largest: 3.2rem characters
    roleFontPx: 26,
    ddFontPx: 22,
    ddMaxEm: 11,
};

/** Kept for callers that only need the default tilt and gap. */
export const MAX_TILT_DEG = REVEAL_DEFAULTS.maxTiltDeg;
export const PIECE_GAP_PX = REVEAL_DEFAULTS.gapPx;
const TRIES_PER_PIECE = 200;
/** Fresh layouts tried at each grow before stepping down. */
const FRESH_LAYOUT_TRIES = 12;
/** Each failed grow steps down by this factor. */
const GROW_STEP = 0.93;

export interface RevealPiece {
    key: string;
    /** Unrotated BASE size, px (offsetWidth / offsetHeight: transforms do not change them). */
    w: number;
    h: number;
    /** Tilt, degrees. Chosen once per piece by the caller, so a re-layout keeps it. */
    angle: number;
}

export interface PlacedPiece extends RevealPiece {
    /** Centre on the page, px from its top-left. */
    cx: number;
    cy: number;
    /** The scale the piece renders at: the layout's grow, capped so it fits the page. */
    scale: number;
}

export interface RevealLayout {
    pieces: PlacedPiece[];
    /** The grow factor the layout settled on (the stack's squeeze when it fell back). */
    grow: number;
    /** True when no random layout fitted and the pieces were stacked. */
    stacked: boolean;
}

/** A tilt in [-1, 1]; the reveal multiplies it by `maxTiltDeg`. */
export function randomTiltUnit(random: () => number = Math.random): number {
    return random() * 2 - 1;
}

export function randomTilt(random: () => number = Math.random, maxDeg: number = MAX_TILT_DEG): number {
    return randomTiltUnit(random) * maxDeg;
}

export interface RevealArea {
    /** The page's size, px. */
    width: number;
    height: number;
    /** The centres' square box's side, px; centred on the page. */
    boxSide: number;
}

export interface LayoutOptions {
    gapPx?: number;
    edgePx?: number;
    allowOverlap?: boolean;
    maxGrow?: number;
    minGrow?: number;
}

/** The rotated, scaled piece's axis-aligned bounding box size. */
export function boundsOf(piece: RevealPiece, scale: number): { W: number; H: number } {
    const rad = (piece.angle * Math.PI) / 180;
    const cos = Math.abs(Math.cos(rad));
    const sin = Math.abs(Math.sin(rad));
    return { W: (piece.w * cos + piece.h * sin) * scale, H: (piece.w * sin + piece.h * cos) * scale };
}

/** The largest scale at which the rotated piece fits a `width`×`height` area. */
function fitScale(piece: RevealPiece, width: number, height: number): number {
    const { W, H } = boundsOf(piece, 1);
    return Math.max(0, Math.min(width / Math.max(W, 1), height / Math.max(H, 1)));
}

function overlaps(a: PlacedPiece, b: PlacedPiece, gap: number): boolean {
    const A = boundsOf(a, a.scale);
    const B = boundsOf(b, b.scale);
    return Math.abs(a.cx - b.cx) * 2 < A.W + B.W + gap * 2 && Math.abs(a.cy - b.cy) * 2 < A.H + B.H + gap * 2;
}

/**
 * The span a piece's centre may take on one axis: inside the box AND far enough from the page's
 * edges that the piece stays on the page. The piece is already capped to fit the page, so the
 * page's middle (the box's middle) always qualifies and the span is never empty.
 */
function centreSpan(pageLength: number, boxSide: number, edge: number, extent: number): [number, number] {
    const lo = Math.max((pageLength - boxSide) / 2, edge + extent / 2);
    const hi = Math.min((pageLength + boxSide) / 2, pageLength - edge - extent / 2);
    return lo <= hi ? [lo, hi] : [pageLength / 2, pageLength / 2];
}

type Opts = Required<LayoutOptions>;

function tryPlace(piece: RevealPiece, grow: number, area: RevealArea, placed: readonly PlacedPiece[], random: () => number, opts: Opts): PlacedPiece | null {
    const room = { w: area.width - opts.edgePx * 2, h: area.height - opts.edgePx * 2 };
    const scale = Math.min(grow, fitScale(piece, room.w, room.h));
    const { W, H } = boundsOf(piece, scale);
    const [xLo, xHi] = centreSpan(area.width, area.boxSide, opts.edgePx, W);
    const [yLo, yHi] = centreSpan(area.height, area.boxSide, opts.edgePx, H);
    for (let i = 0; i < TRIES_PER_PIECE; i++) {
        const candidate: PlacedPiece = { ...piece, scale, cx: xLo + random() * (xHi - xLo), cy: yLo + random() * (yHi - yLo) };
        if (opts.allowOverlap || placed.every((other) => !overlaps(candidate, other, opts.gapPx))) return candidate;
    }
    return null;
}

/** Place every piece not in `start`, at `grow`. Input order out; null when one cannot fit. */
function placeAll(pieces: readonly RevealPiece[], grow: number, area: RevealArea, start: readonly PlacedPiece[], random: () => number, opts: Opts): PlacedPiece[] | null {
    const placed = [...start];
    for (const piece of pieces) {
        if (placed.some((p) => p.key === piece.key)) continue;
        const spot = tryPlace(piece, grow, area, placed, random, opts);
        if (!spot) return null;
        placed.push(spot);
    }
    return pieces.map((piece) => placed.find((p) => p.key === piece.key)!);
}

/** Every piece stacked down the page's middle, in order, evenly spread. Never fails. */
function stack(pieces: readonly RevealPiece[], area: RevealArea, opts: Opts): RevealLayout {
    const room = { w: area.width - opts.edgePx * 2, h: area.height - opts.edgePx * 2 };
    const scaled = pieces.map((piece) => ({ piece, scale: Math.min(opts.minGrow, fitScale(piece, room.w, room.h)) }));
    const heights = scaled.map(({ piece, scale }) => boundsOf(piece, scale).H);
    const total = heights.reduce((sum, h) => sum + h, 0) + opts.gapPx * Math.max(0, pieces.length - 1);
    // If even the stack overflows the page, shrink everything to fit it.
    const squeeze = Math.min(1, room.h / Math.max(total, 1));
    let y = area.height / 2 - (total * squeeze) / 2;
    const placed = scaled.map(({ piece, scale }, i) => {
        const h = heights[i] * squeeze;
        const spot = { ...piece, scale: scale * squeeze, cx: area.width / 2, cy: y + h / 2 };
        y += h + opts.gapPx * squeeze;
        return spot;
    });
    return { pieces: placed, grow: opts.minGrow * squeeze, stacked: true };
}

/**
 * Lay out `pieces` on the page. `previous` is the last layout: when every piece it holds is still
 * here with the same size and tilt, those keep their spots and grow and only newcomers are placed.
 * Otherwise (or when a newcomer cannot fit) the grow search starts again from `maxGrow`.
 */
export function layoutRevealPieces(
    pieces: readonly RevealPiece[],
    area: RevealArea,
    previous: RevealLayout | null = null,
    random: () => number = Math.random,
    options: LayoutOptions = {},
): RevealLayout {
    const opts: Opts = {
        gapPx: options.gapPx ?? REVEAL_DEFAULTS.gapPx,
        edgePx: options.edgePx ?? REVEAL_DEFAULTS.edgePx,
        allowOverlap: options.allowOverlap ?? REVEAL_DEFAULTS.allowOverlap,
        maxGrow: options.maxGrow ?? REVEAL_DEFAULTS.maxGrow,
        minGrow: options.minGrow ?? REVEAL_DEFAULTS.minGrow,
    };
    if (pieces.length === 0) return { pieces: [], grow: opts.maxGrow, stacked: false };

    if (previous && !previous.stacked && previous.pieces.length > 0) {
        const unchanged = previous.pieces.every((old) => {
            const now = pieces.find((p) => p.key === old.key);
            return now && now.w === old.w && now.h === old.h && now.angle === old.angle;
        });
        if (unchanged) {
            const incremental = placeAll(pieces, previous.grow, area, previous.pieces, random, opts);
            if (incremental) return { pieces: incremental, grow: previous.grow, stacked: false };
        }
    }

    for (let grow = opts.maxGrow; grow >= opts.minGrow; grow *= GROW_STEP) {
        for (let i = 0; i < FRESH_LAYOUT_TRIES; i++) {
            const fresh = placeAll(pieces, grow, area, [], random, opts);
            if (fresh) return { pieces: fresh, grow, stacked: false };
        }
    }
    return stack(pieces, area, opts);
}
