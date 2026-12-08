import { useState } from "react";
import { Button } from "@mui/material";
import Icon from "../../components/Icon";
import { useNotify } from "../../components/notifications/useNotify";
import { addDesign } from "../../cardIcons/designLibraryApi";
import type { CommunityDesign, Language } from "../../types";
import { COLORS, RAMP } from "../../theme/colors";
import type { Tier2Look } from "../../timeOfDay/tier2Look";
import { ADD_DESIGN_HUE, USE_DESIGN_HUE, communityKeySx } from "./communityStyles";
import type { DesignLibraryStatus } from "./designLibraryState";
import { setDesignVote, type VoteChange } from "./designVote";

/**
 * The zoom's two library keys (migration 210, docs/COMMUNITY_PAGE.md § "Design library & use
 * mode"), which replaced the single copy-on-apply key (`ApplyDesignButton`, deleted):
 *
 *   "Add to Designs"         — bookmark the design in the viewer's library. The card editor's
 *                              use tray then offers it for this word. Works whether or not the
 *                              viewer has the card yet (the library is per account).
 *   "Add to Design and use"  — the same, AND link the viewer's card for this word to it, so the
 *                              card renders the design LIVE (its own look kept underneath).
 *                              Disabled until the viewer has the card: neither key adds a card
 *                              (the owner's call, 2026-12-07).
 *
 * Each key LATCHES on its result ("In Designs" / "Using") and stays latched: removing a design
 * happens in the editor's use tray, not here. Nothing to confirm any more — linking never
 * overwrites the learner's own design, which is why the old "Replace your design?" dialog is gone.
 *
 * Either key also UPVOTES the design when the viewer has not voted yet (designVote.ts — the
 * same rule as the tile's Add key, DesignLibraryCycleKey); the vote key can take it back.
 *
 * `status` is the page's session view (designLibraryState.ts), so a reopened zoom is current.
 */
const DesignLibraryKeys: React.FC<{
    look: Tier2Look;
    design: CommunityDesign;
    language: Language;
    status: DesignLibraryStatus;
    onStatusChange: (status: DesignLibraryStatus) => void;
    /** Whether the viewer has voted this design this week — adding upvotes only when not. */
    voted: boolean;
    onVoteChange: VoteChange;
}> = ({ look, design, language, status, onStatusChange, voted, onVoteChange }) => {
    const [pending, setPending] = useState<"add" | "use" | null>(null);
    const { notify } = useNotify();
    // A missing card blocks "…and use" only (the zoom prints why under the keys).
    const canUse = design.inLibrary;

    const run = async (use: boolean) => {
        setPending(use ? "use" : "add");
        try {
            await addDesign({ ownerUserId: design.ownerUserId, entryKey: design.entryKey, language }, use);
            onStatusChange({ inDesigns: true, using: status.using || use });
            // Adding is liking it — but only on the first add, so "…and use" after "Add to
            // Designs" never re-votes a design the viewer has un-voted since.
            if (!status.inDesigns && !voted) void setDesignVote(design, true, language, onVoteChange, "add");
            notify({
                // One id for both keys, so a retry replaces the banner in place.
                id: "community-design-library",
                tone: "success",
                message: use ? "Saved and now on your card!" : "Saved to your Designs",
            });
        } catch {
            notify({ id: "community-design-library", tone: "error", message: "Couldn't save — please try again" });
        } finally {
            setPending(null);
        }
    };

    // Latched / pending keys keep their face at full strength: "In Designs" is a result, not an
    // unavailable control (readerKeySx would fade a disabled key to 45%).
    const keySx = (hue: typeof ADD_DESIGN_HUE, latched: boolean, faded: boolean) => ({
        ...communityKeySx(look, { hue, latched }),
        height: 36,
        px: 1.75,
        whiteSpace: "nowrap",
        "& .MuiButton-startIcon": { mr: 0.75, ml: 0 },
        "&.Mui-disabled": { color: COLORS.onSurface, backgroundColor: RAMP[hue].mid, opacity: faded ? 0.45 : 1 },
    });

    return (
        <>
            <Button
                className="design-library-keys__add"
                disabled={status.inDesigns || pending !== null}
                startIcon={<Icon name={status.inDesigns ? "check" : "bookmark_add"} size={18} color={COLORS.onSurface} />}
                onClick={() => run(false)}
                sx={keySx(ADD_DESIGN_HUE, status.inDesigns, pending === "add")}
            >
                {status.inDesigns ? "In Designs" : "Add to Designs"}
            </Button>
            <Button
                className="design-library-keys__use"
                disabled={status.using || !canUse || pending !== null}
                startIcon={<Icon name={status.using ? "check" : "style"} size={18} color={COLORS.onSurface} />}
                onClick={() => run(true)}
                sx={keySx(USE_DESIGN_HUE, status.using, pending === "use" || (!canUse && !status.using))}
            >
                {status.using ? "Using" : "Add to Design and use"}
            </Button>
        </>
    );
};

export default DesignLibraryKeys;
