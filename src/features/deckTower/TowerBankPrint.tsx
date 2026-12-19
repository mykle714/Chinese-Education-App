import React, { useLayoutEffect, useRef, useState } from "react";
import { faceTransform, INK_CENTRE_DY, shadowTone, type IsoSurface } from "./iso";
import { useIsoProjector, useIsoWash } from "./iso/sceneContext";
import type { BankPrintSpot } from "./towerPlatforms";
import { useFontLoadEpoch } from "../../hooks/useFontLoadEpoch";
import { useBankingAnchorRef } from "../../minutePoints/dailyBanking/DailyBankingContext";
import { FILLED_FLAME_GLYPH, FLAME_GLYPH_BOX, FLAME_INK_X } from "../../minutePoints/flameGlyph";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { WEIGHT } from "../../theme/scale";
import { formatMinutesAsDuration, minutesAsDurationParts } from "../../utils/formatDuration";

/**
 * TowerBankPrint — the learner's banked minutes ("🔥 21h 24m") printed flat on
 * the platform's floor, right of the tower (docs/DECK_TOWER.md § "The minute bank on the floor").
 * It reads along world −y, up-right on screen.
 *
 * The SAME figure in the same format as the AccountSheet's BankBanner: the flame, big digits
 * and half-size secondary-ink unit letters, on the y-w-d-h-m ladder. Its proportions below are
 * BankBanner's px over its 48px digits, but for a bigger flame. (The banner's "today" pill is
 * not drawn here.) The FACE is the platform's, not the banner's: 975 Maru SC (`FONTS.cjk`),
 * digits in the bold the stage synthesises (towerType.ts) and units in Maru's one real
 * weight. Synthesised bold has no spacing of its own and read as loosely kerned, so the
 * digits are tracked in by `DIGIT_TRACKING`. Colours go through the scene's wash, so it dims with the floor at night.
 *
 * Part of the floor: pawns walk over it, and it is drawn twice — lit, and `shaded` inside a
 * pawn's shadow (DeckTowerPlatform → `floorDecalsShaded`), which is an opaque patch that
 * would otherwise paint it out.
 *
 * Flame + figure are centred TOGETHER, so the text is measured (again when a web font
 * lands) and hidden until it is; a figure too long for its spot shrinks to fit.
 *
 * It is also the embers' launch point in the daily banking run (the `flame` anchor,
 * docs/DAILY_MINUTE_BANKING.md § 3): td's header has no flame. The figure holds still through
 * the run, because yesterday is already in it.
 *
 * Layer: page view (feature module `src/features/deckTower`); the number is handed in.
 * Depended on by: DeckTowerPlatform.tsx (IsoPlatform `decals`, IsoPawn `decals`).
 */

/** Digit size in world units at `spot.scale` 1. */
const FONT_SIZE = 1.8;
/** The flame's box; its ink is ~0.8 of that, so it stands a little taller than the digits (BankBanner's is 40/48). */
const FLAME_SIZE = 1.1 * FONT_SIZE;
const FLAME_SCALE = FLAME_SIZE / FLAME_GLYPH_BOX;
/** The flame is laid out by its INK, not its box, whose empty sides read as a wide gap. */
const FLAME_INK_WIDTH = (FLAME_INK_X.right - FLAME_INK_X.left) * FLAME_SCALE;
/** From the flame's visible edge to the first digit. */
const FLAME_GAP = 0.05 * FONT_SIZE;
/** BankBanner's 24px units, over its 48px digits. */
const UNIT_FONT_SIZE = (24 / 48) * FONT_SIZE;
/** Letter-spacing on the bold digits (world units; -0.05em). More negative = tighter. */
const DIGIT_TRACKING = -0.05 * FONT_SIZE;
/** Space added before a unit letter. The first 0.05em only undoes the last digit's tracking. */
const UNIT_GAP = 0.1 * FONT_SIZE;

interface TowerBankPrintProps {
    /** Minutes banked through the end of yesterday (useBankedMinutes). */
    minutes: number;
    /** Where it lies (TOWER_LAYOUT.bankPrint). */
    spot: BankPrintSpot;
    /** The floor it is printed on. */
    surface: IsoSurface;
    /** Draw it as it looks in a shadow: a silent copy, not the embers' anchor. */
    shaded?: boolean;
}

const TowerBankPrint: React.FC<TowerBankPrintProps> = ({ minutes, spot, surface, shaded = false }) => {
    const proj = useIsoProjector();
    const wash = useIsoWash();
    const ink = (hex: string) => (shaded ? shadowTone(wash(hex)) : wash(hex));
    const flameAnchorRef = useBankingAnchorRef("flame");
    const textRef = useRef<SVGTextElement>(null);
    const [textWidth, setTextWidth] = useState(0);
    const fontEpoch = useFontLoadEpoch();

    // getBBox, not getComputedTextLength: it is the laid-out extent in every engine. It is in the text's own units, so the floor's skew is not in it.
    useLayoutEffect(() => {
        setTextWidth(textRef.current?.getBBox().width ?? 0);
    }, [minutes, fontEpoch]);

    const width = FLAME_INK_WIDTH + FLAME_GAP + textWidth;
    const fit = Math.min(spot.scale, spot.maxWidth / width);
    const left = -width / 2;

    return (
        <g
            className={shaded ? "tower-bank-print tower-bank-print--shaded" : "tower-bank-print"}
            role={shaded ? undefined : "img"}
            aria-hidden={shaded || undefined}
            aria-label={shaded ? undefined : `${formatMinutesAsDuration(minutes, { weeks: true, years: true })} banked`}
            transform={`${faceTransform(proj, surface.z, spot.at)} translate(${spot.at.x} ${spot.at.y}) rotate(-90) scale(${fit.toFixed(4)})`}
            visibility={textWidth > 0 ? undefined : "hidden"}
            pointerEvents="none"
        >
            <g
                ref={shaded ? undefined : flameAnchorRef}
                className="tower-bank-print__flame"
                // The glyph's box spans y −960..0, so dropping it half its size centres it on y = 0.
                transform={`translate(${(left - FLAME_INK_X.left * FLAME_SCALE).toFixed(4)} ${FLAME_SIZE / 2}) scale(${FLAME_SCALE})`}
            >
                <path
                    className="tower-bank-print__flame-glyph"
                    d={FILLED_FLAME_GLYPH}
                    fill={ink(COLORS.fireActive)}
                />
            </g>
            <text
                ref={textRef}
                className="tower-bank-print__value"
                x={left + FLAME_INK_WIDTH + FLAME_GAP}
                y={0}
                // Centres the digits' ink on y = 0 (IsoText has the measurement).
                dy={INK_CENTRE_DY}
                fontFamily={FONTS.cjk}
                fontSize={FONT_SIZE}
                fontWeight={WEIGHT.bold}
                letterSpacing={DIGIT_TRACKING}
                fill={ink(COLORS.onSurface)}
            >
                {minutesAsDurationParts(minutes, { weeks: true, years: true }).map(({ value, unit }, index) => (
                    <tspan key={unit} className="tower-bank-print__part">
                        {index > 0 && " "}
                        {value}
                        <tspan
                            className="tower-bank-print__unit"
                            dx={UNIT_GAP}
                            fontSize={UNIT_FONT_SIZE}
                            fontWeight={WEIGHT.regular}
                            letterSpacing={0}
                            fill={ink(COLORS.textSecondary)}
                        >
                            {unit}
                        </tspan>
                    </tspan>
                ))}
            </text>
        </g>
    );
};

export default TowerBankPrint;
