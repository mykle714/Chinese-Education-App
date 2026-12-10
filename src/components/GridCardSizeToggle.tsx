import { HeaderIconButton } from "./PageHeader";
import type { GridCardSize } from "./MiniVocabCardGrid";

/**
 * GridCardSizeToggle — the card-size toggle beside a card grid's search field: three
 * regular cards per row ⇄ two big-preview cards per row (useGridCardSize).
 *
 * The skin is the outlined header button, glyph AND ring in the host's ink (on td's sky). The glyph shows the layout currently ON
 * SCREEN (a state indicator, not a destination): 2×2 while on 2 per row (big cards),
 * 3 columns while on 3 per row. The label still names the tap's action. `scrollSafeTap`:
 * it sits inside a scroller, so a tap while the grid still coasts would otherwise only stop
 * the fling.
 *
 * Layer: shared presentation component (src/components). Was inline in TowerCardsPage
 * until 2026-12-07. Used by: features/deckTower/TowerCardsPage and, since 2026-12-10,
 * features/community/CommunitySearchBar (beside its search field, sizing every row's tiles).
 * Docs: docs/DECK_TOWER.md § "The cards page", docs/COMMUNITY_PAGE.md § Look.
 */
export default function GridCardSizeToggle({
    cardSize,
    onToggle,
    ink,
    className,
}: {
    cardSize: GridCardSize;
    onToggle: () => void;
    /** The glyph and ring colour — the host ground's ink. */
    ink: string;
    className: string;
}) {
    return (
        <HeaderIconButton
            className={className}
            icon={cardSize === "large" ? "grid_view" : "view_module"}
            label={cardSize === "large" ? "Show smaller cards, three per row" : "Show bigger cards, two per row"}
            variant="outlined"
            color={ink}
            outlineColor={ink}
            pressed={cardSize === "large"}
            scrollSafeTap
            onClick={onToggle}
        />
    );
}
