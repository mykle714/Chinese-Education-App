import { useState } from "react";
import { setDesignVote, type VoteChange } from "./designVote";
import { designKey } from "../../types";
import type { CommunityDesign, Language } from "../../types";
import CommunityPlateKey from "./CommunityPlateKey";
import { VOTED_HUE } from "./communityStyles";

/**
 * Shared upvote TOGGLE for a community design (docs/COMMUNITY_PAGE.md), used below each feed
 * thumbnail AND in the zoom toolbar. Tapping toggles the viewer's vote for the week: not-voted →
 * vote (POST /vote), voted → unvote (POST /unvote).
 *
 * LOOK (since 2026-12-10): td's floating plate (CommunityPlateKey). NOT VOTED = cream,
 * floating; VOTED = the blue `VOTED_HUE` face, the thumb filled; it springs back up after the tap
 * like any floating plate (never rests sunk). Before that
 * a Reader half keycap (2026-12-07), and before that a grey / infoInk-blue MUI pill.
 *
 * Both the voted state (`voted`) and the vote count are fully driven by parent-owned shared stores
 * so the SAME design shown in multiple rows/the zoom stays consistent: `voted` comes from the
 * parent's `votedKeys`, and the count is `design.voteCountThisWeek + voteDeltas[key]`. `toggle`
 * updates those stores optimistically via `onVoteChange(design, next)` (so every duplicate flips at
 * once) and reverts with the inverse call on network failure (designVote.ts → `setDesignVote`,
 * shared with the add keys, which upvote a design as they add it). Only the transient `pending`
 * guard is local — it merely debounces double-taps on this instance.
 */
const VoteButton: React.FC<{
  design: CommunityDesign;
  voted: boolean;
  voteDeltas: Map<string, number>;
  language: Language;
  onVoteChange: VoteChange;
  /** Night's share (0 → 1) of the ground the key floats over: the sky's under a tile, 0 on the zoom's paper. */
  nightShare: number;
  /** small / smallSnug (a large tile's side-by-side pair): under a tile; large: the zoom. */
  size?: "small" | "smallSnug" | "large";
}> = ({ design, voted, voteDeltas, language, onVoteChange, nightShare, size = "large" }) => {
  const [pending, setPending] = useState(false);
  const count = design.voteCountThisWeek + (voteDeltas.get(designKey(design)) ?? 0);

  const toggle = async (e: React.MouseEvent) => {
    e.stopPropagation(); // don't let the tap open/close the zoom
    if (pending) return;
    setPending(true);
    // Optimistic flip through the shared stores so this button AND every duplicate of this design
    // respond instantly; reverted on failure.
    await setDesignVote(design, !voted, language, onVoteChange);
    setPending(false);
  };

  return (
    <CommunityPlateKey
      className={`community-vote-button${voted ? " community-vote-button--voted" : ""}`}
      hue={VOTED_HUE}
      on={voted}
      icon="thumb_up"
      iconFill={voted ? 1 : 0}
      // Small: the feed tile's key; large: the zoom toolbar's.
      size={size}
      nightShare={nightShare}
      // `pending` only debounces double-taps: the key keeps its face meanwhile.
      locked={pending}
      ariaPressed={voted}
      ariaLabel={voted ? "Remove your vote" : "Vote for this design"}
      onClick={toggle}
    >
      {count}
    </CommunityPlateKey>
  );
};

export default VoteButton;
