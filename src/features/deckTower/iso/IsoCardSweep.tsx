import React, { useMemo } from "react";
import IsoCard from "./IsoCard";
import { CARD_THICKNESS } from "./cardStackMetrics";
import { FLY_MS, SLIDE_MS, preloadRanks, sweepFaceRanks, type CardSweepPlan } from "./cardSweep";
import type { IsoCardWord } from "./IsoCardWordPrint";
import { usePreloadImages } from "./usePreloadImages";
import type { WorldRect } from "./geometry";
import type { IsoSurface } from "./light";
import { useIsoProjector } from "./sceneContext";

/**
 * IsoCardSweep — the cards a SWEEP removes from a stack (cardSweep.ts), on their way into
 * the focus lever (docs/ISO_ART_FRAMEWORK.md § "IsoCardSweep"). The kept runs are drawn
 * by IsoCardRuns from the same plan's `collapse`; this draws only the cards that go,
 * in a layer of its own over everything standing on the floor (DeckTowerPlatform), because
 * on their flight they pass in front of the tower, the pawn and the lever.
 *
 * Each card is one plain IsoCard (no print) drawn where it stands in the column, under three
 * nested CSS animations, so a sweep of hundreds of cards never re-renders while it plays:
 *
 *   slide    translate by the projected +x slide (clear of the tower), ease-out.
 *   fly      translate in a STRAIGHT line from the slid-out spot to the lever, easing in
 *            (it picks up speed, as if sucked in). One easing on both axes, so no curve.
 *   shrink   scale 1 → 0 about the card's centre over the whole flight, so it is at zero
 *            size as it reaches the lever.
 *
 * Before its slide each card sits exactly where the column's card stood (fill-mode both),
 * so mounting it in place of the gaps IsoCardRuns leaves draws the whole tower on frame 0.
 * Remounting restarts the animation; key it per plan.
 *
 * FACES (`faces`, in flight order): only the cards in the air, plus the next to leave, print
 * their real face (cardSweep.ts → `sweepFaceRanks`, moved along by `landed`); the rest stay
 * bare. Each card is its own memoised element whose animated groups never change, so a card
 * gaining or losing its face re-renders only that card and its CSS animations run on. The
 * icons of the cards about to fly are fetched ahead (usePreloadImages).
 */
interface IsoCardSweepProps {
    /** The stack's footprint. */
    rect: WorldRect;
    /** The floor the stack stands on. */
    surface: IsoSurface;
    plan: CardSweepPlan;
    /** Where the cards fly to: the lever's intake point, in world units (IsoLever → `LEVER_INTAKE_Z` above its hatch centre). */
    target: { x: number; y: number; z: number };
    /** What each card prints in flight, in flight order (plan.swept's); null or short = bare cards. */
    faces?: readonly IsoCardWord[] | null;
    /** Cards that have reached the lever so far (moves the face window). */
    landed?: number;
}

/** How far past the tower's right face (world +x) a card slides, beyond its own width. */
const SLIDE_CLEAR = 0.7;

/** The straight flight: starts gently, then shoots into the lever. */
const FLY_EASE = "cubic-bezier(0.45, 0, 0.85, 0.55)";
/** The shrink: steady, a touch slower at first so the card still reads as a card as it leaves. */
const SHRINK_EASE = "cubic-bezier(0.35, 0, 0.75, 1)";

const SWEEP_CSS = `
@keyframes iso-card-sweep-slide { from { transform: translate(0, 0); } to { transform: translate(var(--slide-x), var(--slide-y)); } }
@keyframes iso-card-sweep-fly { from { transform: translate(0, 0); } to { transform: translate(var(--fly-x), var(--fly-y)); } }
@keyframes iso-card-sweep-shrink { from { transform: scale(1); } to { transform: scale(0); } }
.iso-card-sweep__shrink { transform-box: fill-box; transform-origin: center; }
`;

/** One swept card's fixed geometry and timing (worked out once per plan). */
interface SweptCardSpec {
    index: number;
    /** Its place in the flight order (faces[rank]). */
    rank: number;
    z: number;
    vars: React.CSSProperties;
    slideDelayMs: number;
    flyDelayMs: number;
}

/** One swept card: memoised, so only a card whose face comes or goes re-renders. */
const SweptCardView = React.memo(function SweptCardView({ spec, rect, word }: { spec: SweptCardSpec; rect: WorldRect; word?: IsoCardWord }) {
    const fly = spec.flyDelayMs.toFixed(0);
    return (
        <g
            className="iso-card-sweep__slide"
            style={{ ...spec.vars, animation: `iso-card-sweep-slide ${SLIDE_MS}ms cubic-bezier(0.2, 0.7, 0.3, 1) ${spec.slideDelayMs.toFixed(0)}ms both` }}
        >
            <g className="iso-card-sweep__fly" style={{ animation: `iso-card-sweep-fly ${FLY_MS}ms ${FLY_EASE} ${fly}ms both` }}>
                <g className="iso-card-sweep__shrink" style={{ animation: `iso-card-sweep-shrink ${FLY_MS}ms ${SHRINK_EASE} ${fly}ms both` }}>
                    <IsoCard rect={rect} z={spec.z} thickness={CARD_THICKNESS} printOpacity={0} word={word} />
                </g>
            </g>
        </g>
    );
});

const IsoCardSweep: React.FC<IsoCardSweepProps> = ({ rect, surface, plan, target, faces, landed = 0 }) => {
    const proj = useIsoProjector();
    const t = CARD_THICKNESS;

    const specs = useMemo(() => {
        const slide = rect.w + SLIDE_CLEAR;
        const cx = rect.x + rect.w / 2;
        const cy = rect.y + rect.d / 2;
        const goal = proj.project(target.x, target.y, target.z);
        // Bottom to top (the painter's order for one footprint), whatever order they fly in.
        return plan.swept
            .map((c, rank) => ({ c, rank }))
            .sort((a, b) => a.c.index - b.c.index)
            .map(({ c, rank }): SweptCardSpec => {
                const z = surface.z + c.index * t;
                // Per card, not one vector for all: under the tower's perspective camera a
                // world step projects to a different screen step at each height.
                const from = proj.project(cx, cy, z + t / 2);
                const out = proj.project(cx + slide, cy, z + t / 2);
                const vars = {
                    "--slide-x": `${(out.x - from.x).toFixed(2)}px`,
                    "--slide-y": `${(out.y - from.y).toFixed(2)}px`,
                    "--fly-x": `${(goal.x - out.x).toFixed(2)}px`,
                    "--fly-y": `${(goal.y - out.y).toFixed(2)}px`,
                } as React.CSSProperties;
                return { index: c.index, rank, z, vars, slideDelayMs: c.slideDelayMs, flyDelayMs: c.flyDelayMs };
            });
    }, [proj, rect, surface.z, t, plan, target.x, target.y, target.z]);

    const window = sweepFaceRanks(landed);
    const ahead = preloadRanks(window);
    usePreloadImages(faces ? faces.slice(ahead.from, ahead.to).map((f) => f.iconHref) : []);

    return (
        <g className="iso-card-sweep" pointerEvents="none">
            <style>{SWEEP_CSS}</style>
            {specs.map((spec) => (
                <SweptCardView
                    key={spec.index}
                    spec={spec}
                    rect={rect}
                    word={faces && spec.rank >= window.from && spec.rank < window.to ? faces[spec.rank] : undefined}
                />
            ))}
        </g>
    );
};

export default IsoCardSweep;
