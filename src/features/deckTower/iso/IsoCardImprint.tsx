import React from "react";
import { faceTransform, flatPath, type WorldRect } from "./geometry";
import { shadowTone, type IsoSurface } from "./light";
import { useIsoProjector } from "./sceneContext";
import IsoText from "./IsoText";
import { FONTS } from "../../../theme/fonts";
import { WEIGHT } from "../../../theme/scale";

/**
 * IsoCardImprint — the imprint a card stack leaves on its floor, printed "0 cards"
 * (docs/ISO_ART_FRAMEWORK.md § "IsoCardImprint").
 *
 * A floor decal, like IsoFloorLabel: the card rect laid flat on `surface` in the floor's
 * tone one shadow step down, its print one step darker again. It is NOT a shadow —
 * nothing casts it — so it does not slide along the light (no IsoShadow); it sits exactly
 * under where the bottom card stands.
 *
 * The caller draws it under the stack whenever the count is known, not only when the deck
 * is empty: the stack covers it, and whatever clears the floor (a collapse to 0, the trap
 * door's fall, an empty deck) reveals it already there.
 *
 * The `retry` variant prints "↻ retry" in the same figure-over-caption layout: the deck's
 * count failed to load (useFlpReadyCounts `failed`), and the footprint is the tap target
 * that re-fetches it (docs/DECK_TOWER.md § "Loading feedback" → "Counts that fail"). Kept
 * to one short word because the caption must fit the card's 4.8-unit width.
 *
 * The `another` variant prints "do another / 30": a focused world's set is spent and more
 * cards are ready, and the footprint is the tap target that deals them (docs/FOCUS_MODE.md
 * § 3a). It reads downward into its number, so its caption sits ABOVE the figure.
 *
 * Used by: DeckTowerPlatform (`decals`).
 */
interface IsoCardImprintProps {
    /** The card's footprint (the stack's `rect`). */
    rect: WorldRect;
    /** The floor it is pressed into. */
    surface: IsoSurface;
    /** What it prints: "0 cards" (the default), or one of the two offers. */
    print?: CardImprintPrint;
}

/**
 * `count` "0 cards"; `retry` "↻ retry" for a failed count; `another` "do another {cards}" for
 * a spent focus set.
 */
export type CardImprintPrint = { variant: "count" } | { variant: "retry" } | { variant: "another"; cards: number };

interface ImprintText {
    figure: string;
    caption: string;
    /** Each line's offset from the card's centre, and the caption's size (world units). */
    figureDy: number;
    captionDy: number;
    captionSize: number;
}

/** Figure over caption, as on a card face. */
const FIGURE_FIRST = { figureDy: -0.85, captionDy: 1.25, captionSize: 1.3 };
/** Caption over figure. "do another" is ten letters on a 4.8-unit card, so it prints smaller. */
const CAPTION_FIRST = { figureDy: 0.75, captionDy: -1.1, captionSize: 0.8 };

function imprintText(print: CardImprintPrint): ImprintText {
    switch (print.variant) {
        case "count":
            return { figure: "0", caption: "cards", ...FIGURE_FIRST };
        case "retry":
            return { figure: "↻", caption: "retry", ...FIGURE_FIRST };
        case "another":
            return { figure: String(print.cards), caption: "do another", ...CAPTION_FIRST };
    }
}

const COUNT_PRINT: CardImprintPrint = { variant: "count" };

const IsoCardImprint: React.FC<IsoCardImprintProps> = ({ rect, surface, print = COUNT_PRINT }) => {
    const text = imprintText(print);
    const proj = useIsoProjector();
    const imprintTone = shadowTone(surface.color);
    const printTone = shadowTone(imprintTone);
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.d / 2;
    return (
        <g className={`iso-card-imprint iso-card-imprint--${print.variant}`}>
            <path className="iso-card-imprint__outline" d={flatPath(proj, rect, surface.z)} fill={imprintTone} />
            {/* A card face's two lines (IsoCard), but the caption is
                far larger: here it is the whole message, not a footnote under the figure. */}
            <g className="iso-card-imprint__print" transform={faceTransform(proj, surface.z, { x: cx, y: cy })} fill={printTone} fontFamily={FONTS.cjk}>
                <IsoText
                    className="iso-card-imprint__figure"
                    x={cx}
                    y={cy + text.figureDy}
                    fontSize={2.1}
                    fontWeight={WEIGHT.bold}
                    textAnchor="middle"
                >
                    {text.figure}
                </IsoText>
                <IsoText
                    className="iso-card-imprint__caption"
                    x={cx}
                    y={cy + text.captionDy}
                    fontSize={text.captionSize}
                    fontWeight={WEIGHT.bold}
                    textAnchor="middle"
                >
                    {text.caption}
                </IsoText>
            </g>
        </g>
    );
};

export default IsoCardImprint;
