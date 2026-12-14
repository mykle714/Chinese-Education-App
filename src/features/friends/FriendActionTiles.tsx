import { BentoTile, toggleTileSx } from "../../components/bento";
import type { RampHue } from "../../theme/colors";
import { playFloatingPlateSquish } from "../../theme/floatingPlate";
import type { FriendsView } from "./friendsView";

/**
 * FriendActionTiles — the Friends tab's Send / Accept / Remove tiles
 * (docs/FRIENDS_FEATURE.md § "The action tiles"): the 3-up `compact` bento tiles (hue,
 * ghost glyph, one-word title, Accept's alert pin), acting as a toggle group instead of
 * navigating.
 *
 * Contract: at most one tile selected. Tapping the selected tile deselects it (back to the
 * leaderboard); tapping another moves the selection across. The host (FriendsBody) owns
 * the state and the slide; this file only draws it.
 *
 * The selected / dimmed states are the shared toggle-tile system
 * (src/components/bento/toggleTileSx.ts). A tap plays the Community keys' SQUISH
 * (theme/floatingPlate.ts → `playFloatingPlateSquish`: narrower-and-taller, then spring
 * back; user 2026-12-13) — no press while the finger is down.
 * Each tile keeps its action's valence colour (blue neutral, green affirmative, red
 * destructive).
 *
 * Layer: feature view (src/features/friends). Rendered by FriendsBody, inside its Bento grid.
 */

interface ActionTile {
    view: Exclude<FriendsView, "board">;
    title: string;
    hue: RampHue;
    icon: string;
}

const TILES: ActionTile[] = [
    { view: "send", title: "Send", hue: "blu", icon: "send" },
    { view: "accept", title: "Accept", hue: "grn", icon: "mark_email_unread" },
    { view: "remove", title: "Remove", hue: "red", icon: "person_remove" },
];

interface FriendActionTilesProps {
    /** The selected view, or "board" when no tile is selected. */
    view: FriendsView;
    /** Select a tile, or deselect it when it is the selected one. */
    onToggle: (view: Exclude<FriendsView, "board">) => void;
    /** Incoming request count — the Accept tile's alert pin (hidden at 0). */
    incomingCount: number;
}

/** A fragment, not a wrapper: the tiles are cells of the host's Bento grid. */
function FriendActionTiles({ view, onToggle, incomingCount }: FriendActionTilesProps) {
    return (
        <>
            {TILES.map((tile) => {
                const selected = view === tile.view;
                return (
                    <BentoTile
                        key={tile.view}
                        className={`friends-page__action-tile friends-page__${tile.view}-tile${selected ? " friends-page__action-tile--selected" : ""}`}
                        title={tile.title}
                        hue={tile.hue}
                        icon={tile.icon}
                        variant="compact"
                        pin={tile.view === "accept" && incomingCount > 0 ? incomingCount : undefined}
                        pinTone="alert"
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

export default FriendActionTiles;
