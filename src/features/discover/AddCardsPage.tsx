import { useState, useEffect, useRef, useMemo, useCallback, memo, type ReactNode } from "react";
import { useParams, useNavigate, useSearchParams, useLocation } from "react-router-dom";
import { readExit } from "../../games/runtime/gameExit";
import { readDashLaunch } from "../../utils/pageTransition";
import { Box, Typography, ButtonBase, CircularProgress } from "@mui/material";
import PawnLoader from "../../components/PawnLoader";
import { styled, keyframes } from "@mui/material/styles";
import { useDrag } from "@use-gesture/react";
import { useSpring, animated } from "@react-spring/web";
import NodePage from "../../components/NodePage";
import { SLAB_FOOTER_TOTAL_HEIGHT } from "../../components/MobileFooter";
import type { NodePageBackPlate } from "../../components/NodePage";
import { CommonalityMeter } from "../../components/ScoreMeters";
import EipSheet from "../flashcards/FlashcardsLearnPage/EipSheet";
import SkippedCardsSheet from "./SkippedCardsSheet";
import { type SortLook } from "./sortTimeOfDay";
import { useSkyGroundLook } from "./useSkyGroundLook";
import { SKY_LABEL_LINE_HEIGHT, SKY_LABEL_TYPE_SX } from "./skyLabelType";
import SortBins, { SORT_BINS_ASPECT_RATIO, SORT_BINS_CLUSTER_WIDTH_FRACTION, SORT_BINS_HEADROOM_WIDTH_FRACTION, type DockPickup, type SortBinSpec, type SortBinsHitTester } from "./SortBins";
import { TOWER_TYPE_SX } from "../deckTower/towerType";
import { MIN_DIFFICULTY_LEVEL, MAX_DIFFICULTY_LEVEL } from "./difficultyLevels";
import Icon from "../../components/Icon";
import { useLongPress } from "../../hooks/useLongPress";
import HoldProgressRing from "../../components/HoldProgressRing";
import { quietHaptic } from "../../utils/haptic";
import { useEipTabs } from "../flashcards/FlashcardsLearnPage/useEipTabs";
import { fetchStarterPacks, fetchNextPack, sortCard, skipPack, undoSort, amendSort } from "./starterPacksApi";
import { useBinCardMove } from "./useBinCardMove";
import { fetchProvisionalSortSet } from "../../api/provisional";
import ProvisionalSortDonePopup from "../../components/ProvisionalSortDonePopup";
import { originLabelFor } from "../../utils/originLabel";
import { lookupVocabEntry } from "../../api/dictionary";
import { stripParentheses } from "../../utils/definitionUtils";
import type { Language, DiscoverCard, SortPack } from "../../types";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useAuth } from "../../AuthContext";
import { useSoftIntro } from "../../softIntro/useSoftIntro";
import { useTTS } from "../../hooks/useTTS";
import { useElementSize } from "../../hooks/useElementSize";
import AudioModeChip from "../../components/AudioModeChip";
import { COLORS } from "../../theme/colors";
import { INVALID_SHAKE_ANIMATION, INVALID_SHAKE_KEYFRAMES } from "../../theme/invalidShake";
import { useInvalidShake } from "../../hooks/useInvalidShake";
import { FLP_CARD_PANEL_RADIUS_RATIO, FLP_CARD_STOCK_INSET_RATIO } from "../flashcards/constants";
import { BAND_MID } from "../../utils/categoryColors";
import type { SortBucket } from "./starterPacksApi";
import { FONTS } from "../../theme/fonts";
import { keycapPressSx } from "../../theme/keycapPress";
import { roundedEdgeFilletDown, roundedEdgeRimLightTop } from "../../theme/roundedEdge";
import { SIZE, WEIGHT } from "../../theme/scale";
import MiniCard from "../../components/MiniCard";
import { MINI_CARD_DIMENSIONS, type MiniCardSize } from "../../components/miniCardFace";
import { SORTED_STOCK, SORTED_PRINT_OPACITY, cardStockShadow, sortCardStockSx, CARD_LEVITATE_MS, cardLevitateKeyframes, LEVITATE_PHASES_MS } from "./sortCardStock";
import { navigateBackOr } from "../../utils/navigateBack";
import { useDueTodayPrompt } from "./useDueTodayPrompt";
import { countedSessionSorts } from "./dueTodayTarget";
import { ROUND_CORNERS } from "../../theme/corners";

// The on-deck unit is now a SORT PACK (docs/SORT_CARDS_REQUIREMENTS.md §4.5): up to 4
// draggable cards (no sentence band). The client holds a short FIFO queue of PACKS
// (target 2: on-deck + buffer). The server selects card CONTENT; the CLIENT owns
// adaptive LEVELING (docs §6) — see the autoLevelRef state below. Skip is a
// de-emphasized header button (not a drag target). Undo reverses one card action at a
// time (sort OR skip), one pack deep (MAX_CARDS_PER_PACK).

// A pack holds at most this many cards (mirrors server/scripts/validate-sort-packs.ts →
// MAX_CARDS_PER_PACK). Undo is exactly one full pack deep, so undoing can always walk
// back every card of the pack just finished.
const MAX_CARDS_PER_PACK = 4;
const UNDO_DEPTH = MAX_CARDS_PER_PACK;
/** A queued sort amend that was not sent because the request before it failed (AddCardsPage → chainCardRequest). */
const SKIPPED_AFTER_FAILURE = Symbol("skipped-after-failure");

// Leveling is always the client-tracked adaptive target (autoLevelRef). The manual level
// pill (a 1–6 difficulty meter + dropdown) was removed 2026-11-21: word difficulty is no
// longer shown to learners anywhere, but it still drives this leveling invisibly.

// Holding the Skip button this long opens the hidden skipped-cards sheet (§5.1a).
// Deliberately long: the gesture is undiscoverable by design, and a tap must never
// turn into one by accident.
const SKIP_HOLD_MS = 2000;
// The toolbar keycaps' height; all three (level pill · undo · skip) are fully rounded pills.
const TOOLBAR_KEY_HEIGHT_PX = 30;
// The Skip button's corner radius — shared by its sx and its hold ring, which must agree.
// Half its height: a full pill like the level pill and undo (was a 6px rounded rect until
// 2026-10-29, which read as out of style next to the pill).
const SKIP_BUTTON_RADIUS_PX = TOOLBAR_KEY_HEIGHT_PX / 2;

// A recorded card action, kept so Undo can reverse it and (if the pack has advanced)
// bring the pack back on deck. `pack` is the full pack the card belonged to.
//   - sort / skip: the card left the dock; `bucket` is where it went.
//   - amend: a sorted card picked back up off bin `fromBucket` and dropped on bin `bucket`
//     (useBinCardMove, docs/SORT_CARDS_REQUIREMENTS.md § 5.3 "Moving a sorted card"). Its
//     own undo step (owner 2026-12-14): Undo moves the card back to `fromBucket`, and a
//     further Undo un-sorts it. Never touches the dock or the pack conveyor.
type UndoEntry =
    | {
        action: "sort" | "skip";
        cardId: number;
        bucket: string; // a SortBucket ('library' | 'target' | 'comfortable' | 'already-learned') or 'skip'
        pack: SortPack;
    }
    | {
        action: "amend";
        cardId: number;
        bucket: SortBucket;
        fromBucket: SortBucket;
        pack: SortPack;
    };

// Single console-log shape for the whole sort flow, so a card entering the UI and a
// card arriving from the server read identically in the console. `event` names the
// moment ("card displayed" | "card queued"); the word1 is inlined into the label
// because that is what makes a line scannable, and the payload carries everything
// else about the card plus the pack it belongs to.
// The PACK's level and key are inlined into the label too, because adaptive leveling
// (§6) runs on `pack.level` — NOT on the card's own `difficulty`. An authored pack
// mixes card difficulties (e.g. level-5 pack:48 = 自由/自在 at difficulty 4 plus
// 自由自在 at 5), so reading per-card `difficulty` off these lines makes a correct
// level step look like a repeat. packKey also makes it obvious when N lines are one
// multi-card pack (one signal) rather than N packs.
// NOTE: entryKey IS word1 on DiscoverCard (src/types.ts) — relabelled here for clarity.
const logSortCard = (
    event: string,
    card: DiscoverCard,
    pack: SortPack,
    extra: Record<string, unknown> = {}
) => {
    console.log(`[sort-flow] ${event}: ${card.entryKey} [packLevel=${pack.level} ${pack.packKey}]`, {
        word1: card.entryKey,
        definition: card.definition,
        pronunciation: card.pronunciation,
        frequencyScore: card.frequencyScore,
        packLevel: pack.level, // the leveling signal's anchor (§6)
        cardDifficulty: card.difficulty, // the CARD's own band — not what leveling uses
        cardId: card.id,
        pack: { packKey: pack.packKey, packId: pack.packId, level: pack.level },
        ...extra,
        card,
    });
};

const ContentArea = styled(Box)({
    flex: 1,
    minHeight: 0,
    display: "flex",
    flexDirection: "column",
    alignSelf: "stretch",
    overflow: "visible",
    // Containing block for this page's absolutely-positioned layers (the toolbar over
    // the bins), mirroring the flp's ContentArea.
    position: "relative",
    userSelect: "none",
    WebkitUserSelect: "none",
    touchAction: "none",
});

// ── The four bins (docs/SORT_CARDS_REQUIREMENTS.md § 5, § 5.3) ───────────────────
// One bin per utcm band, in band order (SortBins lays them out as an S piece on the ISO
// grid: Target down-right (−isoY) of Unfamiliar, Comfortable up-right (+isoX) of Target,
// Mastered down-right of Comfortable). Each is coloured with
// its band's MID tier (BAND_MID — the tower deck plates' tier; the pale SURFACE tier
// washed out on the platforms, owner's call 2026-11-11) and its id is the sort API's bucket wire value,
// which seeds the band's core history server-side (SORT_BUCKET_CORE_POSITIVES).
// Labels are the user's own learner-voice copy (2026-11-09; were "To Learn" /
// "Already Learned" on a two-bin layout; 2026-12-14 — "Pretty sure" dropped from
// Comfortable, Mastered became "Oh yeah I know this"); each shows in a caption over its bin while a
// card is held over it (SortBins → `SpeechBubble`). Each caption also carries an emoticon
// on a line of its own under the sentence (user, 2026-12-14), escalating with the band:
// shrug → 👀 → 🧐🧐 → 💪💪💪. 💪 has no skin-tone modifier: the default is the yellow one.
const SORT_BINS: readonly SortBinSpec[] = [
    { id: "library", label: "I’ve never seen this word in my life", emoticon: "¯\\_(ツ)_/¯", color: BAND_MID.Unfamiliar },
    { id: "target", label: "This word feels familiar", emoticon: "👀", color: BAND_MID.Target },
    { id: "comfortable", label: "I could pick this word out in a sentence", emoticon: "🧐🧐", color: BAND_MID.Comfortable },
    { id: "already-learned", label: "Oh yeah I know this", emoticon: "💪💪💪", color: BAND_MID.Mastered },
] satisfies readonly (SortBinSpec & { id: SortBucket })[];
/** The bins' ids — the buckets that carry a session count. */
const SORT_BIN_IDS: readonly string[] = SORT_BINS.map((b) => b.id);

// ── Tower Tier 2 layout (docs/SORT_CARDS_REQUIREMENTS.md § 4.5, § 4.9) ─────────────
// The page is a tier-2 ground under the Deck Tower (Claude Design "Tower Tier 2 - Time
// of Day", the "Sort ·" artboards): the four utcm bins float as iso decks in a stepped
// tetromino in the upper part (SortBins), the toolbar sits top-right over them, and the
// on-deck pack levitates in a row along the bottom, above the slab footer. Every colour
// but the bins' band colours comes from `SortLook` (sortTimeOfDay.ts), so the page
// follows the tower's clock.

// ── The bins' vertical placement (docs/SORT_CARDS_REQUIREMENTS.md § 4.5 "Bins placement") ──
// The bins area runs from the content's top (under the page header) to the on-deck dock.
// The EMPTY platform cluster (SortBins → SORT_BINS_CLUSTER_WIDTH_FRACTION) is the object
// placed in it: the height the cluster leaves over — the SPARE height — splits ABOVE the
// platforms (content top → platform tops; the prompt and the toolbar live there, and the
// decks grow up into it) and BELOW them (platform undersides → the dock) at
// SORT_SPACE_ABOVE_SHARE : SORT_SPACE_BELOW_SHARE (5 : 1, user 2026-11-14), with the space
// below never under SORT_MIN_SPACE_BELOW_PX. Was: all spare height above (the prompt was
// `flex: 1`) and a fixed ~24px below (SortBins' 16px scene margin + the dock's 8px top
// padding), which read as too much gap on a tall screen and nothing to scale with.
const SORT_SPACE_ABOVE_SHARE = 5;
const SORT_SPACE_BELOW_SHARE = 1;
const SORT_MIN_SPACE_BELOW_PX = 8;

// The bins' area: absorbs the page's spare height (and gives it back on short screens).
// A SIZE CONTAINER, so its children can do the split above in pure CSS against its own
// height (`cqh`) and width (`cqw`) — no ResizeObserver, no re-render on resize. The
// variables resolve where they are USED (each child, whose nearest size container is this
// box), which is why they are declared here and read by BinsScene / SortPrompt:
//   --sort-scene-w     the scene box's width: the full width, unless the screen is too
//                      short for the cluster + the minimum gap, when it scales down so
//                      they fit (centred).
//   --sort-cluster-h   the empty platform cluster's height at that width.
//   --sort-below       the space below the platforms: its share of the spare height,
//                      floored at SORT_MIN_SPACE_BELOW_PX.
//   --sort-above       the space above: the rest of the spare height — i.e. the platform
//                      tops' distance from the area's top.
// The toolbar (absolute, top-right) floats over the space above.
const BinsArea = styled(Box)({
    flex: 1,
    minHeight: 0,
    width: "100%",
    position: "relative",
    containerType: "size",
    "--sort-scene-w": `min(100cqw, calc((100cqh - ${SORT_MIN_SPACE_BELOW_PX}px) / ${SORT_BINS_CLUSTER_WIDTH_FRACTION}))`,
    "--sort-cluster-h": `calc(var(--sort-scene-w) * ${SORT_BINS_CLUSTER_WIDTH_FRACTION})`,
    "--sort-below": `max(${SORT_MIN_SPACE_BELOW_PX}px, calc((100cqh - var(--sort-cluster-h)) * ${SORT_SPACE_BELOW_SHARE / (SORT_SPACE_ABOVE_SHARE + SORT_SPACE_BELOW_SHARE)}))`,
    "--sort-above": "calc(100cqh - var(--sort-cluster-h) - var(--sort-below))",
});

// The bins' scene box, sized to the scene's own aspect (SORT_BINS_ASPECT_RATIO) and placed
// by its PLATFORMS, not its box: its top is the platform tops' line (--sort-above) minus
// the deck headroom the box reserves above them (SORT_BINS_HEADROOM_WIDTH_FRACTION). So a
// full deck can rise past the area's top on a short screen, and the box's own bottom
// margin (SortBins → SCENE_BOTTOM_MARGIN) hangs into the space below — both paint
// `overflow: visible`, and the dock (later in the DOM) paints over the latter.
const BinsScene = styled(Box)({
    position: "absolute",
    left: 0,
    right: 0,
    marginInline: "auto",
    top: `calc(var(--sort-above) - var(--sort-scene-w) * ${SORT_BINS_HEADROOM_WIDTH_FRACTION})`,
    width: "var(--sort-scene-w)",
    aspectRatio: `${SORT_BINS_ASPECT_RATIO}`,
    display: "flex",
});

// The toolbar's inset from the bins area's top, px (SortToolbar `top`) — with the key
// height it puts the prompt's box under the toolbar. Zero since 2026-11-14: the toolbar sits flush
// against the content's top edge and PageHeader's shared bottom padding
// (`HEADER_PAD_BOTTOM_PX`, 14px) supplies the gap under the header — it was 12px when
// the header had no bottom padding, and the two stacked read as too far down.
const TOOLBAR_TOP_PX = 0;

// The rating prompt: white type painted straight on the sky (a game's "tap to start"),
// centred in the gap between the toolbar's bottom (its top padding, set at the call site)
// and the tops of the EMPTY platforms: its box is exactly the space above them
// (`--sort-above`, see BinsArea). Not the scene box's top — the deck headroom is empty
// until cards are sorted, so centring on it put the text ~21px high (user 2026-11-14).
// Growing decks paint over the box's tail (the scene comes later in the DOM). Ink on the ground comes from
// `SortLook.ink` — white by day, the night look's near-white after dark. The sky type
// (TOWER_TYPE_SX), like the page header. Not interactive: drags pass through it.
const SortPrompt = styled(Typography)({
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: "max(0px, var(--sort-above))",
    boxSizing: "border-box",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    textAlign: "center",
    paddingLeft: 24,
    paddingRight: 24,
    fontSize: SIZE.subtitle,
    lineHeight: 1.25,
    pointerEvents: "none",
});

// Level pill · undo · skip, in a row along the top-right corner over the bins (the
// artboard's `.tb`). Absolutely placed so it never pushes the scene down. `top` is 0:
// the page header's own bottom padding is the breathing room above it (TOOLBAR_TOP_PX).
const SortToolbar = styled(Box)({
    position: "absolute",
    top: TOOLBAR_TOP_PX,
    right: 14,
    zIndex: 2,
    display: "flex",
    alignItems: "flex-start",
    gap: 12,
});

/** A keycap's lip, px — how far its face sinks when pressed. */
const KEYCAP_LIP_PX = 3;

/**
 * The keycap's hairline rounded edge (theme/roundedEdge.ts, straight-lip form — inside the
 * CSS border, so no ring offset), its lip under its face, then its cast shadow on the
 * ground. `sunk` px pressed: the lip shrinks by that much (the fillet goes with it once
 * flush), and since the cast shadow stays put on the ground while the key moves down, its
 * offset from the key shrinks by the same amount.
 */
const keycapShadow = (look: SortLook, sunk: number) => {
    const lip = KEYCAP_LIP_PX - sunk;
    const fillet = lip > 0 ? `${roundedEdgeFilletDown(look.keyFace, look.keyWall)}, ` : "";
    return `${roundedEdgeRimLightTop(look.keyFace)}, ${fillet}0 ${lip}px 0 ${look.keyWall}, 4px ${7 - sunk}px 0 ${look.groundShadow}`;
};

/**
 * A keycap on the ground (the artboard's `.kc` / `.pill.dd`): the look's key face on its
 * solid lip, casting the iso shadow down-right onto the ground. Keeps the app's
 * hairline outline (CLAUDE.md "Buttons & cards").
 */
const keycapSx = (look: SortLook) => {
    // The app's raised-key press (src/theme/keycapPress.ts): snaps down the lip's 3px
    // while held and snaps back on release — no press/pop transition.
    const press = keycapPressSx({
        restShadow: keycapShadow(look, 0),
        pressedShadow: keycapShadow(look, KEYCAP_LIP_PX),
        pressedY: KEYCAP_LIP_PX,
    });
    return {
        backgroundColor: look.keyFace,
        color: look.keyInk,
        border: `1px solid ${COLORS.border}`,
        // 975 Maru SC, the app's rounded face (FONTS.cjk), like the platforms' rating
        // numbers (SortBins → NumberPrint) — user request 2026-11-09, was the UI sans.
        fontFamily: FONTS.cjk,
        fontSize: SIZE.body,
        fontWeight: WEIGHT.semibold,
        lineHeight: 1,
        boxSizing: "border-box" as const,
        ...press,
        // Skip's hold: useLongPress may swallow :active, so the hold sets this class to
        // keep the key sunk for the whole press.
        "&.add-cards__keycap--pressed": press["&:active"],
    };
};

/**
 * acp's way out: the flp's exit button (FlashcardsLearnPage's `FloatingCornerPlate` —
 * the `logout` door, the action gold) drawn by NodePage `backPlate`. Diagonal walls (owner
 * 2026-12-14), the tower's (1, 1) like td's menu row, where the flp's are one-sided.
 */
const ACP_BACK_PLATE: NodePageBackPlate = { icon: "logout", label: "Back to the tower", walls: "diagonal" };

// The pack along the bottom. Transparent (the ground shows through — there is no white
// platform any more). acp is FOOTERLESS (owner 2026-12-14: the slab nav footer was replaced
// by the flp's gold exit plate, NodePage `backPlate`), so the ScrollArea reserves nothing
// at the bottom and this padding alone measures from the frame's bottom edge.
//
// ⚠️ The padding is STILL the old slab footer's footprint (SLAB_FOOTER_TOTAL_HEIGHT), on
// purpose: the row stays exactly where it stood above the footer and the bins keep their
// height (owner 2026-12-14). Shrinking it to just the plate's band (floor + gap + face)
// dropped the row 14–40px and left the plate cramped under the 4th card. The band below
// the row is the plate's, bottom-right, with room to breathe.
/**
 * Gap between the on-deck row's action TARGETS and the top of the old slab footer's
 * footprint. Zero: the 28px glyphs sit 4px inside their 36px targets (user requests
 * 2026-10-29).
 */
const ON_DECK_FOOTER_GAP_PX = 0;
const OnDeckSection = styled(Box)({
    width: "100%",
    // Containing block for PackExitClip (the leaving-pack overlay). No z-index, so
    // this does not become a stacking context for the dragged card.
    position: "relative",
    flex: "0 0 auto",
    // No top padding: the gap above the dock is the bins' space BELOW the platforms,
    // floored at SORT_MIN_SPACE_BELOW_PX (BinsArea). It was a fixed 8px here.
    // The row's action targets sit ON_DECK_FOOTER_GAP_PX above the old slab footer's top
    // edge — the exit plate's band (see the ⚠️ above).
    paddingBottom: `calc(${SLAB_FOOTER_TOTAL_HEIGHT} + ${ON_DECK_FOOTER_GAP_PX}px)`,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
});

/** The mini card sizes a pack is dealt at (`packCardSize`); acp never draws `micro`. */
type PackCardSize = Exclude<MiniCardSize, "micro">;

// Holds the up-to-4 cards side by side on ONE line — it never wraps. `compact` (a pack
// laid out on compact MiniCards — see `packCardSize`) also tightens the gap between slots,
// since a 4-card row is what needs the room. The artboard's 24 / 14. A compact row is
// also padded top and bottom by half the face-height difference
// (`COMPACT_ROW_BLOCK_PAD_PX`), so it stands exactly as tall as a regular row: the tier
// tag and action row are the same height at both sizes, so only the card well differs.
// That keeps the dock — and the bins above it — the same height whether a pack is on
// regular faces (1–3 cards) or compact ones (4 cards on a phone).
//
// Every slot is pinned to its card's face width (`& .add-cards__card-slot`), so the
// row's true width is exactly what `packCardSize` computes. The tier label and action row
// may be wider than a compact face; they overflow their slot symmetrically (the slot
// centres them) instead of widening it. Before this pin the compact slot was really the
// 84px action row (36 + 12 + 36), not the 78px card, so a 4-card pack measured as fitting
// but needed 394px — and wrapped its 4th card onto a second line on a 393px iPhone.
//
// Safety net for a row that still doesn't fit (a screen under ~370px even at compact):
// `nowrap` + horizontal `clip` cuts the outer slots off at the screen edges rather than
// wrapping. `overflow-x: clip` (not `hidden`) leaves the y axis `visible`, so a dragged
// card can still travel up to the bins.
//
// A SINGLE-card pack (`large`, the big preview — user request 2026-11-29) is laid out
// differently: its labels stand in a card-height info panel to its LEFT
// (SingleCardLabels) — the tier tag and the audio + info glyphs spaced evenly down it.
// The card stands where centring [panel][gap][card] as one group would put it, and the
// panel's content is centred across ALL the free width to the card's left. The row is pinned to a
// regular row's height (REGULAR_ROW_HEIGHT_PX) so the dock — and the bins above it —
// still never change height between packs; the 210px card plus its bottom gap is shorter
// than that, so the spare height is empty space at the top of the row.
const CARDS_ROW_GAP: Record<PackCardSize, number> = { regular: 24, compact: 14, large: 24 };
/** Half of (regular − compact) face height: 10px. See CardsRow. */
const COMPACT_ROW_BLOCK_PAD_PX = (MINI_CARD_DIMENSIONS.regular.height - MINI_CARD_DIMENSIONS.compact.height) / 2;
const CARDS_ROW_INLINE_PADDING = 8;
// Gap between a slot's two action glyphs (CardActionRow). Compact tightens it so the row
// (36 + 6 + 36 = 78) matches the compact face instead of spilling 3px past each side.
const CARD_ACTIONS_GAP: Record<PackCardSize, number> = { regular: 12, compact: 6, large: 12 };
/** The tier tag's reserved height (CardDeckHeader `minHeight`): two label lines + the meter. */
const CARD_DECK_HEADER_MIN_HEIGHT_PX = 48;
/** The action row's height: one 36px glyph target (CardActionButton). */
const CARD_ACTION_TARGET_PX = 36;
/** A regular row's full height — tag, gap, card, gap, actions. The single-card row is pinned to it. */
const REGULAR_ROW_HEIGHT_PX = CARD_DECK_HEADER_MIN_HEIGHT_PX + 12 + MINI_CARD_DIMENSIONS.regular.height + 12 + CARD_ACTION_TARGET_PX;
/** The big card's distance above the exit plate's band: the regular slot's card-to-actions
 *  gap, so its 4px wall and cast shadow clear the plate the way an action row does. */
const SINGLE_CARD_BOTTOM_GAP_PX = 12;
/** The single card's info panel's minimum horizontal breathing room: half on each side of
 *  its content, so the content is never closer than half of this to the card. */
const SINGLE_CARD_SIDE_GAP_PX = 24;
const CardsRow = styled(Box, {
    shouldForwardProp: (prop) => prop !== "cardSize",
})<{ cardSize: PackCardSize }>(({ cardSize: size }) => {
    if (size === "large") {
        return {
            width: "100%",
            boxSizing: "border-box" as const,
            height: REGULAR_ROW_HEIGHT_PX,
            display: "flex",
            flexDirection: "row" as const,
            flexWrap: "nowrap" as const,
            overflowX: "clip" as const,
            alignItems: "flex-end",
            paddingInline: CARDS_ROW_INLINE_PADDING,
            paddingBottom: SINGLE_CARD_BOTTOM_GAP_PX,
            // The slot spans the row and lays out [info panel][card][balance spacer]. The
            // panel (flex-basis = content + SINGLE_CARD_SIDE_GAP_PX of padding) and the
            // `::after` spacer (basis 0) both grow 1, so the row's spare width E splits
            // evenly between them: the card lands E/2 + panel + gap from the left — the
            // spot a centred [panel][gap][card] group gives it — while the panel spans
            // everything to the card's left and centres its content in that space.
            // The slot stretches its children, so the panel stands exactly as tall as
            // the card's well and spaces its contents down that height.
            "& .add-cards__card-slot": {
                flex: "1 1 auto",
                flexDirection: "row",
                alignItems: "stretch",
                "&::after": { content: '""', flex: "1 1 0" },
            },
            "& .add-cards__card-well": { flexShrink: 0 },
            "& .add-cards__card-actions": { gap: `${CARD_ACTIONS_GAP.large}px` },
        };
    }
    const compact = size === "compact";
    return {
        width: "100%",
        display: "flex",
        flexDirection: "row",
        flexWrap: "nowrap",
        overflowX: "clip",
        alignItems: "center",
        justifyContent: "center",
        gap: CARDS_ROW_GAP[size],
        paddingInline: CARDS_ROW_INLINE_PADDING,
        paddingBlock: compact ? COMPACT_ROW_BLOCK_PAD_PX : 0,
        "& .add-cards__card-slot": { width: MINI_CARD_DIMENSIONS[size].width },
        "& .add-cards__card-actions": { gap: `${CARD_ACTIONS_GAP[size]}px` },
    };
});

/**
 * The face size ONE pack is laid out on, given its card count and the row's width
 * (docs/SORT_CARDS_REQUIREMENTS.md §4.5 "Compact dock", "Single-card pack"): a single card
 * is the `large` big preview (146×210) beside its info panel; otherwise regular 92px cards whenever the
 * pack's own row fits across at that size, else the compact 78px face — in practice a
 * 4-card pack on a phone is compact and a 1–3-card pack stays regular (packs never hold
 * more than 4). Per pack again since 2026-11-14 (user request: "larger card size for
 * <=3 packs"); the 2026-11-09 one-size-for-all rule existed only to stop the dock
 * changing height between packs, which CardsRow's compact padding now guarantees.
 * Exact because CardsRow pins every slot to its face width; a row that doesn't fit even
 * at compact clips (never wraps).
 * An unmeasured row (`dockWidth` null — the first commit only) reads as regular.
 */
function packCardSize(cardCount: number, dockWidth: number | null): PackCardSize {
    if (cardCount <= 1) return "large";
    if (dockWidth == null) return "regular";
    const regularRowWidth = cardCount * MINI_CARD_DIMENSIONS.regular.width + (cardCount - 1) * CARDS_ROW_GAP.regular;
    return regularRowWidth <= dockWidth - 2 * CARDS_ROW_INLINE_PADDING ? "regular" : "compact";
}

// One on-deck slot: a vertical column holding the card's tier tag stacked above the
// draggable card, with the card's action icons below it. Its width is pinned to the
// card's face (regular or compact) by CardsRow, so the tier tag / action row never widen
// it — they overflow centred instead, keeping `packCardSize`'s arithmetic exact.
const CardSlot = styled(Box)({
    flex: "0 0 auto",
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
});

// Spacing inside a slot. Below the card it clears the card's 4px wall (sortCardStock →
// PANEL_WALL_PX); its cast shadow (8px past the face) runs under the action row's gap;
// the glyphs' own 4px inset in their 36px targets adds the rest (tightened from 24,
// user request 2026-10-29).
const SLOT_HEADER_GAP_PX = 12;
const SLOT_ACTIONS_GAP_PX = 12;

// A single-card pack's info panel, LEFT of the big card (CardsRow's `large` layout).
// Fills all the width left of the card (`flex: 1 1 auto` — CardsRow's `large` layout
// grows it alongside a balance spacer on the card's right) with its labels centred across
// it, never narrower than its widest label plus SINGLE_CARD_SIDE_GAP_PX of padding; and,
// stretched by the slot, the card's full 210px height. `space-evenly` gives the tier tag
// (label over meter) and the audio + info glyphs equal space above, between and below,
// so the pair sits balanced against the card instead of pinned to its edges.
// docs/SORT_CARDS_REQUIREMENTS.md §4.5 "Single-card pack".
const SingleCardLabels = styled(Box)({
    flex: "1 1 auto",
    paddingInline: SINGLE_CARD_SIDE_GAP_PX / 2,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "space-evenly",
});

// The info panel's tier tag is set one step up the type scale (SIZE.body → bodyLg), its
// meter's circles scaled with it (UnitMeter's default 10 → 12), since the panel has the
// room a ~92px multi-card slot does not.
const SINGLE_TIER_LABEL_FONT_SIZE = SIZE.bodyLg;
const SINGLE_TIER_METER_UNIT_SIZE = 12;

// How a CardSlot arrives on deck (docs/SORT_CARDS_REQUIREMENTS.md §4.1
// "Pack entrance"):
//   - "dock": a pack landing on deck (first load, level switch, or the next pack
//     replacing a finished/skipped one) — the whole slot rises from the bottom edge
//     of the screen, the pack's slots staggered in a random order.
//   - "rise": a card re-shown by Undo inside the on-deck pack — the small 24px
//     rise + fade, so Undo reads as "put back", not as new content arriving.
//   - "return": the PREVIOUS pack brought back on deck by Undo — the pack exit played
//     backwards: its cards slide back in from the left, labels fading in once they
//     arrive, after the on-deck pack has slid back out to the right (UNDO_EXIT).
type SlotEntrance = "dock" | "rise" | "return";

// Per-slot stagger step for the "dock" entrance. The pack's slots get the delays
// 0, STEP, 2·STEP, … (one per card) in slot order, leftmost first (see `dockDelays` in AddCardsPage).
const DOCK_STAGGER_STEP_MS = 60;

// Silence between consecutive words in the pack autoplay (docs/AUDIO_PLAYBACK.md
// "A manual press ends an autoplay sequence").
const AUTOPLAY_GAP_MS = 600;

// The pack CONVEYOR (docs §4.1, sideways since 2026-10-29 — it used to rise from below
// the screen): each card slides in from past the screen's right edge, and its info labels
// (tier tag + dots above, action glyphs below) fade in once it has arrived; the leaving
// pack's cards slide off to the left while their labels fade out in place. Every card
// travels the same 100vw, so they move at one speed, like things on one belt.
const DOCK_SLIDE_MS = 520;
const LABEL_FADE_MS = 220;
const dockInKeyframes = keyframes`
    from { transform: translateX(100vw); }
    to   { transform: translateX(0); }
`;
// The mirror image for the platforms: in from past the LEFT edge. They live inside the
// bins' SVG, where a CSS px is a scaled user unit, so the 100vw is converted back to
// screen space with SortBins' `--sort-bins-units-per-px` — each platform then travels
// exactly one screen width on screen, at a card's speed.
const binInFromLeftKeyframes = keyframes`
    from { transform: translateX(calc(-100vw * var(--sort-bins-units-per-px, 1))); }
    to   { transform: translateX(0); }
`;
// The conveyor's slide-in as one `animation` value — shared by the on-deck cards' wells
// (EnteringCardSlot "dock") and the page's static chrome (each platform and the toolbar,
// which ride in once on mount), so every element enters with the same motion: same
// screen distance (100vw), duration and easing. `frames` picks the direction.
const dockSlideIn = (delayMs: number, frames: ReturnType<typeof keyframes> = dockInKeyframes) =>
    `${frames} ${DOCK_SLIDE_MS}ms cubic-bezier(0.22, 1, 0.36, 1) ${delayMs}ms backwards`;
// The page chrome's own entrance (docs/SORT_CARDS_REQUIREMENTS.md §4.1 "Chrome entrance"):
// each platform slides in separately from the LEFT, rightmost first on screen (it has
// the farthest to go, the mirror of the cards' leftmost-first): Mastered, Comfortable,
// Target, Unfamiliar, a stagger step apart — while the toolbar comes from the right
// one step behind the first card. Slot indices are SORT_BINS order (0 U, 1 T, 2 C, 3 M).
// Plays once per mount of the sort view — packs that land later do not replay it.
const REDUCED_MOTION_OFF = { "@media (prefers-reduced-motion: reduce)": { animation: "none" } } as const;
const CHROME_ENTRANCE_SX = {
    bins: {
        "& .sort-bins__bin-slot--3": { animation: dockSlideIn(0, binInFromLeftKeyframes), ...REDUCED_MOTION_OFF },
        "& .sort-bins__bin-slot--2": { animation: dockSlideIn(DOCK_STAGGER_STEP_MS, binInFromLeftKeyframes), ...REDUCED_MOTION_OFF },
        "& .sort-bins__bin-slot--1": { animation: dockSlideIn(2 * DOCK_STAGGER_STEP_MS, binInFromLeftKeyframes), ...REDUCED_MOTION_OFF },
        "& .sort-bins__bin-slot--0": { animation: dockSlideIn(3 * DOCK_STAGGER_STEP_MS, binInFromLeftKeyframes), ...REDUCED_MOTION_OFF },
    },
    toolbar: { animation: dockSlideIn(DOCK_STAGGER_STEP_MS), ...REDUCED_MOTION_OFF },
} as const;
const labelFadeInKeyframes = keyframes`
    from { opacity: 0; }
    to   { opacity: 1; }
`;
/** The info labels of a slot: the tier tag row above the card and the action row below. */
const SLOT_LABELS = "& .add-cards__card-deck-header, & .add-cards__card-actions";
const riseInKeyframes = keyframes`
    from { transform: translateY(24px); opacity: 0; }
    to   { transform: translateY(0);    opacity: 1; }
`;

/**
 * A CardSlot (tier tag + card + action row) that plays its entrance once, on mount.
 * "dock" (a new pack): the card's well slides in from the right, then the labels fade in
 * (see dockInKeyframes). "rise" (Undo re-showing a card): the whole slot rises in.
 * "return" (Undo bringing back the previous pack): the pack exit backwards, from the left.
 * DraggableCard's own spring is left purely for dragging.
 *
 * Deliberately a CSS animation, NOT a react-spring spring: useSpring's function form
 * keeps its initial values queued and replays them on later starts/re-renders, and this
 * page re-renders constantly (TTS speakingKey, drag highlight) — an off-screen initial
 * `y` kept getting re-applied and the cards never showed. CSS has no such lifecycle.
 *
 * `animation-fill-mode: backwards` applies the start frame during the stagger delay and
 * then drops the transform entirely at rest. That matters: any transform, even
 * translateX(0), makes its element a stacking context, which would trap DraggableCard's
 * zIndex: 1000 inside it — a card dragged across a later sibling slot (or up to the
 * bins) would then paint UNDER it.
 */
function EnteringCardSlot({ entrance, delayMs, children }: {
    entrance: SlotEntrance;
    delayMs: number;
    children: React.ReactNode;
}) {
    const motion = entrance === "dock"
        ? {
            "& .add-cards__card-well": {
                animation: dockSlideIn(delayMs),
            },
            [SLOT_LABELS]: {
                animation: `${labelFadeInKeyframes} ${LABEL_FADE_MS}ms ease-out ${delayMs + DOCK_SLIDE_MS * 0.7}ms backwards`,
            },
        }
        : entrance === "return"
        ? {
            // The exit's ease-in, mirrored: the cards come in fast and settle.
            "& .add-cards__card-well": {
                animation: `${packReturnKeyframes} ${PACK_EXIT_MS}ms cubic-bezier(0.2, 0.75, 0.45, 1) ${delayMs}ms backwards`,
            },
            [SLOT_LABELS]: {
                animation: `${labelFadeInKeyframes} ${LABEL_FADE_MS}ms ease-out ${delayMs + PACK_EXIT_MS * 0.7}ms backwards`,
            },
        }
        : { animation: `${riseInKeyframes} 320ms ease-out backwards` };

    return (
        <CardSlot
            className="add-cards__card-slot"
            sx={{
                ...motion,
                "@media (prefers-reduced-motion: reduce)": { animation: "none", "& *": { animation: "none" } },
            }}
        >
            {children}
        </CardSlot>
    );
}

// Below each card: its two actions (play audio, open the eip) as bare 28px glyphs on the
// ground (the artboard's `.tier .ti`) — no keycap. The row stays rendered under a sorted
// card's empty well, so a sorted-away slot keeps its full height.
const CardActionRow = styled(Box)({
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    // gap: set per face size by CardsRow (CARD_ACTIONS_GAP).
});

// One action glyph's hit target: 36px round, the glyph centred, no chrome.
const CardActionButton = styled(ButtonBase)({
    width: CARD_ACTION_TARGET_PX,
    height: CARD_ACTION_TARGET_PX,
    borderRadius: "50%", ...ROUND_CORNERS,
});

// Above each card: its commonality tier tag — the tier label over the 5-dot frequency
// meter (frequencyScore). Fixed height so cards with no score keep their faces aligned
// with neighbours that do. Sits on the ground, not on the draggable card, so it stays
// put while the card is dragged away. Ink comes from the look (renderSlotBody).
const CardDeckHeader = styled(Box)({
    minHeight: CARD_DECK_HEADER_MIN_HEIGHT_PX,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 4,
});

// User-facing name for each 1–5 frequencyScore tier, shown above that card's meter.
// Display copy only, deliberately separate from the backfill's FREQUENCY_SCORE_LABELS
// (server/scripts/backfill/shared/lib/frequencyLabels.js): those feed the Spanish
// scoring prompt and are too long for a ~100px card slot. Sort page only for now —
// the eip/cdp meters read "Usefulness". See docs/SORT_CARDS_REQUIREMENTS.md.
// Every multi-word label carries an explicit "\n" so it always stacks on two lines
// (rendered via `white-space: pre`); single-word labels stay on one line.
const COMMONALITY_TIER_LABELS: Record<number, string> = {
    5: "Used all\nthe time",
    4: "Common",
    3: "Used\nsometimes",
    2: "Uncommon",
    1: "Rarely\nused",
};

// Two lines at the tag's size: the tallest a tier label can be. The type itself is the
// shared sky label's (skyLabelType.ts — also the Community page's designer names).
const TIER_LABEL_BOX_HEIGHT = `calc(2 * ${SKY_LABEL_LINE_HEIGHT} * ${SKY_LABEL_TYPE_SX.fontSize})`;

// One card's tier label. Sentence case (not the app's uppercase overline) because
// "USED ALL THE TIME" in tracked caps is far wider than the slot. Multi-word labels
// break on their embedded "\n", so the box ALWAYS reserves two lines and bottom-aligns
// its text: a one-line label and a two-line label then leave every card's meter row on
// the same baseline, and every card face at the same height.
const CommonalityTierLabel = styled(Typography)({
    height: TIER_LABEL_BOX_HEIGHT,
    display: "flex",
    alignItems: "flex-end",
    justifyContent: "center",
    textAlign: "center",
    ...SKY_LABEL_TYPE_SX,
    whiteSpace: "pre",
});

// The on-deck card IS the app's mini preview card (src/components/MiniCard.tsx) — the
// same 92×132 tile, contents and hairline ring as MiniVocabCard /
// ChallengeWordCard — wrapped in `animated()` so the drag spring can drive its
// transform. It carries no mastery strip (MiniCard omits it unless given a bar): these
// are words being triaged, not the learner's cards.
const AnimatedMiniCard = animated(MiniCard);

// The card's resting place inside a slot: a fixed box the size of the card's face
// (92×132 regular / 78×112 compact — MINI_CARD_DIMENSIONS) the DraggableCard sits in.
// A card sorted/skipped this session is no longer rendered, leaving the well empty
// (the artboard draws no crater) — keeping the slot's tag + action row around it,
// rather than swapping the whole slot out, keeps neighbours from re-centering AND gives
// the exit animation something to carry off (docs/SORT_CARDS_REQUIREMENTS.md §4.1
// "Pack exit", §4.5).
// Deliberately no z-index / transform: a stacking context here would trap
// DraggableCard's zIndex: 1000 and let a dragged card slide under its neighbours.
const CardWell = styled(Box, {
    shouldForwardProp: (prop) => prop !== "cardSize",
})<{ cardSize: PackCardSize }>(({ cardSize }) => ({
    position: "relative",
    width: MINI_CARD_DIMENSIONS[cardSize].width,
    height: MINI_CARD_DIMENSIONS[cardSize].height,
}));

// Holds the leaving pack over the on-deck row (docs §4.1 "Pack exit"): its cards slide
// off to the left and its labels fade out in place. Covers the whole OnDeckSection and
// clips ONLY the leaving overlay — the section itself stays overflow-visible so a
// dragged card can still travel up to the bins.
const PackExitClip = styled(Box)({
    position: "absolute",
    inset: 0,
    overflow: "hidden",
    pointerEvents: "none",
});

// The leaving cards travel the same 100vw the arriving ones do, the other way (the belt
// runs right → left); the labels fade out over the first part of it.
const packExitKeyframes = keyframes`
    from { transform: translateX(0); }
    to   { transform: translateX(-100vw); }
`;
const labelFadeOutKeyframes = keyframes`
    from { opacity: 1; }
    to   { opacity: 0; }
`;
const PACK_EXIT_MS = 420;
// Undo bringing back the previous pack plays the conveyor BACKWARDS (docs §4.1 "Undo
// across packs"): the on-deck pack's dock-in reversed — labels fade out, then each card
// slides back off to the right, rightmost first (the last in is the first out) — and
// then the previous pack's exit reversed (packReturnKeyframes, EnteringCardSlot "return").
const packReturnKeyframes = keyframes`
    from { transform: translateX(-100vw); }
    to   { transform: translateX(0); }
`;
const packUnDockKeyframes = keyframes`
    from { transform: translateX(0); }
    to   { transform: translateX(100vw); }
`;
/** The un-dock's total length for a pack of `cardCount`: the stagger plus one slide. */
const undoExitMs = (cardCount: number) => Math.max(cardCount - 1, 0) * DOCK_STAGGER_STEP_MS + DOCK_SLIDE_MS;

// The "SORTED" head band across the top of a card already in the user's library — the
// Deck Tower card's head band (IsoCard `iso-card__band` + `iso-card__label`, the
// "LEARNING" / "MASTERED" strip) on this HTML card (user request 2026-10-29; it was a
// diagonal "sorted!" stamp across the centre, then a pill at the top). Every measure is
// IsoCard's world-unit value over the tower card's width (CARD_W 4.8), so the band sits
// in the panel's top exactly as it does on a tower card:
//   inset FACE_PAD 0.34 (= FLP_CARD_STOCK_INSET_RATIO), depth BAND_DEPTH 1.05, corner
//   PANEL_RADIUS 0.24 (= FLP_CARD_PANEL_RADIUS_RATIO), label 0.53 bold caps tracked 0.055.
// Its fill is the sorted stock's wall grey (a tower band is its deck's ramp hue; a
// sorted card has no deck hue, and the wall grey is the darkest tone already on it).
// Docs: docs/SORT_CARDS_REQUIREMENTS.md § 4.5 "Already-sorted cards are locked".
const TOWER_CARD_W = 4.8;
const SORTED_BAND_DEPTH_RATIO = 1.05 / TOWER_CARD_W;
const SORTED_BAND_FONT_RATIO = 0.53 / TOWER_CARD_W;
const SORTED_BAND_TRACKING_EM = 0.055 / 0.53;
const sortedBandSx = (size: PackCardSize) => {
    const width = MINI_CARD_DIMENSIONS[size].width;
    const inset = width * FLP_CARD_STOCK_INSET_RATIO;
    return {
        position: "absolute",
        top: `${inset}px`,
        left: `${inset}px`,
        right: `${inset}px`,
        height: `${width * SORTED_BAND_DEPTH_RATIO}px`,
        borderRadius: `${width * FLP_CARD_PANEL_RADIUS_RATIO}px`,
        // Above MiniCard's print layers (zIndex 1), level with its corner overlays.
        zIndex: 2,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        pointerEvents: "none",
        backgroundColor: SORTED_STOCK.wall,
        color: COLORS.onSurface,
        fontFamily: FONTS.cjk,
        fontSize: `${width * SORTED_BAND_FONT_RATIO}px`,
        fontWeight: WEIGHT.bold,
        letterSpacing: `${SORTED_BAND_TRACKING_EM}em`,
        lineHeight: 1,
    } as const;
};

// A held card is drawn by the bins' scene from the drag's first move (SortBinsHitTester →
// `carry`): it starts flat, exactly over this card, and turns iso on its way up to the
// platforms. So this card hides at once and has no held lift, scale or tilt of its own.

// The card stock (wall, cast shadow, panel, sorted greys) and the resting levitation
// live in ./sortCardStock — shared with the skipped-cards sheet.

// DESKTOP HOVER (user request 2026-10-29): a mouse resting on a live card stops its
// levitation and raises it like the selected card in a hand of cards — up HOVER_RAISE_PX,
// its cast shadow reaching HOVER_LIFT of the way to a held card's (so the shadow falls
// further away as the card rises, by the same rule as a pickup). Mouse only: a touch has
// no hover, and a press there is already the start of a drag.
const HOVER_RAISE_PX = 10;
const HOVER_LIFT = 0.5;
const HOVER_RAISE_MS = 180;

/**
 * One draggable (or locked) card within the on-deck pack. Owns its own drag spring so
 * the pack's cards move independently. On drop into a bucket it hands off to `onDrop`
 * (the page sorts it; the card vanishes and the bin sets a new top card on its deck); locked cards (already in the library) show a "sorted!" watermark and don't
 * drag.
 */
// memo is load-bearing, not just a perf tweak: while a card is being dragged, the
// parent AddCardsPage re-renders on unrelated state — most notably `tts.speakingKey`
// flipping on every speaker-press narration start/stop (read for the speaker button's
// isLoading; autoplay no longer sets it, docs/AUDIO_PLAYBACK.md § 4). (The bin highlight no longer re-renders the page: it lives in SortBins'
// own state.) Re-rendering a card mid-drag
// interrupts its live use-gesture gesture: the handler fires the release path with the
// pointer not over a bucket, so the card snaps back to its tray origin WHILE the finger
// is still down (the "snaps back a second or two into audio" bug). All props below are
// referentially stable across those re-renders, so memo lets the dragged card skip them
// entirely and keeps its gesture intact.
const DraggableCard = memo(function DraggableCard({ card, size, locked, sorted, groundShadow, levitatePhaseMs = 0, settleIn = false, onCheckCollision, onHighlight, onCarry, onDrop, onFirstDrag }: {
    card: DiscoverCard;
    /** The pack's face size (see packCardSize). Held/fall lift is relative to it. */
    size: PackCardSize;
    /** Not draggable (an already-sorted card, or any card in the leaving overlay). */
    locked: boolean;
    /**
     * Already in the user's library: drawn greyed and GROUNDED (no levitation, no cast
     * shadow) with the "sorted!" tag. Separate from `locked` so a live card sliding out
     * in the leaving overlay keeps its normal look.
     */
    sorted: boolean;
    /** The look's `groundShadow` — the card's cast shadow on the ground. */
    groundShadow: string;
    /** The look's shadow tone on the ground, for the card's cast shadow (changes with the hour only). */
    /** This slot's phase in the resting levitation (LEVITATE_PHASES_MS); 0 for none. */
    levitatePhaseMs?: number;
    /** Read at mount only: pop the card back into its crater (Undo re-showing it). */
    settleIn?: boolean;
    onCheckCollision: (clientX: number, clientY: number) => string | null;
    /** `card` is handed on so the bin can draw it as its iso hover ghost (SortBins → HoverGhost). */
    onHighlight: (bucketId: string | null, card?: DiscoverCard | null) => void;
    /**
     * The pointer, every held move (null `card` = let go): true while the bins' scene draws
     * the card at the pointer (SortBinsHitTester `carry`) — the whole drag — so this
     * flat card hides.
     */
    onCarry: (clientX: number, clientY: number, card: DiscoverCard | null) => boolean;
    /**
     * Dropped on a bucket: the page sorts the card (`handleSortCard`), which unmounts it.
     */
    onDrop: (cardId: number, bucketId: string) => void;
    /** The drag's first move, with where the card sat (the carried card's tilt starts there). */
    onFirstDrag: (pickup: DockPickup) => void;
}) {
    // Pack arrivals are animated by the enclosing EnteringCardSlot (the whole slot
    // slides in), so this spring normally only moves for drag / drop. The one entrance
    // it owns is `settleIn`: Undo re-showing a card inside a slot that never left, where
    // the card pops back into the crater it left behind.
    // `lift` (0 resting → 1 held) drives the cast shadow's reach (HELD_SHADOW_GROWTH).
    const [{ x, y, scale, opacity, lift }, api] = useSpring(() => ({ x: 0, y: 0, scale: 1, opacity: 1, lift: 0 }));
    // Desktop hover raise (HOVER_RAISE_PX). `hovered` drives the raise; the ref lets a
    // missed drop settle back to the hover lift rather than the ground. `wasHovered`
    // makes the levitation restart from rest after a hover (see the sx `animation`).
    const [hovered, setHovered] = useState(false);
    const [wasHovered, setWasHovered] = useState(false);
    const hoveredRef = useRef(false);
    const canHover = !locked && !sorted;
    const handlePointerEnter = (e: React.PointerEvent) => {
        if (!canHover || e.pointerType !== "mouse") return;
        hoveredRef.current = true;
        setHovered(true);
        setWasHovered(true);
        api.start({ lift: HOVER_LIFT, config: { tension: 400, friction: 30 } });
    };
    const handlePointerLeave = (e: React.PointerEvent) => {
        if (e.pointerType !== "mouse" || !hoveredRef.current) return;
        hoveredRef.current = false;
        setHovered(false);
        api.start({ lift: 0, config: { tension: 400, friction: 30 } });
    };
    useEffect(() => {
        if (!settleIn) return;
        api.set({ x: 0, y: 0, scale: 0.9, opacity: 0 });
        api.start({ scale: 1, opacity: 1, config: { tension: 280, friction: 26 } });
    // Mount-only by design: a later settleIn change must not replay the pop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [api]);

    // A drag attempted on a SORTED card plays the app's invalid-operation shake
    // (hooks/useInvalidShake: each attempt restarts the CSS animation in place).
    // NOT by re-keying the card (as it did at first): remounting the element in the
    // middle of a gesture strands use-gesture's drag state on the removed node — its
    // pointerup never arrives — so every later attempt never got a `first` and the shake
    // played only once.
    const { ref: cardElRef, shake: shakeCard, hasShaken } = useInvalidShake<HTMLDivElement>();

    const bind = useDrag(
        ({ first, tap, down, movement: [mx, my], xy: [px, py], initial: [ix, iy] }) => {
            if (locked) {
                // A sorted card refuses both a drag (`first`, once past filterTaps'
                // threshold) and a tap on the card itself (`tap`, on release) — user
                // request 2026-10-29. Its audio/info buttons sit outside the card, so
                // tapping them never shakes. A tap reports at most one of the two flags.
                if (sorted && (first || tap)) shakeCard();
                return;
            }
            if (first) {
                // Measured once, before the card hides. The rect includes the levitation bob
                // and the hover raise, so the carried card starts where the card was seen.
                const rect = cardElRef.current?.getBoundingClientRect();
                onFirstDrag({
                    pointerX: ix,
                    pointerY: iy,
                    centerX: rect ? rect.left + rect.width / 2 : ix,
                    centerY: rect ? rect.top + rect.height / 2 : iy,
                    width: rect?.width ?? MINI_CARD_DIMENSIONS[size].width,
                    size,
                });
            }
            if (down) {
                // Held: the bins' scene draws the card at the pointer, turning from flat to iso
                // with its height (onCarry → SortBins' `carry`, 2026-12-18), and this flat
                // card hides at once. Over a bucket the target bin grows and draws it as its
                // hover ghost, where a drop sets it down from (onHighlight → `highlight`),
                // while the carried card fades out. Re-issuing the same target every move is
                // a no-op: SortBins' state setters bail out on an unchanged value.
                // The flat card still tracks the pointer (hidden): if the scene could not
                // draw it (`carry` false, no snapshot yet), it is the fallback.
                const overBucket = onCheckCollision(px, py);
                onHighlight(overBucket, card);
                const carried = onCarry(px, py, card);
                api.start({ x: mx, y: my, opacity: carried ? 0 : 1, immediate: true });
                return;
            }
            // Released.
            const bucketId = onCheckCollision(px, py);
            if (bucketId) {
                // Successful drop: hand off to the page. It resolves the card at once —
                // this card (already faded out over the bin) unmounts where it was let go,
                // leaving its crater, and a completed pack can start sliding out THIS frame.
                // The only motion is the bin's own: its hover ghost falls onto the deck
                // (SortBins `sort-bins__placed--from-hover`). onHighlight(null) and onDrop
                // land in ONE batched render, which is how the bin tells a drop from the
                // ghost apart from the card simply leaving. There is no fall to the bin
                // (removed by user request 2026-10-29). Deliberately never springs x/y back to the tray origin — that made the
                // card visibly fly home as it committed (the old "snap-back" bug).
                onHighlight(null);
                onCarry(px, py, null);
                onDrop(card.id, bucketId);
            } else {
                // Missed the buckets: the carried card vanishes and the flat card SNAPS back
                // into its on-deck slot, popping in there like an Undo re-show (`settleIn`).
                onHighlight(null);
                onCarry(px, py, null);
                api.set({ x: 0, y: 0, scale: 0.9, opacity: 0 });
                api.start({ scale: 1, opacity: 1, lift: hoveredRef.current ? HOVER_LIFT : 0, config: { tension: 280, friction: 26 } });
            }
        },
        { filterTaps: true }
    );

    return (
        <AnimatedMiniCard
            ref={cardElRef}
            className={hovered ? "add-cards__flash-card add-cards__flash-card--hovered" : "add-cards__flash-card"}
            onPointerEnter={handlePointerEnter}
            onPointerLeave={handlePointerLeave}
            // Sorted cards bind too, only to catch a drag attempt and shake.
            {...(locked && !sorted ? {} : bind())}
            // boxShadow rides the spring (inline, so it wins over the sx one below).
            style={{ x, y, scale, opacity, zIndex: 1000, boxShadow: lift.to((l) => cardStockShadow(sorted, groundShadow, l, size)) }}
            size={size}
            language={card.language}
            entryKey={card.entryKey}
            pronunciation={card.pronunciation}
            definition={stripParentheses(card.definition ?? "")}
            iconId={card.iconId}
            // Sorted cards are the same raised stock in greys (SORTED_STOCK), standing on
            // the ground instead of floating; their print is washed out and the "sorted!"
            // head band (sortedBandSx) carries the meaning. The grayscale sits on the PRINT only —
            // a filter on the card would also grey its stock and shadow.
            background={sorted ? SORTED_STOCK.rim : COLORS.cardFace}
            sx={{
                cursor: locked ? "not-allowed" : "grab",
                "&:active": { cursor: locked ? "not-allowed" : "grabbing" },
                touchAction: "none",
                ...(sorted && {
                    "& .mini-card__icon-slot, & .mini-card__key-wrapper, & .mini-card__definition": {
                        filter: "grayscale(1)",
                        opacity: SORTED_PRINT_OPACITY,
                    },
                }),
                // The tower's card stock: rim + panel, wall, lifted shadow (replacing
                // MiniCard's soft raised shadow).
                ...sortCardStockSx(size, sorted, groundShadow),
                // A transformed, positioned card: content-visibility would let the browser
                // skip painting it mid-drag at the screen edge.
                contentVisibility: "visible",
                // Only floating cards levitate; a sorted card rests on the ground, and
                // shakes on a drag attempt (never on mount).
                // Hovered (desktop): the bob stops and the card eases up into its raise —
                // the transition starts from wherever the bob had it. Un-hovered, it eases
                // back to rest, and the bob resumes FROM rest once it is there (a positive
                // delay of HOVER_RAISE_MS rather than the slot's phase, which would jump).
                animation: sorted
                    ? (hasShaken ? INVALID_SHAKE_ANIMATION : "none")
                    : hovered
                        ? "none"
                        : `${cardLevitateKeyframes} ${CARD_LEVITATE_MS}ms ease-in-out ${wasHovered ? HOVER_RAISE_MS : levitatePhaseMs}ms infinite`,
                translate: hovered ? `0 -${HOVER_RAISE_PX}px` : "0 0",
                transition: `translate ${HOVER_RAISE_MS}ms ease-out`,
                ...(sorted && INVALID_SHAKE_KEYFRAMES),
                "@media (prefers-reduced-motion: reduce)": { animation: "none" },
            }}
        >
            {sorted && (
                <Box className="add-cards__sorted-band" sx={sortedBandSx(size)}>
                    SORTED
                </Box>
            )}
        </AnimatedMiniCard>
    );
});

const AddCardsPage: React.FC = () => {
    usePageTitle("Discover");
    const navigate = useNavigate();
    const { isAuthenticated, user } = useAuth();
    const { language } = useParams<{ language: Language }>();
    const [searchParams] = useSearchParams();

    // SET MODE (docs/PROVISIONAL_CARDS.md § Sorting what you played).
    //
    // Normally this page pulls an open-ended supply of packs centered on the learner's
    // level, and never ends. `?set=provisional` instead hands it a FIXED set: the
    // temporary cards a game just lent the player, offered once so they can decide
    // which to keep. `words` narrows that to the cards ONE round used; omitting it
    // offers every temporary card they still hold.
    //
    // Two behavioural differences follow, both handled below: the queue is never
    // replenished, and the page CLOSES itself once the last card of the set is sorted
    // (a fixed set that ran out is "done", not "exhausted the dictionary").
    const setMode = searchParams.get("set") === "provisional";
    const setWords = useMemo(() => {
        const raw = searchParams.get("words") ?? "";
        return raw.split(",").map((word) => word.trim()).filter((word) => word.length > 0);
    // Read once per distinct query string; the list is a stable input to the fetch below.
    }, [searchParams]);
    const tts = useTTS();
    // The eip renders pinyin per the SAME saved preference the flp uses, so a learner who
    // turned pinyin off there doesn't get it back here. acp deliberately exposes no toggle
    // of its own — the panel is a read-only detour, not a second settings surface.
    // `useTTS` returns a NEW object identity on every re-render of this page, and its
    // `speakingKey` state flips on every speaker-press narration start/stop (it used to
    // flip on every autoplay word too — no longer, docs/AUDIO_PLAYBACK.md § 4). Depending on `tts`
    // directly in the callbacks below would therefore re-create them on each narration
    // event, changing the props handed to (memoized) DraggableCards and forcing them to
    // re-render mid-drag — which cancels the live drag gesture and snaps the held card
    // back to its tray origin (the "snaps back a second into audio" bug). Reading tts
    // through a ref keeps these callbacks referentially stable so the dragged card stays
    // inert while audio plays.
    const ttsRef = useRef(tts);
    ttsRef.current = tts;

    // FIFO queue of PACKS. queue[0] is the on-deck pack; the rest is the buffer.
    const [queue, setQueue] = useState<SortPack[]>([]);

    // The pack most recently put back on deck by Undo, and how its slots (re)mount
    // instead of the "dock" slide-in: "rise" for a card re-shown in the on-deck pack,
    // "return" (after `delayMs`, the un-dock) for the previous pack brought back — see
    // EnteringCardSlot. Only ever compared against the on-deck packKey, so it is harmless
    // for it to linger once that pack has moved on.
    const [undoRestore, setUndoRestore] = useState<{ packKey: string; entrance: "rise" | "return"; delayMs: number } | null>(null);
    const undoRestoredPackKey = undoRestore?.packKey ?? null;
    // The pack that just advanced off deck, rendered in PackExitClip while its cards slide
    // off to the left and its labels fade (docs §4.1 "Pack exit"). `rowTop` is the live
    // row's top inside the section, measured at advance time (the overlay sits exactly
    // there); `exitId` keys the overlay so two quick advances restart the animation instead of
    // reusing a finished one. `direction` "left" is the forward conveyor; "right" is
    // Undo's un-dock (the on-deck pack sliding back out the way it came, `durationMs`
    // long — see undoExitMs).
    const [leavingPack, setLeavingPack] = useState<{ pack: SortPack; rowTop: number; exitId: number; direction: "left" | "right"; durationMs: number } | null>(null);
    // The leaving pack's overlay is dropped once its exit has played. A timer rather than
    // animationend: the exit is several animations (each card, each label row), none of
    // which is "the" end. Keyed on exitId so a new exit restarts it.
    useEffect(() => {
        if (!leavingPack) return;
        const timer = window.setTimeout(() => setLeavingPack(null), leavingPack.durationMs);
        return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [leavingPack?.exitId]);
    const exitIdRef = useRef(0);
    // The live CardsRow, measured when a pack leaves so the exit overlay can sit in the
    // exact same spot and know how far it has to travel to clear the section's top.
    const cardsRowRef = useRef<HTMLDivElement>(null);
    // The on-deck row's width, which decides whether a pack fits across on regular
    // MiniCards or takes the compact face (packCardSize). A callback ref, not a ref +
    // effect: the platform only mounts once the first pack arrives (the page shows a
    // spinner before that), so an effect keyed on mount would miss it. The first width
    // is read synchronously in the commit, so a compact dock is laid out compact before
    // its first paint rather than flashing at the regular size.
    const [onDeckSectionRef, dockSize] = useElementSize<HTMLDivElement>("client");
    const dockWidth = dockSize?.w ?? null;
    // Cards resolved (sorted or skipped) this session, per packKey → set of cardIds.
    // Drives which cards are still draggable; survives advancing so Undo can restore.
    // `doneRef` is the authoritative copy read by handlers (so rapid successive sorts
    // don't race on a stale `done` closure); `done` state exists only to trigger renders.
    const [done, setDone] = useState<Record<string, Set<number>>>({});
    const doneRef = useRef<Record<string, Set<number>>>({});
    const [exhausted, setExhausted] = useState(false);
    const [undoStack, setUndoStack] = useState<UndoEntry[]>([]);
    const [loading, setLoading] = useState(true);

    // Session decks — the cards the learner has sorted into each bin on THIS visit, oldest
    // first, drawn as the bins' decks (SortBins): one layer per card, the last card's
    // mini card on top. Empty on every visit; Undo takes a card back off (and the card
    // under it shows its face again). Deliberately not the account's library totals (the
    // pre-2026-10-29 tally pills): the decks grow as the learner works, which is the point
    // of drawing them as decks. Each change replaces only its own bin's array, so the
    // other bins' memoized SortBin skip the render.
    const [sessionDecks, setSessionDecks] = useState<Record<string, readonly DiscoverCard[]>>(() =>
        Object.fromEntries(SORT_BIN_IDS.map((id) => [id, []])));
    // The decks and the undo stack as last rendered, for handlers that run after an await
    // or from a native listener (useBinCardMove), where a closure's copy may be stale.
    const sessionDecksRef = useRef(sessionDecks);
    sessionDecksRef.current = sessionDecks;
    const undoStackRef = useRef(undoStack);
    undoStackRef.current = undoStack;
    // The pack each card sorted this visit came from, so a card picked back up off a bin
    // (handleAmendSort) can name its pack: the amend's undo entry carries it, and the
    // pack's leveling record (packBucketsRef) follows the card to its new bin.
    const sortedCardPackRef = useRef<Map<number, SortPack>>(new Map());
    // Every server request about ONE card (sort, amend, undo) runs strictly after the
    // previous one for that card (chainCardRequest): an amend must not reach the server
    // before the sort that created the row, nor an Undo's amend-back before the amend.
    const cardRequestChainRef = useRef<Map<number, Promise<unknown>>>(new Map());
    // Amend entries taken back by a failure rollback. Their request, still queued behind
    // the failed one, is then not sent (an amend sets an absolute band, so skipping a
    // superseded one is always safe).
    const cancelledAmendsRef = useRef<WeakSet<UndoEntry>>(new WeakSet());


    // Adaptive leveling state (docs/SORT_CARDS_REQUIREMENTS.md §6): the CLIENT is the
    // sole owner of the auto target level once seeded. Refs (not state) because they
    // must be read synchronously by advancePack right after a signal updates them — no
    // re-render round-trip, and the number is never displayed (fluctuates too much to
    // show live — the chip just reads "Auto").
    //   - autoLevelRef: the current auto target; null until the first (cold-start)
    //     server response seeds it.
    //   - packBucketsRef: which bucket each card in a pack was actually sorted into
    //     THIS session, so a completing pack's signal can be derived (a pack counts as
    //     ONE signal no matter how many of its cards were sorted — §6).
    const autoLevelRef = useRef<number | null>(null);
    const packBucketsRef = useRef<Record<string, Record<number, string>>>({});

    // ---- eip (extra info panel) -------------------------------------------
    // The same sheet the flp opens, mounted here so a learner can inspect a card
    // BEFORE deciding which bucket it belongs in (docs/SORT_CARDS_REQUIREMENTS.md §4.7).
    // useEipTabs owns tab state + the drill-in lookups; `language` is the ROUTE's
    // language, not the account's, because acp can show either.
    const eip = useEipTabs({ language });
    const [eipOpen, setEipOpen] = useState(false);
    // entryKey whose lookup is in flight, so only the tapped card's info button
    // shows a spinner. Also gates re-taps on that same card.
    const [eipLoadingKey, setEipLoadingKey] = useState<string | null>(null);
    // NOTE: the footer pill is not suppressed here. SheetPanel hosts every modal sheet at
    // the phone frame above the bar (its scrim dims it, the sheet covers it), because a
    // sheet can now grow to cover the whole screen and the pill would float over it on
    // every host, not just this one.

    // The bins' drop hit test, filled by SortBins (SortBinsHitTester): it maps the
    // pointer onto the iso floor and picks the nearest platform. Snapshotted at drag
    // START, so the highlight and the drop share one geometry and a drag-move costs no
    // layout read.
    const binHitTesterRef = useRef<SortBinsHitTester | null>(null);

    // The four bins come from SORT_BINS (module scope, below the imports).
    const bins = SORT_BINS;

    // ---- Time of day (docs/SORT_CARDS_REQUIREMENTS.md § 4.9) ---------------
    // The app's shared day clock — the one the Deck Tower and the eip read, with the
    // feature-tester pin set from the tower's TimeOfDayToggle — so acp always shows the
    // hour the tower does. The sky ground (useSkyGroundLook.tsx, shared with the Community page): the look
    // (sortLookAt — the tower's weather sky, blended through twilight), the tower's night
    // sky as the backdrop, and the status-bar + footer-shadow claims for that ground.
    const { look, backdrop: nightSky } = useSkyGroundLook();
    // The sky prompt (docs/SORT_CARDS_REQUIREMENTS.md § Rating prompt, § 5.4). "Rate each
    // card 1–4…" is a soft introduction (docs/SOFT_INTRODUCTION.md, `sortRatePrompt`): until
    // the learner has opened acp 12 times over 12+ days it is the only text there. Once
    // graduated, the slot shows the due-today line when there is one — the goal under 25
    // cards due today, the warning at 40+ — and falls back to the rate prompt in the target
    // band (and in set mode / the other language, where there is no due-today line). One si
    // visit per acp mount; the prompt is absolutely placed, so swapping its text moves nothing.
    const ratePromptIntro = useSoftIntro("sortRatePrompt");
    // This visit's sorts that add to the due-today count, off the session decks — so Undo
    // is accounted for — minus the Mastered bin, which never joins today's stack.
    const dueTodaySorts = useMemo(() => countedSessionSorts(sessionDecks), [sessionDecks]);
    const dueTodayLine = useDueTodayPrompt({
        enabled: ratePromptIntro === "graduated" && !setMode && user?.selectedLanguage === language,
        countedSorts: dueTodaySorts,
    });

    // Pack queue: fetched on mount (and on a language / set-mode change). The request
    // level is whatever the client is already tracking (autoLevelRef) — null only on the
    // very first call this session, which asks the server for a cold-start seed.
    useEffect(() => {
        const fetchPacks = async () => {
            setLoading(true);
            // A refetch starts a fresh on-deck session: undo history and resolved
            // markers from the previous queue no longer refer to anything the new
            // queue holds, so carrying them over would let Undo resurrect a stale pack.
            doneRef.current = {};
            setDone({});
            setUndoStack([]);
            packBucketsRef.current = {};
            setUndoRestore(null);
            setLeavingPack(null);
            try {
                // Set mode short-circuits the level-based supply entirely: the set is
                // whatever the server still holds as provisional for this user. Each
                // card becomes its own pack-of-1 (the same `single:<cardId>` shape the
                // fallback supply uses), so the existing pack machinery — drag, undo,
                // resolved markers — works unchanged, and every card is offered.
                if (setMode) {
                    const { cards } = await fetchProvisionalSortSet(language as Language, setWords);
                    setQueue(cards.map((card) => ({
                        packKey: `single:${card.id}`,
                        packId: null,
                        level: card.difficulty ?? 1,
                        cards: [card],
                    })));
                    // Nothing to exhaust — a fixed set either has cards or is already done.
                    setExhausted(false);
                    return;
                }

                const data = await fetchStarterPacks(language as Language, autoLevelRef.current);
                setQueue(data.packs);
                setExhausted(data.exhausted);
                // The server echoes the level it served: the cold-start seed on the first
                // call; re-echoes of an already-tracked level are harmless no-ops.
                if (typeof data.level === "number") autoLevelRef.current = data.level;
            } catch (error) {
                console.error("Error fetching packs:", error);
            } finally {
                setLoading(false);
            }
        };
        if (language) fetchPacks();
    // isAuthenticated not `token`: a silent refresh must not restart the sort
    // session (wiping undo history + resolved markers). See CLAUDE.md "Never
    // reload on token refresh". (The effect now satisfies the exhaustive-deps rule on
    // its own — starterPacksApi reads the token at call time.)
    }, [language, isAuthenticated, setMode, setWords]);

    const currentPack = queue[0];
    // "dock" entrance stagger (docs/SORT_CARDS_REQUIREMENTS.md §4.1 "Pack entrance"):
    // each on-deck card gets 0, STEP, 2·STEP, … ms in slot order, fixed once per pack
    // landing (keyed on packKey).
    const dockDelays = useMemo(() => {
        const delays: Record<number, number> = {};
        if (!currentPack) return delays;
        // In slot order, leftmost first: the cards come in off the belt one behind another.
        const steps = currentPack.cards.map((_, i) => i * DOCK_STAGGER_STEP_MS);
        // Exit first, then enter (docs §4.1): when this pack replaced one that is now
        // sliding out, hold the whole entrance until the exit has finished. advancePack
        // sets leavingPack in the same batch as the queue change, so it is already set on
        // the render that lands this pack. The slots sit below the screen meanwhile
        // (EnteringCardSlot's `backwards` fill applies the start frame during the delay).
        const afterExitMs = leavingPack ? PACK_EXIT_MS : 0;
        currentPack.cards.forEach((card, i) => { delays[card.id] = afterExitMs + steps[i]; });
        return delays;
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentPack?.packKey]);

    // Apply one card's effect on its bin's session deck: a sort puts `card` on top, an
    // undo takes the card with `card.id` back off (its LAST occurrence — the newest).
    // A skip touches neither bin (it never creates a vet row).
    const adjustTally = useCallback((bucket: string, card: DiscoverCard | undefined, direction: 1 | -1) => {
        if (!card || !(SORT_BIN_IDS as readonly string[]).includes(bucket)) return;
        setSessionDecks((decks) => {
            const deck = decks[bucket] ?? [];
            if (direction === 1) return { ...decks, [bucket]: [...deck, card] };
            const at = deck.map((c) => c.id).lastIndexOf(card.id);
            return at < 0 ? decks : { ...decks, [bucket]: [...deck.slice(0, at), ...deck.slice(at + 1)] };
        });
    }, []);

    // Log every card that lands on-deck (i.e. becomes a live, visible slot). One log
    // per card, keyed on the pack — a pack arriving on-deck emits one of these per card
    // it carries. See logSortCard for the payload shape.
    useEffect(() => {
        if (!currentPack) return;
        for (const card of currentPack.cards) {
            logSortCard("card displayed", card, currentPack, {
                estimatedLevel: autoLevelRef.current,
                // Pre-sorted cards render locked (greyed, undraggable) rather than
                // sortable, so the log distinguishes them from live slots.
                locked: !!card.sorted,
            });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentPack?.packKey]);

    // Freeze the bins' geometry at drag start. Both the highlight and the drop test read
    // this snapshot, so the two thresholds can never differ.
    const snapshotBucketRects = useCallback((pickup: DockPickup) => {
        binHitTesterRef.current?.snapshot(pickup);
    }, []);

    // Collision test: which bin is the pointer over? Delegated to SortBins' iso hit test
    // (the bins' screen boxes overlap on the diagonal, so a rect test can't tell them apart).
    const checkBucketCollision = useCallback(
        (clientX: number, clientY: number): string | null => binHitTesterRef.current?.binAt(clientX, clientY) ?? null,
        []
    );

    // The bin a held card is over grows, says its sentence and shows the card in iso
    // hovering over its deck (SortBins → ACTIVE_SCALE, SpeechBubble, the hover ghost); it
    // settles back the moment the card is let go. Handed straight to
    // SortBins' own state — page state here re-rendered this whole page on every
    // platform crossing, which lagged a quick sweep over the bins.
    const highlightBucket = useCallback((bucketId: string | null, card?: DiscoverCard | null) => {
        binHitTesterRef.current?.highlight(bucketId, card);
    }, []);

    // A held card is drawn by the bins' scene, at the pointer, for the whole drag, turning
    // flat → iso on the way up (SortBinsHitTester → `carry`); the flat card hides.
    const carryCard = useCallback(
        (clientX: number, clientY: number, card: DiscoverCard | null): boolean =>
            binHitTesterRef.current?.carry(clientX, clientY, card) ?? false,
        []
    );

    // Prime the audio sinks from this gesture. Deliberately NOT guarded by a
    // "did it once" ref: `CloudTTSProvider.unlock()` is repeatable and cheap by
    // design (one `ctx.state` read when there is nothing to do), and it is the
    // only way to recover a context the OS suspended mid-session. A local latch
    // here would spend that recovery on the first drag of the session and leave
    // narration dead until reload — the exact bug fixed on 2026-08-28.
    const unlockAudio = useCallback(() => {
        ttsRef.current.unlockAudio();
    }, []);

    // Fires when a card is first picked up (drag start). Unlocks audio (mobile requires
    // a user gesture) and freezes the current bucket geometry so the highlight and drop
    // hit-tests share one threshold. Narration itself is handled by the pack-level
    // autoplay effect below, not per-pickup.
    const handleCardPickup = useCallback((pickup: DockPickup) => {
        unlockAudio();
        snapshotBucketRects(pickup);
    }, [unlockAudio, snapshotBucketRects]);

    // The live pack-autoplay run (see the autoplay effect below), or null when none is
    // in progress. A mutable token rather than the effect's closure-local flag, so a
    // MANUAL narration can end the sequence without waiting for the pack to change.
    const packAutoplayRunRef = useRef<{ stopped: boolean } | null>(null);

    // End the pack-autoplay sequence, if one is running. Called before every manual
    // narration on this page: otherwise the manual press cancels the word autoplay is
    // on, that word's promise resolves, and the loop's NEXT autoSpeakSentence cancels
    // the word the learner just asked for — cutting their replay off after a syllable.
    // A deliberate press is taken as "I've got it from here", so the rest of the
    // pack is not resumed afterwards.
    const stopPackAutoplay = useCallback(() => {
        if (packAutoplayRunRef.current) packAutoplayRunRef.current.stopped = true;
    }, []);

    // Tap-to-play for a single card's header speaker button. Unlocks audio on the
    // gesture (mobile) then narrates just that card's word. An on-demand replay that
    // ends any pack autoplay still in progress (stopPackAutoplay).
    const handlePlayCardAudio = useCallback(
        (card: DiscoverCard) => {
            unlockAudio();
            stopPackAutoplay();
            void ttsRef.current.speakSentence(card.entryKey, card.pronunciation ?? undefined);
        },
        [unlockAudio, stopPackAutoplay]
    );

    // The eip's speaker buttons, wrapped for the same reason as handlePlayCardAudio:
    // the panel can be opened while the pack is still being narrated. Read through
    // ttsRef so the identities stay stable across narration-driven re-renders.
    const handleEipSpeak = useCallback(
        (...args: Parameters<typeof tts.speak>) => {
            stopPackAutoplay();
            return ttsRef.current.speak(...args);
        },
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [stopPackAutoplay]
    );
    const handleEipSpeakSentence = useCallback(
        (...args: Parameters<typeof tts.speakSentence>) => {
            stopPackAutoplay();
            return ttsRef.current.speakSentence(...args);
        },
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [stopPackAutoplay]
    );

    // Open the eip for one on-deck card. A DiscoverCard is NOT a VocabEntry — it carries
    // none of the clustered senses, extended definition, approval flags or "used in" list
    // the panel renders — so the word is looked up in det first and adapted, exactly as
    // the flp's drill-in taps do. The result seeds the panel's ROOT tab (openForRoot), so
    // the tab strip stays hidden until the user actually drills into a breakdown
    // character or example segment.
    //
    // Failure (no det row / offline) deliberately does nothing visible beyond clearing the
    // spinner: this is an optional detour off the sort flow, and a blocking error dialog
    // would be a heavier interruption than the information was worth.
    const handleOpenCardInfo = useCallback(
        async (card: DiscoverCard) => {
            if (eipLoadingKey) return; // one lookup at a time
            setEipLoadingKey(card.entryKey);
            try {
                const entry = await lookupVocabEntry(card.entryKey, language);
                eip.openForRoot(entry);
                setEipOpen(true);
            } catch (error) {
                console.error(`Failed to open the info panel for "${card.entryKey}":`, error);
            } finally {
                setEipLoadingKey(null);
            }
        },
        [eipLoadingKey, language, eip]
    );

    // ---- hidden skipped-cards sheet (§5.1a) -------------------------------
    // Holding Skip for SKIP_HOLD_MS opens it (with a quiet buzz where the device supports
    // one); a shorter tap still skips the pack. useLongPress swallows the click that
    // follows a fired hold, so a hold never ALSO skips. Nothing at rest hints that the
    // hold exists; only once a press is under way does the button's outline trace
    // (HoldProgressRing — the same timer as the sheet's hold-to-recycle cards).
    const [skippedSheetOpen, setSkippedSheetOpen] = useState(false);
    const skipPress = useLongPress({
        delayMs: SKIP_HOLD_MS,
        onLongPress: () => {
            quietHaptic();
            stopPackAutoplay();
            setSkippedSheetOpen(true);
        },
        onTap: () => { void handleSkipPack(); },
    });
    const handleCloseSkippedSheet = useCallback(() => setSkippedSheetOpen(false), []);

    // Closing KEEPS the tabs (2026-09-06): the trail belongs to the card, so reopening the
    // panel on the same card resumes the drill-in chain where the learner left it. Opening
    // it on a DIFFERENT card is what starts clean — `openForRoot` reseeds whenever the root
    // word changes — and leaving the page unmounts the hook, which drops everything.
    const handleCloseEip = useCallback(() => {
        setEipOpen(false);
    }, []);

    // Prefetch the audio of EVERY card the queue holds — the on-deck pack and the packs
    // buffered behind it — the moment they land. Without this the autoplay below fetched
    // each word only when its turn came, so every gap between narrated words was the
    // 600ms beat PLUS a full /api/tts/synthesize round-trip (and a cold Google synth on
    // the server). Now the requests run in parallel, ahead of time, and the autoplay
    // plays from CloudTTSProvider's cache. Same (text, pronunciation, voice) arguments as
    // autoSpeakSentence, so the warmed cache key is the one the autoplay hits. Repeat
    // calls for an already-cached word are free (the provider dedupes on its key), so
    // re-running on every queue change is harmless. Read through ttsRef — `tts` changes
    // identity on every narration start/stop. Declared BEFORE the autoplay effect so the
    // on-deck pack's fetches are already in flight when its narration starts.
    const queuedPackKeys = queue.map((p) => p.packKey).join("|");
    useEffect(() => {
        for (const pack of queue) {
            for (const card of pack.cards) {
                ttsRef.current.prefetchSentence(card.entryKey, card.pronunciation ?? undefined);
            }
        }
        // Keyed on the held packKeys, not `queue`: a card sorted within a pack replaces
        // the queue array without adding any new word to fetch.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [queuedPackKeys]);

    // Autoplay: narrate every card in the on-deck pack, left to right, once per
    // pack (keyed on packKey so it fires exactly once when a pack lands on-deck,
    // not on every re-render). Cards already resolved/locked are still narrated —
    // this is about hearing the pack's words, not just the still-sortable ones.
    // Cancelled (and any in-flight utterance stopped) if the pack changes; turning
    // audio off mid-sequence stops the utterance via useTTS, which cancels on the
    // on → off edge for every surface at once. A manual speaker press (card or eip)
    // ends the run too, via packAutoplayRunRef — see stopPackAutoplay.
    //
    // `tts.autoplay` is deliberately NOT a dep. It used to be, and the off → on edge
    // then replayed the whole on-deck pack the moment the learner tapped the header
    // audio chip. Changing a setting is not a request to hear the pack again; the
    // per-card speaker button is. The guard below reads the flag as it stood when
    // the pack landed, which is the only moment auto-narration is meant to start.
    useEffect(() => {
        if (!currentPack) return;
        if (!tts.autoplay) return;
        const run = { stopped: false };
        packAutoplayRunRef.current = run;
        (async () => {
            for (const [i, card] of currentPack.cards.entries()) {
                // A beat of silence between words so they don't run together — the
                // learner hears three separate words, not one phrase. Checked again
                // after the wait: the run may have been stopped during it.
                if (i > 0) await new Promise((resolve) => setTimeout(resolve, AUTOPLAY_GAP_MS));
                if (run.stopped) return;
                await tts.autoSpeakSentence(card.entryKey, card.pronunciation ?? undefined);
            }
            if (packAutoplayRunRef.current === run) packAutoplayRunRef.current = null;
        })();
        return () => {
            run.stopped = true;
            if (packAutoplayRunRef.current === run) packAutoplayRunRef.current = null;
            tts.cancel();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentPack?.packKey]);

    // Advance past a completed pack: drop the head and refill the tail with one pack,
    // excluding the packKeys we still hold so the replacement is never a duplicate.
    // Called only after the completing card's own /sort call has resolved (see
    // handleSortCard) — calling it any earlier lets /next-pack race ahead of the
    // server-side markPackSeen and re-serve the pack that's still finishing.
    // `afterSorted` is the completing card's sort POST, when there is one. The pack's
    // visual exit starts IMMEDIATELY (it plays alongside the dropped card's fall), but
    // the replenish request waits for that POST: requesting /next-pack before the
    // server has recorded the completing sort (and marked the pack seen) lets it race
    // ahead and re-serve the very pack that just left.
    const advancePack = useCallback(async (completedKey: string, { afterSorted, attempt = 0 }: { afterSorted?: Promise<unknown>; attempt?: number } = {}) => {
        const rest = queue.filter((p) => p.packKey !== completedKey);

        // Pack exit (docs §4.1): hand the on-deck pack to the leaving overlay so it can
        // slide off to the left; its replacement then slides in from the right once the
        // exit is done (see dockDelays).
        // Only when a replacement is ALREADY buffered — with an empty buffer the page
        // drops to its spinner branch (no platform, no overlay), and a leaving pack kept
        // in state would then play its exit late, once the fetched pack arrived. Retries
        // (attempt > 0) never re-trigger it: the pack already left on the first call.
        const leaving = queue[0];
        const row = cardsRowRef.current;
        // Reduced motion: no exit at all (the new pack also appears without its slide).
        const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
        if (attempt === 0 && !reducedMotion && leaving?.packKey === completedKey && rest.length > 0 && row) {
            exitIdRef.current += 1;
            setLeavingPack({ pack: leaving, rowTop: row.offsetTop, exitId: exitIdRef.current, direction: "left", durationMs: PACK_EXIT_MS });
        }
        setQueue(rest);

        // Set mode never replenishes — the set is fixed. Emptying the queue IS the exit
        // condition, but the navigation itself lives in the effect below so that every
        // path that empties the queue (sort, skip, or a set that came back already done)
        // closes the page, not just this one.
        if (setMode) return;

        // A failed sort still releases the replenish: the pack has already left, and
        // holding the refill would strand the queue one pack short.
        if (afterSorted) await afterSorted.catch(() => undefined);

        try {
            // Reads autoLevelRef fresh (not a stale closure) — handleSortCard updates it
            // synchronously from the completing pack's signal BEFORE calling advancePack,
            // so a downgrade/upgrade is reflected in THIS replenish request already
            // (docs §6: "set to sortPackLevel±1", never a stale increment).
            const requestLevel = autoLevelRef.current;
            const data = await fetchNextPack({
                language: language as Language,
                excludePackKeys: rest.map((p) => p.packKey),
                level: requestLevel,
            });
            setExhausted(data.exhausted);
            if (data.nextPack) {
                const next = data.nextPack;
                setQueue((prev) => (prev.some((p) => p.packKey === next.packKey) ? prev : [...prev, next]));
                // Log every card the replenish call brought back, one line each — the
                // mirror of the "card displayed" logs these same cards will emit once
                // this pack reaches the head of the queue. Dedup is tested against
                // `rest` (not inside the setQueue updater, which runs later and may be
                // re-invoked by StrictMode) — it is the same list the updater compares.
                if (!rest.some((p) => p.packKey === next.packKey)) {
                    for (const card of next.cards) {
                        logSortCard("card queued", card, next, {
                            requestedLevel: requestLevel,
                            servedLevel: data.level,
                            replacedPackKey: completedKey,
                        });
                    }
                }
            }
        } catch (error) {
            console.error("Error fetching next pack:", error);
            // The completed pack was already dropped above, so a swallowed failure here
            // permanently strands the queue at one slot short. One retry covers
            // transient network blips instead of leaving the user with an empty queue.
            if (attempt < 1) setTimeout(() => advancePack(completedKey, { attempt: attempt + 1 }), 800);
        }
    }, [queue, language, setMode]);

    // SET MODE EXIT.
    //
    // A fixed set is DONE the moment its queue empties — there is nothing to replenish
    // and nothing left to decide, so the page must not strand the user on an empty sort
    // board (which renders as a permanent spinner: the empty-queue branch below only
    // shows a message when `exhausted`, and a fixed set never is).
    //
    // How it ends depends on whether the learner actually did anything:
    //  • they sorted/skipped at least one card → stop on ProvisionalSortDonePopup and let
    //    them choose the exit (back to the game/flp that offered the set, or the Deck Tower). An
    //    instant route change here read as "the last card just vanished".
    //  • the set came back already empty (every card sorted in another tab) → there is
    //    nothing to confirm, so leave silently the way this page always did.
    //
    // Driven off state rather than fired inline from the sorting handler so that EVERY
    // way of emptying the queue is covered: the last card sorted, the last card skipped,
    // a failed sort POST, or an empty set. `exitedRef` makes it settle exactly once — the
    // effect can re-run before the route change commits, and a second navigate(-1) would
    // pop an extra history entry.
    const [setModeDone, setSetModeDone] = useState(false);
    // Where the offer was accepted from, recorded by ProvisionalSortOffer as `?from=`.
    const originPath = searchParams.get("from");
    // Total cards resolved in this pass (sorted or skipped) — decides whether the popup shows.
    const resolvedCount = useMemo(
        () => Object.values(done).reduce((total, ids) => total + ids.size, 0),
        [done]
    );
    // Leave for the page that opened the offer. `history.state.idx === 0` means this page
    // IS the first entry — deep-linked or reloaded — where navigate(-1) would leave the
    // app entirely, so fall back to the recorded origin, then to the Deck Tower (`/`).
    const exitToOrigin = useCallback(() => {
        navigateBackOr(navigate, originPath ?? "/");
    }, [navigate, originPath]);
    // Back from the ordinary (non-set) page. A launch carrying `state.exitTo` names its own
    // return point — the Deck Tower's mini sort platform (DeckTowerPage → `SORT_EXIT`), which
    // opened this page with the world pan's dash, so Back dashes the camera back onto the
    // tower (`dashBack`, NodePage `exitDash`; src/hooks/pageDash.ts). A launch without one (a
    // deep link, a reload that lost the state) returns to the tower's main world with the slide.
    // Docs: docs/DECK_TOWER.md § "The sort platform".
    const location = useLocation();
    const launchExit = readExit(location.state);
    const dashBack = launchExit ? readDashLaunch(location.state) : undefined;
    const leave = () =>
        launchExit
            ? navigate(launchExit.path, { state: launchExit.state })
            : navigate("/", { state: { towerWorld: "core" } });
    const exitedRef = useRef(false);
    useEffect(() => {
        if (!setMode || loading || queue.length > 0 || exitedRef.current) return;
        exitedRef.current = true;
        if (resolvedCount > 0) setSetModeDone(true);
        else exitToOrigin();
    }, [setMode, loading, queue.length, resolvedCount, exitToOrigin]);

    // doneRef helpers — the authoritative resolved-card store. Mutations mirror into
    // `done` state to re-render. Reading from the ref (not the `done` closure) is what
    // makes rapid successive sorts race-free.
    const markResolved = useCallback((packKey: string, cardIds: number[]) => {
        const set = new Set(doneRef.current[packKey] ?? []);
        cardIds.forEach((id) => set.add(id));
        doneRef.current = { ...doneRef.current, [packKey]: set };
        setDone(doneRef.current);
    }, []);
    const unmarkResolved = useCallback((packKey: string, cardId: number) => {
        const set = new Set(doneRef.current[packKey] ?? []);
        set.delete(cardId);
        doneRef.current = { ...doneRef.current, [packKey]: set };
        setDone(doneRef.current);
    }, []);
    const isResolved = useCallback((packKey: string, cardId: number) => doneRef.current[packKey]?.has(cardId) === true, []);
    // A pack is complete when every card is either pre-sorted (locked) or resolved now.
    const isPackComplete = useCallback(
        (pack: SortPack) => pack.cards.every((c) => c.sorted || isResolved(pack.packKey, c.id)),
        [isResolved]
    );

    // packBucketsRef writers: record / forget the bucket one card was sorted into this
    // session (the input to applyPackSignal).
    const recordPackBucket = useCallback((packKey: string, cardId: number, bucketId: string) => {
        packBucketsRef.current = {
            ...packBucketsRef.current,
            [packKey]: { ...(packBucketsRef.current[packKey] ?? {}), [cardId]: bucketId },
        };
    }, []);
    const forgetPackBucket = useCallback((packKey: string, cardId: number) => {
        const buckets = packBucketsRef.current[packKey];
        if (!buckets || !(cardId in buckets)) return;
        const rest = { ...buckets };
        delete rest[cardId];
        packBucketsRef.current = { ...packBucketsRef.current, [packKey]: rest };
    }, []);

    const pushUndo = useCallback((entry: UndoEntry) => {
        setUndoStack((prev) => [...prev, entry].slice(-UNDO_DEPTH));
    }, []);

    // Sort one card into a bucket (per-card POST). Optimistic: resolve locally first,
    // then decide (from the ref) whether that completed the pack.
    // A completing pack contributes exactly ONE adaptive-leveling signal, derived from
    // every bucket sorted into it this session (docs §6). The rule is a deliberately naive
    // ladder — no streaks, no thresholds — read from the hardest verdict down:
    //   - ANY Unfamiliar card            → too hard  (packLevel − 1)
    //   - else ANY Target card           → about right (no change)
    //   - else any Comfortable/Mastered  → too easy  (packLevel + 1)
    // (User-chosen 2026-11-09: Unfamiliar −1, Target 0, Comfortable +1, Mastered +1.)
    // Anchored on the completing pack's OWN level (not the running
    // auto target), since the target may already have drifted from an earlier in-flight
    // signal — this is exactly why the update is "set to packLevel±1", never "increment
    // the target".
    const applyPackSignal = useCallback((pack: SortPack) => {
        const outcomes = Object.values(packBucketsRef.current[pack.packKey] ?? {});
        if (outcomes.includes("library")) {
            autoLevelRef.current = Math.max(MIN_DIFFICULTY_LEVEL, pack.level - 1);
        } else if (outcomes.includes("target")) {
            // Target means the pack was pitched right: hold the level where it is.
        } else if (outcomes.includes("comfortable") || outcomes.includes("already-learned")) {
            autoLevelRef.current = Math.min(MAX_DIFFICULTY_LEVEL, pack.level + 1);
        }
        // A pack with no card-bucket outcomes (fully skipped) carries no signal at all —
        // nothing to do (§5.1).
    }, []);

    // The live queue, for the failure rollbacks below: they run after an await, when the
    // `queue` / `currentPack` their closure captured may no longer be what is on deck
    // (a completing sort has already advanced the conveyor by then).
    const queueRef = useRef(queue);
    queueRef.current = queue;

    // Put one card action back on deck LOCALLY: un-resolve the card, forget the bucket it
    // was sorted into, play the put-back motion, take the card off its bin's session deck
    // and bring its pack to the front.
    // Shared by Undo (before its server call) and the failed-sort rollback, so a rolled
    // back sort looks exactly like an Undo of it. `onDeck` is the pack on deck right now.
    const restoreActionLocally = useCallback((entry: UndoEntry, onDeck: SortPack | undefined) => {
        unmarkResolved(entry.pack.packKey, entry.cardId);
        // The card is undecided again, so its bucket must not count toward the pack's
        // leveling signal (applyPackSignal reads packBucketsRef when the pack completes).
        // Without this, Undo a sort then Skip the pack, and the undone bucket still steered
        // the level. A no-op for a skip (skips record no bucket).
        forgetPackBucket(entry.pack.packKey, entry.cardId);
        // Two shapes. A card re-shown inside the on-deck pack "rises" back into its
        // slot. Reaching back into the PREVIOUS pack plays the conveyor backwards
        // (docs §4.1 "Undo across packs"): the on-deck pack un-docks to the right, then the
        // previous pack "returns" from the left. Reduced motion, or no row to measure:
        // just swap (the "rise" path, itself motionless under reduced motion).
        const row = cardsRowRef.current;
        const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
        if (onDeck && onDeck.packKey !== entry.pack.packKey && row && !reducedMotion) {
            const durationMs = undoExitMs(onDeck.cards.length);
            exitIdRef.current += 1;
            setLeavingPack({ pack: onDeck, rowTop: row.offsetTop, exitId: exitIdRef.current, direction: "right", durationMs });
            setUndoRestore({ packKey: entry.pack.packKey, entrance: "return", delayMs: durationMs });
        } else {
            setUndoRestore({ packKey: entry.pack.packKey, entrance: "rise", delayMs: 0 });
            // A pack still sliding out must not also be back on deck.
            setLeavingPack((prev) => (prev?.pack.packKey === entry.pack.packKey ? null : prev));
        }
        // Give the tally back the card this action added (no-op for a skip).
        adjustTally(entry.bucket, entry.pack.cards.find((c) => c.id === entry.cardId), -1);
        // Bring the pack back to the FRONT so it is on deck again. It may already be the
        // head (a card within the on-deck pack — leave the queue as-is), or it may still be
        // sitting in the buffer (the server can re-serve a just-sorted pack when the pool
        // is small); in the latter case we must MOVE it to the front, not skip it because
        // it happens to exist somewhere in the queue.
        setQueue((prev) => {
            if (prev[0]?.packKey === entry.pack.packKey) return prev;
            const without = prev.filter((p) => p.packKey !== entry.pack.packKey);
            return [entry.pack, ...without];
        });
        setExhausted(false);
    }, [unmarkResolved, forgetPackBucket, adjustTally]);

    // Run `send` after every earlier request about this card has settled. See
    // cardRequestChainRef. With `onlyAfterSuccess` (amends), a request queued behind one
    // that FAILED is not sent and rejects with SKIPPED_AFTER_FAILURE, which its caller
    // ignores: the failure's own rollback (a failed sort or amend) takes back every later
    // amend of the card, whatever order the rollbacks run in. Rejecting (not resolving)
    // passes the skip down the chain to the amends queued after it.
    const chainCardRequest = useCallback(<T,>(cardId: number, send: () => Promise<T>, opts: { onlyAfterSuccess?: boolean } = {}): Promise<T> => {
        const chain = cardRequestChainRef.current;
        const prev = chain.get(cardId) ?? Promise.resolve();
        const next: Promise<T> = opts.onlyAfterSuccess
            ? prev.then(send, () => Promise.reject(SKIPPED_AFTER_FAILURE))
            : prev.catch(() => undefined).then(send);
        chain.set(cardId, next);
        // Forget the chain once it drains, so the map does not grow over a long visit.
        next.catch(() => undefined).then(() => { if (chain.get(cardId) === next) chain.delete(cardId); });
        return next;
    }, []);

    // Move one card from one bin's session deck to the top of another's (a sort amend, or
    // Undo / a rollback taking one back). Takes the card's newest copy on `from`; a no-op
    // when it is not there.
    const moveCardBetweenDecks = useCallback((cardId: number, from: string, to: string) => {
        setSessionDecks((decks) => {
            const deck = decks[from] ?? [];
            const at = deck.map((c) => c.id).lastIndexOf(cardId);
            if (at < 0) return decks;
            return {
                ...decks,
                [from]: [...deck.slice(0, at), ...deck.slice(at + 1)],
                [to]: [...(decks[to] ?? []), deck[at]],
            };
        });
    }, []);

    const handleSortCard = useCallback(async (cardId: number, bucketId: string) => {
        const pack = currentPack;
        if (!pack) return;
        const undoEntry: UndoEntry = { action: "sort", cardId, bucket: bucketId, pack };
        pushUndo(undoEntry);
        sortedCardPackRef.current.set(cardId, pack);
        markResolved(pack.packKey, [cardId]);
        adjustTally(bucketId, pack.cards.find((c) => c.id === cardId), 1);
        recordPackBucket(pack.packKey, cardId, bucketId);
        const lastInPack = isPackComplete(pack);

        // Update the auto target as soon as the pack completes, BEFORE the
        // network round-trip — advancePack must see the new target immediately so the
        // very next replenish request already reflects it (only the pack already queued
        // behind this one lags by one card, per docs §6).
        const levelBefore = autoLevelRef.current;
        if (lastInPack) applyPackSignal(pack);
        const levelAfter = autoLevelRef.current;

        // A failed completing sort takes its leveling signal back INSIDE the promise that
        // advancePack awaits (`afterSorted`), so the replenish request — which reads
        // autoLevelRef only after that promise settles — can never see the withdrawn level.
        // (Restoring it in the catch below instead relied on microtask order to beat that
        // read.) Only when no later signal has moved the level since: a newer pack's verdict wins.
        const sorted = chainCardRequest(cardId, () => sortCard({
            cardId,
            bucket: bucketId,
            language: language as Language,
            packId: pack.packId,
            lastInPack,
        })).catch((error: unknown) => {
            if (lastInPack && autoLevelRef.current === levelAfter) autoLevelRef.current = levelBefore;
            throw error;
        });
        // The completing drop starts the pack exit NOW, in parallel with its fall; only
        // the replenish request inside advancePack waits for this POST (see there).
        if (lastInPack) advancePack(pack.packKey, { afterSorted: sorted });
        try {
            await sorted;
        } catch (error) {
            console.error("Error sorting card:", error);
            // ROLL BACK, with no message of its own (only after sortCard's quiet retries;
            // a lost connection is said once by the shared notice — docs/NOTIFICATIONS.md
            // § 3a "Failures"; docs/SORT_CARDS_REQUIREMENTS.md § 4.6 "A failed action rolls back"): the server never recorded the sort, so
            // the card must not stay on its bin's deck. Put it back on deck exactly as Undo
            // would (a completing sort's pack is brought back from its exit), drop its undo
            // entry and forget its bucket (the pack's leveling signal was already withdrawn
            // inside `sorted`, above).
            //
            // The card may have been moved to another bin since (a sort amend, handleAmendSort):
            // those amends are taken back too — their entries leave the stack, their queued
            // requests are never sent — and the card comes off whichever bin it is on now.
            const stack = undoStackRef.current;
            const sortAt = stack.indexOf(undoEntry);
            const laterAmends = stack.filter((e, i) => i > sortAt && e.action === "amend" && e.cardId === cardId);
            for (const e of laterAmends) cancelledAmendsRef.current.add(e);
            setUndoStack((prev) => prev.filter((e) => e !== undoEntry && !laterAmends.includes(e)));
            forgetPackBucket(pack.packKey, cardId);
            const currentBin = laterAmends.length > 0 ? laterAmends[laterAmends.length - 1].bucket : bucketId;
            // Only if the card is still resolved by THIS sort: an Undo pressed meanwhile has
            // already put it back (and popped the entry).
            if (isResolved(pack.packKey, cardId)) restoreActionLocally({ ...undoEntry, bucket: currentBin }, queueRef.current[0]);
        }
    }, [currentPack, pushUndo, markResolved, adjustTally, recordPackBucket, forgetPackBucket, isPackComplete, isResolved, applyPackSignal, advancePack, restoreActionLocally, chainCardRequest, language]);

    // A SORT AMEND (docs/SORT_CARDS_REQUIREMENTS.md § 5.3 "Moving a sorted card"): a card
    // sorted this visit, picked back up off the top of bin `fromBin` and dropped on bin
    // `toBin` (useBinCardMove). The client keeps the stacks itself — the card moves
    // between the session decks at once and nothing is re-read — and tells the server
    // (POST /api/starterPacks/amendSort), which re-seeds the card to the new band.
    //
    // Its own undo step (owner 2026-12-14). The pack's leveling record follows the card
    // (packBucketsRef), so a pack still on deck completes with the bin the card ended in;
    // a pack already completed keeps the level its signal set (owner 2026-12-14: no
    // recompute).
    const handleAmendSort = useCallback(async (card: DiscoverCard, fromBin: string, toBin: string) => {
        const pack = sortedCardPackRef.current.get(card.id);
        if (!pack || fromBin === toBin) return;
        const entry: UndoEntry = { action: "amend", cardId: card.id, bucket: toBin as SortBucket, fromBucket: fromBin as SortBucket, pack };
        moveCardBetweenDecks(card.id, fromBin, toBin);
        recordPackBucket(pack.packKey, card.id, toBin);
        pushUndo(entry);
        try {
            await chainCardRequest(card.id, () => cancelledAmendsRef.current.has(entry)
                ? Promise.resolve(null)
                : amendSort({ cardId: card.id, bucket: entry.bucket, language: language as Language }),
            { onlyAfterSuccess: true });
        } catch (error) {
            if (error === SKIPPED_AFTER_FAILURE) return;
            console.error("Error amending sort:", error);
            // ROLL BACK, with no message of its own (§ 4.6): the server still has the card
            // in `fromBin`. Already handled when an earlier failure (the sort, or an amend
            // before this one) took this entry back. Not in the stack any more means an
            // Undo popped it — its own amend-back then sets the band — or the UNDO_DEPTH cap
            // evicted it, which a failure after the quiet retries cannot outlast in practice.
            if (cancelledAmendsRef.current.has(entry)) return;
            const stack = undoStackRef.current;
            const at = stack.indexOf(entry);
            if (at < 0) return;
            // This amend and every later one for the card go back together: the card
            // returns to `fromBin` from wherever it is now, and the later amends' queued
            // requests are not sent.
            const takenBack = stack.filter((e, i) => i >= at && e.action === "amend" && e.cardId === card.id);
            for (const e of takenBack) cancelledAmendsRef.current.add(e);
            setUndoStack((prev) => prev.filter((e) => !takenBack.includes(e)));
            moveCardBetweenDecks(card.id, takenBack[takenBack.length - 1].bucket, fromBin);
            recordPackBucket(pack.packKey, card.id, fromBin);
        }
    }, [moveCardBetweenDecks, recordPackBucket, pushUndo, chainCardRequest, language]);

    // Dragging on a bin that holds cards picks its top card back up; only a release on
    // ANOTHER bin does anything — a sort amend (handleAmendSort). Anywhere else, the card
    // drops back onto its own deck (useBinCardMove).
    const binCardMove = useBinCardMove({
        decksRef: sessionDecksRef,
        hitTesterRef: binHitTesterRef,
        onMove: handleAmendSort,
        onPickup: unlockAudio,
    });

    // Skip the whole on-deck pack: defer every remaining unsorted card at once.
    const handleSkipPack = useCallback(async () => {
        const pack = currentPack;
        if (!pack) return;
        const toSkip = pack.cards.filter((c) => !c.sorted && !isResolved(pack.packKey, c.id));
        if (toSkip.length === 0) return;

        // Enqueue one undo action per skipped card (Undo reverses them one at a time).
        // Kept as one batch so a failed skip can take exactly these entries back off — and,
        // when nothing else touched the stack meanwhile, restore the older entries the
        // UNDO_DEPTH cap pushed out.
        const stackBefore = undoStack;
        const skipEntries: UndoEntry[] = toSkip.map((c) => ({ action: "skip", cardId: c.id, bucket: "skip", pack }));
        const stackAfter = [...stackBefore, ...skipEntries].slice(-UNDO_DEPTH);
        setUndoStack(stackAfter);
        markResolved(pack.packKey, toSkip.map((c) => c.id));

        try {
            await skipPack({
                cardIds: toSkip.map((c) => c.id),
                language: language as Language,
                packId: pack.packId,
            });
            // Only now that the server has recorded the skip is it safe to request the
            // replacement pack — same race as handleSortCard's advancePack call.
            advancePack(pack.packKey);
        } catch (error) {
            console.error("Error skipping pack:", error);
            // ROLL BACK, with no message of its own (after skipPack's quiet retries; § 4.6): the
            // server never recorded the skip and no replacement is coming, so leaving the cards
            // resolved stranded the learner on a row of empty wells. Put the pack's cards
            // back in their slots (the "rise" put-back, as Undo shows a card) and take the
            // skip's undo entries back off.
            setUndoStack((prev) => {
                const untouched = prev.length === stackAfter.length && prev.every((e, i) => e === stackAfter[i]);
                return untouched ? stackBefore : prev.filter((e) => !skipEntries.includes(e));
            });
            // A card an Undo already put back is not resolved; unmarking it again is a no-op.
            for (const c of toSkip) unmarkResolved(pack.packKey, c.id);
            setUndoRestore({ packKey: pack.packKey, entrance: "rise", delayMs: 0 });
        }
    }, [currentPack, undoStack, isResolved, markResolved, unmarkResolved, advancePack, language]);

    // Undo the most recent card action (sort or skip). Un-resolves the card and, if its
    // pack has advanced off-deck, brings the pack back on deck.
    const handleUndo = useCallback(async () => {
        const entry = undoStack[undoStack.length - 1];
        if (!entry) return;
        setUndoStack((prev) => prev.slice(0, -1));
        if (entry.action === "amend") {
            const stackAtUndo = undoStack.slice(0, -1);
            // A sort amend: the card goes back from bin `bucket` to bin `fromBucket` (its
            // deck plays the lift-off, the old bin the set-down) and the server is re-seeded
            // to the old band. The dock and the conveyor are not touched. Undo is LIFO, so
            // nothing newer has moved the card: it is the top of `bucket`.
            moveCardBetweenDecks(entry.cardId, entry.bucket, entry.fromBucket);
            recordPackBucket(entry.pack.packKey, entry.cardId, entry.fromBucket);
            try {
                await chainCardRequest(entry.cardId, () => amendSort({ cardId: entry.cardId, bucket: entry.fromBucket, language: language as Language }), { onlyAfterSuccess: true });
            } catch (error) {
                // Skipped: the amend being undone failed, so the server never left `fromBucket` — nothing to undo there.
                if (error === SKIPPED_AFTER_FAILURE) return;
                console.error("Error undoing sort amend:", error);
                // ROLL BACK, with no message of its own (§ 4.6): the server still holds the
                // amend, so the card goes back on `bucket` and the entry returns to the
                // stack. Not when the learner has acted on the card since — moved it again
                // (an entry newer than this Undo names it) or un-sorted it (it is no longer
                // on `fromBucket`): that newer action already decided where it is.
                const actedSince = undoStackRef.current.some((e) => e.cardId === entry.cardId && !stackAtUndo.includes(e));
                const stillOnOldBin = (sessionDecksRef.current[entry.fromBucket] ?? []).some((c) => c.id === entry.cardId);
                if (actedSince || !stillOnOldBin) return;
                moveCardBetweenDecks(entry.cardId, entry.fromBucket, entry.bucket);
                recordPackBucket(entry.pack.packKey, entry.cardId, entry.bucket);
                setUndoStack((prev) => [...prev, entry].slice(-UNDO_DEPTH));
            }
            return;
        }
        // Was the pack on deck when Undo was pressed? If not, Undo is bringing a previous
        // pack back, and a rollback must send it off again (below).
        const wasOnDeck = currentPack?.packKey === entry.pack.packKey;
        const exhaustedBefore = exhausted;
        restoreActionLocally(entry, currentPack);

        try {
            await chainCardRequest(entry.cardId, () => undoSort({
                cardId: entry.cardId,
                bucket: entry.bucket,
                language: language as Language,
                packId: entry.pack.packId,
            }));
        } catch (error) {
            console.error("Error undoing action:", error);
            // ROLL BACK, with no message of its own (after undoSort's quiet retries; § 4.6): the
            // server still holds the action, so re-apply it locally — the card leaves its slot
            // again, goes back on its bin's deck, and the entry returns to the undo stack.
            // Skipped when the learner already re-acted on the card meanwhile (it is
            // resolved again by that newer action).
            if (isResolved(entry.pack.packKey, entry.cardId)) return;
            markResolved(entry.pack.packKey, [entry.cardId]);
            if (entry.action === "sort") recordPackBucket(entry.pack.packKey, entry.cardId, entry.bucket);
            adjustTally(entry.bucket, entry.pack.cards.find((c) => c.id === entry.cardId), 1);
            setUndoStack((prev) => [...prev, entry].slice(-UNDO_DEPTH));
            setExhausted(exhaustedBefore);
            // A previous pack brought back is complete again: send it back off deck the
            // way the conveyor moves forward (left exit), revealing the pack it displaced
            // (still next in the queue). No replenish — nothing was consumed.
            if (!wasOnDeck && isPackComplete(entry.pack)) {
                const row = cardsRowRef.current;
                const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
                if (row && !reducedMotion && queueRef.current[0]?.packKey === entry.pack.packKey) {
                    exitIdRef.current += 1;
                    setLeavingPack({ pack: entry.pack, rowTop: row.offsetTop, exitId: exitIdRef.current, direction: "left", durationMs: PACK_EXIT_MS });
                }
                setQueue((prev) => (prev[0]?.packKey === entry.pack.packKey ? prev.slice(1) : prev));
            }
        }
    }, [undoStack, currentPack, exhausted, restoreActionLocally, isResolved, markResolved, recordPackBucket, adjustTally, isPackComplete, moveCardBetweenDecks, chainCardRequest, language]);

    // Every branch paints the same ground and header ink, so the page never flashes the
    // app's paper between the spinner and the board. The header wears the tower's type
    // (TOWER_TYPE_SX) so it matches the Deck Tower's header on the same sky.
    const groundChrome = {
        surfaceColor: look.ground,
        backdrop: nightSky,
        headerTitleColor: look.ink,
        scrollable: false,
        // No nav footer (owner 2026-12-14): Back is the flp's gold exit plate, bottom-right,
        // in place of both the slab footer and the header's back arrow.
        footerless: true,
        backPlate: ACP_BACK_PLATE,
        wrapHeader: (header: ReactNode) => <Box className="add-cards__header-layer" sx={TOWER_TYPE_SX}>{header}</Box>,
    } as const;

    if (loading) {
        return (
            <NodePage title="Add Cards" onBack={leave} exitDash={dashBack} {...groundChrome}>
                <Box className="add-cards__loading-wrapper" sx={{ display: "flex", flex: 1, justifyContent: "center", alignItems: "center" }}>
                    <PawnLoader label="Loading cards" />
                </Box>
            </NodePage>
        );
    }

    // Set mode finished: the board is empty on purpose, so the page holds still behind
    // the completion popup rather than falling through to the spinner branch below.
    if (setModeDone) {
        return (
            <NodePage title="Add Cards" onBack={exitToOrigin} {...groundChrome}>
                <ContentArea className="add-cards__content add-cards__content--set-complete">
                    <ProvisionalSortDonePopup
                        originLabel={originLabelFor(originPath)}
                        onBack={exitToOrigin}
                        // Opened from the tower, the back button already goes there.
                        onDeckTower={
                            originPath === "/"
                                ? undefined
                                : () => navigate("/", { state: { towerWorld: "core" } })
                        }
                    />
                </ContentArea>
            </NodePage>
        );
    }

    if (!currentPack) {
        return (
            <NodePage title="Add Cards" onBack={leave} exitDash={dashBack} {...groundChrome}>
                <ContentArea className="add-cards__content">
                    <Box className="add-cards__no-cards-error" sx={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "center" }}>
                        {exhausted
                            ? <Typography className="add-cards__no-cards-error-text" sx={{ color: look.ink }}>Error: no cards found</Typography>
                            : <PawnLoader label="Loading cards" />}
                    </Box>
                </ContentArea>
            </NodePage>
        );
    }


    // One slot's contents: the tier tag, the card in its well, and the per-card action
    // row. Shared by the live row and the leaving-pack overlay so the exiting slots are
    // pixel-identical to the ones they replace. In the overlay (`leaving`) nothing is
    // interactive — PackExitClip is pointer-events: none — and no live DraggableCard is
    // ever mounted for an unsorted card (there are none by then: a pack only advances
    // once every card is resolved).
    const renderSlotBody = (card: DiscoverCard, pack: SortPack, leaving: boolean, slotIndex: number) => {
        // Resolved this session (sorted/skipped) and not pre-sorted: the card is gone,
        // its well left empty. Pre-sorted (locked) cards stay in place, greyed.
        const resolvedHere = !card.sorted && done[pack.packKey]?.has(card.id) === true;
        // Per pack (packCardSize): a leaving 4-card pack keeps the compact face it was
        // shown at while a 3-card pack replacing it rises in at regular size. The dock's
        // height stays put either way (CardsRow's compact padding).
        const cardSize = packCardSize(pack.cards.length, dockWidth);
        const infoLoading = !leaving && eipLoadingKey === card.entryKey;
        // A single-card pack (the `large` big preview) spreads its labels down a full-height
        // info panel to the card's LEFT (CardsRow's large layout, SingleCardLabels); a
        // multi-card pack stacks them above and below each card. The same three pieces
        // either way, with the same class names, so the entrance/exit label fades
        // (SLOT_LABELS) apply to both.
        const single = cardSize === "large";
        // Tier tag: this card's tier label over the 5-circle commonality meter
        // (frequencyScore, 1 = almost never spoken … 5 = constant in daily
        // speech). NOT a register scale — that was the pre-migration-122
        // `vernacularScore` meaning; see docs/DEFINITION_MAPPING.md. Lives on the
        // ground, not the card, so it stays put while the card is dragged.
        const tierTag = (
            <CardDeckHeader
                className="add-cards__card-deck-header"
                // In the info panel: no reserved height or bottom gap (the panel's
                // space-evenly does the spacing).
                sx={single ? { minHeight: 0, justifyContent: "flex-start" } : { mb: `${SLOT_HEADER_GAP_PX}px` }}
            >
                {card.frequencyScore != null && (
                    <>
                        <CommonalityTierLabel
                            className="add-cards__commonality-tier-label"
                            // In the panel the label drops the fixed two-line box that
                            // bottom-aligns a multi-card row's labels (nothing to align
                            // with here), so a one-line label isn't padded off-centre.
                            // The rate prompt's ink (`look.ink`), not the soft ink: label,
                            // meter and the speaker / info keys all match it (owner 2026-12-10).
                            sx={single
                                ? { color: look.ink, height: "auto", fontSize: SINGLE_TIER_LABEL_FONT_SIZE }
                                : { color: look.ink }}
                        >
                            {COMMONALITY_TIER_LABELS[card.frequencyScore] ?? ""}
                        </CommonalityTierLabel>
                        <CommonalityMeter
                            className="add-cards__card-commonality-meter"
                            score={card.frequencyScore}
                            unitSize={single ? SINGLE_TIER_METER_UNIT_SIZE : undefined}
                            filledColor={look.ink}
                            emptyColor={look.ink}
                        />
                    </>
                )}
            </CardDeckHeader>
        );
        const cardWell = (
            <CardWell className="add-cards__card-well" cardSize={cardSize}>
                {!resolvedHere && (
                    <DraggableCard
                        card={card}
                        size={cardSize}
                        locked={leaving || !!card.sorted}
                        sorted={!!card.sorted}
                        groundShadow={look.groundShadow}
                        levitatePhaseMs={leaving ? 0 : LEVITATE_PHASES_MS[slotIndex % LEVITATE_PHASES_MS.length]}
                        // Undo re-showing a card in a slot that never left.
                        settleIn={!leaving && undoRestore?.entrance === "rise" && undoRestoredPackKey === pack.packKey}
                        onCheckCollision={checkBucketCollision}
                        onHighlight={highlightBucket}
                        onCarry={carryCard}
                        onDrop={handleSortCard}
                        onFirstDrag={handleCardPickup}
                    />
                )}
            </CardWell>
        );
        // Per-card actions below the card: play audio (docs §4.5) and open the
        // eip (docs §4.7). They stay live under an emptied well, so a word that
        // was just sorted can still be heard / looked up until its pack leaves.
        const actionRow = (
            <CardActionRow className="add-cards__card-actions" sx={{ mt: single ? 0 : `${SLOT_ACTIONS_GAP_PX}px` }}>
                <CardActionButton
                    className="add-cards__card-audio-button"
                    aria-label={`Play ${card.entryKey}`}
                    onClick={() => handlePlayCardAudio(card)}
                >
                    {!leaving && tts.speakingKey === card.entryKey ? (
                        // Plain (not Delayed): tap feedback must appear at once.
                        <CircularProgress className="add-cards__card-audio-spinner" size={20} thickness={4} sx={{ color: look.ink }} />
                    ) : (
                        <Icon name="volume_up" size={28} color={look.ink} />
                    )}
                </CardActionButton>
                <CardActionButton
                    className="add-cards__card-info-button"
                    aria-label={`More info about ${card.entryKey}`}
                    onClick={() => handleOpenCardInfo(card)}
                    disabled={!leaving && eipLoadingKey !== null}
                >
                    {infoLoading ? (
                        // Sized inside the 36px target so the row never changes height
                        // mid-lookup. Plain (not Delayed): tap feedback.
                        <CircularProgress className="add-cards__card-info-spinner" size={20} thickness={4} sx={{ color: look.ink }} />
                    ) : (
                        <Icon name="info" size={28} color={look.ink} />
                    )}
                </CardActionButton>
            </CardActionRow>
        );
        if (single) {
            return (
                <>
                    <SingleCardLabels className="add-cards__single-card-labels">
                        {tierTag}
                        {actionRow}
                    </SingleCardLabels>
                    {cardWell}
                </>
            );
        }
        return (
            <>
                {tierTag}
                {cardWell}
                {actionRow}
            </>
        );
    };

    return (
        <NodePage
            title="Add Cards"
            onBack={leave}
            exitDash={dashBack}
            {...groundChrome}
            headerExtraActions={
                <>
                    {/* The APP-WIDE narration audio mode, not a page-local pref. One
                        tap cycles off → passthrough → media; the same setting has its
                        explained three-option form on /settings. Drawn in the Deck Tower
                        study header's `outlined` skin, in the ground's ink. */}
                    <AudioModeChip className="add-cards__audio-chip" ink={look.ink} />
                </>
            }
        >
            <ContentArea className="add-cards__content">
                {/* The four utcm bins, in a stepped tetromino: iso decks on band-coloured floating
                    platforms, growing one layer per card sorted into them this session
                    (SortBins). */}
                <BinsArea
                    className="add-cards__bins-area"
                    // Each platform slides in separately from the left (CHROME_ENTRANCE_SX).
                    sx={CHROME_ENTRANCE_SX.bins}
                >
                    {/* The sky prompt: painted on the sky, centred between the toolbar
                        and the platforms; the numbers are printed big on the platforms'
                        tops (SortBins → `NumberPrint`). "Rate each card 1–4…" until the
                        `sortRatePrompt` si graduates; after that the due-today line when
                        there is one, else the rate prompt again (§ 5.4). */}
                    <SortPrompt
                        className="add-cards__sort-prompt"
                        sx={{
                            ...TOWER_TYPE_SX,
                            color: look.ink,
                            pt: `${TOOLBAR_TOP_PX + TOOLBAR_KEY_HEIGHT_PX}px`,
                        }}
                    >
                        {dueTodayLine ?? "Rate each card 1–4 on how well you know it"}
                    </SortPrompt>
                    <BinsScene className="add-cards__bins-scene">
                        <SortBins
                            className="add-cards__bins"
                            bins={bins}
                            decks={sessionDecks}
                            look={look}
                            hitTesterRef={binHitTesterRef}
                            onTopCardGrab={binCardMove.grabTopCard}
                            heldFromBinId={binCardMove.heldFromBinId}
                            pressedBinId={binCardMove.pressedBinId}
                        />
                    </BinsScene>

                    {/* Undo · skip — top-right over the bins (the artboard's `.tb`; the
                        level pill that led it was removed 2026-11-21). Skip is de-emphasized (§5.1): a small keycap, not a drag
                        bin; it defers every remaining unsorted card of the pack on deck. */}
                    <SortToolbar
                        className="add-cards__toolbar"
                        sx={CHROME_ENTRANCE_SX.toolbar}
                    >
                        <ButtonBase
                            className="add-cards__undo-button"
                            onClick={handleUndo}
                            disabled={undoStack.length === 0}
                            aria-label="Undo"
                            sx={{ ...keycapSx(look), borderRadius: 999, height: TOOLBAR_KEY_HEIGHT_PX, px: "12px", "&.Mui-disabled": { opacity: 0.45 } }}
                        >
                            <Icon name="undo" size={18} color={look.keyInk} />
                        </ButtonBase>
                        <ButtonBase
                            // Tap = skip the pack; hold = the hidden skipped-cards sheet.
                            {...skipPress.handlers}
                            // Stays sunk for the whole hold, not just while :active holds.
                            className={`add-cards__skip-button${skipPress.pressing ? " add-cards__keycap--pressed" : ""}`}
                            sx={{ ...keycapSx(look), borderRadius: `${SKIP_BUTTON_RADIUS_PX}px`, height: TOOLBAR_KEY_HEIGHT_PX, px: "12px", position: "relative" }}
                        >
                            skip
                            {/* Hold timer: traces the button's outline over SKIP_HOLD_MS.
                                Mounted per press so each press starts from zero. */}
                            {skipPress.pressing && (
                                <HoldProgressRing
                                    className="add-cards__skip-hold-ring"
                                    durationMs={SKIP_HOLD_MS}
                                    radius={SKIP_BUTTON_RADIUS_PX}
                                    strokeWidth={2}
                                />
                            )}
                        </ButtonBase>
                    </SortToolbar>
                </BinsArea>

                {/* On-deck: up to 4 levitating cards (compact faces when the pack won't fit at regular). A
                    card the user resolved this session leaves an empty well in its slot so
                    the other cards don't reposition. */}
                <OnDeckSection ref={onDeckSectionRef} className="add-cards__on-deck">
                    <CardsRow
                        ref={cardsRowRef}
                        className="add-cards__cards-row"
                        cardSize={packCardSize(currentPack.cards.length, dockWidth)}
                    >
                        {currentPack.cards.map((card, slotIndex) => (
                            // Keyed on pack + card, and the SAME element whether the card
                            // is live or has left its well — sorting a card must not
                            // remount the slot (that would replay its entrance).
                            <EnteringCardSlot
                                key={`${currentPack.packKey}:${card.id}`}
                                entrance={undoRestore && undoRestoredPackKey === currentPack.packKey ? undoRestore.entrance : "dock"}
                                delayMs={undoRestore && undoRestoredPackKey === currentPack.packKey ? undoRestore.delayMs : dockDelays[card.id] ?? 0}
                            >
                                {renderSlotBody(card, currentPack, false, slotIndex)}
                            </EnteringCardSlot>
                        ))}
                    </CardsRow>
                    {/* Pack exit (docs §4.1): the previous pack's slots — empty wells,
                        locked cards, tier tags, action rows — slide off to the left (or, for
                        Undo's un-dock, back out to the right) and are clipped at the
                        section's edge; the next pack slides in after. */}
                    {leavingPack && (
                        <PackExitClip className="add-cards__pack-exit-clip" aria-hidden>
                            <CardsRow
                                key={leavingPack.exitId}
                                className="add-cards__cards-row add-cards__cards-row--leaving"
                                cardSize={packCardSize(leavingPack.pack.cards.length, dockWidth)}
                                sx={{
                                    position: "absolute",
                                    left: 0,
                                    top: `${leavingPack.rowTop}px`,
                                    // Ease-in: the old cards accelerate away; the new ones
                                    // then (ease-out, EnteringCardSlot) decelerate into place.
                                    // The "right" un-dock's wells animate per slot (below).
                                    ...(leavingPack.direction === "left" && {
                                        "& .add-cards__card-well": {
                                            animation: `${packExitKeyframes} ${PACK_EXIT_MS}ms cubic-bezier(0.55, 0, 0.8, 0.25) forwards`,
                                        },
                                    }),
                                    [SLOT_LABELS]: {
                                        animation: `${labelFadeOutKeyframes} ${LABEL_FADE_MS}ms ease-out forwards`,
                                    },
                                }}
                            >
                                {leavingPack.pack.cards.map((card, slotIndex) => (
                                    <CardSlot
                                        key={card.id}
                                        className="add-cards__card-slot add-cards__card-slot--leaving"
                                        // Un-dock: the dock-in backwards — the dock's ease-out
                                        // curve mirrored into an ease-in, rightmost card first.
                                        sx={leavingPack.direction === "right" ? {
                                            "& .add-cards__card-well": {
                                                animation: `${packUnDockKeyframes} ${DOCK_SLIDE_MS}ms cubic-bezier(0.64, 0, 0.78, 0) ${(leavingPack.pack.cards.length - 1 - slotIndex) * DOCK_STAGGER_STEP_MS}ms both`,
                                            },
                                        } : undefined}
                                    >
                                        {renderSlotBody(card, leavingPack.pack, true, slotIndex)}
                                    </CardSlot>
                                ))}
                            </CardsRow>
                        </PackExitClip>
                    )}
                </OnDeckSection>

                {/* Hidden skipped-cards sheet (§5.1a) — opened only by holding Skip.
                    Mounted only while open, so each open re-fetches the list. Rendered
                    BEFORE the eip so the eip (opened by tapping a card in it) portals
                    after it and, at depth 1, stacks on top. */}
                {skippedSheetOpen && (
                    <SkippedCardsSheet
                        language={language as Language}
                        onOpenInfo={handleOpenCardInfo}
                        onClose={handleCloseSkippedSheet}
                    />
                )}

                {/* eip bottom sheet. Only mounted while open so the open animation
                    replays on every reopen (same rule as the flp). The scrim inside
                    SheetPanel covers the bins and the on-deck cards, so no card can
                    be dragged while the panel is up — reading about a word and sorting
                    it are deliberately separate modes. */}
                <EipSheet
                    eip={eip}
                    open={eipOpen}
                    depth={skippedSheetOpen ? 1 : 0}
                    onClose={handleCloseEip}
                    // Wrapped: a speaker tap in the panel stops the pack's narration first.
                    onSpeak={handleEipSpeak}
                    onSpeakSentence={handleEipSpeakSentence}
                    speakingKey={tts.speakingKey}
                />
            </ContentArea>
        </NodePage>
    );
};

export default AddCardsPage;
