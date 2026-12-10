import { useState } from "react";
import { useNotify } from "../../components/notifications/useNotify";
import { addDesign } from "../../cardIcons/designLibraryApi";
import type { CommunityDesign, Language } from "../../types";
import CommunityPlateKey from "./CommunityPlateKey";
import { ADD_DESIGN_HUE, USE_DESIGN_HUE } from "./communityStyles";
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
 * Each key turns ON at its result ("In Designs" / "Using") and stays on (inert): removing a design
 * happens in the editor's use tray, not here. Nothing to confirm any more — linking never
 * overwrites the learner's own design, which is why the old "Replace your design?" dialog is gone.
 *
 * Either key also UPVOTES the design when the viewer has not voted yet (designVote.ts — the
 * same rule as the tile's Add key, DesignLibraryCycleKey); the vote key can take it back.
 *
 * `status` is the page's session view (designLibraryState.ts), so a reopened zoom is current.
 *
 * LOOK (since 2026-12-10): large floating plates (CommunityPlateKey) — cream while not done,
 * on their hue once done (never resting sunk). They stand on the zoom's PAPER toolbar, not the sky, so
 * their cast shadow keeps its day ink at every hour (`nightShare` 0).
 */
const DesignLibraryKeys: React.FC<{
    design: CommunityDesign;
    language: Language;
    status: DesignLibraryStatus;
    onStatusChange: (status: DesignLibraryStatus) => void;
    /** Whether the viewer has voted this design this week — adding upvotes only when not. */
    voted: boolean;
    onVoteChange: VoteChange;
}> = ({ design, language, status, onStatusChange, voted, onVoteChange }) => {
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

    return (
        <>
            <CommunityPlateKey
                className="design-library-keys__add"
                hue={ADD_DESIGN_HUE}
                on={status.inDesigns}
                icon={status.inDesigns ? "check" : "bookmark_add"}
                size="large"
                nightShare={0}
                // Latched for good once in the Designs (removal lives in the editor's use tray).
                locked={status.inDesigns || pending !== null}
                onClick={() => run(false)}
            >
                {status.inDesigns ? "In Designs" : "Add to Designs"}
            </CommunityPlateKey>
            <CommunityPlateKey
                className="design-library-keys__use"
                hue={USE_DESIGN_HUE}
                on={status.using}
                icon={status.using ? "check" : "style"}
                size="large"
                nightShare={0}
                locked={status.using || pending !== null}
                // No card for the word: nothing to link the design to (the zoom says why).
                unavailable={!canUse && !status.using}
                onClick={() => run(true)}
            >
                {status.using ? "Using" : "Add to Design and use"}
            </CommunityPlateKey>
        </>
    );
};

export default DesignLibraryKeys;
