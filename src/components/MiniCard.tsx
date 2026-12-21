import { forwardRef, useMemo, type ReactElement, type ReactNode } from "react";
import { Box, Typography, useTheme, type BoxProps } from "@mui/material";
import ForeignText from "./ForeignText";
import GlossText from "./GlossText";
import { iconImageUrl } from "../cardIcons/cardIconLayout";
import { masteryFillFraction, type MasteryBar } from "../utils/masteryCompute";
import { getBandMark } from "../utils/categoryColors";
import type { Language } from "../types";
import { COLORS } from "../theme/colors";
import { SIZE, WEIGHT } from "../theme/scale";
import { SHADOW } from "../theme/shadows";
import { FONTS } from "../theme/fonts";
import { measureAdvance } from "../utils/canvasText";
import { useFontLoadEpoch } from "../hooks/useFontLoadEpoch";
import {
    DEFINITION_DESCENDER_ROOM,
    DEFINITION_LINE_HEIGHT,
    DEFINITION_MAX_LINES,
    MINI_CARD_BAR_STRIP,
    MINI_CARD_CONTENT_LAYOUT,
    miniCardDefinitionBottom,
    miniCardDefinitionFontSize,
    miniCardFaceSx,
    miniCardWordFit,
    type MiniCardSize,
} from "./miniCardFace";
import { ROUND_CORNERS } from "../theme/corners";

/**
 * THE mini preview card — the one 92×132 "here is a word" tile every surface draws
 * (plus a 78×112 `compact` face the acp dock alone falls back to — see `size`).
 *
 * Rendered by `MiniVocabCard` (td's cards page, provisional-card previews — driven by a saved
 * `VocabEntry`), acp's `DraggableCard` (a `DiscoverCard`),
 * `ChallengeWordCard` (the challenge word set — a `ChallengeReviewWord`) and the acp's
 * `DraggableCard` (`AddCardsPage.tsx` — a `DiscoverCard`). Those wrappers differ only
 * in their data source, the overlays they add (`children`), and what a tap or drag does.
 * The tile AND its contents — icon slot, word, definition, mastery strip — live here, so
 * a change reaches all four at once.
 *
 * History: the face was first written three times and drifted (only one copy kept the
 * hairline ring); `miniCardFace.ts` then unified the TILE, but each card still
 * re-declared its contents, and the acp card had never adopted either — it was a 102×150
 * flex-column card with a 44px icon. This component is the second half of that fix.
 *
 * Layering: presentation only (src/components). It takes plain display values, never a
 * domain object, so no card wrapper's type leaks into it.
 *
 * ⚠️ It has an SVG TWIN: `MiniCardSvg` (src/components/MiniCardSvg.tsx) draws this same
 * face — tile, icon, cpcd word, clamped gloss — natively in SVG for the acp's iso deck
 * tops, where WebKit mis-paints this HTML inside a transformed <foreignObject>. It reads
 * MINI_CARD_CONTENT_LAYOUT and the DEFINITION_* constants (miniCardFace.ts) and the cpcd tables
 * from cpcdLayout.ts, so a change to those reaches both; a change to anything else about
 * the contents (a new element, a new style) must be mirrored in miniCardSvgLayout.ts.
 *
 * Referenced by docs/DECKS_FEATURE.md (card previews), docs/QUICK_MARK.md,
 * docs/STUDY_CHALLENGE.md § 3.2, docs/SORT_CARDS_REQUIREMENTS.md and
 * docs/MASTERY_REWORK.md § "Mini cards" (the strip).
 */
export interface MiniCardProps extends Omit<BoxProps, "children"> {
    /** Optional to match ForeignText (a legacy VocabEntry may lack it; it then falls back). */
    language?: Language;
    /** A character of the word to draw as `?` (ForeignText `maskChar`); zh only. */
    maskChar?: string;
    /** The headword, rendered through ForeignText (cpcd for zh, plain text for es). */
    entryKey: string;
    pronunciation?: string | null;
    /** The display definition, already resolved/cleaned by the caller. */
    definition: string;
    /** A single default-placed icon, drawn in the fixed icon slot. */
    iconId?: string | null;
    /**
     * A full-card custom icon arrangement drawn BEHIND the text (MiniVocabCard's
     * advanced layouts). When given, `iconId` is ignored — the layer already has it.
     */
    iconLayer?: ReactNode;
    /** Tile fill. Defaults to the theme's card face (`palette.flashcard.flashCard`). */
    background?: string;
    /** Per-card Contrast text colors (migration 89). Undefined = theme default. */
    characterColor?: string;
    definitionColor?: string;
    /** Step the elevation on hover — only for a card whose tap OPENS something. */
    hoverLift?: boolean;
    /** Staggered pop-in on mount; the grid passes `index * step`. */
    animationDelayMs?: number;
    /**
     * The bottom mastery window strip, for the lens bar the caller computed. Omit (or
     * null) to draw no strip — and to give its reserved height back to the definition.
     * Only a card that REPORTS the learner's standing passes one (MiniVocabCard on a
     * deck surface); preview/triage/sort cards opt out by omission.
     */
    masteryBar?: MasteryBar | null;
    /**
     * The face's footprint — `regular` (92×132, every surface), `large` (146×210), `micro`
     * (74×106, word and gloss only, the writing flp's "Used in" popover) or `compact` (78×112,
     * only the acp dock, for a pack that won't fit across at regular — a 4-card pack on a
     * phone; AddCardsPage → `dockCardSize`). See MINI_CARD_DIMENSIONS
     * in miniCardFace.ts; the contents re-lay per size via MINI_CARD_CONTENT_LAYOUT (same file).
     */
    size?: MiniCardSize;
    /** Absolutely-positioned overlays: corner badges, action buttons, stamps. */
    children?: ReactNode;
}

// ── Content layout per face size ─────────────────────────────────────────────────
// MINI_CARD_CONTENT_LAYOUT (where the icon slot, the word and the definition sit per
// face size), the mastery strip's geometry (MINI_CARD_BAR_STRIP) and the definition's
// constants live in miniCardFace.ts, beside the tile's geometry, so MiniCardSvg — this
// card's SVG twin — places its contents on the same numbers.

// ── Mastery strip (docs/MASTERY_REWORK.md § "Mini cards — the mastery strip") ─────
// The card view's mastery bar (`TowerMasteryPanel`, deckTower/cardView) shrunk to a hairline along the bottom of the
// card: ONE track filled to `pbh / PBH_FULL` (`masteryFillFraction`, the same helper the
// cdp uses, so the two never disagree on where the fill ends) for the surface's lens bar.
//
// It was `PBH_FULL` discrete cells (one per mark) until 2026-11-23, when the owner
// replaced the cells with a single long fill here and on the cdp. No ticks at this scale
// — at 3.5px tall they would be noise; the cdp carries them.
//
// COLOR is the lens bar's utcm band in the MARK tier (`getBandMark`) — the same rule and
// the same colour as the cdp bar: "mastery bars are colored by mastery progress, not the
// mark type" (2026-09-23). Saturated enough to need no `markOutline` ring (the design
// draws these `box-shadow:none`).
//
// LINEAGE. The strip's hue rule and its place along the bottom of the card are v2
// frame 17's; it spanned the card until 2026-11-29 and is now a centred 54px (scaled with
// the face on `large`). Geometry: MINI_CARD_BAR_STRIP (miniCardFace.ts).

const MasteryStrip: React.FC<{ bar: MasteryBar; size: MiniCardSize }> = ({ bar, size }) => {
    const strip = MINI_CARD_BAR_STRIP[size];
    return (
    // No hover tooltip. It used to spell out the recognition/production split
    // ("Recognition 5, Production 2"); that split is a backend modelling detail, not a
    // learner concept (docs/BACKLOG.md § 9b, docs/MASTERY_REWORK.md § "Mini cards").
    <Box
        className="mini-card__mastery-strip"
        sx={{
            position: "absolute",
            bottom: strip.bottom,
            left: strip.inset,
            right: strip.inset,
            height: strip.height,
            borderRadius: strip.height / 2,
            // Frame 17's empty-track tint, `.mcd .mk i{background:var(--outline)}`.
            // Deliberately NOT the cdp's 6% fill: it vanishes on the cream face at 3.5px.
            backgroundColor: COLORS.markOutline,
            // Clips the fill to the strip's rounded ends.
            overflow: "hidden",
            zIndex: 1,
        }}
    >
        <Box
            className="mini-card__mastery-strip-fill"
            sx={{
                // Exact, not rounded — two genuinely different cards must not read the same.
                width: `${masteryFillFraction(bar) * 100}%`,
                height: "100%",
                borderRadius: strip.height / 2,
                backgroundColor: getBandMark(bar.category),
                // Color transitions too: crossing a band boundary should read as the
                // strip changing state.
                transition: "width 240ms ease, background-color 240ms ease",
            }}
        />
    </Box>
    );
};

/**
 * forwardRef so the acp can wrap it in react-spring's `animated()` (which drives the
 * drag transform through a ref to the DOM node) and so drag handlers / ButtonBase props
 * spread through `...rest` onto the root.
 */
const MiniCard = forwardRef<HTMLDivElement, MiniCardProps>(function MiniCard(
    {
        language,
        entryKey,
        maskChar,
        pronunciation,
        definition,
        iconId,
        iconLayer,
        background,
        characterColor,
        definitionColor,
        hoverLift = false,
        animationDelayMs,
        masteryBar,
        size = "regular",
        children,
        className,
        sx,
        ...rest
    },
    ref,
) {
    const fc = useTheme().palette.flashcard;
    const layout = MINI_CARD_CONTENT_LAYOUT[size];
    // The definition sits just above the strip when there is one, and in the strip's
    // place when there isn't — suppressing the strip lets the card breathe.
    const definitionBottom = miniCardDefinitionBottom(!!masteryBar, size);
    // Long words on the compact face: a smaller cpcd size from 4 characters, and past one
    // line a balanced wrap that takes the icon's place (miniCardWordFit, miniCardFace.ts — shared with
    // MiniCardSvg so the two faces agree).
    const wordFit = miniCardWordFit(entryKey, language, size);
    // A gloss holding a word too wide for the body (no break point → clipped) drops one
    // type-scale step (miniCardDefinitionFontSize, miniCardFace.ts — shared with MiniCardSvg).
    // Measured on canvas; re-measured once web fonts land, since the fallback face's widths
    // would decide against the wrong glyphs on first paint.
    const fontEpoch = useFontLoadEpoch();
    const definitionFontSize = useMemo(
        () => miniCardDefinitionFontSize(definition, size, measureAdvance),
        // eslint-disable-next-line react-hooks/exhaustive-deps -- fontEpoch re-measures with the loaded font
        [definition, size, fontEpoch],
    );
    return (
        <Box
            ref={ref}
            className={className ? `mini-card ${className}` : "mini-card"}
            {...rest}
            sx={[
                // Tile: size, radius, hairline ring, elevation, containment, pop-in.
                miniCardFaceSx({ background: background ?? fc.flashCard, hoverLift, animationDelayMs, size }),
                // The whole card is set in the app's Chinese face (975 Maru SC via
                // FONTS.cjk) — word, pinyin, dd and any overlay text a wrapper adds —
                // so every preview card reads like the flp card face. Inherited by
                // `children`; the parts that pin their own family are set explicitly below.
                { fontFamily: FONTS.cjk },
                ...(Array.isArray(sx) ? sx : [sx]),
            ]}
        >
            {/* Advanced icon arrangement, BEHIND the text (the layer sets zIndex 0; the
                word/definition below are lifted to zIndex 1). */}
            {wordFit.showIcon && iconLayer}

            {/* Icon slot — fixed position/height, always rendered (empty without an icon)
                so every mini card reserves identical space and the word sits at the same
                height. Absolute, so nudging it never cascades into the text below. */}
            <Box
                className="mini-card__icon-slot"
                sx={{ position: "absolute", top: wordFit.iconTop, left: layout.sideInset, right: layout.sideInset, height: wordFit.iconSize, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1 }}
            >
                {wordFit.showIcon && !iconLayer && iconId && (
                    <Box
                        component="img"
                        className="mini-card__icon"
                        src={iconImageUrl(iconId)}
                        alt=""
                        draggable={false}
                        sx={{ width: wordFit.iconSize, height: wordFit.iconSize, objectFit: "contain", userSelect: "none", pointerEvents: "none" }}
                    />
                )}
            </Box>

            {/* Word + pronunciation. Foreign text ALWAYS goes through ForeignText, which
                picks cpcd vs plain Latin text per language. Items wrap so multi-character
                phrases reflow within the ~76px body; a long word wraps at its balanced
                width (`wordFit.maxWidth`, on the inner box) from the icon slot's top. */}
            <Box
                className={`mini-card__key-wrapper${wordFit.wraps ? " mini-card__key-wrapper--wrapped" : ""}`}
                sx={{ position: "absolute", top: wordFit.keyTop, left: layout.sideInset, right: layout.sideInset, display: "flex", alignItems: "center", justifyContent: "center", minWidth: 0, zIndex: 1 }}
            >
                <Box className="mini-card__entry-key-measure" sx={{ maxWidth: wordFit.maxWidth, minWidth: 0 }}>
                    <ForeignText
                        className="mini-card__entry-key"
                        language={language}
                        size={wordFit.cpcdSize}
                        compact={layout.cpcdCompact}
                        bold
                        flexWrap="wrap"
                        justifyContent="center"
                        text={entryKey}
                        maskChar={maskChar}
                        pronunciation={pronunciation ?? undefined}
                        characterColor={characterColor}
                        // Latin-script (es) only: a Spanish headword is many glyphs wide where a
                        // Chinese one is 1–2, so the shared xs size (18px) overruns the 76px
                        // body. zh ignores this. (Only MiniVocabCard used to pass it, so Quick
                        // Mark / challenge / sort cards overran on long es words.)
                        plainFontSize={layout.plainFontSize}
                        latinFontFamily={FONTS.cjk}
                    />
                </Box>
            </Box>

            {/* Definition — anchored to the bottom (clear of the strip when present),
                clamped to 2 lines, independent of the icon slot / word above. `micro`
                instead centres it in the band between the word and that bottom anchor. */}
            {wrapDefinitionBand(layout.definitionTop, definitionBottom, layout.sideInset,
            <Typography
                className="mini-card__definition"
                sx={{
                    // Inside `micro`'s band the gloss is a static flex item (the band
                    // centres it); every other face positions it absolutely from the bottom.
                    ...(layout.definitionTop !== undefined
                        // Matching top padding keeps the descender room from nudging the text off-centre.
                        ? { position: "relative", width: "100%", paddingTop: `${DEFINITION_DESCENDER_ROOM}px` }
                        : { position: "absolute", bottom: definitionBottom - DEFINITION_DESCENDER_ROOM, left: layout.sideInset, right: layout.sideInset }),
                    paddingBottom: `${DEFINITION_DESCENDER_ROOM}px`,
                    fontSize: definitionFontSize,
                    // Typography pins the theme's sans; restate the card's face.
                    fontFamily: FONTS.cjk,
                    color: definitionColor ?? COLORS.textSecondary,
                    textAlign: "center",
                    // Tighter than the 1.2 it used to be: at 14px the two-line clamp
                    // stood ~34px tall and its top line crowded the cpcd row. 1.05
                    // keeps the two lines distinct while buying back ~2px of headroom.
                    lineHeight: DEFINITION_LINE_HEIGHT,
                    overflow: "hidden",
                    display: "-webkit-box",
                    WebkitLineClamp: DEFINITION_MAX_LINES,
                    WebkitBoxOrient: "vertical",
                    minHeight: layout.definitionMinHeight,
                    zIndex: 1,
                }}
            >
                <GlossText text={definition} />
            </Typography>,
            )}

            {masteryBar && <MasteryStrip bar={masteryBar} size={size} />}

            {children}
        </Box>
    );
});

export default MiniCard;

/**
 * `micro` only (a face with `definitionTop`): wrap the gloss in an absolute band running
 * from `definitionTop` (just under the word) down to the face's bottom anchor, and centre
 * it vertically there — so a one-line gloss sits in the middle of the space a two-line
 * one fills, rather than hanging under the word over an empty bottom (user 2026-12-21).
 * Other faces return the gloss as-is (it positions itself from the bottom).
 */
function wrapDefinitionBand(definitionTop: number | undefined, definitionBottom: number, sideInset: number, gloss: ReactElement): ReactElement {
    if (definitionTop === undefined) return gloss;
    return (
        <Box
            className="mini-card__definition-band"
            sx={{ position: "absolute", top: definitionTop, bottom: definitionBottom - DEFINITION_DESCENDER_ROOM, left: sideInset, right: sideInset, display: "flex", alignItems: "center", zIndex: 1 }}
        >
            {gloss}
        </Box>
    );
}

/**
 * The conversation-frequency corner badge (1 = almost never spoken … 5 = constant in
 * daily speech) — top-left, 18px circle. Used by ChallengeWordCard (it and the deleted
 * QuickMarkCard used to each declare it). Renders nothing for a null score (five hollow dots —
 * or a "0" — would read as a real value).
 */
export const MiniCardFrequencyBadge: React.FC<{ score: number | null | undefined; className?: string }> = ({ score, className }) => {
    if (score == null) return null;
    return (
        <Box
            className={className ? `mini-card__frequency-badge ${className}` : "mini-card__frequency-badge"}
            aria-label={`conversation frequency ${score} of 5`}
            sx={{
                position: "absolute",
                top: 8,
                left: 8,
                zIndex: 2,
                width: 18,
                height: 18,
                borderRadius: "50%", ...ROUND_CORNERS,
                backgroundColor: COLORS.onSurface,
                color: COLORS.white,
                fontSize: SIZE.micro,
                fontFamily: FONTS.cjk,
                fontWeight: WEIGHT.bold,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: SHADOW.rest,
            }}
        >
            {score}
        </Box>
    );
};
