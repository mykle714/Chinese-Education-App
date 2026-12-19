import { Box, Card, Typography } from "@mui/material";
import { styled, alpha, keyframes } from "@mui/material/styles";
import { CORRECT_LABEL, INCORRECT_LABEL, FC_FONT } from "../constants";
import { FONTS } from "../../../theme/fonts";
import { LEADING, SIZE, WEIGHT } from "../../../theme/scale";
import { COLORS } from "../../../theme/colors";
import { SAFE_BOTTOM } from "../../../theme/safeArea";
import { towerPlateSx } from "../../../theme/towerPlate";
import type { PlateTones } from "./flpTowerHost";

// IPhoneFrame removed — phone-frame sizing comes from MobileDemoFrame via Layout.tsx.

export const InfoCard = styled(Card)(({ theme }) => ({
    backgroundColor: theme.palette.background.paper,
    borderRadius: "12px",
    boxShadow: theme.palette.flashcard.cardShadow,
    overflow: "hidden", // clip the dark TabHeader inside the card's rounded corners
    position: "relative",
    zIndex: 2,
    userSelect: "none",
    WebkitUserSelect: "none",
    MozUserSelect: "none",
    msUserSelect: "none",
    touchAction: "pan-y",
    display: "flex",
    flexDirection: "column",
}));

// Headword + translation + audio row below the grabber, separated from tabs by a rule.
export const InfoSheetEntryHeader = styled(Box)(({ theme }) => ({
    display: "flex",
    alignItems: "center",
    gap: 14,
    padding: "8px 18px 18px",
    borderBottom: `1px solid ${theme.palette.flashcard.border}`,
    flexShrink: 0,
}));

// The eip sheet's upper panel side gutter, which is also PageHeader's leaf side padding. The
// trail and the gloss run past it to the screen edge and rest this far short of it.
export const EIP_PANEL_GUTTER = 18;
// A trail word's side padding.
export const EIP_TRAIL_WORD_PAD = 4;

// `.trail` — the WORD TRAIL (Tower Tier 2 design): the words opened in this panel as a
// breadcrumb, `过去 › 去`, the showing word in ink and the rest muted. It is ALWAYS shown,
// even with one word (2026-10-29; it used to hide until a second word opened), because the
// row is also where the speaker and the Dictionary eip's Add key live (EipUpperPanel's
// trail row). The strip itself is only the word list; it takes the row's free width.
//
// Bare words, not pills (the shelf system's filled `.wtrail` pills were retired by the
// same design): the content tabs right below are now the filled shape (a sunken segmented
// track), so the trail reads as a caption line above the headword rather than as a second
// control.
export const EipTabStripContainer = styled(Box)(() => ({
    display: "flex",
    alignItems: "center",
    flex: 1,
    minWidth: 0,
    overflow: "hidden",
}));

// How long a trail word takes to widen into the strip. Exported because EipTabStrip has
// to wait it out before it can scroll a freshly-pushed word into view — measured
// mid-entrance, the word is still near zero-width and the scroll lands short.
export const EIP_PILL_IN_MS = 240;

// Entrance keyframes for a trail word (see EipEntryTab). Kept as a `keyframes` const so
// the animation is emitted with the component's own styles rather than a global rule.
const eipPillIn = keyframes({
    from: { opacity: 0, maxWidth: 0, transform: "scale(0.9)" },
    to: { opacity: 1, maxWidth: "240px", transform: "scale(1)" },
});

// One word in the trail (design `.trail b`): CJK 15px, the showing word in ink, the rest
// muted. Colours come from the eip palette (the dark palette inverts them), passed in by EipTabStrip.
//
// `toneColor` survives on the tab MODEL (useEipTabs) because nothing else assigns tab
// identity yet; it is not painted (tone colour means one thing in this app, D2b).
export const EipEntryTab = styled(Box, {
    shouldForwardProp: (prop) => prop !== "isActive" && prop !== "toneColor" && prop !== "ink" && prop !== "muted",
})<{ isActive: boolean; toneColor: string; ink: string; muted: string }>(({ isActive, ink, muted }) => ({
    display: "inline-flex",
    alignItems: "center",
    padding: `4px ${EIP_TRAIL_WORD_PAD}px 5px`,
    borderRadius: 9,
    color: isActive ? ink : muted,
    cursor: "pointer",
    fontFamily: FONTS.cjk,
    fontSize: 15,
    fontWeight: WEIGHT.medium,
    lineHeight: 1.1,
    userSelect: "none",
    whiteSpace: "nowrap",
    transition: "color 0.15s ease",
    flexShrink: 0,
    // Entrance: a word only ever mounts when it is ADDED to the trail, so a mount-time
    // keyframe is the whole trigger. It widens from nothing (max-width) so the words
    // already on the strip are pushed aside rather than jumped aside, in step with the
    // panel slide that shows the same word's content (InfoCardSection).
    animation: `${eipPillIn} ${EIP_PILL_IN_MS}ms cubic-bezier(0.22, 1, 0.36, 1) both`,
}));

export const ArrowIndicator = styled(Box)(({ theme }) => ({
    position: "absolute",
    top: "50%",
    transform: "translateY(-50%)",
    color: theme.palette.flashcard.textSecondary,
    opacity: 0.4,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    zIndex: 5,
    transition: "opacity 0.2s ease-in-out",
    "&:hover": {
        opacity: 0.7,
    },
}));

export const BreakdownLineItem = styled(Box)(({ theme }) => ({
    display: "flex",
    alignItems: "center",
    gap: 36,
    padding: "3px 8px 3px 2px",
    borderBottom: `1px dashed ${theme.palette.flashcard.border}`,
    "&:last-child": {
        borderBottom: "none",
    },
}));

export const DefinitionColumn = styled(Box)(() => ({
    flex: 1,
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    height: "100%",
    textAlign: "right",
}));

export const DefinitionText = styled(Typography)(({ theme }) => ({
    fontSize: SIZE.caption,
    color: theme.palette.flashcard.onSurface,
    lineHeight: "16px",
    fontFamily: FC_FONT,
}));

// Info-tab metadata row: category/POS chips, centered above the long definition.
// (HSK/difficulty no longer rides here — it is a chip in the definition meta strip.)
export const MetadataChipRow = styled(Box)(() => ({
    display: "flex",
    flexWrap: "wrap",
    gap: 6,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
}));

export const PosChip = styled(Box)(({ theme }) => ({
    border: `1px solid ${theme.palette.flashcard.border}`,
    color: theme.palette.flashcard.onSurface,
    fontFamily: FC_FONT,
    fontSize: SIZE.micro,
    fontWeight: WEIGHT.medium,
    padding: "2px 8px",
    borderRadius: 999,
    lineHeight: 1.2,
}));

// Section header above the shared-characters list inside the info tab.
// Mirrors the "Expanded Form" label in the literal tab.
export const SharedCharsLabel = styled(Typography)(({ theme }) => ({
    fontSize: SIZE.caption,
    color: theme.palette.flashcard.textSecondary,
    fontFamily: FC_FONT,
    textTransform: "uppercase",
    letterSpacing: "0.5px",
    textAlign: "center",
    marginBottom: 6,
}));

export const SharedCharsSection = styled(Box)(({ theme }) => ({
    marginTop: 16,
    paddingTop: 12,
    borderTop: `1px dashed ${theme.palette.flashcard.border}`,
}));


export const ContentArea = styled(Box)(() => ({
    flex: 1,
    minHeight: 0, // allow flex to bound height (prevents content from stretching parent)
    // No overflow clip here: this box starts under the study header, so clipping cut a card
    // dragged upward off at the header's edge. The study layer clips at the screen's edges
    // instead (DeckTowerPage → `deck-tower-page__study-layer`; docs/FLP_CARD_GESTURES.md
    // § "Over the header").
    padding: 0,
    display: "flex",
    flexDirection: "column",
    gap: 6,
    alignItems: "center",
    position: "relative", // containing block for EicSheet/EicBackdrop overlays
    // Make non-CPCD text within the flashcard area + EIP unselectable so taps,
    // long-presses, and drags don't accidentally start text selection. CPCD
    // characters/pinyin remain selectable so users can copy individual chars.
    userSelect: "none",
    WebkitUserSelect: "none",
    "& .char-pinyin-display, & .char-pinyin-display *": {
        userSelect: "text",
        WebkitUserSelect: "text",
    },
}));

// Centered pill button at the bottom of ContentArea that opens the EIC sheet, drawn as the
// Deck Tower's floor-plate push button (`plate`, towerPlate.ts — it supplies the fill,
// outline, print and shadow, and presses along with the pill's own `translateX(-50%)`
// centring). Ghosted (opacity 0.32) before the card is flipped; full opacity after. While
// the icon editor is open the pill stays DRAWN but greyed + inert (`isDisabled`). It stays
// VISIBLE in advanced mode too: the card no longer travels down over it (the slot reserves
// the toolbar's band at its TOP instead — see DraggableCardContainer's toolbarInset).
//
// No "tap me" bob: a bobbing plate reads as a glitch rather than a hint. (The routed flp's
// white pill bobbed; it was deleted with that route on 2026-11-04.)
//
// The 24px offset is measured from the TOP of the home-indicator strip (SAFE_BOTTOM), not
// the screen edge: flp is footerless and the frame paints edge to edge, so a bare `bottom: 24`
// sat inside the 34pt home-indicator band on Face ID iPhones. The card moves up with it for
// free — useCardSlotPadding reserves the band from the pill's live `offsetTop` down.
export const MoreInfoPill = styled(Box, {
    shouldForwardProp: (prop) => prop !== "isFlipped" && prop !== "isDisabled" && prop !== "plate",
})<{ isFlipped: boolean; isDisabled?: boolean; plate: PlateTones }>(({ isFlipped, isDisabled, plate }) => ({
    position: "absolute",
    bottom: `calc(24px + ${SAFE_BOTTOM})`,
    // Centred; the plate's own transform (towerPlateSx) carries the `translateX(-50%)`.
    left: "50%",
    display: "flex",
    alignItems: "center",
    gap: 8,
    borderRadius: 999,
    padding: "7px 16px 7px 14px",
    cursor: isDisabled ? "default" : "pointer",
    zIndex: 2,
    // Greyed & inert while editing; otherwise faded until the card is flipped (extra info
    // only applies to the flipped/answer side).
    opacity: isDisabled ? 0.32 : isFlipped ? 1 : 0.32,
    // Only the editor case swallows taps. A pre-flip tap must still REACH the handler —
    // that is what raises the "flip the card first" tooltip (handleMoreInfoClick); making
    // the ghosted pill inert would leave it silent exactly when it needs to explain itself.
    pointerEvents: isDisabled ? "none" : "auto",
    whiteSpace: "nowrap",
    ...towerPlateSx(plate, "translateX(-50%)"),
}));

// ── Card-slot vertical padding ────────────────────────────────────────────────
// The slot's padding decides BOTH where the card sits and (when the card is
// height-bound) how big it is: a height-bound card is exactly
// `slotHeight − (top + bottom)` tall. Two things have to hold at once:
//
//   1. The card must never reach the BOTTOM AFFORDANCE that raises the eip — the
//      More Info pill on the flp, the info peek on the cdp. That affordance is
//      absolutely positioned against the bottom of ContentArea, so it overlaps the
//      bottom of the card slot; the bottom padding RESERVES the band it occupies
//      (its own height plus its offset from the bottom) plus a small gap. The old
//      fixed 48px bottom pad did not: the pill reaches ~56px up, so on any viewport
//      short enough to make the card height-bound the card clipped into it.
//   2. On a SHORT slot the padding must not eat the card. The bottom pad can't shrink
//      (it is a hard reservation), so the TOP pad is the elastic one: it scales with
//      the slot height and only reaches its 48px resting value on a roomy slot.
//
// `sum` is the card's total vertical reservation; advanced edit mode adds a measured
// toolbar inset on top of `top` — see DraggableCardContainer.

/** Resting (roomy-slot) top padding. The top pad shrinks below this on short slots. */
export const CARD_SLOT_TOP_PAD_MAX = 48;
/** Never squeeze the card's top clearance below this, however short the slot gets. */
export const CARD_SLOT_TOP_PAD_MIN = 12;
/** Fraction of the slot height the top pad is allowed to take before clamping. */
const CARD_SLOT_TOP_PAD_RATIO = 0.1;
/** Breathing room between the card's bottom edge and the top of the bottom affordance. */
export const CARD_SLOT_BOTTOM_GAP = 8;
/**
 * Fallback bottom inset, used only until the affordance has been measured (and on any
 * surface that renders the card slot without one). Matches the More Info pill: a 24px
 * offset from the bottom of ContentArea plus its ~32px height. It cannot include the
 * pill's SAFE_BOTTOM term (an `env()` string, not a number), so on a Face ID iPhone it
 * under-reserves for the one frame before the first measure lands.
 */
export const CARD_SLOT_BOTTOM_INSET_FALLBACK = 56;
/** Breathing room between the strip kept clear above the card (`topBand`) and the card. */
export const CARD_SLOT_TOP_BAND_GAP = 12;

export interface CardSlotPadding {
    /** Top padding in the resting layout (advanced edit mode adds a measured toolbar inset). */
    top: number;
    /** Bottom padding — the bottom-affordance reservation. */
    bottom: number;
    /** top + bottom. */
    sum: number;
}

/**
 * cardSlotPadding — the card slot's vertical padding for a given slot height + bottom inset.
 *
 * Single source of truth: the page styles the slot with it (via useCardSlotPadding) and
 * useToolbarInset uses it to derive where the slot's content box starts, so the two
 * can't drift.
 *
 * @param slotHeight px height of the card slot (0 before it has been measured)
 * @param bottomInset px band at the bottom of the slot owned by the eip affordance
 * @param topBand px strip kept clear at the TOP of the slot (the flp's CARD_SLOT_TOP_STRIP_PX).
 *                The top pad never drops below it plus CARD_SLOT_TOP_BAND_GAP. 0 = none.
 */
export function cardSlotPadding(
    slotHeight: number,
    bottomInset = CARD_SLOT_BOTTOM_INSET_FALLBACK,
    topBand = 0,
): CardSlotPadding {
    const bottom = Math.round(Math.max(0, bottomInset) + CARD_SLOT_BOTTOM_GAP);
    const bandClearance = topBand > 0 ? Math.round(topBand + CARD_SLOT_TOP_BAND_GAP) : 0;
    // Elastic top pad: full 48px once the slot is ~480px tall, shrinking proportionally
    // below that so a short slot spends its height on the card rather than on whitespace.
    // An unmeasured slot (height 0) rests at the max so the first paint isn't cramped.
    if (slotHeight <= 0) {
        const top = Math.max(CARD_SLOT_TOP_PAD_MAX, bandClearance);
        return { top, bottom, sum: top + bottom };
    }
    const elasticTop = Math.round(
        Math.min(
            CARD_SLOT_TOP_PAD_MAX,
            Math.max(CARD_SLOT_TOP_PAD_MIN, slotHeight * CARD_SLOT_TOP_PAD_RATIO),
        ),
    );
    const top = Math.max(elasticTop, bandClearance);
    return { top, bottom, sum: top + bottom };
}

// Fills the card slot absolutely — gives CardAspectWrapper a definite containing block
// so that height: 100% resolves correctly (flex-grown heights are not definite in CSS).
// containerType: "size" makes this the @container query target for CardAspectWrapper:
// the wrapper switches which axis it fills based on this element's aspect ratio.
export const DraggableCardContainer = styled(Box, {
    shouldForwardProp: (prop) => prop !== "toolbarInset" && prop !== "pad",
})<{ toolbarInset?: number; pad: CardSlotPadding }>(({ toolbarInset = 0, pad }) => ({
    position: "absolute",
    inset: 0,
    // The card is always CENTERED inside this element's padded content box. In ADVANCED edit
    // mode the toolbar grows to three rows and overlays the top of the content area; rather
    // than moving the card by a fixed amount, the page measures how far the toolbar intrudes
    // past `pad.top` (useToolbarInset) and passes it here as EXTRA top padding. The container
    // therefore just gets SHORTER, and the ordinary centering decides where the card sits:
    //
    //  - toolbar clears the padded top  → inset 0 → nothing moves at all;
    //  - toolbar intrudes               → the box shrinks from the top and the card settles
    //                                     lower, by no more than the intrusion requires.
    //
    // This element is the `@container` sizing target (containerType:"size") and
    // CardAspectWrapper fills its padded content box, so a HEIGHT-BOUND card shrinks with the
    // box. That is intended: clearing the toolbar wins over holding the exact flp size, and a
    // width-bound card (vertical slack) keeps its size and merely re-centers. The padding is
    // TRANSITIONED so the card glides rather than snapping.
    padding: `${pad.top + toolbarInset}px 40px ${pad.bottom}px`,
    // Keep this in lockstep with the toolbar's drop / adv-rows reveal (CardEditToolbar)
    // so the card and toolbar move together — same duration + easing curve.
    transition: "padding 0.3s cubic-bezier(0.22, 1, 0.36, 1)",
    boxSizing: "border-box",
    perspective: "1200px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    touchAction: "none",
    userSelect: "none",
    containerType: "size",
}));

/**
 * The card's top band — the stock's cream rim (`--card-hint-band`, card/cardStock.ts →
 * `cardStockVars`). FlipHintLabel and LastCardLabel are centred in it.
 * The fallback is only for a frame that does not set it.
 */
const HINT_BAND_CSS = "var(--card-hint-band, 32px)";
/**
 * Where the swipe labels sit: inside the card's inner beige panel, this far in from both
 * of its edges at the corner. The panel starts where the rim (`--card-stock-inset`) ends.
 */
const SWIPE_HINT_PANEL_GAP_PX = 14;
const SWIPE_HINT_INSET_CSS = `calc(var(--card-stock-inset, 0px) + ${SWIPE_HINT_PANEL_GAP_PX}px)`;

/**
 * The hint labels' entrance. They are children of the card's SLOT, which remounts on every
 * shake (FlashCardSection's `shakeNonce` key), so a transition has no previous state to run
 * from: the entrance is an animation. `fadeIn` is set only for the shake that first raises
 * the label, so a repeat shake does not blink it. The exit is still the transition.
 * Opacity only: the labels are printed on the card, so they must not move against it (a 4px
 * settle here read as the labels sliding down during the shake).
 */
const hintEntrance = (visible: boolean, fadeIn: boolean) =>
    visible && fadeIn
        ? {
            animation: "cardHintIn 0.28s ease",
            "@keyframes cardHintIn": { from: { opacity: 0 } },
        }
        : {};

// Swipe-direction tutorial label, in the inner panel's top-left / top-right corner after the
// user taps an already-flipped card (docs/DECK_TOWER.md § "Hint labels on the card"). Left
// reads "← Incorrect" in the incorrect color, right reads "Correct →" in the correct color.
// Fades in and out in place.
export const SwipeHintLabel = styled(Box, {
    shouldForwardProp: (prop) => prop !== "visible" && prop !== "fadeIn" && prop !== "side",
})<{ visible: boolean; fadeIn: boolean; side: "left" | "right" }>(({ visible, fadeIn, side }) => ({
    position: "absolute",
    top: SWIPE_HINT_INSET_CSS,
    [side === "left" ? "left" : "right"]: SWIPE_HINT_INSET_CSS,
    display: "flex",
    alignItems: "center",
    gap: 6,
    fontFamily: FC_FONT,
    fontSize: SIZE.body,
    fontWeight: WEIGHT.semibold,
    lineHeight: 1,
    letterSpacing: "0.02em",
    color: side === "left" ? INCORRECT_LABEL : CORRECT_LABEL,
    opacity: visible ? 1 : 0,
    ...hintEntrance(visible, fadeIn),
    transition: "opacity 0.28s ease",
    pointerEvents: "none",
    userSelect: "none",
    zIndex: 10,
    whiteSpace: "nowrap",
}));

// Flip tutorial label — centred in the card's top band, shown after the user attempts
// to drag a card that hasn't been flipped yet. Mirrors SwipeHintLabel's entry
// animation but in a neutral (instructional) color and a centered position.
export const FlipHintLabel = styled(Box, {
    shouldForwardProp: (prop) => prop !== "visible" && prop !== "fadeIn",
})<{ visible: boolean; fadeIn: boolean }>(({ visible, fadeIn, theme }) => ({
    position: "absolute",
    top: `calc(${HINT_BAND_CSS} / 2)`,
    left: "50%",
    display: "flex",
    alignItems: "center",
    gap: 6,
    fontFamily: FC_FONT,
    fontSize: SIZE.body,
    fontWeight: WEIGHT.semibold,
    lineHeight: 1,
    letterSpacing: "0.02em",
    color: theme.palette.flashcard.textSecondary,
    opacity: visible ? 1 : 0,
    transform: "translate(-50%, -50%)",
    ...hintEntrance(visible, fadeIn),
    transition: "opacity 0.28s ease",
    pointerEvents: "none",
    userSelect: "none",
    zIndex: 10,
    whiteSpace: "nowrap",
}));

// "Last card!" — across the top of the loop's ONLY card once an incorrect mark has sent it
// off and back (FlashCardSection → LAST_CARD_RETURN_KEYFRAMES; docs/FLP_CARD_GESTURES.md §
// "The last card"). A child of the CARD's slot, like the hints above, so it
// slides back in with the card. Centred in the card's top band, on the same line as
// FlipHintLabel; FlashCardSection hides it while that hint is up so the two never overlap.
// Ink (`flashcard.onSurface`, --ink) and larger than the hints: it names a state, not an
// instruction, and must read the moment the card lands.
export const LastCardLabel = styled(Box, {
    shouldForwardProp: (prop) => prop !== "visible",
})<{ visible: boolean }>(({ visible, theme }) => ({
    position: "absolute",
    top: `calc(${HINT_BAND_CSS} / 2)`,
    left: "50%",
    fontFamily: FC_FONT,
    fontSize: SIZE.subtitle,
    fontWeight: WEIGHT.bold,
    lineHeight: 1,
    letterSpacing: "0.02em",
    color: theme.palette.flashcard.onSurface,
    opacity: visible ? 1 : 0,
    transform: "translate(-50%, -50%)",
    // No fade: it appears while the card is off-screen, and at the hand-over from the
    // returning copy to the front a fade-in on the front's copy would blink the label.
    pointerEvents: "none",
    userSelect: "none",
    // Over the card's faces (CardFace sits at the slot's default stacking level).
    zIndex: 10,
    whiteSpace: "nowrap",
}));

// "25 cards seen today!" — the every-25 milestone label (CardsSeenMilestoneBurst;
// docs/DECK_TOWER.md § "Cards seen today"). A child of the FRAME, centred on the card where
// the "Done for the day!" title sits (ReadyOutCardLayer → `flp-ready-out-card__title`), in
// that title's type (heading, bold, tight, ink), so the two confetti moments read as one.
// Starts invisible; the burst's one-shot animation fades it in and out. Over the break's
// card too (BreakCardLayer), since a milestone can land as a break opens.
export const MilestoneLabel = styled(Box)({
    position: "absolute",
    top: "50%",
    left: "50%",
    width: `calc(100% - 2 * (var(--card-stock-inset, 0px) + 16px))`,
    textAlign: "center",
    fontSize: SIZE.heading,
    fontWeight: WEIGHT.bold,
    lineHeight: LEADING.tight,
    color: COLORS.onSurface,
    opacity: 0,
    transform: "translate(-50%, -50%)",
    pointerEvents: "none",
    userSelect: "none",
    zIndex: 11,
});

// alpha is available for consumers of this module.
export { alpha };
