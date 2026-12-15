import { useCallback, useEffect, useRef, useState } from "react";
import { Dialog, Button, ButtonBase, Box, Typography, CircularProgress } from "@mui/material";
import SearchField from "./SearchField";
import { COLORS, RAMP } from "../theme/colors";
import { FONTS } from "../theme/fonts";
import { LEADING, SIZE, WEIGHT } from "../theme/scale";
import { halfKeycapSx, HALF_KEYCAP_LIP_PX } from "../theme/halfKeycap";
// The union of the handwriting keyboard and the OS keyboard (SheetPanel reads it the same way).
import { useKeyboardInset } from "../features/beginnerKeyboard/useKeyboardInset";
import { searchIcons8, listIcons8, ensureIcon8 } from "../cardIcons/cardIconApi";
import { iconImageUrl, iconCdnPreviewUrl } from "../cardIcons/cardIconLayout";

interface IconItem { id: string; name: string }

// Page size per infinite-scroll fetch (matches the server clamp on both endpoints).
const PAGE_SIZE = 48;
// Debounce (ms) before firing a search for the typed term. (List mode is immediate.)
const SEARCH_DEBOUNCE_MS = 350;

// ── Look (flat card + half-keycap tiles, 2026-12-14) ─────────────────────────────
// The dialog's width cap, px. Four ~75px tiles across on every screen ≥ 412px wide;
// narrower phones shrink the tiles, not the column count.
const PICKER_MAX_WIDTH_PX = 380;
// The dialog's height cap, px (and never more than 75vh): tall enough for ~4½ rows.
const PICKER_MAX_HEIGHT_PX = 520;
const PICKER_COLUMNS = 4;
// The card's corner — the Reader / cyoa flat card's 18px (cyoaStyles.ts →
// CYOA_CARD_RADIUS; mirrored, not imported: src/components may not import features/).
const PICKER_RADIUS = "18px";
// Each tile's corner: a little rounder than the half keycap's 10px default, for a
// ~75px square key.
const TILE_RADIUS_PX = 12;
// The icon's share of its tile, so the glyph sits inside a margin rather than edge to edge.
const TILE_ICON_SCALE = "80%";

/** The muted caption for the end-of-list / no-results line. */
const statusTextSx = {
    fontFamily: FONTS.sans,
    fontSize: SIZE.caption,
    color: COLORS.textSecondary,
} as const;

interface IconPickerDialogProps {
    open: boolean;
    onClose: () => void;
    /** Dialog heading (e.g. "Add an icon" / "Choose your avatar"). */
    title: string;
    /**
     * Called with the chosen, now-cached icon id (we always ensure-download before
     * invoking this, so the icon is guaranteed renderable via our own image endpoint).
     * May be async — the tile spinner stays until it resolves.
     */
    onPick: (iconId: string) => void | Promise<void>;
    /** Pre-fills the search box on open. Empty (default) opens in browse-all mode. */
    initialTerm?: string;
    /**
     * Called whenever the user edits the search term (typing or the clear button) — NOT
     * on the open-reset that re-seeds from `initialTerm`. Lets a parent remember the
     * latest query and feed it back as `initialTerm` on the next open (fie behavior).
     */
    onTermChange?: (term: string) => void;
    /**
     * Optional pre-fetched first page of results for the default query. When the box's
     * term matches `prefetched.term`, page 0 renders from here with NO network fetch
     * (instant open); typing a different term — or paging past page 0 — falls back to
     * the live icons8 search as usual. See docs/CARD_ICON_LAYOUT.md.
     */
    prefetched?: { term: string; icons: IconItem[] } | null;
    /** When provided, the matching tile is highlighted (avatar's current selection). */
    currentIconId?: string | null;
    /** When provided, a left-aligned action (e.g. "Remove icon") is shown. */
    onRemove?: () => Promise<void>;
    /** Label for the optional remove action. */
    removeLabel?: string;
}

/**
 * IconPickerDialog — the shared icon search + browser used by both the custom card
 * icon layout editor (flp, docs/CARD_ICON_LAYOUT.md) and the avatar picker (Account).
 *
 * One search box, default empty:
 *   • Empty query → browse all *downloaded* icons (GET /api/icons8), rendered through
 *     our cached image endpoint. This is the avatar picker's classic behavior.
 *   • Non-empty query → live icons8 search (GET /api/icons8/search), rendered from the
 *     icons8 CDN preview (un-cached). This is the editor's add-icon behavior.
 * Both modes page via the same sentinel/IntersectionObserver. On select we always
 * download+cache the SVG into our DB (ensure) before handing the id to onPick, so a
 * freshly-searched icon is immediately servable from our own endpoint.
 *
 * Look: a flat white card (the Reader / cyoa confirm dialogs' shell) capped at 380 × 520px
 * (≤ 75vh), a fixed header (title + search) over a scrolling 4-column grid, each icon a
 * white half keycap (theme/halfKeycap.ts); the current pick rests latched. Docs:
 * docs/CARD_ICON_LAYOUT.md § icon picker; docs/TOWER_STYLE_SHIFT.md (surfaces table).
 *
 * Layer: presentation. Data via cardIconApi (searchIcons8 / listIcons8 / ensureIcon8).
 */
function IconPickerDialog({
    open,
    onClose,
    title,
    onPick,
    initialTerm = "",
    onTermChange,
    prefetched = null,
    currentIconId = null,
    onRemove,
    removeLabel = "Remove",
}: IconPickerDialogProps) {
    const [term, setTerm] = useState("");
    const [icons, setIcons] = useState<IconItem[]>([]);
    const [hasMore, setHasMore] = useState(false);
    const [loading, setLoading] = useState(false);
    // Errors from the SELECT/ensure step always surface as an alert. Search failures
    // do NOT — they fall through to the neutral "No icons found" empty state. A
    // browse-all (list) failure DOES surface, since that's an unexpected server error.
    const [error, setError] = useState<string | null>(null);
    // Icon id mid-action (disables the grid + shows a spinner on that tile). The
    // remove action uses the "__remove__" sentinel.
    const [savingId, setSavingId] = useState<string | null>(null);

    // Keyboard up (handwriting or OS) → the picker PANS UP: it pins to the top of the space
    // above the keyboard and takes all of it (up to the usual cap), and the Remove row
    // steps aside, so the grid keeps a usable height. Without this the shared Dialog rule
    // (ThemeContext → MuiDialog root `padding-bottom: var(--keyboard-inset)`) only
    // re-centres and squeezes it — on a short screen to half a row of icons.
    // Docs: docs/UX_AND_NAVIGATION.md § Keyboard and popups.
    const keyboardUp = useKeyboardInset() > 0;

    const sentinelRef = useRef<HTMLDivElement | null>(null);
    // The search box's underlying <input>, so the clear button can restore cursor focus.
    const searchInputRef = useRef<HTMLInputElement | null>(null);
    const offsetRef = useRef(0);
    // The term the current results belong to (read inside loadMore without re-creating it).
    const termRef = useRef("");

    // Whether the current results are search results (CDN preview) vs the downloaded
    // catalog (our cached image endpoint). Drives both the tile <img> src and the
    // empty/end-of-list messaging.
    const searching = term.trim().length > 0;

    // Fetch one page for the active term: icons8 search when typed, the downloaded
    // catalog when empty. Both return { icons, hasMore }.
    const fetchPage = useCallback(
        (activeTerm: string, offset: number) =>
            activeTerm
                ? searchIcons8(activeTerm, offset, PAGE_SIZE)
                : listIcons8(offset, PAGE_SIZE),
        // No deps: cardIconApi reads the bearer token itself at call time, so this
        // callback's identity no longer churns on a silent ~15-min token refresh
        // (which would otherwise re-run the load effect and reset the icon grid).
        []
    );

    // Fetch the next page for the active term. Guarded against overlapping fires.
    const loadMore = useCallback(async () => {
        if (loading || !hasMore) return;
        setLoading(true);
        setError(null);
        const activeTerm = termRef.current.trim();
        try {
            const data = await fetchPage(activeTerm, offsetRef.current);
            setIcons((prev) => [...prev, ...data.icons]);
            offsetRef.current += data.icons.length;
            setHasMore(data.hasMore);
        } catch (err) {
            setHasMore(false);
            // Browse-all failures are unexpected → surface them. Search paging failures
            // are silent (the already-shown results stay).
            if (!activeTerm) setError(err instanceof Error ? err.message : "Failed to load icons");
        } finally {
            setLoading(false);
        }
    }, [loading, hasMore, fetchPage]);

    // (Re)load the first page whenever the term changes (while open). Search is
    // debounced; browse-all (empty term) fires immediately. Resets paging.
    useEffect(() => {
        if (!open) return;
        const t = term.trim();
        termRef.current = t;
        offsetRef.current = 0;
        setIcons([]);
        setError(null);
        setHasMore(false);

        // Default-query fast path: if this term is the prefetched default query, render
        // its first page immediately with no network hit. Paging past it falls back to
        // the live search (fetchPage at offsetRef), so "load more" continues seamlessly.
        if (t && prefetched && prefetched.term.trim() === t && prefetched.icons.length > 0) {
            console.log(`[IconPicker] using cached icons8 response for "${t}" (${prefetched.icons.length} icons, no network)`);
            setIcons(prefetched.icons);
            offsetRef.current = prefetched.icons.length;
            setHasMore(prefetched.icons.length >= PAGE_SIZE);
            setLoading(false);
            return;
        }

        setLoading(true);
        const handle = setTimeout(async () => {
            try {
                const data = await fetchPage(t, 0);
                // Ignore if the term changed while we were fetching.
                if (termRef.current !== t) return;
                setIcons(data.icons);
                offsetRef.current = data.icons.length;
                setHasMore(data.hasMore);
            } catch (err) {
                if (termRef.current !== t) return;
                setHasMore(false);
                // Search failures → neutral empty state; browse-all failures → alert.
                if (t) setIcons([]);
                else setError(err instanceof Error ? err.message : "Failed to load icons");
            } finally {
                if (termRef.current === t) setLoading(false);
            }
        }, t ? SEARCH_DEBOUNCE_MS : 0);
        return () => clearTimeout(handle);
    }, [term, open, fetchPage, prefetched]);

    // Reset each time the dialog opens, pre-filling the search with initialTerm (the
    // term effect above reacts to it). Empty initialTerm → opens in browse-all mode.
    //
    // This effect deliberately owns ONLY `term` and `savingId`. The term effect above
    // runs on every open (it depends on `open`) and already resets icons/offset/hasMore/
    // error/termRef before (re)loading. Because effects fire in declaration order, the
    // term effect runs first and this one second — so if this one also reset icons it
    // would clobber the page the term effect just loaded. That clobber was invisible on
    // the first open (term genuinely changed from "" → initialTerm, re-triggering the
    // term effect AFTER this one), but on a re-open with the same initialTerm the
    // setTerm is a no-op, nothing re-triggers the term effect, and the grid was left
    // empty. Keeping the reset of shared state solely in the term effect avoids the race.
    useEffect(() => {
        if (!open) return;
        setTerm(initialTerm.trim());
        setSavingId(null);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    // Infinite scroll: next page when the sentinel scrolls into view.
    useEffect(() => {
        if (!open) return;
        const node = sentinelRef.current;
        if (!node) return;
        const observer = new IntersectionObserver(
            (entries) => { if (entries[0]?.isIntersecting) loadMore(); },
            { threshold: 0.1 }
        );
        observer.observe(node);
        return () => observer.disconnect();
    }, [open, loadMore]);

    const handlePick = async (id: string) => {
        setSavingId(id);
        setError(null);
        try {
            // Download-on-select: cache the SVG into our DB so it can be served from our
            // own image endpoint (idempotent for icons already in the catalog).
            await ensureIcon8(id);
            await onPick(id);
            onClose();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to add icon");
            setSavingId(null);
        }
    };

    const handleRemove = async () => {
        if (!onRemove) return;
        setSavingId("__remove__");
        setError(null);
        try {
            await onRemove();
            onClose();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to remove");
            setSavingId(null);
        }
    };

    return (
        <Dialog
            className="icon-picker-dialog"
            open={open}
            onClose={onClose}
            // Our own width cap (PICKER_MAX_WIDTH_PX), not MUI's `xs` breakpoint (444px).
            maxWidth={false}
            // Keyboard up: top-align the paper instead of centring it (see `keyboardUp`).
            sx={keyboardUp ? { "& .MuiDialog-container": { alignItems: "flex-start" } } : undefined}
            PaperProps={{
                elevation: 0,
                sx: {
                    // A flat card: white surface, the `--line` hairline, no shadow — the
                    // Reader / cyoa confirm dialogs' shell. White in every theme (it portals
                    // to <body> and has no host look to follow).
                    backgroundColor: COLORS.white,
                    border: `1px solid ${COLORS.rowBorder}`,
                    borderRadius: PICKER_RADIUS,
                    width: "100%",
                    maxWidth: PICKER_MAX_WIDTH_PX,
                    // A fixed height (not content-hugging) so the dialog doesn't jump as
                    // results stream in — but capped, so it never fills a tall desktop window.
                    // Keyboard up: as tall as the space above the keyboard allows (% resolves
                    // against the container, which the root's keyboard padding has shrunk),
                    // less the 16px margins, still capped.
                    height: keyboardUp
                        ? `min(${PICKER_MAX_HEIGHT_PX}px, calc(100% - 32px))`
                        : `min(${PICKER_MAX_HEIGHT_PX}px, 75vh)`,
                    maxHeight: "calc(100% - 32px)",
                    m: 2,
                    overflow: "hidden",
                },
            }}
        >
            {/* Header — the title and the search box stay put; only the grid scrolls. */}
            <Box className="icon-picker-dialog__header" sx={{ px: 2.5, pt: 2.25, pb: 1.5, flexShrink: 0 }}>
                <Typography
                    component="h2"
                    className="icon-picker-dialog__title"
                    sx={{
                        fontFamily: FONTS.sans,
                        fontSize: SIZE.subtitle,
                        fontWeight: WEIGHT.bold,
                        lineHeight: LEADING.tight,
                        color: COLORS.onSurface,
                        mb: 1.5,
                    }}
                >
                    {title}
                </Typography>
                <SearchField
                    className="icon-picker-dialog__search"
                    placeholder="Search icons (e.g. cat, house, star)"
                    size="small"
                    value={term}
                    inputRef={searchInputRef}
                    onChange={(next: string) => {
                        setTerm(next);
                        onTermChange?.(next);
                    }}
                />
                {error && (
                    <Typography
                        className="icon-picker-dialog__error"
                        role="alert"
                        sx={{
                            mt: 1.25,
                            px: 1.5,
                            py: 1,
                            borderRadius: "10px",
                            backgroundColor: COLORS.redTint,
                            fontFamily: FONTS.sans,
                            fontSize: SIZE.caption,
                            lineHeight: LEADING.normal,
                            color: COLORS.dangerInk,
                        }}
                    >
                        {error}
                    </Typography>
                )}
            </Box>

            {/* The scroller. Opts in to vertical panning (the app shell defaults to
                touch-action: none — docs/UX_AND_NAVIGATION.md). The hairline on top only
                separates it from the header; no MUI `dividers`. */}
            <Box
                className="icon-picker-dialog__scroll"
                sx={{
                    flex: 1,
                    minHeight: 0,
                    overflowY: "auto",
                    touchAction: "pan-y",
                    borderTop: `1px solid ${COLORS.rowBorder}`,
                    px: 2.5,
                    pt: 1.75,
                }}
            >
                <Box
                    className="icon-picker-dialog__grid"
                    // minmax(0, 1fr) (not a bare 1fr, which is minmax(auto, 1fr)) lets each
                    // column shrink below the intrinsic width of its icon image. Without it,
                    // the large CDN-preview images keep the columns from shrinking and the
                    // grid overflows its container → horizontal scroll on narrow screens.
                    sx={{
                        display: "grid",
                        gridTemplateColumns: `repeat(${PICKER_COLUMNS}, minmax(0, 1fr))`,
                        gap: 1.25,
                        // Room for the bottom row's lip, which paints below each key's box.
                        pb: `${HALF_KEYCAP_LIP_PX}px`,
                    }}
                >
                    {icons.map((icon) => {
                        const isSaving = savingId === icon.id;
                        const isSelected = icon.id === currentIconId;
                        return (
                            <ButtonBase
                                key={icon.id}
                                className={`icon-picker-dialog__tile${isSelected ? " icon-picker-dialog__tile--selected" : ""}`}
                                aria-label={`Select ${icon.name}`}
                                aria-pressed={isSelected}
                                title={icon.name}
                                disableRipple
                                disabled={savingId !== null && !isSaving}
                                onClick={() => savingId === null && handlePick(icon.id)}
                                sx={{
                                    position: "relative",
                                    aspectRatio: "1 / 1",
                                    // Belt-and-suspenders with the grid's minmax(0,1fr): a grid
                                    // item's default min-width is auto, so pin it to 0 so the
                                    // tile can shrink to its track instead of overflowing.
                                    minWidth: 0,
                                    touchAction: "manipulation",
                                    // Each icon is a white half keycap (theme/halfKeycap.ts).
                                    // The current pick (avatar / doc / story icon) rests LATCHED —
                                    // pressed flush — on the blue tint with an ink ring.
                                    ...halfKeycapSx({
                                        face: isSelected ? COLORS.bluTint : COLORS.white,
                                        lip: COLORS.grey,
                                        outline: isSelected ? COLORS.onSurface : COLORS.border,
                                        latched: isSelected,
                                        radiusPx: TILE_RADIUS_PX,
                                    }),
                                    "&:hover": { filter: "brightness(0.97)" },
                                    // Other tiles dim while one is being saved; keep their face.
                                    "&.Mui-disabled": { opacity: 0.55 },
                                }}
                            >
                                <Box
                                    component="img"
                                    className="icon-picker-dialog__tile-image"
                                    // Search results aren't in our DB yet → preview from the
                                    // icons8 CDN; downloaded catalog items → our cached endpoint.
                                    src={searching ? iconCdnPreviewUrl(icon.id) : iconImageUrl(icon.id)}
                                    alt={icon.name}
                                    loading="lazy"
                                    draggable={false}
                                    sx={{
                                        width: TILE_ICON_SCALE,
                                        height: TILE_ICON_SCALE,
                                        objectFit: "contain",
                                        pointerEvents: "none",
                                        opacity: isSaving ? 0.35 : 1,
                                    }}
                                />
                                {isSaving && (
                                    <CircularProgress
                                        className="icon-picker-dialog__tile-spinner"
                                        size={18}
                                        thickness={5}
                                        sx={{ position: "absolute", color: COLORS.iconColor }}
                                    />
                                )}
                            </ButtonBase>
                        );
                    })}
                </Box>

                <Box
                    ref={sentinelRef}
                    className="icon-picker-dialog__sentinel"
                    sx={{ display: "flex", justifyContent: "center", alignItems: "center", py: 2, minHeight: 48 }}
                >
                    {loading && <CircularProgress size={20} thickness={5} sx={{ color: COLORS.textFaint }} />}
                    {!loading && searching && icons.length === 0 && !error && (
                        <Typography className="icon-picker-dialog__status" sx={statusTextSx}>
                            No icons found
                        </Typography>
                    )}
                    {!loading && !searching && !hasMore && icons.length > 0 && (
                        <Typography className="icon-picker-dialog__status" sx={statusTextSx}>
                            That's all the icons
                        </Typography>
                    )}
                </Box>
            </Box>

            {/* No explicit dismiss control: tapping the backdrop closes the dialog
                (onClose). The only action shown is the optional "Remove" (avatar, Reader
                document icon, cyoa story icon) — the red MID half keycap, the Reader's
                destructive-key colouring. Hidden while a keyboard is up (see `keyboardUp`). */}
            {onRemove && !keyboardUp && (
                <Box
                    className="icon-picker-dialog__actions"
                    sx={{
                        flexShrink: 0,
                        display: "flex",
                        justifyContent: "flex-start",
                        px: 2.5,
                        pt: 1.5,
                        pb: 2,
                        borderTop: `1px solid ${COLORS.rowBorder}`,
                    }}
                >
                    <Button
                        className="icon-picker-dialog__remove-button"
                        disabled={!currentIconId || savingId !== null}
                        onClick={handleRemove}
                        sx={{
                            textTransform: "none",
                            fontFamily: FONTS.sans,
                            fontSize: SIZE.caption,
                            fontWeight: WEIGHT.semibold,
                            lineHeight: LEADING.tight,
                            color: COLORS.onSurface,
                            minWidth: 0,
                            height: 30,
                            px: 1.75,
                            touchAction: "manipulation",
                            ...halfKeycapSx({ face: RAMP.red.mid, lip: RAMP.red.mark, outline: COLORS.border }),
                            "&:hover": { backgroundColor: RAMP.red.mid, filter: "brightness(0.97)" },
                            "&.Mui-disabled": { color: COLORS.onSurface, backgroundColor: RAMP.red.mid, opacity: 0.45 },
                        }}
                    >
                        {removeLabel}
                    </Button>
                </Box>
            )}
        </Dialog>
    );
}

export default IconPickerDialog;
