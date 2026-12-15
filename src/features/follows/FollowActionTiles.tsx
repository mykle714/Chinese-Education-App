import { BentoTile, toggleTileSx } from "../../components/bento";
import type { RampHue } from "../../theme/colors";
import { playFloatingPlateSquish } from "../../theme/floatingPlate";
import type { FollowView } from "./followView";

/**
 * FollowActionTiles — the Follow tab's Search / Following / Followers tiles
 * (docs/FOLLOW_FEATURE.md § "The action tiles"): the 3-up `compact` bento tiles (hue,
 * ghost glyph, one-word title), acting as a toggle group instead of navigating.
 *
 * Contract: at most one tile selected. Tapping the selected tile deselects it (back to the
 * leaderboard); tapping another moves the selection across. The host (FollowBody) owns
 * the state and the slide; this file only draws it.
 *
 * The selected / dimmed states are the shared toggle-tile system
 * (src/components/bento/toggleTileSx.ts). A tap plays the Community keys' SQUISH
 * (theme/floatingPlate.ts → `playFloatingPlateSquish`: narrower-and-taller, then spring
 * back; user 2026-12-13) — no press while the finger is down.
 * The hues are the ones the Send / Accept / Remove tiles wore before the follow system
 * (blu / grn / red, kept by the user 2026-12-14). They no longer encode valence: none of
 * the three bodies is destructive (Block lives on Followers rows, Unblock in Settings).
 *
 * Layer: feature view (src/features/follows). Rendered by FollowBody, inside its Bento grid.
 */

interface ActionTile {
    view: Exclude<FollowView, "board">;
    title: string;
    hue: RampHue;
    icon: string;
}

const TILES: ActionTile[] = [
    { view: "search", title: "Search", hue: "blu", icon: "person_search" },
    { view: "following", title: "Following", hue: "grn", icon: "how_to_reg" },
    { view: "followers", title: "Followers", hue: "red", icon: "group" },
];

interface FollowActionTilesProps {
    /** The selected view, or "board" when no tile is selected. */
    view: FollowView;
    /** Select a tile, or deselect it when it is the selected one. */
    onToggle: (view: Exclude<FollowView, "board">) => void;
}

/** A fragment, not a wrapper: the tiles are cells of the host's Bento grid. */
function FollowActionTiles({ view, onToggle }: FollowActionTilesProps) {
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
                        onClick={(e) => {
                            // The tap's whole motion: squish the tile, then flip the view.
                            playFloatingPlateSquish(e.currentTarget as HTMLElement);
                            onToggle(tile.view);
                        }}
                        sx={toggleTileSx(view !== "board" && !selected, tile.hue)}
                    />
                );
            })}
        </>
    );
}

export default FollowActionTiles;
