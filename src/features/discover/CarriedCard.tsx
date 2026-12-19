import React, { useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import MiniCardSvg from "../../components/MiniCardSvg";
import { MINI_CARD_DIMENSIONS, MINI_CARD_RADIUS_PX } from "../../components/miniCardFace";
import { STOCK_DEPTH } from "../../components/miniCardStock";
import { FLP_CARD_PANEL_RADIUS_RATIO, FLP_CARD_STOCK_INSET_RATIO } from "../../theme/cardStockRatios";
import { COLORS } from "../../theme/colors";
import { HTML_CORNER_EXPONENT, g2RoundedRectPath } from "../../theme/corners";
import type { DiscoverCard } from "../../types";
import { stripParentheses } from "../../utils/definitionUtils";
import { IsoSolid, ISO, faceTransform, prism } from "../deckTower/iso";
import { SORT_BIN_DECK as DECK } from "./SortBinPrint";
import { carriedProjector } from "./carriedTilt";

/**
 * CarriedCard — the card in the learner's hand on acp, at any point of its turn from flat
 * to iso (carriedTilt.ts). Whatever face the dock drew (packCardSize), in the hand it is the
 * `regular` one, the 2–3 card pack's: it eases there from its dock size as it is picked up
 * (`pickup`), and tilts from there. At tilt 0 it stands in for the dock's HTML card, so it wears that
 * card's stock (beige panel, diagonal wall, cast shadow); those fade as it tilts, leaving
 * the plain iso slab a bin's deck shows (SortBins → TopCard).
 *
 * `moveTo` is called on every pointer move. It writes the position straight to the element
 * and re-renders this small component only when the tilt changes — never SortBins or the page.
 *
 * Layer: feature UI. Depended on by SortBins.tsx.
 * Docs: docs/SORT_CARDS_REQUIREMENTS.md § 5.3 (the carried card).
 */
export interface CarriedPose {
    /** The card's face centre, scene px. */
    x: number;
    y: number;
    /** 0 flat → 1 iso (carriedTiltAt). */
    tilt: number;
}

export interface CarriedCardHandle {
    moveTo: (pose: CarriedPose) => void;
}

interface CarriedCardProps {
    card: DiscoverCard;
    /**
     * How the card arrives in the hand: its dock size over the regular size, the grabbed
     * point relative to the card's centre (scene px, at regular size), which the size
     * change is about, and `rise`, how far it climbs from where it lay to its place above
     * the pointer (carriedRaise). Off a bin only the rise applies (scale 1).
     */
    pickup: { scale: number; grabX: number; grabY: number; rise: number };
    /** Where it is as it mounts; later poses arrive through `moveTo`. */
    initialPose: CarriedPose;
    /** The bins' projector unit, and the px per world unit that gives the regular face's size. */
    unit: number;
    flatScale: number;
    /** The slab's height, world units (one deck layer). */
    thickness: number;
    /** The look's cast-shadow tone on the ground. */
    groundShadow: string;
    /** Over a bin: fades out, as the bin's hover ghost takes over. */
    overBin: boolean;
    ref?: React.Ref<CarriedCardHandle>;
}

/** The tilt by which the dock stock's diagonal wall and cast shadow have faded away. */
const STOCK_FADED_AT = 0.5;

/** The face every held card wears: the 2–3 card pack's (user request 2026-12-18). */
const HELD_SIZE = "regular";
const { width, height } = MINI_CARD_DIMENSIONS[HELD_SIZE];
const depth = STOCK_DEPTH[HELD_SIZE];
const tile = g2RoundedRectPath(0, 0, width, height, MINI_CARD_RADIUS_PX[HELD_SIZE], HTML_CORNER_EXPONENT);
const inset = width * FLP_CARD_STOCK_INSET_RATIO;

const CarriedCard = ({ card, pickup, initialPose, unit, flatScale, thickness, groundShadow, overBin, ref }: CarriedCardProps) => {
    const elRef = useRef<SVGGElement>(null);
    const [tilt, setTilt] = useState(initialPose.tilt);
    const place = (pose: CarriedPose) => {
        elRef.current?.setAttribute("transform", `translate(${pose.x.toFixed(2)} ${pose.y.toFixed(2)})`);
    };
    // Mount only: from then on the element's transform belongs to `moveTo`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useLayoutEffect(() => place(initialPose), []);
    useImperativeHandle(ref, () => ({
        moveTo: (pose) => {
            place(pose);
            setTilt(pose.tilt);
        },
    }), []);

    const { slab, face, ground } = useMemo(() => {
        const proj = carriedProjector(tilt, unit, flatScale, { x: DECK.x + DECK.w / 2, y: DECK.y + DECK.d / 2, z: thickness });
        // Card px → world, on a plane of the card.
        const cardPx = `translate(${DECK.x} ${DECK.y}) scale(${DECK.w / width} ${DECK.d / height})`;
        return {
            slab: prism(proj, DECK, 0, thickness),
            face: `${faceTransform(proj, thickness)} ${cardPx}`,
            ground: `${faceTransform(proj, 0)} ${cardPx}`,
        };
    }, [tilt, unit, flatScale, thickness]);

    // The size change and the rise are one CSS animation on its own group, so it runs beside the position
    // and tilt writes. `.sort-bins__carried-pickup` is in SortBins' BIN_CSS.
    const pickupStyle = {
        "--carried-pickup-scale": pickup.scale,
        "--carried-pickup-rise": `${pickup.rise}px`,
        transformOrigin: `${pickup.grabX}px ${pickup.grabY}px`,
    } as React.CSSProperties;
    const stockOpacity = Math.max(0, 1 - tilt / STOCK_FADED_AT);

    return (
        <g ref={elRef} className={overBin ? "sort-bins__carried sort-bins__carried--over-bin" : "sort-bins__carried"}>
            <g className="sort-bins__carried-pickup" style={pickupStyle}>
                {stockOpacity > 0 && (
                    <g className="sort-bins__carried-stock" transform={ground} opacity={stockOpacity}>
                        <path className="sort-bins__carried-shadow" d={tile} transform={`translate(${depth.wall + depth.reach} ${depth.wall + depth.reach})`} fill={groundShadow} />
                        {/* One copy per px, as the HTML stock's box-shadow wall (miniCardStock.ts). */}
                        {Array.from({ length: depth.wall }, (_, i) => (
                            <path key={i} className="sort-bins__carried-wall" d={tile} transform={`translate(${i + 1} ${i + 1})`} fill={COLORS.cardWall} />
                        ))}
                    </g>
                )}
                <IsoSolid className="sort-bins__layer" geometry={slab} material={ISO.card} roundedEdge={ISO.edgeLight} />
                <g className="sort-bins__face" transform={face}>
                    <path className="sort-bins__carried-tile" d={tile} fill={COLORS.cardFace} />
                    {/* The dock card's printed panel; a deck's face has none, so it fades out. */}
                    <path
                        className="sort-bins__carried-panel"
                        d={g2RoundedRectPath(inset, inset, width - 2 * inset, height - 2 * inset, width * FLP_CARD_PANEL_RADIUS_RATIO, HTML_CORNER_EXPONENT)}
                        fill={COLORS.cardBeige}
                        opacity={1 - tilt}
                    />
                    <MiniCardSvg
                        className="sort-bins__face-card"
                        language={card.language}
                        entryKey={card.entryKey}
                        pronunciation={card.pronunciation}
                        definition={stripParentheses(card.definition ?? "")}
                        iconId={card.iconId}
                        background="none"
                        size={HELD_SIZE}
                    />
                </g>
            </g>
        </g>
    );
};

export default CarriedCard;
