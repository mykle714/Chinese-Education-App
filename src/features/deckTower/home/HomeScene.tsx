import React, { memo, useMemo, useRef } from "react";
import { BOB_HEIGHT, ISO, IsoScene, cardStackMetrics, prism, type IsoWash, type Projector } from "../iso";
import DeckTowerPlatform from "../DeckTowerPlatform";
import { FLOOR_Z, PLATFORM_THICKNESS, TOWER_LAYOUT } from "../towerPlatforms";
import { TOWER_DECKS } from "../towerDecks";
import type { TowerWorld } from "../towerWorlds";
import type { SwapPawn } from "../useDeckSwap";
import { HOME_EARTH_Z } from "./globeGeometry";

/**
 * HomeScene — the home screen's platform (docs/HOME_SCREEN.md § "The platform").
 *
 * It IS td's platform: the same component (DeckTowerPlatform), the same layout
 * (towerPlatforms.ts → `TOWER_LAYOUT` — the 11 × 11 slab, the plate's spot),
 * the same projector and the same framing, so it stands at exactly the size and on exactly
 * the spot td's platform does (HomeStage pins this svg the way td's scroller pins its scene:
 * full width, its bottom edge on the footer slab's top). Only what stands on it differs:
 * the learner's MAIN-world MASTERED deck as the tower (`masteredCount`; owner, 2026-12-07),
 * with the MASTERED deck plate on the floor (owner, 2026-12-07), both decorative — no tap.
 * No pawn (owner, 2026-12-07), no "0 cards" imprint, no focus lever, no corner fixture. Every card is drawn, as td draws its towers, so a big deck rises far above the
 * screen and the home stage scrolls to climb it (HomeStage § SCROLLING). With no Mastered
 * cards (or before the count arrives) the spot stands empty.
 *
 * It floats over THE GLOBE (HomeGlobe, drawn by HomeStage on a canvas under this svg; owner,
 * 2026-12-08), and casts its ground shadow on it: the platform's `ground` is the globe's sea
 * level (`HOME_EARTH_Z`, td's own ground plane) in the land's colour, so the shadow lands where
 * td's lands on its sky and darkens the land or sea under it (a see-through shadow).
 *
 * The world is the main world lit for the hour (`litWorld(core, light)`); the hour's wash comes
 * from td. No weather: the home is in space (owner, 2026-12-08: "drop weather").
 *
 * WHAT STANDS ON IT LATER. Unlocks are meant to spawn on this platform as the learner
 * progresses; none exist yet and there is deliberately no plumbing (owner, 2026-11-09: "pawn
 * only, no plumbing"). The first one will need a slot in DeckTowerPlatform's obstacle layers
 * (its `layers` / `roam.obstacles` pairing).
 *
 * Layer: feature page view (src/features/deckTower/home). Rendered by HomeStage.
 * Depends on: DeckTowerPlatform.tsx (`plate` / `lever` optional for this caller),
 * towerPlatforms.ts, the iso kit. Docs: docs/HOME_SCREEN.md.
 */

/** World units of sky over the slab's back corner. */
const HEADROOM_Z = 5;

/**
 * How far below the scene's top edge the deck's top stands, svg units: the scene's top is
 * HEADROOM_Z over the higher of the slab and the Mastered tower (`fit` below), so the top of
 * the deck (or of the bare slab, with no cards) is always this far down. HomeStage places the
 * landing pan's first frame by it.
 */
export function homeSceneHeadroom(proj: Projector): number {
    return proj.heightUnit * HEADROOM_Z;
}

/** td's frame, which the home scene shares: the same left edge, width and bottom edge as td's scene. */
export interface HomeSceneFrame {
    /** td's scene viewBox left edge and width (`fitScene` → `minX`, `width`). */
    minX: number;
    width: number;
    /** td's scene viewBox bottom edge (`fitScene` → `maxY`): the platform shadow plus td's bottom margin. */
    maxY: number;
}

interface HomeSceneProps {
    /** td's projector (DeckTowerPage → `proj`). */
    proj: Projector;
    frame: HomeSceneFrame;
    /** The main world, lit for the hour (`litWorld`). */
    world: TowerWorld;
    /** The hour's wash over the platform (`light.wash`). */
    wash: IsoWash;
    /**
     * The core-bar Mastered count summed over ALL languages (DeckTowerPage → `homeTowerCount`:
     * the saved count, then useHomeMasteredCount), drawn as the tower. Undefined while it loads (or failed): no tower, like 0.
     */
    masteredCount?: number;
}

/** No pawn on the home platform (owner, 2026-12-07). */
const HOME_PAWNS: SwapPawn[] = [];

/** The plate on the home floor: the Mastered deck's, decorative (no tap — DeckTowerPlatform `plate`). */
const HOME_PLATE = {
    face: { text: TOWER_DECKS.mastered.label, band: TOWER_DECKS.mastered.band, wallSteps: TOWER_DECKS.mastered.plateWallSteps },
    ariaLabel: TOWER_DECKS.mastered.title,
    busy: false,
};

const HomeScene: React.FC<HomeSceneProps> = ({ proj, frame, world, wash, masteredCount }) => {
    const cards = masteredCount ?? 0;
    // td's left edge, width and bottom edge; only the top is the home's own: HEADROOM_Z over
    // the higher of the slab and the Mastered tower's top (fitScene's tower top, in td).
    const fit = useMemo(() => {
        const slab = prism(proj, TOWER_LAYOUT.platform, -PLATFORM_THICKNESS, BOB_HEIGHT).bounds;
        const metrics = cardStackMetrics(cards);
        const towerTop = BOB_HEIGHT + FLOOR_Z + metrics.bodyHeight + metrics.topThickness;
        const tower = prism(proj, TOWER_LAYOUT.card, FLOOR_Z, towerTop).bounds;
        const minY = Math.min(slab.minY, cards > 0 ? tower.minY : Infinity) - homeSceneHeadroom(proj);
        const height = frame.maxY - minY;
        return { viewBox: `${frame.minX} ${minY} ${frame.width} ${height}`, aspectRatio: `${frame.width} / ${height}` };
    }, [proj, frame.minX, frame.width, frame.maxY, cards]);
    // The platform's shadow falls on the globe's sea level, toned for the land (a see-through
    // shadow darkens whatever is under it, so it reads on the sea too).
    const earthWorld = useMemo<TowerWorld>(() => ({ ...world, ground: { z: HOME_EARTH_Z, color: wash(ISO.land.top) } }), [world, wash]);
    // Where a pawn on the tower's top would stand (DeckTowerPlatform's prop; unused with no pawn).
    const summitSpot = useRef<{ x: number; y: number } | null>(null);

    return (
        <IsoScene
            proj={proj}
            wash={wash}
            viewBox={fit.viewBox}
            className="home-stage__scene"
            // Positioned over the globe's canvas (HomeStage puts it in the same box, at z-index 0).
            style={{ width: "100%", aspectRatio: fit.aspectRatio, display: "block", overflow: "visible", position: "relative", zIndex: 1 }}
        >
            <DeckTowerPlatform
                world={earthWorld}
                hingeAngle={0}
                // Decorative: no `onTap`, so no pointer cursor and not focusable.
                stack={
                    cards > 0
                        ? { count: cards, progress: 1, label: TOWER_DECKS.mastered.label, bandColor: TOWER_DECKS.mastered.band, printOpacity: 1 }
                        : null
                }
                plate={HOME_PLATE}
                showImprint={false}
                stackFalling={false}
                dropPx={0}
                pawns={HOME_PAWNS}
                cardsOnTower={cards}
                towerCountKnown={masteredCount !== undefined}
                summitCards={cards}
                summitHeld={false}
                summitSpot={summitSpot}
                swapOutgoing={false}
            />
        </IsoScene>
    );
};

export default memo(HomeScene);
