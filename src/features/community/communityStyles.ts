import type { RampHue } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { LEADING, SIZE, WEIGHT } from "../../theme/scale";
import { tier2LookAt, type Tier2Look } from "../../timeOfDay/tier2Look";
import { READER_CARD_RADIUS } from "../../reading/readerStyles";
import { MINI_CARD_DIMENSIONS } from "../../components/miniCardFace";
import { cardStockOverhangPx } from "../../components/miniCardStock";
import type { GridCardSize } from "../../components/MiniVocabCardGrid";
import type { SortLook } from "../discover/sortTimeOfDay";
import { SKY_LABEL_LINE_HEIGHT, SKY_LABEL_TYPE_SX } from "../discover/skyLabelType";
import { plateCastPx } from "../../theme/floatingPlate";

/**
 * Shared `sx` fragments and the look for the Community page (`/community`,
 * docs/COMMUNITY_PAGE.md § Look).
 *
 * ON THE SKY since 2026-12-10 (owner): the page stands on the Deck Tower's sky, as the Add
 * Cards page does (discover/useSkyGroundLook.tsx) — the tower's weather sky by day, its
 * night sky with stars after dark — so td's dash cruises through one sky into it. Until then
 * it was a Tier 2 page (useTier2Look: a pale sky TINT by day, slate at night).
 *
 * THE LOOK HAS TWO HALVES (`CommunityLook`), because the page paints on two grounds:
 *   sky     what is drawn STRAIGHT ON THE SKY — the ground, the feed titles, the designer
 *           names, the plain "Loading…" lines, the card stock's cast shadow, and the plates'
 *           night-darkened shadows (`nightShare`). Blends through twilight with the tower.
 *   paper   the surfaces that HOLD text — each search hit's dictionary slab and the zoom's
 *           toolbar panel: the Tier 2 DAY look in every phase (owner 2026-12-10, "stay
 *           paper", matching the cards page's search field, which is paper at night too).
 *
 * KEYS are td's menu-row floating plates (CommunityPlateKey → theme/floatingPlate.ts): cream
 * card stock when off, the key's hue (below) and sunk when on. Until 2026-12-10 they were the
 * Reader's half keycaps.
 *
 * Layer: feature styles (src/features/community). Depended on by: CommunityPage,
 * CommunityFeedRow, CommunitySearchBar, CommunityDesignCard, CommunityDesignZoom,
 * CommunityPlateKey, VoteButton, DesignLibraryKeys, DesignLibraryCycleKey,
 * features/profile/ProfileDesignGrid.
 */

/** The Community page's look: the sky it stands on, and the paper its text surfaces are cut from. */
export interface CommunityLook {
    /** The sky (discover/sortTimeOfDay.ts → `sortLookAt`, via useSkyGroundLook). */
    sky: SortLook;
    /** The paper surfaces on the sky: the Tier 2 day look, in every phase. */
    paper: Tier2Look;
}

/** The paper half of every Community look: the Tier 2 DAY surfaces, pinned. */
export const COMMUNITY_PAPER: Tier2Look = tier2LookAt({ from: "day", to: "day", t: 0 });

/** A voted design's vote key face (on): blue, the old "voted" fill's family (COLORS.infoInk). */
export const VOTED_HUE: RampHue = "blu";

/** The "Add to Designs" key's face (and the tile Add key's "Added"): green, the retired apply key's family. */
export const ADD_DESIGN_HUE: RampHue = "grn";

/** The "Add to Design and use" key's face (and the tile Add key's "Using"): purple, so the two read apart. */
export const USE_DESIGN_HUE: RampHue = "pur";

/** A feed's title ("Top designs this week", "New designs this week"), on the sky. */
export const communitySectionTitleSx = (sky: SortLook) => ({
    fontFamily: FONTS.sans,
    fontSize: SIZE.subtitle,
    fontWeight: WEIGHT.bold,
    lineHeight: LEADING.tight,
    letterSpacing: "-0.01em",
    color: sky.ink,
}) as const;

/**
 * A plain line straight on the sky: "Loading…", a feed's empty hint, "No results". The
 * Reader's muted line (readerStyles → `readerMutedTextSx`) in the sky's soft ink.
 */
export const communitySkyTextSx = (sky: SortLook) => ({
    fontFamily: FONTS.sans,
    fontSize: SIZE.body,
    color: sky.inkSoft,
    textAlign: "center",
    py: 3,
}) as const;

/**
 * The designer's name under a tile — acp's "Used all the time" tier label type
 * (discover/skyLabelType.ts; owner 2026-12-10) in the sky's full ink — acp's "Rate each card
 * 1–4" prompt's colour (owner 2026-12-10; the soft ink before) — one line, centred.
 */
export const communityCreditSx = (sky: SortLook) => ({
    ...SKY_LABEL_TYPE_SX,
    color: sky.ink,
    textAlign: "center",
}) as const;

/** The small secondary line on PAPER (the zoom's "add this word first" hint, a slab caption). */
export const communityCaptionSx = (paper: Tier2Look) => ({
    fontFamily: FONTS.sans,
    fontSize: SIZE.caption,
    color: paper.muted,
}) as const;

/**
 * A flat paper panel: the zoom's toolbar. The Reader dialog's paper (DeleteDocumentDialog):
 * the surface, its `line` hairline, the card radius, no shadow.
 */
export const communityPlateSx = (paper: Tier2Look) => ({
    backgroundColor: paper.surface,
    border: `1px solid ${paper.line}`,
    borderRadius: READER_CARD_RADIUS,
}) as const;

/** The small plate keys' float (CommunityPlateKey `small`): a 26px key floats lower than td's 74px ones. */
export const SMALL_PLATE_CAST_GAP_PX = 3;

/**
 * The breathing room between the card's cast shadow and the credit line under it, per face
 * size. The large card's is ×1.5, as its stock's wall and shadow are (miniCardStock.ts →
 * STOCK_DEPTH), so the name sits at the same visual distance on both.
 */
const SHADOW_TO_CREDIT_PX: Record<GridCardSize, number> = { regular: 4, large: 6 };

/**
 * The gap between the card's face and its credit line: past the stock's whole overhang (wall +
 * cast shadow reach + blur — 10px regular, 15px large, `cardStockOverhangPx`), then the
 * breathing room. Until 2026-12-10 a flat 10px for both, which jammed the name against a
 * regular card's shadow and ran it INTO a large card's (owner: "more natural in both sizes").
 */
export const cardToCreditPx = (size: GridCardSize) => cardStockOverhangPx(size) + SHADOW_TO_CREDIT_PX[size];
/** The credit line's height: one line of the sky label type (14px × 1.15, rounded up). */
export const CREDIT_LINE_PX = Math.ceil(14 * SKY_LABEL_LINE_HEIGHT);
/** The gap between the credit line and the vote key. */
export const CREDIT_TO_VOTE_PX = 6;
/** The small key's height (VoteButton / DesignLibraryCycleKey `small`). */
export const SMALL_KEY_PX = 26;
/** The room a small plate's detached cast shadow takes below it. */
export const SMALL_KEY_CAST_PX = plateCastPx(SMALL_PLATE_CAST_GAP_PX);
/** The gap between the vote key's cast shadow and the Add key under it (DesignLibraryCycleKey). */
export const VOTE_TO_ADD_PX = 3;
/** Side by side (a large tile): the gap between the vote key and the Add key beside it. */
export const VOTE_BESIDE_ADD_PX = 6;

/**
 * Whether a tile's vote and Add keys sit SIDE BY SIDE on one line (owner 2026-12-10) rather
 * than stacked. Only the `large` face (146px) is wide enough: the snug keys (CommunityPlateKey
 * `smallSnug`, 8px sides) come to ~139px at worst ("Added" + a 3-digit vote count, shadows
 * included). The 92px regular face keeps them stacked.
 */
export const keysSideBySide = (size: GridCardSize) => size === "large";

/**
 * A Community tile's full height (CommunityDesignCard) for a face size: the card plus the
 * credit line and the keys under it (each key with its cast shadow) — two key rows when
 * stacked, one when side by side. Every tile in a sliding row is drawn at exactly this height,
 * so the row never jumps as tiles load.
 */
export const communityCellHeight = (size: GridCardSize) =>
    MINI_CARD_DIMENSIONS[size].height
    + cardToCreditPx(size) + CREDIT_LINE_PX + CREDIT_TO_VOTE_PX
    + SMALL_KEY_PX + SMALL_KEY_CAST_PX
    + (keysSideBySide(size) ? 0 : VOTE_TO_ADD_PX + SMALL_KEY_PX + SMALL_KEY_CAST_PX);
