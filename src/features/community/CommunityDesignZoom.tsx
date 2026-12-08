import { useState } from "react";
import { Dialog, Box, Typography } from "@mui/material";
import Icon from "../../components/Icon";
import CommunityCardView from "./CommunityCardView";
import type { VoteChange } from "./designVote";
import DesignLibraryKeys from "./DesignLibraryKeys";
import VoteButton from "./VoteButton";
import type { CommunityDesign, Language } from "../../types";
import { FONTS } from "../../theme/fonts";
import { SIZE, WEIGHT } from "../../theme/scale";
import { PHONE_OVERLAY_SX } from "../../components/phoneGeometry";
import type { Tier2Look } from "../../timeOfDay/tier2Look";
import { communityCaptionSx, communityPlateSx } from "./communityStyles";
import { libraryStatus, type DesignLibraryState, type DesignLibraryStatus } from "./designLibraryState";

/**
 * The floating zoom for a tapped community design (docs/COMMUNITY_PAGE.md). Mirrors the
 * writing-practice popup chrome: a transparent Dialog over a dark backdrop scrim with no explicit
 * close control — a tap on the (greyed) background dismisses. Below the enlarged card sits
 * a floating toolbar: the two design-library keys ("Add to Designs", "Add to Design and use" —
 * DesignLibraryKeys, migration 210) and the shared upvote key (latched once voted this week).
 *
 * Tier 2 look (since 2026-12-07): the toolbar is a flat PLATE in the host's `look` (its
 * surface, `line` hairline, card radius; slate at night) holding two half keycaps, with the
 * designer's name as the plate's first line. Until then a `COLORS.header` pill on
 * SHADOW.float with the name in grey straight on the scrim, where it was hard to read.
 */
const CommunityDesignZoom: React.FC<{
  /** The host's time-of-day look (CommunityPage → useTier2Look). */
  look: Tier2Look;
  design: CommunityDesign;
  voted: boolean;
  voteDeltas: Map<string, number>;
  language: Language;
  onClose: () => void;
  /** Reflects a vote toggle so the parent keeps its votedKeys set in sync across surfaces. */
  onVoteChange: VoteChange;
  /**
   * The page's session view of the viewer's library (designLibraryState.ts). Optional: a host
   * without one (the unreachable profile grid) falls back to the design's own flags + local state.
   */
  library?: DesignLibraryState;
  onLibraryChange?: (design: CommunityDesign, status: DesignLibraryStatus) => void;
}> = ({ look, design, voted, voteDeltas, language, onClose, onVoteChange, library, onLibraryChange }) => {
  // Local mirror so the keys latch even when the host keeps no store.
  const [localStatus, setLocalStatus] = useState<DesignLibraryStatus | null>(null);
  const status = localStatus ?? libraryStatus(design, library);
  const handleStatusChange = (next: DesignLibraryStatus) => {
    setLocalStatus(next);
    onLibraryChange?.(design, next);
  };
  return (
    <Dialog
      className="community-design-zoom"
      open
      onClose={onClose}
      PaperProps={{
        elevation: 0,
        // Pinned to the phone card's own box (MobileDemoFrame is the source of
        // truth for those numbers), so the zoom's chrome lands on the phone's
        // corners rather than the browser viewport's.
        sx: PHONE_OVERLAY_SX,
      }}
    >
      <Box
        className="community-design-zoom__surface"
        // A tap on the surface itself (the greyed background, not a floating island) dismisses.
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        sx={{
          position: "relative",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 2,
          px: 3,
          boxSizing: "border-box",
        }}
      >
        {/* No close button: tapping the greyed background dismisses (handler above). */}
        <CommunityCardView design={design} width={280} height={394} />

        {/* The toolbar plate: the designer's credit above the vote + apply keys. */}
        <Box
          className="community-design-zoom__toolbar"
          onClick={(e) => e.stopPropagation()}
          sx={{
            ...communityPlateSx(look),
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 1.25,
            px: 2,
            pt: 1.25,
            // Room below the keys for their 2px lip (theme/halfKeycap.ts ⚠️).
            pb: 1.75,
          }}
        >
          <Box
            className="community-design-zoom__owner"
            sx={{ display: "flex", alignItems: "center", gap: 0.5, color: look.muted }}
          >
            <Icon name="person" size={16} color={look.muted} className="community-design-zoom__owner-icon" />
            <Typography sx={{ fontFamily: FONTS.sans, fontSize: SIZE.caption, fontWeight: WEIGHT.medium }}>
              {/* Credit the designer, not whoever holds the copy that survived dedupe. */}
              {design.authorName || design.ownerName || "A learner"}
            </Typography>
          </Box>
          {/* Wraps: the three keys don't fit one line on a narrow phone. */}
          <Box
            className="community-design-zoom__keys"
            sx={{ display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "center", gap: 1 }}
          >
            <DesignLibraryKeys look={look} design={design} language={language} status={status} onStatusChange={handleStatusChange} voted={voted} onVoteChange={onVoteChange} />
            <VoteButton look={look} design={design} voted={voted} voteDeltas={voteDeltas} language={language} onVoteChange={onVoteChange} size="large" />
          </Box>
          {!design.inLibrary && !status.using && (
            <Typography className="community-design-zoom__use-hint" sx={{ ...communityCaptionSx(look), textAlign: "center" }}>
              Add this word to your cards to use a design on it.
            </Typography>
          )}
        </Box>
      </Box>
    </Dialog>
  );
};

export default CommunityDesignZoom;
