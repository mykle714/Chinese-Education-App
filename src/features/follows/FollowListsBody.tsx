import { useEffect, useRef, useState } from "react";
import { Box } from "@mui/material";
import SheetSegmentedTabs from "../../components/sheet/SheetSegmentedTabs";
import FollowingBody from "./FollowingBody";
import FollowersBody from "./FollowersBody";
import type { FollowActionBodyProps, FollowListView } from "./followView";
import { readFollowersMark, useNewFollowerCount, type FollowersMark } from "../../hooks/useNewFollowerCount";

/** The sub-tabs, left to right. Index = position on the segmented track. */
const LIST_TABS: readonly { view: FollowListView; label: string; className: string }[] = [
    { view: "following", label: "Following", className: "follow-lists-body__tab follow-lists-body__tab--following" },
    { view: "followers", label: "Followers", className: "follow-lists-body__tab follow-lists-body__tab--followers" },
];

interface FollowListsBodyProps extends FollowActionBodyProps {
    /** Whether the Follow tab is the AccountSheet tab on screen. */
    active: boolean;
}

/**
 * FollowListsBody (docs/FOLLOW_FEATURE.md § "The action tiles") — the Follows tile's body:
 * the Following and Followers lists, which were two tiles of their own until 2026-12-22,
 * behind one SECOND-LEVEL tab selector. The selector is the same sunken segmented track
 * the AccountSheet uses for its own tabs (SheetSegmentedTabs), so the nesting reads as one
 * control family rather than a new widget.
 *
 * Opens on Following. The sub-tab is this body's own state, so it resets each time the
 * Follows tile is re-selected (the body remounts on every view swap). Each list keeps its
 * own load/mutation logic; this file only chooses between them.
 *
 * NEW FOLLOWERS: the Followers sub-tab wears the new-follower count (useNewFollowerCount),
 * and LEAVING it marks them seen (user, 2026-12-24; on arrival until then) — which clears
 * the count here, on the Follows tile, on the AccountSheet's Follow tab and on td's avatar
 * at once (docs/FOLLOW_FEATURE.md § "New-follower notifications"). Leaving = another
 * sub-tab, another tile, another AccountSheet tab (`active` goes false; the pane stays
 * mounted), or closing the sheet.
 *
 * Layer: feature view (src/features/follows). Rendered by FollowBody.
 */
function FollowListsBody({ onChanged, active }: FollowListsBodyProps) {
    const [listIndex, setListIndex] = useState(0);
    const list = LIST_TABS[listIndex]?.view ?? "following";
    const { count: newFollowerCount, markSeen } = useNewFollowerCount();

    // What the list on screen covers, read once per mount of FollowersBody (which loads its
    // list once per mount). Coming back from another sheet tab shows that SAME list, so it
    // must reuse the same mark: a newer one would hide a follower the list doesn't show.
    const followersMarkRef = useRef<Promise<FollowersMark> | null>(null);
    useEffect(() => {
        followersMarkRef.current = list === "followers" ? readFollowersMark() : null;
    }, [list]);

    // Clear on LEAVING: the cleanup runs when the list stops being on screen, for any reason.
    // Declared after the effect above, so the mark is already set when this one reads it.
    const viewingFollowers = active && list === "followers";
    useEffect(() => {
        const mark = followersMarkRef.current;
        if (!viewingFollowers || !mark) return;
        return () => markSeen(mark);
    }, [viewingFollowers, markSeen]);

    return (
        <Box className="follow-lists-body" sx={{ pt: 2 }}>
            <SheetSegmentedTabs
                className="follow-lists-body__tabs"
                tabs={LIST_TABS.map((tab) => ({ ...tab, badge: tab.view === "followers" ? newFollowerCount : 0 }))}
                selected={listIndex}
                onSelect={setListIndex}
            />
            {list === "following" && <FollowingBody onChanged={onChanged} />}
            {list === "followers" && <FollowersBody onChanged={onChanged} />}
        </Box>
    );
}

export default FollowListsBody;
