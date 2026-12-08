import { voteForDesign, unvoteDesign } from "./communityApi";
import type { CommunityDesign, Language } from "../../types";

/**
 * Who cast a vote change: the viewer on the vote key ("manual"), or an add key upvoting the
 * design it added ("add"). The page remembers the "add" votes (designLibraryState.ts →
 * `autoVotedKeys`) so the tile's Add key can take back ONLY its own vote when the design is
 * cycled back to Add; a vote the viewer cast or re-cast by hand is never taken back.
 */
export type VoteOrigin = "manual" | "add";

/** The page's vote-store writer (CommunityPage → `setVote`). */
export type VoteChange = (design: CommunityDesign, voted: boolean, origin?: VoteOrigin) => void;

/**
 * Set the viewer's vote on a design, optimistically (docs/COMMUNITY_PAGE.md § Interactions).
 *
 * Flips the page's shared vote stores FIRST through `onVoteChange` (CommunityPage → `setVote`),
 * so every copy of the design on screen answers at once, then calls the server; on failure it
 * flips them back. Resolves `true` when the server took the change. `origin` rides along on
 * both calls, so a reverted "add" vote also drops its mark.
 *
 * Two callers: the vote key (VoteButton, a toggle) and the add keys (DesignLibraryCycleKey,
 * DesignLibraryKeys), which upvote a design when it is added — "adding is liking it" (owner
 * 2026-12-07) — only when the viewer has not voted yet. The viewer can take that vote back with
 * the vote key, independently of the add; cycling the tile back to Add takes it back too, but
 * only while it is still the add's own vote (see `VoteOrigin`).
 *
 * Layer: feature logic (src/features/community); server calls through communityApi.
 */
export async function setDesignVote(
    design: CommunityDesign,
    next: boolean,
    language: Language,
    onVoteChange: VoteChange,
    origin: VoteOrigin = "manual",
): Promise<boolean> {
    onVoteChange(design, next, origin);
    try {
        if (next) await voteForDesign(design.ownerUserId, design.entryKey, language);
        else await unvoteDesign(design.ownerUserId, design.entryKey, language);
        return true;
    } catch {
        onVoteChange(design, !next, origin);
        return false;
    }
}
