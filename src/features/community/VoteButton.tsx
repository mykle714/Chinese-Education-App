import { useState } from "react";
import { Button } from "@mui/material";
import Icon from "../../components/Icon";
import { setDesignVote, type VoteChange } from "./designVote";
import { designKey } from "../../types";
import type { CommunityDesign, Language } from "../../types";
import { COLORS, RAMP } from "../../theme/colors";
import type { Tier2Look } from "../../timeOfDay/tier2Look";
import { communityKeySx, VOTED_HUE } from "./communityStyles";

/**
 * Shared upvote TOGGLE for a community design (docs/COMMUNITY_PAGE.md), used below each feed
 * thumbnail AND in the zoom toolbar. Tapping toggles the viewer's vote for the week: not-voted →
 * vote (POST /vote), voted → unvote (POST /unvote).
 *
 * LOOK (since 2026-12-07): a Reader half keycap (communityStyles → `communityKeySx`). Two
 * states, like the Reader's Pinyin / Phrase keys: NOT VOTED = a neutral key raised on its lip
 * (the look's surface, slate at night); VOTED = LATCHED (pressed flush) on a blue pastel face
 * (`VOTED_HUE`), ink text. Until then a grey / infoInk-blue MUI pill.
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
  /** The page's time-of-day look (CommunityPage → useTier2Look). */
  look: Tier2Look;
  design: CommunityDesign;
  voted: boolean;
  voteDeltas: Map<string, number>;
  language: Language;
  onVoteChange: VoteChange;
  size?: "small" | "large";
}> = ({ look, design, voted, voteDeltas, language, onVoteChange, size = "large" }) => {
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

  const small = size === "small";
  // A voted key is a pastel (ink text by day and night); a neutral one takes the look's ink.
  const ink = voted ? COLORS.onSurface : look.ink;
  const face = voted ? RAMP[VOTED_HUE].mid : look.surface;

  return (
    <Button
      className={`community-vote-button${voted ? " community-vote-button--voted" : ""}`}
      onClick={toggle}
      disabled={pending}
      aria-pressed={voted}
      aria-label={voted ? "Remove your vote" : "Vote for this design"}
      startIcon={<Icon name="thumb_up" size={small ? 14 : 18} fill={voted ? 1 : 0} color={ink} />}
      sx={{
        ...communityKeySx(look, { hue: voted ? VOTED_HUE : undefined, latched: voted }),
        // Small: the feed thumbnail's key (92px column); large: the zoom toolbar's.
        height: small ? 26 : 36,
        px: small ? 1.25 : 2,
        "& .MuiButton-startIcon": { mr: small ? 0.5 : 0.75, ml: 0 },
        // `pending` only debounces double-taps: keep the key at full strength meanwhile
        // (readerKeySx would fade a disabled key to 45%, which flickers on every vote).
        "&.Mui-disabled": { color: ink, backgroundColor: face, opacity: 1 },
      }}
    >
      {count}
    </Button>
  );
};

export default VoteButton;
