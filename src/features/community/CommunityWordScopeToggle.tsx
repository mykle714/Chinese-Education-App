import { HeaderIconButton } from "../../components/PageHeader";
import type { CommunityFeedScope } from "../../types";

/**
 * The Community page's WORD-SCOPE toggle (owner 2026-12-10), between the search field and the
 * card-size toggle: which words the Top and New rows draw designs for.
 *   all   designs for any word (the default);
 *   mine  only words in the viewer's own deck, any utcm band — Mastered included
 *         (server: CommunityLayoutDAL → `scopeClause`).
 * A searched word's row ignores it: the learner named that word.
 *
 * The skin is GridCardSizeToggle's (the outlined header button, glyph and ring in the sky's
 * ink), so the two sit as a pair. As there, the glyph shows the state ON SCREEN (a globe while
 * every word shows, a bookmark stack while only yours do) and the label names the tap's action.
 *
 * Layer: feature component (src/features/community). Docs: docs/COMMUNITY_PAGE.md § Feeds.
 */
export default function CommunityWordScopeToggle({
    scope,
    onToggle,
    ink,
}: {
    scope: CommunityFeedScope;
    onToggle: () => void;
    /** The glyph and ring colour — the sky's ink. */
    ink: string;
}) {
    const mine = scope === "mine";
    return (
        <HeaderIconButton
            className="community-word-scope-toggle"
            icon={mine ? "collections_bookmark" : "public"}
            label={mine ? "Show designs for all words" : "Show designs only for words in your deck"}
            variant="outlined"
            color={ink}
            outlineColor={ink}
            pressed={mine}
            scrollSafeTap
            onClick={onToggle}
        />
    );
}
