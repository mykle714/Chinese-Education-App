/** Which view the Follow tab shows. Order = the slide order (the leaderboard is position 0). */
export type FollowView = "board" | "search" | "following" | "followers";

/** Carousel position of each view — drives the slide direction in FollowBody. */
export const FOLLOW_VIEW_ORDER: Record<FollowView, number> = { board: 0, search: 1, following: 2, followers: 3 };

/**
 * The props contract shared by the Follow tab's three action bodies — SearchUsersBody,
 * FollowingBody and FollowersBody — which FollowBody slides in while one of its action
 * tiles is selected (docs/FOLLOW_FEATURE.md § "The action tiles").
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
