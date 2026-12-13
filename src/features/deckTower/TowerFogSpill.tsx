import { forwardRef, memo, type CSSProperties } from "react";
import { IsoFog, IsoLevitate, IsoScene, type FogCloud, type Projector } from "./iso";
import { SLAB_FOOTER_TOTAL_HEIGHT } from "../../components/MobileFooter";

/**
 * TowerFogSpill — the Deck Tower's fog carried on past the platform line, over the top
 * of the cards page (docs/DECK_TOWER.md § Weather → "The fog spills onto the cards page").
 *
 * Layer: page view (deckTower). The fog lives in the tower scene's svg, which sits in the
 * TOWER scroller; that scroller clips at its bottom edge (the platform line), which is
 * also the cards page's top on the pager's track. Without this, rising onto the cards
 * page cut the fog off along that line. This draws the SAME fog plan (`clouds`, planned by
 * the page against a cover that reaches `FOG_SPILL_PX` past the line) a second time, in an
 * svg at the top of the CARDS scroller that continues the scene's viewBox downward:
 *
 *   - Same x frame and scale: the viewBox's x span is the scene's, and the svg is the
 *     pager's full width, as the scene's svg is.
 *   - Its top is the scene's bottom edge (`fromY`), placed `SLAB_FOOTER_TOTAL_HEIGHT` above
 *     the cards page's top, because the tower page ends with that spacer under the scene.
 *     The part above the cards page is clipped away by the cards scroller; the tower page
 *     already shows it.
 *   - `overflow: visible`, so the field's ragged lower edge (clouds run on past the cover)
 *     is never squared off by the svg's own box.
 *   - In step with the scene's copy: the roll and the bob are both on the page's clock
 *     (iso/clockSync.ts), and the bob pauses with the platform's (`bobPaused`).
 *
 * It sits behind the cards page's content (TowerCardsPage is raised over it), so the
 * fog veils only the sky between the title row and the cards, never their text. No fog
 * piercers: the tower never reaches down here. The caller gives it the cards page's own
 * style (the pan's slide and the study's fade) and lists it among a held swipe's movers.
 *
 * Depends on: iso (`IsoScene`, `IsoLevitate`, `IsoFog`), MobileFooter
 * (`SLAB_FOOTER_TOTAL_HEIGHT`). Depended on by: DeckTowerPage.tsx.
 */
interface TowerFogSpillProps {
    /** The page's FIXED view projector (the one the fog was planned against). */
    proj: Projector;
    /** The scene's viewBox x origin and width. */
    minX: number;
    width: number;
    /** The scene's bottom edge (viewBox y) — where this strip's viewBox starts. */
    fromY: number;
    /** How far down the strip's frame reaches, viewBox units (> 0). */
    heightUnits: number;
    /** The fog to draw (the scene's own), or undefined for none. */
    fog?: { opacity: number; clouds: FogCloud[] };
    /** Freeze the bob with the platform's (DeckTowerPlatform `bobPaused`). */
    bobPaused: boolean;
    /** The cards page's style: the pan's slide and the study's fade. */
    style?: CSSProperties;
}

const TowerFogSpill = forwardRef<SVGSVGElement, TowerFogSpillProps>(function TowerFogSpill(
    { proj, minX, width, fromY, heightUnits, fog, bobPaused, style },
    ref
) {
    const h = Math.max(1, heightUnits);
    return (
        <IsoScene
            proj={proj}
            viewBox={`${minX} ${fromY} ${width} ${h}`}
            className="deck-tower-page__fog-spill"
            svgRef={ref}
            style={{
                ...style,
                position: "absolute",
                left: 0,
                top: `calc(-1 * ${SLAB_FOOTER_TOTAL_HEIGHT})`,
                width: "100%",
                aspectRatio: `${width} / ${h}`,
                overflow: "visible",
                pointerEvents: "none",
                display: "block",
            }}
        >
            {/* Always mounted (even with no fog), so its bob starts and pauses alongside the
                platform's; only the fog inside it comes and goes. */}
            <IsoLevitate shadow={null} paused={bobPaused}>
                {fog && fog.opacity > 0 && <IsoFog clouds={fog.clouds} opacity={fog.opacity} />}
            </IsoLevitate>
        </IsoScene>
    );
});

export default memo(TowerFogSpill);
