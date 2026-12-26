import { BentoTile, toggleTileSx } from "../../components/bento";
import { notificationBadgeLabel } from "../../components/notificationBadgeFace";
import type { RampHue } from "../../theme/colors";
import type { FollowView } from "./followView";
import { useNewFollowerCount } from "../../hooks/useNewFollowerCount";

/**
 * FollowActionTiles — the Follow tab's Search / Follows / Leaderboard tiles
 * (docs/FOLLOW_FEATURE.md § "The action tiles"): the 3-up `compact` bento tiles (hue,
 * ghost glyph, one-word title), acting as a radio group instead of navigating.
 *
 * Contract: EXACTLY one tile selected (Leaderboard by default). Tapping another moves the
 * selection across; tapping the selected tile does nothing. The host (FollowBody) owns the
 * state and the slide; this file only draws it.
 *
 * The selected look is the shared toggle-tile ring (src/components/bento/toggleTileSx.ts):
 * an ink border on the selected tile, every tile at its full MID fill, no tap motion
 * (user, 2026-12-22 — it replaced the sibling fade + Community squish).
 * The hues are the ones the Send / Accept / Remove tiles wore before the follow system
 * (blu / grn / red, kept by the user 2026-12-14). They do not encode valence.
 *
 * The Follows tile's pin is the new-follower count (useNewFollowerCount), the sum of its
 * sub-tabs' notifications — today only Followers has any.
 *
 * Layer: feature view (src/features/follows). Rendered by FollowBody, inside its Bento grid.
 */

interface ActionTile {
    view: FollowView;
    title: string;
    hue: RampHue;
    icon: string;
}

const TILES: ActionTile[] = [
    { view: "search", title: "Search", hue: "blu", icon: "person_search" },
    // The old Followers tile's glyph (user, 2026-12-22): this tile holds both lists.
    { view: "follows", title: "Follows", hue: "grn", icon: "group" },
    { view: "board", title: "Leaderboard", hue: "red", icon: "leaderboard" },
];

interface FollowActionTilesProps {
    /** The selected view. */
    view: FollowView;
    /** Select a tile (a no-op for the selected one). */
    onSelect: (view: FollowView) => void;
}

/** A fragment, not a wrapper: the tiles are cells of the host's Bento grid. */
function FollowActionTiles({ view, onSelect }: FollowActionTilesProps) {
    const { count: newFollowerCount } = useNewFollowerCount();
    // Each tile's notification count — a parent wears the sum of its children's.
    const badgeFor = (tile: FollowView) => (tile === "follows" ? newFollowerCount : 0);
    return (
        <>
            {TILES.map((tile) => {
                const selected = view === tile.view;
                return (
                    <BentoTile
                        key={tile.view}
                        className={`follow-page__action-tile follow-page__${tile.view}-tile${selected ? " follow-page__action-tile--selected" : ""}`}
                        title={tile.title}
                        hue={tile.hue}
                        icon={tile.icon}
                        variant="compact"
                        pressed={selected}
                        pin={badgeFor(tile.view) > 0 ? notificationBadgeLabel(badgeFor(tile.view)) : undefined}
                        pinTone="alert"
                        onClick={() => onSelect(tile.view)}
                        sx={toggleTileSx(selected)}
                    />
                );
            })}
        </>
    );
}

export default FollowActionTiles;
