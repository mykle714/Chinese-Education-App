import { memo, useCallback, useMemo } from "react";
import { Box, Typography } from "@mui/material";
import MiniVocabCard from "../../components/MiniVocabCard";
import type { GridCardSize } from "../../components/MiniVocabCardGrid";
import { MINI_CARD_DIMENSIONS } from "../../components/miniCardFace";
import { GROUND_SHADOW_VAR_NAME, TOWER_CARD_STOCKS } from "../../components/miniCardStock";
import VoteButton from "./VoteButton";
import type { VoteChange } from "./designVote";
import DesignLibraryCycleKey from "./DesignLibraryCycleKey";
import type { DesignLibraryState, DesignLibraryStatus } from "./designLibraryState";
import { CREDIT_LINE_PX, CREDIT_TO_VOTE_PX, SMALL_KEY_CAST_PX, VOTE_BESIDE_ADD_PX, VOTE_TO_ADD_PX, cardToCreditPx, communityCellHeight, keysSideBySide, communityCreditSx, type CommunityLook } from "./communityStyles";
import type { CommunityDesign, Language } from "../../types";
import { designPreviewEntry } from "../../cardIcons/cardLook";

/**
 * One design tile in a Community row (docs/COMMUNITY_PAGE.md § Look). The preview is the SAME
 * mini preview card td's cards page draws — `MiniVocabCard` on td's CARD STOCK, the two-sided
 * slab (components/miniCardStock.ts → `TOWER_CARD_STOCKS`: cream rim, inset panel, 4px wall
 * down-right, cast shadow; pushed back on press; owner 2026-12-07) — at the host's face size
 * (the rows use the page's card-size toggle: `regular`, or `large` like the cards page's big
 * cards), fed a VocabEntry built from the design, with no mastery strip (the designer's
 * progress is not the viewer's). The cast shadow is cut from the sky (`look.sky.groundShadow`
 * on the tile's `--tower-cards-ground-shadow`), so it follows the time of day;
 * `cardToCreditPx(size)` clears the wall and shadow under the card, then leaves a breath.
 * Tapping the card opens the zoom. Under it, on the sky: the designer's name in acp's "Used
 * all the time" label type (`communityCreditSx`, owner 2026-12-10 — no person glyph), the
 * vote plate (`VoteButton` small) and, below that, the Add plate that cycles
 * Add → Added → Using (`DesignLibraryCycleKey`; adding also upvotes). On a LARGE tile the two
 * keys sit side by side instead, vote left, Add right, in their snug 8px-sided cut
 * (communityStyles → `keysSideBySide`, owner 2026-12-10).
 */
const CommunityDesignCard: React.FC<{
    /** The host's look: the sky the tile stands on (CommunityPage → useSkyGroundLook). */
    look: CommunityLook;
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
        () => ({ [GROUND_SHADOW_VAR_NAME]: look.sky.groundShadow }) as React.CSSProperties,
        [look.sky.groundShadow]
    );
    const nightShare = look.sky.nightShare;
    const sideBySide = keysSideBySide(size);
    const keySize = sideBySide ? "smallSnug" : "small";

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

            {/* Credit the designer, not whoever holds the copy that survived dedupe. */}
            <Typography
                className="community-design-card__owner-name"
                noWrap
                sx={{
                    ...communityCreditSx(look.sky),
                    width: "100%",
                    height: CREDIT_LINE_PX,
                    mt: `${cardToCreditPx(size)}px`,
                    mb: `${CREDIT_TO_VOTE_PX}px`,
                }}
            >
                {design.authorName || design.ownerName || "A learner"}
            </Typography>

            {/* Stacked: vote, then Add below the vote plate's detached shadow and the gap.
                Side by side (large): one centred line, the keys `VOTE_BESIDE_ADD_PX` apart.
                Either way communityCellHeight reserves exactly this. */}
            <Box
                className={`community-design-card__keys community-design-card__keys--${sideBySide ? "side-by-side" : "stacked"}`}
                sx={{
                    display: "flex",
                    flexDirection: sideBySide ? "row" : "column",
                    alignItems: sideBySide ? "flex-start" : "center",
                    justifyContent: "center",
                    gap: `${sideBySide ? VOTE_BESIDE_ADD_PX : SMALL_KEY_CAST_PX + VOTE_TO_ADD_PX}px`,
                }}
            >
                <VoteButton design={design} voted={voted} voteDeltas={voteDeltas} language={language} onVoteChange={onVoteChange} nightShare={nightShare} size={keySize} />
                <Box className="community-design-card__library-key" sx={{ display: "flex" }}>
                    <DesignLibraryCycleKey
                        design={design}
                        language={language}
                        voted={voted}
                        onVoteChange={onVoteChange}
                        library={library}
                        onLibraryChange={onLibraryChange}
                        nightShare={nightShare}
                        size={keySize}
                    />
                </Box>
            </Box>
        </Box>
    );
};

export default memo(CommunityDesignCard);
