import { memo } from "react";
import { IsoCardStack, IsoFloorLabel, IsoPlatform, IsoScene, cardStackMetrics, makeProjector, prism } from "../deckTower/iso";
import { TOWER_DECKS } from "../deckTower/towerDecks";
import { FLOOR_Z, PLATFORM_THICKNESS, TOWER_LAYOUT } from "../deckTower/towerPlatforms";
import { TOWER_WORLDS } from "../deckTower/towerWorlds";
import type { SceneShapes } from "./softShapes";

/**
 * SoftTowerScene — td's platform, tower and deck plate drawn with a given set of shapes
 * (softShapes.ts; features/thickOutlines), from the same iso kit td uses. A still life: no pawn, lever, notebook,
 * weather or time of day, so only the shapes differ between looks.
 *
 * Layer: feature view (src/features/softShapes). Docs: docs/SOFT_SHAPES.md.
 */

/** td's scale (DeckTowerPage `UNIT`), so strokes and edges draw at the size they would there. */
const UNIT = 20;
/** A specimen deck: tall enough to show the walls, short enough to fit one screen with the menu. */
const CARD_COUNT = 40;
/** Room round the scene for the bob and the ground shadow, viewBox px. */
const PAD_PX = 12;
const SHADOW_ROOM_PX = 50;

const proj = makeProjector(UNIT);
const world = TOWER_WORLDS.core;
const deck = TOWER_DECKS["learn-now"];

/** Framed on TODAY's footprints for every look, so switching never moves or rescales the scene. */
const viewBox = (() => {
    const { bodyHeight, topThickness } = cardStackMetrics(CARD_COUNT);
    const slab = prism(proj, TOWER_LAYOUT.platform, -PLATFORM_THICKNESS, FLOOR_Z).bounds;
    const tower = prism(proj, TOWER_LAYOUT.card, FLOOR_Z, FLOOR_Z + bodyHeight + topThickness).bounds;
    const top = Math.min(slab.minY, tower.minY) - PAD_PX;
    return `${slab.minX - PAD_PX} ${top} ${slab.maxX - slab.minX + 2 * PAD_PX} ${slab.maxY + SHADOW_ROOM_PX - top}`;
})();

const SoftTowerScene: React.FC<{ shapes: SceneShapes; className: string }> = ({ shapes, className }) => (
    <IsoScene proj={proj} viewBox={viewBox} outlinePx={shapes.outlinePx} className={className} style={{ width: "100%", display: "block", overflow: "visible" }}>
        <IsoPlatform
            rect={shapes.platform}
            thickness={PLATFORM_THICKNESS}
            fillet={shapes.platformFillet}
            ground={world.ground}
            tone={world.platform}
            floating
            decals={
                <IsoFloorLabel rect={shapes.labelPlate} surface={world.floor} text={deck.label} bandColor={deck.band} wallSteps={deck.plateWallSteps} raised={1} />
            }
        >
            <IsoCardStack
                rect={shapes.card}
                count={CARD_COUNT}
                surface={world.floor}
                label={deck.label}
                bandColor={deck.band}
                cardShape={shapes.cardShape}
            />
        </IsoPlatform>
    </IsoScene>
);

export default memo(SoftTowerScene);
