import { memo, useCallback, useMemo } from "react";
import { Box, Typography } from "@mui/material";
import Icon from "../../components/Icon";
import MiniVocabCard from "../../components/MiniVocabCard";
import type { GridCardSize } from "../../components/MiniVocabCardGrid";
import { MINI_CARD_DIMENSIONS } from "../../components/miniCardFace";
import { GROUND_SHADOW_VAR_NAME, TOWER_CARD_STOCKS } from "../../components/miniCardStock";
import { shadowTone } from "../../theme/shadeHex";
import VoteButton from "./VoteButton";
import type { VoteChange } from "./designVote";
import DesignLibraryCycleKey from "./DesignLibraryCycleKey";
import type { DesignLibraryState, DesignLibraryStatus } from "./designLibraryState";
import { CARD_TO_CREDIT_PX, CREDIT_LINE_PX, CREDIT_TO_VOTE_PX, VOTE_TO_ADD_PX, communityCellHeight } from "./communityStyles";
import type { CommunityDesign, Language } from "../../types";
import { FONTS } from "../../theme/fonts";
import { SIZE, WEIGHT } from "../../theme/scale";
import type { Tier2Look } from "../../timeOfDay/tier2Look";
import { designPreviewEntry } from "../../cardIcons/cardLook";

/**
 * One design tile in a Community row (docs/COMMUNITY_PAGE.md § Look). The preview is the SAME
 * mini preview card td's cards page draws — `MiniVocabCard` on td's CARD STOCK, the two-sided
 * slab (components/miniCardStock.ts → `TOWER_CARD_STOCKS`: cream rim, inset panel, 4px wall
 * down-right, cast shadow; pushed back on press; owner 2026-12-07) — at the host's face size
 * (the rows use `regular`), fed a VocabEntry built from the design, with no mastery strip (the
 * designer's progress is not the viewer's). The cast shadow is cut from the look's ground
 * (`shadowTone(look.ground)` on the tile's `--tower-cards-ground-shadow`), so it follows the
 * time of day; `CARD_TO_CREDIT_PX` leaves room for the wall and shadow under the card.
 * Tapping the card opens the zoom. Under it, in the page's time-of-day `look`: the designer's
 * name, the inline vote key (`VoteButton` small) and, below that, the Add key that cycles
 * Add → Added → Using (`DesignLibraryCycleKey`; adding also upvotes).
 */
const CommunityDesignCard: React.FC<{
    /** The host's time-of-day look (CommunityPage → useTier2Look). */
    look: Tier2Look;
    design: CommunityDesign;
    size: GridCardSize;
    voted: boolean;
    voteDeltas: Map<string, number>;
    language: Language;
    onVoteChange: VoteChange;
    onOpen: (design: CommunityDesign) => void;
    /** The page's design-library session store (designLibraryState.ts); optional — the
     *  profile grid keeps none, and the Add key then mirrors its own state. */
    library?: DesignLibraryState;
    onLibraryChange?: (design: CommunityDesign, status: DesignLibraryStatus) => void;
    /** An entrance cascade delay, for a host that staggers its tiles in. */
    animationDelayMs?: number;
}> = ({ look, design, size, voted, voteDeltas, language, onVoteChange, onOpen, library, onLibraryChange, animationDelayMs }) => {
    // Adapt the design into the VocabEntry shape MiniVocabCard expects. Stable per design so the
    // memoized card doesn't re-render on unrelated parent updates.
    const entry = useMemo(
        () => designPreviewEntry(design),
        [design]
    );
    const handleClick = useCallback(() => onOpen(design), [onOpen, design]);
    const { width } = MINI_CARD_DIMENSIONS[size];
    // The stock's cast shadow reads this var; unset, the browser drops the whole box-shadow
    // (wall included). Set per tile so every host (the rows, the profile grid) gets it.
    const groundShadowStyle = useMemo(
        () => ({ [GROUND_SHADOW_VAR_NAME]: shadowTone(look.ground) }) as React.CSSProperties,
        [look.ground]
    );

    return (
        <Box
            className={`community-design-card community-design-card--${size}`}
            style={groundShadowStyle}
            sx={{ flexShrink: 0, width, height: communityCellHeight(size), display: "flex", flexDirection: "column", alignItems: "center" }}
        >
            <MiniVocabCard
                entry={entry}
                onClick={handleClick}
                size={size}
                stock={TOWER_CARD_STOCKS[size]}
                showMasteryStrip={false}
                animationDelayMs={animationDelayMs}
            />

            <Box
                className="community-design-card__owner"
                sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 0.25,
                    maxWidth: "100%",
                    height: CREDIT_LINE_PX,
                    mt: `${CARD_TO_CREDIT_PX}px`,
                    mb: `${CREDIT_TO_VOTE_PX}px`,
                    color: look.muted,
                }}
            >
                <Icon name="person" size={13} color={look.muted} className="community-design-card__owner-icon" />
                <Typography
                    className="community-design-card__owner-name"
                    noWrap
                    sx={{ fontFamily: FONTS.sans, fontSize: SIZE.micro, fontWeight: WEIGHT.medium, lineHeight: 1.2 }}
                >
                    {/* Credit the designer, not whoever holds the copy that survived dedupe. */}
                    {design.authorName || design.ownerName || "A learner"}
                </Typography>
            </Box>

            <VoteButton look={look} design={design} voted={voted} voteDeltas={voteDeltas} language={language} onVoteChange={onVoteChange} size="small" />

            <Box className="community-design-card__library-key" sx={{ mt: `${VOTE_TO_ADD_PX}px` }}>
                <DesignLibraryCycleKey
                    look={look}
                    design={design}
                    language={language}
                    voted={voted}
                    onVoteChange={onVoteChange}
                    library={library}
                    onLibraryChange={onLibraryChange}
                />
            </Box>
        </Box>
    );
};

export default memo(CommunityDesignCard);
