/**
 * Which view the Follow tab shows — one per action tile, left to right. Order = the tile
 * order = the slide order (docs/FOLLOW_FEATURE.md § "The action tiles"). One is always
 * selected; the leaderboard is the default.
 */
export type FollowView = "search" | "follows" | "board";

/** Carousel position of each view — drives the slide direction in FollowBody. */
export const FOLLOW_VIEW_ORDER: Record<FollowView, number> = { search: 0, follows: 1, board: 2 };

/** The Follows tile's own sub-tabs (FollowListsBody), left to right. */
export type FollowListView = "following" | "followers";

/**
 * The props contract shared by the Follow tab's action bodies — SearchUsersBody,
 * FollowListsBody and the FollowingBody / FollowersBody it hosts — which FollowBody slides
 * in while their tile is selected (docs/FOLLOW_FEATURE.md § "The action tiles").
 *
 * These live in their own file because each component module may export only its
 * component (the react-refresh rule — see followStyles.ts).
 */
export interface FollowActionBodyProps {
    /**
     * Called after a mutation that changes who the viewer follows, so the host re-reads the
     * leaderboard. Optional: the body keeps its own list in step either way.
     */
    onChanged?: () => void;
}
