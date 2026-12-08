import { isFeatureEnabled } from '../../contracts/featureFlags.js';
import { vetTableForLanguage } from './vetTable.js';
import { isAdvancedLayoutExpr } from './advancedLayout.js';

/**
 * USE mode (migration 210, docs/CARD_ICON_LAYOUT.md § "Use mode", docs/COMMUNITY_PAGE.md
 * § "Design library & use mode").
 *
 * A card whose `usingDesignOwnerId` is set renders ANOTHER user's design for the same word,
 * read live from that user's vet row, instead of its own look. The card's own columns are
 * deliberately left as they are (the learner's basic/adv work survives underneath), so the
 * borrowed look travels as a SEPARATE field, `usingDesign`, and the client swaps it in at
 * render time (`src/cardIcons/cardLook.ts` → `resolveCardLook`).
 *
 * `usingDesignSelect(language)` is a SELECT-list fragment, spliced next to `ve.*` the way
 * `WRITING_MASTERY_SELECT` is. It is a correlated scalar subquery rather than a JOIN so it adds
 * no rows and needs no GROUP BY changes at any of the call sites.
 *
 * It yields NULL — i.e. "render your own look" — when:
 *   - the card is not linked;
 *   - the linked design no longer exists: the owner deleted the card, or it is no longer
 *     advanced (they reset it to basic). The link itself is kept (the owner's choice
 *     2026-12-07: fall back silently), so the card picks the design back up if it reappears;
 *   - the `community` feature flag is OFF. Showing another learner's design IS sharing, which
 *     is what that flag switches off; the links survive, so turning it back on restores them.
 *
 * The same-language table is used for both rows: a design is always for the same word in the
 * same language (`ve.language` = `ud.language`).
 *
 * Referenced by: docs/CARD_ICON_LAYOUT.md, docs/COMMUNITY_PAGE.md.
 */
export function usingDesignSelect(language: string | null | undefined, alias = 've'): string {
  if (!isFeatureEnabled('community')) return `NULL::jsonb AS "usingDesign"`;
  const table = vetTableForLanguage(language);
  return `(
    SELECT jsonb_build_object(
      'ownerUserId', ud."userId",
      'authorName',  COALESCE(ud_author.name, ud_owner.name),
      'iconLayout',  ud."iconLayout",
      'textLayout',  ud."textLayout",
      'textColors',  ud."textColors",
      'cardColor',   ud."cardColor"
    )
    FROM ${table} ud
    LEFT JOIN users ud_owner  ON ud_owner.id  = ud."userId"
    LEFT JOIN users ud_author ON ud_author.id = COALESCE(ud.author, ud."userId")
    WHERE ${alias}."usingDesignOwnerId" IS NOT NULL
      AND ud."userId"   = ${alias}."usingDesignOwnerId"
      AND ud."entryKey" = ${alias}."entryKey"
      AND ud.language   = ${alias}.language
      AND ${isAdvancedLayoutExpr('ud')}
  ) AS "usingDesign"`;
}
