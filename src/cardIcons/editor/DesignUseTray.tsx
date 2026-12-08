import React, { useState } from "react";
import { Box, Button, ButtonBase, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, Typography } from "@mui/material";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import MiniVocabCard from "../../components/MiniVocabCard";
import { MINI_CARD_DIMENSIONS } from "../../components/miniCardFace";
import { CARD_STOCK_OVERHANG_PX, CARD_STOCK_WALL_PX, GROUND_SHADOW_VAR_NAME, TOWER_CARD_STOCKS, selectedTowerCardStock } from "../../components/miniCardStock";
import { shadowTone } from "../../theme/shadeHex";
import { designPreviewEntry } from "../cardLook";
import type { CommunityDesign } from "../../types";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { SIZE, WEIGHT } from "../../theme/scale";
import type { DesignTrayState } from "./useDesignTray";
import { ROUND_CORNERS } from "../../theme/corners";

/** The tray's preview face: the mini card's `compact` size (78×112), so ~4 show at phone width. */
const TILE = MINI_CARD_DIMENSIONS.compact;
/**
 * The pick ring: an ink outline RING_PX wide, drawn by the card stock itself so it traces the
 * slab (face + diagonal wall) — `selectedTowerCardStock`. The tile reserves RING_PX round the
 * card, plus the wall on the right and bottom, so the ring never shifts the strip.
 */
const RING_PX = 2;
/** Built once (module level) so the memoized card keeps a stable `stock` identity. */
const SELECTED_STOCK = selectedTowerCardStock("compact", COLORS.onSurface, RING_PX);
/** The picked tile's remove × badge (a solid-ink circle). */
const REMOVE_BADGE_PX = 20;
/** The tile column: the ring's outer box. */
const TILE_COLUMN_WIDTH = TILE.width + 2 * RING_PX + CARD_STOCK_WALL_PX;

/**
 * DesignUseTray — the extended tray under the editor's primary row in USE mode (migration 210,
 * docs/CARD_ICON_LAYOUT.md § "Use mode"). It drops in exactly like the advanced menu
 * (CardEditToolbar wraps it in the same Collapse).
 *
 *   1. a horizontally scrolling list of the learner's saved designs for this word, each a
 *      mini preview (the cards page's MiniVocabCard, `compact`, the design's whole look) with
 *      its author's name below. Tapping one PICKS it: an ink ring marks it and the card
 *      previews it; Save links the card. Tapping the picked one again UNPICKS it (the card
 *      previews the plain basic look). Nothing is picked when a never-linked card enters use
 *      mode. A design that has gone away shows as a dashed "no longer available" tile — still
 *      pickable, so it can be removed, but Save stays off.
 *   2. the PICKED tile wears an × in its top-right corner: remove it from the library, after a
 *      confirm. No undo (the owner's spec, 2026-12-07 — it replaced an ops row + Undo).
 *
 * State and server calls live in useDesignTray; this file only paints.
 */
const DesignUseTray: React.FC<{
    tray: DesignTrayState;
}> = ({ tray }) => {
    const [confirmOpen, setConfirmOpen] = useState(false);
    const { designs, loadError, pick, selectedDesign, busy } = tray;
    const askRemove = React.useCallback(() => setConfirmOpen(true), []);

    const mutedLineSx = {
        fontFamily: FONTS.sans,
        fontSize: SIZE.micro,
        color: COLORS.textSecondary,
        textAlign: "center" as const,
        py: 1.5,
        px: 2,
    };

    return (
        <Box className="design-use-tray" sx={{ pb: 0.5 }}>
            {/* ── The list ── */}
            {designs === null ? (
                <Typography className="design-use-tray__loading" sx={mutedLineSx}>Loading your designs…</Typography>
            ) : designs.length === 0 ? (
                <Typography className="design-use-tray__empty" sx={mutedLineSx}>
                    {loadError ? "Couldn't load your designs." : "Save designs for this word from Community."}
                </Typography>
            ) : (
                <Box
                    className="design-use-tray__list"
                    // The previews are printed on the Deck Tower's card stock; its cast
                    // shadow is cut from the CardEditPanel's white surface.
                    style={{ [GROUND_SHADOW_VAR_NAME]: shadowTone(COLORS.white) } as React.CSSProperties}
                    sx={{
                        display: "flex",
                        gap: "10px",
                        px: 1.5,
                        // Room above the tiles for the picked tile's remove ×, which overhangs
                        // the card's top edge (a scroller clips both axes).
                        pt: `${REMOVE_BADGE_PX / 2 + 2}px`,
                        // A scroller clips both axes: leave room under the tiles for the
                        // stock's wall + cast shadow (the author line sits below, but the
                        // last tile's shadow still falls right/down into this padding).
                        pb: `${CARD_STOCK_OVERHANG_PX}px`,
                        overflowX: "auto",
                        // Scrolling is opt-in per container (docs/UX_AND_NAVIGATION.md): this
                        // strip pans sideways only.
                        touchAction: "pan-x",
                        scrollbarWidth: "none",
                        "&::-webkit-scrollbar": { display: "none" },
                    }}
                >
                    {designs.map((design) => (
                        <DesignTile
                            key={design.ownerUserId}
                            design={design}
                            selected={pick?.ownerUserId === design.ownerUserId}
                            onSelect={tray.selectDesign}
                            onRemove={askRemove}
                            busy={busy}
                        />
                    ))}
                </Box>
            )}

            {tray.actionError && (
                <Typography className="design-use-tray__error" sx={{ ...mutedLineSx, py: 0.5 }}>
                    {tray.actionError}
                </Typography>
            )}

            {/* Same shape as the editor's reset confirm (TowerCardView / FlashcardsLearnPage). */}
            <Dialog className="design-use-tray__confirm" open={confirmOpen} onClose={() => !busy && setConfirmOpen(false)}>
                <DialogTitle>Remove this design?</DialogTitle>
                <DialogContent>
                    <DialogContentText>
                        It will leave your Designs.
                        {/* usingThis = the card's SAVED link (the server unlinks it with the removal). */}
                        {selectedDesign?.usingThis ? " This card is using it, so it will go back to your own design." : ""}
                    </DialogContentText>
                </DialogContent>
                <DialogActions>
                    <Button className="design-use-tray__confirm-cancel" onClick={() => setConfirmOpen(false)} disabled={busy}>Cancel</Button>
                    <Button
                        className="design-use-tray__confirm-remove"
                        color="error"
                        disabled={busy}
                        onClick={() => {
                            setConfirmOpen(false);
                            tray.clearActionError();
                            void tray.removeSelected();
                        }}
                    >
                        Remove
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};

/**
 * One saved design: the preview (or the gone-away tile) with the author's name under it, and
 * — while it is the pick — the × that removes it.
 */
const DesignTile: React.FC<{
    design: CommunityDesign;
    selected: boolean;
    onSelect: (design: CommunityDesign) => void;
    /** Opens the tray's remove confirm (acts on the pick, which this tile is when × shows). */
    onRemove: () => void;
    busy: boolean;
}> = React.memo(({ design, selected, onSelect, onRemove, busy }) => {
    const entry = React.useMemo(() => designPreviewEntry(design), [design]);
    const select = React.useCallback(() => onSelect(design), [onSelect, design]);
    const available = design.available !== false;

    return (
        <Box
            className={`design-use-tray__tile${selected ? " design-use-tray__tile--selected" : ""}`}
            sx={{ flexShrink: 0, width: TILE_COLUMN_WIDTH, display: "flex", flexDirection: "column", alignItems: "center" }}
        >
            {/* The card's slot: reserves the ring + wall round the card so a pick never shifts
            the strip, and anchors the remove ×. The ring itself is drawn by the card stock
            (SELECTED_STOCK) — the stronger ink ring a selected tile wears (CLAUDE.md
            "Buttons & cards"). */}
            <Box
                className="design-use-tray__tile-slot"
                sx={{
                    position: "relative", // anchors the remove ×
                    p: `${RING_PX}px`,
                    pr: `${RING_PX + CARD_STOCK_WALL_PX}px`,
                    pb: `${RING_PX + CARD_STOCK_WALL_PX}px`,
                }}
            >
                {available ? (
                    <MiniVocabCard entry={entry} onClick={select} size="compact" showMasteryStrip={false} stock={selected ? SELECTED_STOCK : TOWER_CARD_STOCKS.compact} />
                ) : (
                    <Box
                        className="design-use-tray__tile-gone"
                        role="button"
                        onClick={select}
                        sx={{
                            width: TILE.width,
                            height: TILE.height,
                            boxSizing: "border-box",
                            borderRadius: "8px",
                            // No slab to trace, so the pick ring is the tile's own border.
                            border: selected ? `${RING_PX}px solid ${COLORS.onSurface}` : `1px dashed ${COLORS.border}`,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            textAlign: "center",
                            px: 1,
                            cursor: "pointer",
                        }}
                    >
                        <Typography sx={{ fontFamily: FONTS.sans, fontSize: SIZE.micro, color: COLORS.textFaint, lineHeight: 1.3 }}>
                            No longer available
                        </Typography>
                    </Box>
                )}
                {/* The remove ×: a solid-ink round badge (solid-ink controls skip the outline,
                CLAUDE.md "Buttons & cards"), pinned to the card's top-right corner. */}
                {selected && (
                    <ButtonBase
                        className="design-use-tray__tile-remove"
                        aria-label="Remove this design"
                        disabled={busy}
                        onClick={(e) => { e.stopPropagation(); onRemove(); }}
                        sx={{
                            // Centred on the FACE's top-right corner (the ring pads right by
                            // the stock's wall, so the face corner sits that far in). The
                            // list's top padding leaves room for the overhang.
                            position: "absolute",
                            top: RING_PX - REMOVE_BADGE_PX / 2,
                            right: RING_PX + CARD_STOCK_WALL_PX - REMOVE_BADGE_PX / 2,
                            zIndex: 1,
                            width: REMOVE_BADGE_PX,
                            height: REMOVE_BADGE_PX,
                            borderRadius: "50%", ...ROUND_CORNERS,
                            backgroundColor: COLORS.onSurface,
                            color: COLORS.white,
                            "&.Mui-disabled": { opacity: 0.45 },
                        }}
                    >
                        <CloseRoundedIcon sx={{ fontSize: 14 }} />
                    </ButtonBase>
                )}
            </Box>
            <Typography
                className="design-use-tray__tile-author"
                noWrap
                sx={{
                    maxWidth: "100%",
                    mt: 0.5,
                    fontFamily: FONTS.sans,
                    fontSize: SIZE.micro,
                    fontWeight: WEIGHT.medium,
                    color: COLORS.textSecondary,
                }}
            >
                {design.authorName || design.ownerName || "A learner"}
            </Typography>
        </Box>
    );
});
DesignTile.displayName = "DesignTile";

export default DesignUseTray;
