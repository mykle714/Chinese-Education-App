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
import { communityCaptionSx, communityPlateSx, type CommunityLook } from "./communityStyles";
import { libraryStatus, type DesignLibraryState, type DesignLibraryStatus } from "./designLibraryState";

/**
 * The floating zoom for a tapped community design (docs/COMMUNITY_PAGE.md). Mirrors the
 * writing-practice popup chrome: a transparent Dialog over a dark backdrop scrim with no explicit
 * close control — a tap on the (greyed) background dismisses. Below the enlarged card sits
 * a floating toolbar: the two design-library keys ("Add to Designs", "Add to Design and use" —
 * DesignLibraryKeys, migration 210) and the shared upvote key (blue once voted this week).
 *
 * LOOK: the toolbar is a flat PAPER panel (`look.paper` — the Tier 2 day surface, hairline,
 * card radius; paper at every hour since 2026-12-10) holding the keys as td's floating plates
 * (CommunityPlateKey, their shadows at day ink — they stand on paper, not the sky), with the
 * designer's name as the panel's first line. (Until 2026-12-07 a `COLORS.header` pill on
 * SHADOW.float with the name in grey straight on the scrim, where it was hard to read; then
 * Reader half keycaps on a Tier 2 panel that went slate at night.)
 */
const CommunityDesignZoom: React.FC<{
  /** The host's look (CommunityPage); the zoom paints on its `paper` half. */
  look: CommunityLook;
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
  const { paper } = look;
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
        <CommunityCardView design={design} width={280} />

        {/* The toolbar plate: the designer's credit above the vote + apply keys. */}
        <Box
          className="community-design-zoom__toolbar"
          onClick={(e) => e.stopPropagation()}
          sx={{
            ...communityPlateSx(paper),
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 1.25,
            px: 2,
            pt: 1.25,
            // Room below the keys for their plates' detached cast shadow (theme/floatingPlate.ts).
            pb: 2,
          }}
        >
          <Box
            className="community-design-zoom__owner"
            sx={{ display: "flex", alignItems: "center", gap: 0.5, color: paper.muted }}
          >
            <Icon name="person" size={16} color={paper.muted} className="community-design-zoom__owner-icon" />
            <Typography sx={{ fontFamily: FONTS.sans, fontSize: SIZE.caption, fontWeight: WEIGHT.medium }}>
              {/* Credit the designer, not whoever holds the copy that survived dedupe. */}
              {design.authorName || design.ownerName || "A learner"}
            </Typography>
          </Box>
          {/* Wraps: the three keys don't fit one line on a narrow phone. */}
          <Box
            className="community-design-zoom__keys"
            // Wider than the shadows' reach (6px), so a plate's shadow never touches its neighbour.
            sx={{ display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "center", gap: 1.5 }}
          >
            <DesignLibraryKeys design={design} language={language} status={status} onStatusChange={handleStatusChange} voted={voted} onVoteChange={onVoteChange} />
            <VoteButton design={design} voted={voted} voteDeltas={voteDeltas} language={language} onVoteChange={onVoteChange} nightShare={0} size="large" />
          </Box>
          {!design.inLibrary && !status.using && (
            <Typography className="community-design-zoom__use-hint" sx={{ ...communityCaptionSx(paper), textAlign: "center" }}>
              Add this word to your cards to use a design on it.
            </Typography>
          )}
        </Box>
      </Box>
    </Dialog>
  );
};

export default CommunityDesignZoom;
