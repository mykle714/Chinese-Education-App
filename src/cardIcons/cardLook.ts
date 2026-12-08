import type { CommunityDesign, UsingDesignLook, VocabEntry } from "../types";

/**
 * USE mode (migration 210) — docs/CARD_ICON_LAYOUT.md § "Use mode".
 *
 * A card linked to another learner's design carries that design's LIVE look as
 * `entry.usingDesign` (resolved server-side by `usingDesignSelect`), while its own
 * `iconLayout` / `textLayout` / `textColors` / `cardColor` stay as the learner last saved them,
 * so leaving use mode restores their own work. Every surface that PAINTS a card must
 * therefore render through this function rather than read the four look fields raw:
 *
 *   FlashCardSection (flp faces), TowerCardView (td's card view), MiniVocabCard (card grids),
 *   WritingCardFace (header icon).
 *
 * The icon editor is the one reader of the OWN columns (it seeds the basic/adv drafts from
 * them), and its live preview (`editingCurrentEntry`) sets `usingDesign` itself: the tray's
 * selected design in use mode, null in basic/adv, so the draft is what shows.
 *
 * Returns the same object when there is no link, so memoised children are not invalidated.
 */
export function resolveCardLook<T extends VocabEntry | null | undefined>(entry: T): T {
    const linked = entry?.usingDesign;
    if (!entry || !linked) return entry;
    return {
        ...entry,
        iconLayout: linked.iconLayout,
        textLayout: linked.textLayout,
        textColors: linked.textColors,
        cardColor: linked.cardColor,
    };
}

/**
 * Adapt a Community design into the `VocabEntry` shape the card renderers (MiniVocabCard, the
 * back-face blocks) consume, carrying the design's WHOLE look so a preview matches what a card
 * in use mode will show. Shared by the Community grid (CommunityDesignCard), the zoom
 * (CommunityCardView) and the editor's use tray (DesignUseTray); it used to be copied inline in
 * the first two. Not a real card: id 0, no history.
 */
export function designPreviewEntry(design: CommunityDesign): VocabEntry {
    return {
        id: 0,
        entryKey: design.entryKey,
        language: design.language,
        pronunciation: design.pronunciation,
        definition: design.definition,
        iconLayout: design.iconLayout,
        textLayout: design.textLayout ?? null,
        textColors: design.textColors ?? null,
        cardColor: design.cardColor ?? null,
    } as unknown as VocabEntry;
}

/** The live look a card takes when linked to `design` (the editor's use-mode preview). */
export function designLook(design: CommunityDesign): UsingDesignLook {
    return {
        ownerUserId: design.ownerUserId,
        authorName: design.authorName ?? design.ownerName ?? null,
        iconLayout: design.iconLayout,
        textLayout: design.textLayout ?? null,
        textColors: design.textColors ?? null,
        cardColor: design.cardColor ?? null,
    };
}
