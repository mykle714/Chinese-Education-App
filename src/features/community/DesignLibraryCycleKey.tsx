import { useState } from "react";
import { Button } from "@mui/material";
import Icon from "../../components/Icon";
import { useNotify } from "../../components/notifications/useNotify";
import { addDesign, removeDesign } from "../../cardIcons/designLibraryApi";
import type { CommunityDesign, Language } from "../../types";
import { COLORS, RAMP } from "../../theme/colors";
import type { Tier2Look } from "../../timeOfDay/tier2Look";
import { ADD_DESIGN_HUE, USE_DESIGN_HUE, communityKeySx } from "./communityStyles";
import { libraryStatus, type DesignLibraryState, type DesignLibraryStatus } from "./designLibraryState";
import { designKey } from "../../types";
import { setDesignVote, type VoteChange } from "./designVote";

type CycleState = "add" | "added" | "using";

const stateOf = (status: DesignLibraryStatus): CycleState =>
    status.using ? "using" : status.inDesigns ? "added" : "add";

/**
 * The tile's design-library key (docs/COMMUNITY_PAGE.md § Interactions), under the vote key on
 * every Community tile (CommunityDesignCard). One key that CYCLES through three states, each
 * tap moving to the next (owner 2026-12-07):
 *
 *   Add    → Added   `addDesign(use: false)` — saved to the viewer's Designs. Also UPVOTES the
 *                    design if the viewer has not voted yet (designVote.ts); the vote key can
 *                    take that vote back on its own.
 *   Added  → Using   `addDesign(use: true)` — the viewer's card for the word now wears it.
 *                    Skipped when the viewer has no card for the word (`design.inLibrary`
 *                    false — nothing to link): Added goes straight back to Add.
 *   Using  → Add     `removeDesign` — out of the Designs; the server also unlinks the card,
 *                    which falls back to its own look. Also takes back the upvote the Add
 *                    step cast — but only if it is still that step's vote: one the viewer
 *                    cast, or un-voted and re-cast, by hand stays (designLibraryState.ts →
 *                    `autoVotedKeys`; owner 2026-12-07).
 *
 * LOOK: a small Reader half keycap, the vote key's size. Add = neutral, raised on its lip (the
 * look's surface); Added = latched on the green "Add to Designs" face (`ADD_DESIGN_HUE`);
 * Using = latched on the purple "…and use" face (`USE_DESIGN_HUE`) — the zoom's two
 * library keys' colours (DesignLibraryKeys), so the tile and the zoom agree.
 *
 * STATE: the page's session store (designLibraryState.ts) when the host keeps one, so the
 * tile, its duplicates in other rows and the zoom stay in step; a local mirror otherwise (the
 * unreachable profile grid). Each tap waits for the server before it moves on — unlike the
 * vote, a library change can be refused (no card, flag off), and an optimistic "Using" that
 * snaps back would be the wrong promise.
 */
const DesignLibraryCycleKey: React.FC<{
    look: Tier2Look;
    design: CommunityDesign;
    language: Language;
    /** Whether the viewer has voted this design this week — Add upvotes only when not. */
    voted: boolean;
    onVoteChange: VoteChange;
    library?: DesignLibraryState;
    onLibraryChange?: (design: CommunityDesign, status: DesignLibraryStatus) => void;
}> = ({ look, design, language, voted, onVoteChange, library, onLibraryChange }) => {
    const [localStatus, setLocalStatus] = useState<DesignLibraryStatus | null>(null);
    const [pending, setPending] = useState(false);
    // Without a page store, remember the add's own vote locally (cleared on undo). The page
    // store also sees the viewer's manual re-votes; this fallback cannot, which only matters
    // on the unreachable profile grid.
    const [localAutoVote, setLocalAutoVote] = useState(false);
    const autoVoted = library ? library.autoVotedKeys.has(designKey(design)) : localAutoVote;
    const { notify } = useNotify();
    // The page's store wins when there is one: a change made in the zoom shows here too.
    const status = onLibraryChange ? libraryStatus(design, library) : (localStatus ?? libraryStatus(design));
    const state = stateOf(status);

    const cycle = async (e: React.MouseEvent) => {
        e.stopPropagation(); // the tile's card opens the zoom; this key must not
        if (pending) return;
        setPending(true);
        const key = { ownerUserId: design.ownerUserId, entryKey: design.entryKey, language };
        // Added → Using needs the viewer's own card for the word; without one, Added → Add.
        const next: DesignLibraryStatus =
            state === "add" ? { inDesigns: true, using: false }
            : state === "added" && design.inLibrary ? { inDesigns: true, using: true }
            : { inDesigns: false, using: false };
        try {
            if (next.inDesigns) await addDesign(key, next.using);
            else await removeDesign(key);
            setLocalStatus(next);
            onLibraryChange?.(design, next);
            // Adding is liking it: upvote on the Add step only, and only if not voted already.
            // Fire-and-forget — setDesignVote reverts itself on failure.
            if (state === "add" && !voted) {
                setLocalAutoVote(true);
                void setDesignVote(design, true, language, onVoteChange, "add");
            }
            // Back to Add: take back the add's own upvote, never one the viewer cast by hand.
            if (!next.inDesigns && voted && autoVoted) {
                setLocalAutoVote(false);
                void setDesignVote(design, false, language, onVoteChange, "add");
            }
        } catch {
            notify({ id: "community-design-library", tone: "error", message: "Couldn't update your Designs — please try again" });
        } finally {
            setPending(false);
        }
    };

    const hue = state === "using" ? USE_DESIGN_HUE : state === "added" ? ADD_DESIGN_HUE : undefined;
    // A latched key is a pastel (ink text by day and night); the neutral one takes the look's ink.
    const ink = hue ? COLORS.onSurface : look.ink;
    const face = hue ? RAMP[hue].mid : look.surface;
    const label = state === "using" ? "Using" : state === "added" ? "Added" : "Add";
    const icon = state === "using" ? "style" : state === "added" ? "check" : "bookmark_add";
    const ariaLabel =
        state === "using" ? "Using this design — tap to remove it from your Designs"
        : state === "added" ? (design.inLibrary ? "In your Designs — tap to use it on your card" : "In your Designs — tap to remove it")
        : "Add this design to your Designs";

    return (
        <Button
            className={`design-library-cycle-key design-library-cycle-key--${state}`}
            onClick={cycle}
            disabled={pending}
            aria-label={ariaLabel}
            startIcon={<Icon name={icon} size={14} color={ink} />}
            sx={{
                ...communityKeySx(look, { hue, latched: hue !== undefined }),
                // The vote key's small size (VoteButton `small`), so the two stack as a pair.
                height: 26,
                px: 1.25,
                whiteSpace: "nowrap",
                "& .MuiButton-startIcon": { mr: 0.5, ml: 0 },
                // `pending` only blocks double-taps: keep the face at full strength meanwhile.
                "&.Mui-disabled": { color: ink, backgroundColor: face, opacity: 1 },
            }}
        >
            {label}
        </Button>
    );
};

export default DesignLibraryCycleKey;
