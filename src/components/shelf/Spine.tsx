import { type ReactNode } from "react";
import { Box } from "@mui/material";
import { styled } from "@mui/material/styles";
import Icon from "../Icon";
import { COLORS } from "../../theme/colors";
import { FONTS, DATA_TYPE } from "../../theme/fonts";
import { WEIGHT } from "../../theme/scale";
import { SPINE_SIZES, SPINE_VARIANTS, spineScale, type SpineVariant } from "./spineGeometry";
import { shadeHex } from "../../theme/shadeHex";
import { roundedEdgeFillet, roundedEdgeRimLight } from "../../theme/roundedEdge";

/**
 * Spine — the app's single visual for *a set of cards*, and the atom of the shelf
 * (docs/SHELF_REDESIGN.md § A3). It replaces `DeckTile` outright (decision D9);
 * there is no coexistence period and no second "set of cards" visual.
 *
 * A spine is a ROUNDED BAR: a mid-tier body with the same 11px radius on all four
 * corners, a raised diagonal wall (bottom + right — see `spineShadow`), a title at the top
 * and an optional mono count at the foot. (Until 2026-11-13 it was drawn as a book seen
 * edge-on — 11/11/4/4 corners and a dark strap down its left edge (`.sp::after`). The
 * user chose the bar: inside the then-boxed `LibraryShelfPanel` the book cues read as
 * noise next to the white card, and the band row reads as a bar chart. The box went on
 * 2026-11-14; the bar stayed. The right-edge highlight was kept until 2026-11-15.) Its height
 * used to carry how big the set was relative to its row; since 2026-12-14 the band row
 * draws every spine at one fixed height and the count numeral alone says the size.
 *
 * Purely presentational. It knows a label, a colour, an optional count and some
 * optional slots; it knows nothing about collections, decks, mastery bands or
 * routes. Its one caller today draws a utcm band on Account (DeckBuckets); it
 * served user-authored decks on the old Home page until Decks were deleted 2026-11-04,
 * which is why it still carries slots (`pin`, `caption`, `meta`, the `vol` variant)
 * that nothing passes.
 *
 * Depended on by: src/components/shelf/Shelf.tsx (as the row's content),
 * src/components/DeckBuckets.tsx. See docs/SHELF_REDESIGN.md § A3.
 */

export interface SpineProps {
    /** The set's name — `.nm`, at the top of the spine. */
    label: string;
    /**
     * FIT-TO-LINE name, for a caller that knows its label may be too wide to sit on one
     * line at `nameFontSize`: the label's measured width in px at `nameFontSize`
     * (natural scale), plus whatever cushion the caller wants. When set, the name:
     *   1. gets a line widened to the RIGHT — `namePadRightCompact` (2) instead of
     *      `padX` (9); the left inset and the foot row are unchanged, so the name starts
     *      where its neighbours' do; and
     *   2. is set at the LARGEST size that fits that line, capped at `nameFontSize` —
     *      `min(nameFontSize, line × nameFontSize / nameFitWidth)`, in CSS, so it tracks
     *      a container-sized spine without measuring anything in JS.
     * DeckBuckets passes it for "Comfortable" only (user, 2026-11-13: the names that fit
     * keep the design's size; 2026-11-14: as large as the widened spine allows).
     */
    nameFitWidth?: number;
    /**
     * The set's size, rendered as the mono `.k` numeral at the foot.
     *
     * OMIT IT when the spine's height already says this (decision D9 / A3 work item
     * 6): height and numeral are the same fact, and printing both by reflex makes
     * the numeral noise. Pass it where the exact figure is the point — a row the
     * user scans for "how much is left" — and drop it where the row is a shape.
     */
    count?: number;
    /**
     * The STAT layout: a compact, centred box for a row whose spines are all one size and
     * where the numeral alone carries the set's size (DeckBuckets, user 2026-12-14).
     *   * the name is centred;
     *   * `count` is drawn LARGE (`SPINE_SIZES.countFontSizeLarge`) and centred;
     *   * the vertical padding drops to `SPINE_SIZES.statPadY`, so the box hugs the two
     *     lines (user: the first cut's 10px padding + air "took too much space").
     * The caller must give the spine enough height for the bigger numeral
     * (DeckBuckets → `BAND_BOX_HEIGHT`). A `glyph` sits at the right edge, out of flow,
     * so it cannot push the count off-centre.
     */
    statLayout?: boolean;
    /**
     * Which `.sp` modifier to render. Defaults to `base`. A caller may pass an explicit
     * `height` instead (DeckBuckets passes `BAND_BOX_HEIGHT`).
     */
    variant?: SpineVariant;
    /**
     * The body colour — the ramp's MID tier (v2: "Mid: deck spines, pack spines,
     * document spines, bucket spines"). Ink on it is `COLORS.onSurface`.
     */
    color: string;
    /**
     * Width/height overrides, for the places the design overrides them. Interior
     * sizes (padding, type, glyph) follow `width` proportionally.
     *
     * `width` is either px (a number) or a CSS LENGTH string. The string form exists
     * so a row can size its spines from its OWN width in pure CSS — e.g. DeckBuckets
     * passes a `calc(min(…, 100cqw …))` against the row, which it marks as the
     * query container. The interior then scales as `calc(<width> * n/natural)`, so
     * nothing is measured in JS. (The spine still cannot be its own container — see
     * the ⚠️ on `SPINE_SIZES`; the container must be an ANCESTOR.)
     */
    width?: number | string;
    /**
     * The width interior sizes (padding, type, glyph) are scaled against, when it
     * differs from `width`. Defaults to `width`. A row that lets its spines grow WIDER
     * than the natural size but wants the extra width spent on label room rather than
     * bigger type passes `min(<natural>px, …)` here (DeckBuckets, 2026-11-14). Same
     * number-or-CSS-length forms as `width`.
     */
    interiorWidth?: number | string;
    height?: number;
    /** `.pin` — a mono badge on a translucent white chip, top-right. */
    pin?: ReactNode;
    /** `.cap2` — a mono caption along the foot. Mutually exclusive with `count`. */
    caption?: ReactNode;
    /**
     * A Material Symbols name (see components/Icon) identifying the set — the glyph
     * that tells two spines of the same colour apart before their names are read.
     *
     * It sits on the FOOT ROW, right-aligned, opposite the count. That position is
     * the design's own `.sp.vol .own` (a glyph pinned to the right edge, clear of the
     * foot content) generalised to every variant, and it is deliberately NOT the
     * design's other glyph slot `.mine`: `.mine` is a top-LEFT corner mark, which is
     * exactly where `label` starts, so the two overlap on any spine with a name. A
     * spine has no middle to centre a glyph in the way `DeckTile` did, and its foot
     * is the only edge with room.
     */
    glyph?: string;
    /** `.sp.vol .mt` — mono meta lines at the foot. `vol` only. */
    meta?: ReactNode;
    /**
     * `.sp.vol .own` — the owner glyph, sitting above the meta block. `vol` only;
     * on every other variant `glyph` is the same idea in the same corner.
     */
    ownerGlyph?: string;
    onClick?: () => void;
    /** Stagger, in ms, so a row cascades rather than firing at once. */
    animationDelay?: number;
    className?: string;
}

/**
 * The spine's wall depth, px — how far the bar stands off the page along (1, 1). 4px,
 * one less than td's filter keys (`components/FilterKeycaps` → `WALL_UP_PX` 5): the spines are
 * narrower and sit four in a row, so a 5px wall reads heavy.
 */
const SPINE_WALL_PX = 4;

/**
 * How much darker the wall is than the face — `bandMaterial`'s RIGHT wall step
 * (features/deckTower/iso/palette.ts, 0.15), so a band spine's side matches the iso
 * band plates'. Duplicated as a literal because components/ must not import features/.
 */
const SPINE_WALL_SHADE = 0.15;

/**
 * The spine's box-shadow: a RAISED BAR in the tower style, replacing the soft drop
 * shadow it had until 2026-11-15 (user). Reading order (first listed paints on top):
 *   1. the rim light — 1px inset highlight on the face's top-left edge (roundedEdge);
 *   2. the rounded edge's 0.5px fillet over the wall's first step;
 *   3. the wall — the face outline stepped 1px at a time along (1, 1), one copy per px,
 *      so it shows below AND to the right (box-shadow cannot slant; same technique as
 *      theme/towerKeycap.ts → `towerKeyShadow`, minus its cast shadow).
 * No cast/drop shadow: the wall alone carries the height. The old inset white highlight
 * down the right face was dropped the same day (user): it implied light from the right,
 * against the rim light and wall's top-left light.
 *
 * `face` must be a HEX colour (`shadeHex` parses it) — every caller passes a ramp tier.
 * Docs: docs/SHELF_REDESIGN.md § A3; docs/designGuidelines.md § "The rounded edge".
 */
const spineShadow = (face: string): string => {
    const wall = shadeHex(face, SPINE_WALL_SHADE);
    const steps = Array.from({ length: SPINE_WALL_PX }, (_, i) => `${i + 1}px ${i + 1}px 0 ${wall}`);
    return [
        roundedEdgeRimLight(face),
        roundedEdgeFillet(face, wall),
        ...steps,
    ].join(", ");
};

const SpineRoot = styled(Box, {
    shouldForwardProp: (prop) => prop !== "color" && prop !== "tappable",
})<{ color: string; tappable: boolean }>(({ color, tappable }) => ({
    position: "relative",
    // One radius on all four corners: the bar is a plain rounded rectangle, not a book
    // standing on its foot (see the component doc for the 2026-11-13 change).
    borderRadius: SPINE_SIZES.cornerRadius,
    background: color,
    // A raised bar: a diagonal wall down-right plus the rounded edge (`spineShadow`).
    boxShadow: spineShadow(color),
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    overflow: "hidden",
    // Spines never shrink — a row that runs out of width wraps or scrolls. A row that
    // wants them narrower (DeckBuckets) passes an explicit width instead.
    flexShrink: 0,
    cursor: tappable ? "pointer" : "default",
    // Matches DeckTile's entrance so the swap doesn't change how a row arrives.
    // Keyframe `cardPopIn` is global (src/index.css).
    transformOrigin: "center bottom",
    animation: "cardPopIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) backwards",
    transition: "transform 0.12s ease-out",
    ...(tappable && { "&:active": { transform: "scale(0.96)" } }),
}));

const Spine: React.FC<SpineProps> = ({
    label,
    nameFitWidth,
    count,
    statLayout = false,
    variant = "base",
    color,
    width,
    interiorWidth,
    height,
    pin,
    caption,
    glyph,
    meta,
    ownerGlyph,
    onClick,
    animationDelay,
    className,
}) => {
    const spec = SPINE_VARIANTS[variant];
    const renderedWidth = width ?? spec.width;
    // What the interior scales against: usually the rendered width, but a caller may
    // decouple the two (`interiorWidth`) so a widened spine keeps its type size.
    const scaleWidth = interiorWidth ?? renderedWidth;
    // Interior sizes are authored at the VARIANT'S natural width, not a global one.
    // A numeric width scales them by plain arithmetic; a CSS-length width scales them
    // in CSS (`calc(<width> * ratio)`), so they track a container-sized spine without
    // the component ever knowing its pixel width.
    const px = (n: number): number | string =>
        typeof scaleWidth === "number"
            ? n * spineScale(scaleWidth, spec.width)
            : `calc(${scaleWidth} * ${n / spec.width})`;
    // `px()` for use inside a shorthand string, where a bare number needs its unit.
    const len = (n: number) => {
        const value = px(n);
        return typeof value === "number" ? `${value}px` : value;
    };
    const fitsName = nameFitWidth !== undefined;
    // The fit-to-line name's font size (see `nameFitWidth`). Its line is the spine's
    // full rendered width minus the left `padX` and the narrowed right inset; the font
    // is that line scaled by nameFontSize / nameFitWidth, never above nameFontSize.
    const nameFontSize = fitsName
        ? `min(${len(SPINE_SIZES.nameFontSize)}, calc((${
              typeof renderedWidth === "number" ? `${renderedWidth}px` : renderedWidth
          } - ${len(SPINE_SIZES.padX + SPINE_SIZES.namePadRightCompact)}) * ${
              SPINE_SIZES.nameFontSize / nameFitWidth
          }))`
        : px(SPINE_SIZES.nameFontSize);
    const isVol = variant === "vol";

    return (
        <SpineRoot
            className={`shelf-spine shelf-spine--${variant}${className ? ` ${className}` : ""}`}
            color={color}
            tappable={Boolean(onClick)}
            onClick={onClick}
            sx={{
                width: renderedWidth,
                height: height ?? spec.height,
                // `.sp.vol` has no padding of its own — its contents are absolutely
                // positioned plates rather than a flow column.
                padding: isVol
                    ? 0
                    : `${len(statLayout ? SPINE_SIZES.statPadY : SPINE_SIZES.padY)} ${len(SPINE_SIZES.padX)}`,
                ...(animationDelay !== undefined && { animationDelay: `${animationDelay}ms` }),
            }}
        >
            {isVol ? (
                <>
                    {/* `.band` — a translucent plate carrying the title, the way a real
                        spine prints its name on a lighter panel. */}
                    <Box
                        className="shelf-spine__band"
                        sx={{
                            position: "absolute",
                            left: px(SPINE_SIZES.volBandInsetX),
                            right: px(SPINE_SIZES.volBandInsetX),
                            top: px(SPINE_SIZES.volBandTop),
                            background: "rgba(255, 255, 255, 0.66)",
                            borderRadius: px(7),
                            padding: `${len(SPINE_SIZES.volBandPadY)} ${len(SPINE_SIZES.volBandPadX)}`,
                            zIndex: 1,
                        }}
                    >
                        <Box
                            className="shelf-spine__title"
                            sx={{
                                fontFamily: FONTS.sans,
                                fontSize: px(SPINE_SIZES.volTitleFontSize),
                                fontWeight: 700,
                                lineHeight: SPINE_SIZES.volTitleLineHeight,
                                letterSpacing: "-0.005em",
                                color: COLORS.onSurface,
                                overflowWrap: "anywhere",
                            }}
                        >
                            {label}
                        </Box>
                    </Box>
                    {ownerGlyph !== undefined && (
                        <Box
                            className="shelf-spine__owner"
                            sx={{
                                position: "absolute",
                                right: px(SPINE_SIZES.volOwnerRight),
                                bottom: px(SPINE_SIZES.volOwnerBottom),
                                opacity: 0.6,
                                zIndex: 1,
                                lineHeight: 1,
                            }}
                        >
                            <Icon
                                name={ownerGlyph}
                                size={SPINE_SIZES.volOwnerSize}
                                color={COLORS.iconColor}
                                sx={{ fontSize: px(SPINE_SIZES.volOwnerSize) }}
                            />
                        </Box>
                    )}
                    {meta !== undefined && (
                        <Box
                            className="shelf-spine__meta"
                            sx={{
                                position: "absolute",
                                left: px(SPINE_SIZES.volMetaInset),
                                right: px(SPINE_SIZES.volMetaInset),
                                bottom: px(SPINE_SIZES.volMetaInset),
                                ...DATA_TYPE,
                                fontSize: px(SPINE_SIZES.volMetaFontSize),
                                lineHeight: SPINE_SIZES.volMetaLineHeight,
                                color: COLORS.iconColor,
                                zIndex: 1,
                            }}
                        >
                            {meta}
                        </Box>
                    )}
                </>
            ) : (
                <>
                    {/* Title at the top and count at the foot, pushed apart by the
                        root's `space-between` — so the count sits on the spine's base
                        however tall the band makes it. */}
                    <Box
                        className="shelf-spine__name"
                        sx={{
                            fontFamily: FONTS.sans,
                            fontSize: nameFontSize,
                            // A fit-to-line name pulls out into the spine's RIGHT padding
                            // (padX → namePadRightCompact) so its line is wider. The left
                            // edge stays on the shared inset, and the root's padding — so
                            // the foot row — is untouched.
                            // In the stat layout the name is centred, so the same widening is
                            // split evenly between both sides — the line is exactly as wide
                            // as above (the font-size calc still holds) but stays centred.
                            ...(fitsName &&
                                (statLayout
                                    ? {
                                          mx: `calc(-0.5 * ${len(SPINE_SIZES.padX - SPINE_SIZES.namePadRightCompact)})`,
                                      }
                                    : {
                                          mr: `calc(-1 * ${len(SPINE_SIZES.padX - SPINE_SIZES.namePadRightCompact)})`,
                                      })),
                            ...(statLayout && { textAlign: "center" }),
                            fontWeight: 700,
                            // The design says -0.005em. Tightened to -0.01em because at
                            // the design's value "Unfamiliar" measures 56.02px into the
                            // spine's 56px of content and wraps — it misses by two
                            // hundredths of a pixel. 0.5% of tracking is invisible; a
                            // ten-letter word broken after its ninth letter is not.
                            letterSpacing: "-0.01em",
                            lineHeight: SPINE_SIZES.nameLineHeight,
                            color: COLORS.onSurface,
                            position: "relative",
                            zIndex: 1,
                            // A set's name can be ONE word wider than the spine's 56px of
                            // content ("Comfortable" at 11.5px — DeckBuckets passes
                            // `nameFitWidth` for it), so a label still has to be able to
                            // break inside the word. The design's `overflow-wrap:
                            // anywhere` alone breaks at whatever character runs out of
                            // room — "Unfamilia / r" — so `hyphens: auto` goes first: the
                            // browser picks a syllable boundary and marks it with a
                            // hyphen ("Unfa- / miliar").
                            //
                            // ⚠️ It must be `break-word`, NOT the design's `anywhere`.
                            // `anywhere` creates a soft-wrap opportunity at EVERY
                            // character, so the line-breaker always fills to the last one
                            // that fits and hyphenation never gets a look in.
                            // `break-word` only breaks a word that cannot fit on a line
                            // of its own, which is exactly when hyphenation applies.
                            hyphens: "auto",
                            overflowWrap: "break-word",
                        }}
                    >
                        {label}
                    </Box>
                    {/* The foot row. A real flex row rather than two absolutely
                        positioned corners, so the count and the glyph physically
                        cannot overlap however long the numeral gets. */}
                    {(count !== undefined || glyph !== undefined) && (
                        <Box
                            className="shelf-spine__foot"
                            sx={{
                                display: "flex",
                                alignItems: "flex-end",
                                // A large count is centred; the glyph (if any) is then
                                // pinned right out of flow so it cannot shift it.
                                justifyContent: statLayout ? "center" : "space-between",
                                gap: px(4),
                                position: "relative",
                                zIndex: 1,
                            }}
                        >
                            <Box
                                className="shelf-spine__count"
                                sx={{
                                    ...DATA_TYPE,
                                    fontSize: px(statLayout ? SPINE_SIZES.countFontSizeLarge : SPINE_SIZES.countFontSize),
                                    // ink2 suits the small foot count (a secondary detail, the
                                    // design's `.sp .k`). In the stat layout the count IS the
                                    // headline figure, so it takes full ink like the name above
                                    // it; ink2 there read as greyed-out (user, 2026-12-14).
                                    color: statLayout ? COLORS.onSurface : COLORS.iconColor,
                                    minWidth: 0,
                                    // Medium (user, 2026-12-14): semibold read too heavy beside
                                    // the bold name, regular too thin for the headline figure.
                                    ...(statLayout && { lineHeight: 1, fontWeight: WEIGHT.medium }),
                                }}
                            >
                                {count}
                            </Box>
                            {glyph !== undefined && (
                                <Icon
                                    className="shelf-spine__glyph"
                                    name={glyph}
                                    size={SPINE_SIZES.glyphSize}
                                    color={COLORS.iconColor}
                                    // Authored px for the opsz axis, rendered in cqw so
                                    // the glyph scales with the spine like everything else.
                                    sx={{
                                        fontSize: px(SPINE_SIZES.glyphSize),
                                        opacity: 0.6,
                                        flexShrink: 0,
                                        ...(statLayout && { position: "absolute", right: 0, bottom: 0 }),
                                    }}
                                />
                            )}
                        </Box>
                    )}
                </>
            )}

            {pin !== undefined && (
                <Box
                    className="shelf-spine__pin"
                    sx={{
                        position: "absolute",
                        right: px(SPINE_SIZES.pinInset),
                        top: px(SPINE_SIZES.pinInset),
                        ...DATA_TYPE,
                        fontSize: px(SPINE_SIZES.pinFontSize),
                        color: COLORS.onSurface,
                        background: COLORS.frost,
                        borderRadius: px(6),
                        padding: `${len(2)} ${len(5)}`,
                        zIndex: 1,
                    }}
                >
                    {pin}
                </Box>
            )}

            {caption !== undefined && (
                <Box
                    className="shelf-spine__caption"
                    sx={{
                        position: "absolute",
                        left: px(SPINE_SIZES.captionInset),
                        right: px(SPINE_SIZES.captionInset),
                        bottom: px(SPINE_SIZES.captionInset),
                        ...DATA_TYPE,
                        fontSize: px(SPINE_SIZES.captionFontSize),
                        color: COLORS.textSecondary,
                        zIndex: 1,
                    }}
                >
                    {caption}
                </Box>
            )}
        </SpineRoot>
    );
};

export default Spine;
