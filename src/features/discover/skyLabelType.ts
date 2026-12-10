import { SIZE, WEIGHT } from "../../theme/scale";

/**
 * skyLabelType.ts — the type of a short label painted straight on the tower's sky: acp's
 * commonality tier label over each card ("Used all the time", "Common" …) and, since
 * 2026-12-10, the designer's name under each Community tile (owner: "use the 'used all the
 * time' styling"). Body size, semibold, sentence case (never the tracked-caps overline: it is
 * far too wide for a ~92px card column), a tight leading so two lines stack close.
 *
 * The colour is the host's, from its sky look: `SortLook.ink` (sortTimeOfDay.ts — white by
 * day, the night look's near-white after dark), the colour of acp's "Rate each card 1–4"
 * prompt (owner 2026-12-10; `inkSoft` before). The font family is the app default.
 *
 * Layer: feature style constant (src/features/discover). Depended on by:
 * discover/AddCardsPage.tsx (`CommonalityTierLabel`), community/communityStyles.ts
 * (`communityCreditSx`). Docs: docs/SORT_CARDS_REQUIREMENTS.md, docs/COMMUNITY_PAGE.md § Look.
 */

/** Line height of a sky label: two stacked lines sit close. */
export const SKY_LABEL_LINE_HEIGHT = 1.15;

export const SKY_LABEL_TYPE_SX = {
    fontSize: SIZE.body,
    fontWeight: WEIGHT.semibold,
    lineHeight: SKY_LABEL_LINE_HEIGHT,
} as const;
