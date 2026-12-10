import { useCallback, useEffect, useMemo, useState } from "react";
import { Box } from "@mui/material";
import { useLocation, useNavigate } from "react-router-dom";
import NodePage from "../../components/NodePage";
import { FooterSpacer } from "../../components/MobileFooter";
import CommunityFeedRow from "./CommunityFeedRow";
import CommunitySearchBar from "./CommunitySearchBar";
import { fetchNewFeed, fetchTopFeed, fetchMyVotes } from "./communityApi";
import { useCommunityWordScope } from "./useCommunityWordScope";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useSkyGroundLook } from "../discover/useSkyGroundLook";
import { TOWER_TYPE_SX } from "../deckTower/towerType";
import { useGridCardSize } from "../../hooks/useGridCardSize";
import { COMMUNITY_PAPER, type CommunityLook } from "./communityStyles";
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
 *   ┌ ← Community ─────────────────────────────────────┐  NodePage header (tower type)
 *   │ [ Search CN dictionary for designs…   ] [🌐] [▦] │  CommunitySearchBar + word-scope + size toggles
 *   │ Top designs this week                             │
 *   │ ▢ ▢ ▢ ▢ ▢ →                                       │  CommunityFeedRow (slides sideways)
 *   │ New designs this week                             │
 *   │ ▢ ▢ ▢ ▢ ▢ →                                       │  CommunityFeedRow
 *   └───────────────────────────────────────────────────┘
 *
 *   • SEARCH on top (CommunitySearchBar): a term runs the Dictionary's search and each matched
 *     word heads its own sliding row of designs; while it is active they replace the two feeds.
 *   • TWO FEEDS, each a horizontally sliding, endlessly paged row: this week's top-voted
 *     designs, and the designs MADE this week, newest first (owner 2026-12-10; vet
 *     "designedAt", migration 214). The word-scope toggle beside the search field narrows both
 *     to words in the viewer's deck (useCommunityWordScope, remembered per device). Until
 *     2026-12-10 the first row was "For words you're learning" (the viewer's non-mastered words).
 *   • THE CARDS are td's mini preview cards (`MiniVocabCard`) on td's two-sided card stock
 *     (`TOWER_CARD_STOCKS`: wall + cast shadow off the sky) — with the designer's name, the
 *     vote plate and the Add plate under each (CommunityDesignCard). Their size is the search
 *     row's toggle (`useGridCardSize`, remembered per device): regular, or the cards page's
 *     big cards — for every row at once.
 *   • `votedKeys` / `voteDeltas` and the design-library session store are lifted here so a
 *     vote or a save anywhere (any row, any zoom) shows everywhere.
 *
 * ENTRY: td's menu row → Community, with acp's DASH (DeckTowerPage → `dashTo`). The launch
 * carries `state.exitTo` (td's `towerExit(world)`) and `state.dash`, so Back — and the
 * footer's Flashcards tab (`backOnFooterTab`) — dashes back onto the world it was opened
 * from. A deep link or reload (no state) gets a history Back with the plain slide. Since the
 * ground IS td's sky (below), the dash cruises through one colour, exactly as acp's does.
 *
 * LOOK (docs/COMMUNITY_PAGE.md § Look): ON THE SKY since 2026-12-10, like acp — the ground,
 * the tower's night sky as the backdrop, the header in the tower's type, the status-bar and
 * footer-shadow claims all come from `useSkyGroundLook` (called ONCE here). The `look`
 * (communityStyles → `CommunityLook`) goes to every piece that paints: its `sky` half for
 * what sits on the ground, its `paper` half for the text surfaces. (A Tier 2 page before.)
 *
 * Layer: feature page (src/features/community).
 */
/** Where the page's card-size setting is remembered (per device; useGridCardSize). */
const CARD_SIZE_STORAGE_KEY = "community.cardSize";

function CommunityPage() {
    usePageTitle();
    const navigate = useNavigate();
    // The tower's sky as the ground (acp's, discover/useSkyGroundLook.tsx): call once per page.
    const { look: sky, backdrop } = useSkyGroundLook();
    const look: CommunityLook = useMemo(() => ({ sky, paper: COMMUNITY_PAPER }), [sky]);
    // Every row's tile size: regular, or the cards page's big cards (per device).
    const { cardSize, toggleCardSize } = useGridCardSize(CARD_SIZE_STORAGE_KEY);
    // The Top / New rows' words: all, or only the viewer's deck (per device).
    const { scope: wordScope, toggleScope: toggleWordScope } = useCommunityWordScope();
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

    const rowProps = { look, cardSize, language, votedKeys, voteDeltas, onVoteChange: setVote, library, onLibraryChange };

    return (
        <NodePage
            title="Community"
            onBack={leave}
            exitDash={dashBack}
            backOnFooterTab={launchExit ? "deck" : undefined}
            contentClassName="community-page__content"
            // acp's ground chrome (AddCardsPage → `groundChrome`), minus `scrollable: false`:
            // this page scrolls.
            surfaceColor={sky.ground}
            backdrop={backdrop}
            headerTitleColor={sky.ink}
            wrapHeader={(header) => <Box className="community-page__header-layer" sx={TOWER_TYPE_SX}>{header}</Box>}
        >
            <CommunitySearchBar
                {...rowProps}
                onToggleCardSize={toggleCardSize}
                wordScope={wordScope}
                onToggleWordScope={toggleWordScope}
                onActiveChange={setSearchActive}
            />
            {!searchActive && (
                <>
                    {/* Keyed on the scope: a row loads once and pages from there, so a scope
                        flip remounts it to start over with the new words. */}
                    <CommunityFeedRow
                        key={`top-${wordScope}`}
                        {...rowProps}
                        title="Top designs this week"
                        fetchPage={(authors, keys, limit) => fetchTopFeed(language, wordScope, authors, keys, limit)}
                        emptyHint={wordScope === "mine" ? "No shared designs yet for the words in your deck." : "No shared designs yet this week."}
                    />
                    <CommunityFeedRow
                        key={`new-${wordScope}`}
                        {...rowProps}
                        title="New designs this week"
                        fetchPage={(authors, keys, limit) => fetchNewFeed(language, wordScope, authors, keys, limit)}
                        emptyHint={wordScope === "mine" ? "No new designs this week for the words in your deck." : "No new designs yet this week."}
                    />
                </>
            )}
            <FooterSpacer />
        </NodePage>
    );
}

export default CommunityPage;
