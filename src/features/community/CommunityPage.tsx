import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import NodePage from "../../components/NodePage";
import { FooterSpacer } from "../../components/MobileFooter";
import CommunityFeedRow from "./CommunityFeedRow";
import CommunitySearchBar from "./CommunitySearchBar";
import { fetchLearningFeed, fetchTopFeed, fetchMyVotes } from "./communityApi";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useTier2Look } from "../../timeOfDay/useTier2Look";
import { useAuth } from "../../AuthContext";
import { designKey } from "../../types";
import type { CommunityDesign, Language } from "../../types";
import { navigateBackOr } from "../../utils/navigateBack";
import { readExit } from "../../games/runtime/gameExit";
import { readDashLaunch } from "../../utils/pageTransition";
import { useDesignLibraryState } from "./designLibraryState";
import type { VoteOrigin } from "./designVote";

/**
 * Community page (docs/COMMUNITY_PAGE.md) — other learners' advanced card-icon layouts.
 *
 *   ┌ ← Community ─────────────────────────────────────┐  NodePage header
 *   │ [ Search CN dictionary for designs…            ]  │  CommunitySearchBar
 *   │ For words you're learning                         │
 *   │ ▢ ▢ ▢ ▢ ▢ →                                       │  CommunityFeedRow (slides sideways)
 *   │ Top designs this week                             │
 *   │ ▢ ▢ ▢ ▢ ▢ →                                       │  CommunityFeedRow
 *   └───────────────────────────────────────────────────┘
 *
 *   • SEARCH on top (CommunitySearchBar): a term runs the Dictionary's search and each matched
 *     word heads its own sliding row of designs; while it is active they replace the two feeds.
 *   • TWO FEEDS, each a horizontally sliding, endlessly paged row: designs for the viewer's
 *     non-mastered words, and this week's top-voted designs.
 *   • THE CARDS are td's mini preview cards (`MiniVocabCard`, regular size) on td's two-sided
 *     card stock (`TOWER_CARD_STOCKS`: wall + cast shadow off the look's ground) — with the
 *     designer's name and the vote key under each (CommunityDesignCard).
 *   • `votedKeys` / `voteDeltas` and the design-library session store are lifted here so a
 *     vote or a save anywhere (any row, any zoom) shows everywhere.
 *
 * ENTRY: td's menu row → Community, with acp's DASH (DeckTowerPage → `dashTo`). The launch
 * carries `state.exitTo` (td's `towerExit(world)`) and `state.dash`, so Back — and the
 * footer's Flashcards tab (`backOnFooterTab`) — dashes back onto the world it was opened
 * from. A deep link or reload (no state) gets a history Back with the plain slide.
 *
 * LOOK: a Tier 2 page (docs/COMMUNITY_PAGE.md § Look) — `useTier2Look` is called ONCE here
 * (it claims the CpcdPopup/status-bar chrome) and the `look` goes to every piece that
 * paints a surface or text.
 *
 * Layer: feature page (src/features/community).
 */
function CommunityPage() {
    usePageTitle();
    const navigate = useNavigate();
    // Tier 2 time-of-day look (docs/SHELF_REDESIGN.md § 7b): call once per page.
    const look = useTier2Look();
    const { user, isAuthenticated } = useAuth();
    const language: Language = user?.selectedLanguage ?? "zh";

    // Back: dash back onto the tower world this was opened from (see the header), else history.
    const location = useLocation();
    const launchExit = readExit(location.state);
    const dashBack = launchExit ? readDashLaunch(location.state) : undefined;
    const leave = () => (launchExit ? navigate(launchExit.path, { state: launchExit.state }) : navigateBackOr(navigate, "/"));

    // Design keys (ownerUserId|entryKey) the viewer has voted on this week → latched everywhere.
    const [votedKeys, setVotedKeys] = useState<Set<string>>(new Set());
    // Shared per-design vote-count delta (designKey → net ±1 the viewer applied this session),
    // so the SAME design shown in several rows / the zoom keeps one consistent count. Each
    // VoteButton renders `design.voteCountThisWeek + (delta ?? 0)`.
    const [voteDeltas, setVoteDeltas] = useState<Map<string, number>>(new Map());

    // While the search bar has a non-empty term, its per-word design rows replace the two
    // default feeds below.
    const [searchActive, setSearchActive] = useState(false);

    useEffect(() => {
        let cancelled = false;
        fetchMyVotes()
            .then((votes) => {
                if (!cancelled) setVotedKeys(new Set(votes.map((v) => designKey(v))));
            })
            .catch(() => {/* non-fatal: nothing latched if votes fail to load */});
        return () => {
            cancelled = true;
        };
        // Keyed on isAuthenticated, never on `token`: a silent refresh must not re-fetch votes
        // (CLAUDE.md "Never reload on token refresh"; communityApi reads the token at call time).
    }, [isAuthenticated]);

    // What the viewer saved / started using this session, so every zoom and tile reads it
    // current (designLibraryState.ts, migration 210) — and which votes an add key cast.
    const { library, onLibraryChange, noteVote } = useDesignLibraryState();

    // Toggle a design's voted state + count delta in the shared stores, and note who cast it
    // (designVote.ts → VoteOrigin), so cycling a tile back to Add undoes only its own upvote.
    const setVote = useCallback((design: CommunityDesign, voted: boolean, origin: VoteOrigin = "manual") => {
        noteVote(design, voted, origin);
        const key = designKey(design);
        setVotedKeys((prev) => {
            const next = new Set(prev);
            if (voted) next.add(key);
            else next.delete(key);
            return next;
        });
        setVoteDeltas((prev) => {
            const next = new Map(prev);
            next.set(key, (next.get(key) ?? 0) + (voted ? 1 : -1));
            return next;
        });
    }, [noteVote]);

    const rowProps = { look, language, votedKeys, voteDeltas, onVoteChange: setVote, library, onLibraryChange };

    return (
        <NodePage
            title="Community"
            onBack={leave}
            exitDash={dashBack}
            backOnFooterTab={launchExit ? "deck" : undefined}
            contentClassName="community-page__content"
            surfaceColor={look.ground}
            headerTitleColor={look.ink}
        >
            <CommunitySearchBar {...rowProps} onActiveChange={setSearchActive} />
            {!searchActive && (
                <>
                    <CommunityFeedRow
                        {...rowProps}
                        title="For words you're learning"
                        fetchPage={(authors, keys, limit) => fetchLearningFeed(language, authors, keys, limit)}
                        emptyHint="No community designs yet for the words you're learning. Check back as more learners decorate their cards!"
                    />
                    <CommunityFeedRow
                        {...rowProps}
                        title="Top designs this week"
                        fetchPage={(authors, keys, limit) => fetchTopFeed(language, authors, keys, limit)}
                        emptyHint="No shared designs yet this week."
                    />
                </>
            )}
            <FooterSpacer />
        </NodePage>
    );
}

export default CommunityPage;
