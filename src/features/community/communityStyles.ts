import type { RampHue } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { LEADING, SIZE, WEIGHT } from "../../theme/scale";
import type { Tier2Look } from "../../timeOfDay/tier2Look";
import { READER_CARD_RADIUS } from "../../reading/readerStyles";
import { MINI_CARD_DIMENSIONS } from "../../components/miniCardFace";
import type { GridCardSize } from "../../components/MiniVocabCardGrid";

/**
 * Shared `sx` fragments for the Community page (`/community`, docs/COMMUNITY_PAGE.md § Look).
 *
 * Community is a TIER 2 page since 2026-12-07 (docs/SHELF_REDESIGN.md § 7b "Time of day"):
 * CommunityPage calls `useTier2Look()` once and passes the `look` to every piece that paints
 * a surface or text, so the ground is the pale sky tint by day and slate at night — the
 * Reader's and the Dictionary's look. Its buttons are the Reader's HALF KEYCAPS
 * (theme/halfKeycap.ts via `readerKeySx`): neutral, latched, or a mid-tier pastel with ink.
 *
 * The key / muted-text / message fragments are the shared reading styles
 * (src/reading/readerStyles.ts), re-exported under community names, as voiceStyles.ts and
 * cyoaStyles.ts do — features may not import from each other (docs/FRONTEND_LAYERING.md).
 *
 * Layer: feature styles (src/features/community). Depended on by: CommunityFeedRow,
 * CommunitySearchBar, CommunityDesignCard, CommunityDesignZoom, VoteButton,
 * DesignLibraryKeys, DesignLibraryCycleKey.
 */
export {
    readerKeySx as communityKeySx,
    readerMutedTextSx as communityMutedTextSx,
    readerMessageSx as communityMessageSx,
} from "../../reading/readerStyles";

/** A voted design's vote key face (latched): the blue the old "voted" fill (COLORS.infoInk) was. */
export const VOTED_HUE: RampHue = "blu";

/** The "Add to Designs" key's face (and the tile Add key's "Added"): green, the retired apply key's family. */
export const ADD_DESIGN_HUE: RampHue = "grn";

/** The "Add to Design and use" key's face (and the tile Add key's "Using"): purple, so the two read apart. */
export const USE_DESIGN_HUE: RampHue = "pur";

/** A feed's title ("For words you're learning", "Top designs this week"). */
export const communitySectionTitleSx = (look: Tier2Look) => ({
    fontFamily: FONTS.sans,
    fontSize: SIZE.subtitle,
    fontWeight: WEIGHT.bold,
    lineHeight: LEADING.tight,
    letterSpacing: "-0.01em",
    color: look.ink,
}) as const;

/** The small secondary line under a word or a design (gloss, designer's name). */
export const communityCaptionSx = (look: Tier2Look) => ({
    fontFamily: FONTS.sans,
    fontSize: SIZE.caption,
    color: look.muted,
}) as const;

/**
 * A flat plate on the look: the zoom's toolbar. The
 * Reader dialog's paper (DeleteDocumentDialog): the look's surface, its `line` hairline, the
 * card radius, no shadow.
 */
export const communityPlateSx = (look: Tier2Look) => ({
    backgroundColor: look.surface,
    border: `1px solid ${look.line}`,
    borderRadius: READER_CARD_RADIUS,
}) as const;

/** The gap between the card and its credit line: room for the stock's 4px wall + cast shadow. */
export const CARD_TO_CREDIT_PX = 10;
/** The credit line's height (the designer's name, one line). */
export const CREDIT_LINE_PX = 16;
/** The gap between the credit line and the vote key. */
export const CREDIT_TO_VOTE_PX = 4;
/** The small vote key's height (VoteButton `small`) plus its 2px half-keycap lip. */
const VOTE_KEY_PX = 26 + 2;
/** The gap between the vote key and the Add key under it (DesignLibraryCycleKey). */
export const VOTE_TO_ADD_PX = 6;
/** The Add key: the vote key's small size, plus its lip. */
const ADD_KEY_PX = 26 + 2;

/**
 * A Community tile's full height (CommunityDesignCard) for a face size: the card plus the
 * credit, vote and Add rows under it. Every tile in a sliding row is drawn at exactly this height,
 * so the row never jumps as tiles load.
 */
export const communityCellHeight = (size: GridCardSize) =>
    MINI_CARD_DIMENSIONS[size].height + CARD_TO_CREDIT_PX + CREDIT_LINE_PX + CREDIT_TO_VOTE_PX + VOTE_KEY_PX + VOTE_TO_ADD_PX + ADD_KEY_PX;
