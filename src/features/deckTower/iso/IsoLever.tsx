import React, { useEffect, useRef } from "react";
import { prefersReducedMotion } from "./skyTraffic";
import IsoHatch from "./IsoHatch";
import IsoSolid from "./IsoSolid";
import { IsoBallSnow, type SnowCover } from "./IsoSnowCap";
import { prism, toPath, type WorldRect } from "./geometry";
import { LEVER_BASE_HEIGHT, LEVER_HOLE } from "./hatchGeometry";
import type { IsoSurface } from "./light";
import type { Material } from "./palette";
import type { PawnEntranceFrame } from "./pawnEntrances";
import { useIsoPalette, useIsoProjector } from "./sceneContext";

/**
 * IsoLever — a floor lever standing in a hatch (docs/ISO_ART_FRAMEWORK.md § "IsoLever").
 *
 * A cream base box, an ink stick pivoting on the base's top centre in the world x–z plane,
 * and a plain ball on its tip (red by default; `knob` recolours it per world). It lives in an IsoHatch — the trapdoor flaps, the lift it
 * stands on, the clip that hides it below the floor and the mid-entrance `air` pose are all
 * the hatch's. Three numbers drive it, all animated by the caller (the Deck Tower's
 * `useLeverMotion`):
 *
 *   pull   0 = at rest, the stick leaning back (tip toward world −x, screen up-left);
 *          1 = pulled toward the viewer (tip toward +x, screen down-right). May overshoot.
 *   sink   IsoHatch `sink`: 0 = risen, 1 = sunk wholly below the floor.
 *   hatch  IsoHatch `hatch`: 0 = flaps shut (drawing nothing), 1 = hanging open.
 *
 * And one count: `flinch`, the cards a focus-on sweep has put into it so far (IsoCardSweep)
 * — each one squashes the lever and jolts its stick.
 *
 * Standing, the leaning ball overhangs the hole's column, which the hatch's clip would cut
 * while the lever is partly sunk — so the stick stands upright while it passes through.
 *
 * Draw it as an obstacle among the platform's standing things (it occludes pawns behind it).
 */

/** The base box: footprint side and height. */
const BASE_SIDE = 0.78;
const BASE_HEIGHT = LEVER_BASE_HEIGHT;
/** The stick, from the base's top centre to the ball's centre. */
const STICK_LENGTH = 1.2;
const STICK_WIDTH = 0.2;
const KNOB_RADIUS = 0.36;
/** The stick's lean at rest and fully pulled, in radians from vertical. */
const REST_LEAN = -0.6;
const PULLED_LEAN = 0.6;
/**
 * The flinch a card's arrival plays (`flinch`): the whole lever squashes down onto its
 * base and springs back, while the stick jolts back toward rest. A new arrival restarts it,
 * so a stream of cards makes the lever shudder for as long as they keep coming.
 */
const FLINCH_MS = 240;
const FLINCH_SQUASH: Keyframe[] = [
    { transform: "scale(1, 1)" },
    { transform: "scale(1.1, 0.84)", offset: 0.22 },
    { transform: "scale(0.96, 1.05)", offset: 0.6 },
    { transform: "scale(1, 1)" },
];
/** The stick's jolt, degrees (negative = back toward rest), about the pivot. */
const FLINCH_JOLT_DEG = -9;
/** How far the lever drops when fully sunk: its whole height and the ball. */
const SINK_DEPTH = BASE_HEIGHT + STICK_LENGTH + KNOB_RADIUS + 0.2;

interface IsoLeverProps {
    /** The hatch's centre on the floor. */
    at: { x: number; y: number };
    /** The floor it stands in. */
    surface: IsoSurface;
    /** The body under the floor, lining its hatch (IsoHatch `inside`). */
    inside?: Material;
    pull: number;
    sink: number;
    hatch: number;
    /** A standing lever's mid-entrance pose (lifted, squashed); omitted = resting on its lift. */
    air?: PawnEntranceFrame;
    /** The ball's colour; omitted = `ISO.leverKnob` (red). A world whose sky is red passes a contrasting one. */
    knob?: string;
    /**
     * Counts the cards that have reached the lever (a focus-on sweep, IsoCardSweep): each
     * time it goes up the lever flinches (`FLINCH_MS`). Undefined or 0: still.
     */
    flinch?: number;
    /**
     * Snow on the ball (IsoBallSnow; docs/TOWER_SNOW.md § "The focus lever") — only the
     * ball holds snow. It rides the ball through every pull, sink and fall. Undefined: bare.
     */
    snow?: SnowCover;
}

const IsoLever: React.FC<IsoLeverProps> = ({ at, surface, inside, pull, sink, hatch, air, knob, flinch = 0, snow }) => {
    const proj = useIsoProjector();
    // The flinch is played with the Web Animations API on two groups, not by re-rendering:
    // arrivals can come every ~55 ms, and each restarts it (the previous one is cancelled so
    // they never stack up).
    const squashRef = useRef<SVGGElement>(null);
    const stickRef = useRef<SVGGElement>(null);
    const flinchAnims = useRef<Animation[]>([]);
    const pivotRef = useRef({ x: 0, y: 0 });
    useEffect(() => {
        if (flinch <= 0 || prefersReducedMotion()) return;
        for (const a of flinchAnims.current) a.cancel();
        const { x, y } = pivotRef.current;
        // The jolt rotates about the pivot, written as translate–rotate–translate in user
        // units so it does not depend on the transform-box's origin.
        const turn = (deg: number) => `translate(${x}px, ${y}px) rotate(${deg}deg) translate(${-x}px, ${-y}px)`;
        flinchAnims.current = [
            squashRef.current?.animate(FLINCH_SQUASH, { duration: FLINCH_MS, easing: "ease-out" }),
            stickRef.current?.animate(
                [{ transform: turn(0) }, { transform: turn(FLINCH_JOLT_DEG), offset: 0.25 }, { transform: turn(FLINCH_JOLT_DEG * -0.35), offset: 0.65 }, { transform: turn(0) }],
                { duration: FLINCH_MS, easing: "ease-out" }
            ),
        ].filter((a): a is Animation => a !== undefined);
    }, [flinch]);
    useEffect(() => () => flinchAnims.current.forEach((a) => a.cancel()), []);
    const palette = useIsoPalette();
    const knobColor = knob ?? palette.leverKnob;
    const base: WorldRect = { x: at.x - BASE_SIDE / 2, y: at.y - BASE_SIDE / 2, w: BASE_SIDE, d: BASE_SIDE, r: 0.12 };

    // The stick leans out past the hole's column (the ball overhangs it by ~0.6 units), so
    // it stands up straight while passing through the hole: fully upright from a third of
    // the way down, so a sinking or rising ball stays inside the clip's column.
    const upright = Math.min(1, Math.max(0, sink * 3));
    const lean = (REST_LEAN + (PULLED_LEAN - REST_LEAN) * pull) * (1 - upright);

    return (
        <IsoHatch
            className="iso-lever"
            at={at}
            w={LEVER_HOLE}
            surface={surface}
            inside={inside}
            sink={sink}
            hatch={hatch}
            sinkDepth={SINK_DEPTH}
            shadowFootprint={base}
            air={air}
        >
            {(standZ) => {
                const baseTop = standZ + BASE_HEIGHT;
                const pivot = proj.project(at.x, at.y, baseTop);
                const tipWorld = { x: at.x + Math.sin(lean) * STICK_LENGTH, z: baseTop + Math.cos(lean) * STICK_LENGTH };
                const tip = proj.project(tipWorld.x, at.y, tipWorld.z);
                // Screen-px sizes at the stick and the knob (`scaleAt`, not `unit`): under the
                // Deck Tower's perspective camera the lever stands far below the view's centre.
                const stickPx = STICK_WIDTH * proj.scaleAt(at.x, at.y, baseTop);
                const knobPx = KNOB_RADIUS * proj.scaleAt(tipWorld.x, at.y, tipWorld.z);
                pivotRef.current = pivot;
                return (
                    // The flinch's squash pivots on the lever's own bottom centre (fill-box).
                    <g ref={squashRef} className="iso-lever__flinch" style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}>
                        <IsoSolid className="iso-lever__base" geometry={prism(proj, base, standZ, baseTop)} material={palette.leverBase} roundedEdge={palette.edgeLight} />
                        {/* The slot the stick pivots in, cut into the base's top. */}
                        <path
                            className="iso-lever__slot"
                            d={toPath([
                                proj.project(at.x - BASE_SIDE * 0.3, at.y - STICK_WIDTH * 0.9, baseTop),
                                proj.project(at.x + BASE_SIDE * 0.3, at.y - STICK_WIDTH * 0.9, baseTop),
                                proj.project(at.x + BASE_SIDE * 0.3, at.y + STICK_WIDTH * 0.9, baseTop),
                                proj.project(at.x - BASE_SIDE * 0.3, at.y + STICK_WIDTH * 0.9, baseTop),
                            ])}
                            fill={palette.ink}
                            opacity={0.55}
                        />
                        <g ref={stickRef} className="iso-lever__flinch-stick" style={{ transformBox: "view-box", transformOrigin: "0 0" }}>
                        <line
                            className="iso-lever__stick"
                            x1={pivot.x}
                            y1={pivot.y}
                            x2={tip.x}
                            y2={tip.y}
                            stroke={palette.ink}
                            strokeWidth={stickPx}
                            strokeLinecap="round"
                        />
                        {/* The knob: a plain ball in the world's knob colour. */}
                        <circle className="iso-lever__knob" cx={tip.x} cy={tip.y} r={knobPx} fill={knobColor} />
                        {snow && <IsoBallSnow cx={tip.x} cy={tip.y} r={knobPx} cover={snow} />}
                        </g>
                    </g>
                );
            }}
        </IsoHatch>
    );
};

export default IsoLever;
