/**
 * Superposition's tray layout (docs/SUPERPOSITION_GAME.md § Tray) — pure, no React.
 *
 * The tray holds one slot per tile, in centred rows that wrap at the tray's width. Slot
 * rects are computed here rather than left to CSS flex-wrap because the board's one pointer
 * handler hit-tests them (`SuperpositionBoard` → `handlePointerDown`): the drawn slot and the
 * pressed slot must be the same rectangle.
 */

/** A slot's box inside the tray, in px from the tray's top-left corner. */
export interface SlotRect {
    left: number;
    top: number;
    size: number;
}

export interface TrayLayout {
    slots: SlotRect[];
    /** The tray's full height, padding included (px). */
    height: number;
}

export interface TrayMetrics {
    miniPx: number;
    gapPx: number;
    paddingPx: number;
    /**
     * How far from the tray's right edge the LAST row must stop (px), to keep the bottom-right
     * corner clear for the hint button (SuperpositionTray `corner`). Defaults to `paddingPx`,
     * i.e. no reserve.
     */
    lastRowRightPx?: number;
}

/** How many `miniPx` slots fit across `spanPx`, `gapPx` apart — at least one. */
function slotsAcross(spanPx: number, miniPx: number, gapPx: number): number {
    return Math.max(1, Math.floor((Math.max(0, spanPx) + gapPx) / (miniPx + gapPx)));
}

/**
 * Lay out `count` slots across a tray `widthPx` wide: as many per row as fit, each row
 * centred on its own (so a short last row sits in the middle, not at the left). A tray too
 * narrow for even one slot still gets one per row.
 *
 * The last row is held to a narrower span (`lastRowRightPx`) so it never runs under the
 * corner control, and is centred in THAT span. When greedy filling leaves it too long for
 * the span, it is split in two with the shorter half last, so no row ends up a lone slot
 * over a long one.
 */
export function trayLayout(
    count: number,
    widthPx: number,
    { miniPx, gapPx, paddingPx, lastRowRightPx = paddingPx }: TrayMetrics
): TrayLayout {
    if (count <= 0) return { slots: [], height: 0 };
    const perRow = slotsAcross(widthPx - 2 * paddingPx, miniPx, gapPx);
    const lastSpanPx = widthPx - paddingPx - lastRowRightPx;
    const lastRowCap = Math.min(perRow, slotsAcross(lastSpanPx, miniPx, gapPx));

    // Row sizes: greedy, then the last row split if it is too long for its span.
    const rows: number[] = [];
    for (let left = count; left > 0; left -= perRow) rows.push(Math.min(perRow, left));
    const tail = rows[rows.length - 1];
    if (tail > lastRowCap) {
        const last = Math.min(lastRowCap, Math.floor(tail / 2)); // tail > cap ≥ 1, so ≥ 1
        rows.splice(rows.length - 1, 1, tail - last, last);
    }

    const rowWidth = (inRow: number) => inRow * miniPx + (inRow - 1) * gapPx;
    const slots: SlotRect[] = [];
    rows.forEach((inRow, row) => {
        const isLast = row === rows.length - 1;
        // A full-width row centres on the tray; the last row centres in its narrower span.
        const rowLeft = isLast && lastRowRightPx !== paddingPx
            ? paddingPx + (lastSpanPx - rowWidth(inRow)) / 2
            : (widthPx - rowWidth(inRow)) / 2;
        for (let column = 0; column < inRow; column++) {
            slots.push({
                left: rowLeft + column * (miniPx + gapPx),
                top: paddingPx + row * (miniPx + gapPx),
                size: miniPx,
            });
        }
    });
    return { slots, height: 2 * paddingPx + rows.length * miniPx + (rows.length - 1) * gapPx };
}

/** The slot under a point (tray px), or -1. */
export function slotAt(slots: readonly SlotRect[], x: number, y: number): number {
    return slots.findIndex((rect) => x >= rect.left && x < rect.left + rect.size && y >= rect.top && y < rect.top + rect.size);
}
