import React, { useMemo } from "react";
import IsoCard from "./IsoCard";
import { CARD_THICKNESS } from "./cardStackMetrics";
import { FLY_MS, launchFaceRanks, preloadRanks, type CardLaunchPlan } from "./cardSweep";
import type { IsoCardWord } from "./IsoCardWordPrint";
import { usePreloadImages } from "./usePreloadImages";
import type { WorldRect } from "./geometry";
import { useIsoProjector } from "./sceneContext";

/**
 * IsoCardLaunch — the focus lever giving its stored cards back (docs/ISO_ART_FRAMEWORK.md
 * § "IsoCardLaunch"): the card sweep (IsoCardSweep) run in reverse. Each card pops out of
 * the lever at zero size and grows to full size as it flies up on a curve, ending in the sky above the tower, past the screen's top edge — where the
 * tower's sky drop then comes from (towerResizes.ts → `SKY_DROP` `launch`).
 *
 * Each card is drawn where it ENDS (full size, up in the sky) under three nested CSS
 * animations that start it at the lever: fly-x / fly-y translate from the lever's offset to
 * 0, and grow scales 0 → 1 about the card's centre. The two axes get different easings,
 * which bends the path into a curve. They are the TIME-REVERSE (cubic-bezier(x1, y1, x2, y2)
 * → cubic-bezier(1 − x2, 1 − y2, 1 − x1, 1 − y1)) of the curved x / y easings the sweep
 * used to fly on; the sweep itself now flies straight into the lever.
 * All CSS. Key it per plan.
 *
 * FACES (`faces`, in launch order): only the cards in the air, plus the next two to leave,
 * print their real face (cardSweep.ts → `launchFaceRanks`, moved along by `launched`); the
 * rest stay bare. As in IsoCardSweep, each card is a memoised element whose animated groups
 * never change, so the window moving re-renders only the cards it adds or drops, and the
 * icons of the next cards are fetched ahead.
 */
interface IsoCardLaunchProps {
    /** The stack's footprint: the cards end centred over it (spread by the plan). */
    rect: WorldRect;
    plan: CardLaunchPlan;
    /** Where the cards come out of: the lever's intake point (hatchGeometry.ts → `LEVER_INTAKE_Z` over its hatch centre). */
    source: { x: number; y: number; z: number };
    /** What each card prints in flight, in launch order; null or short = bare cards. */
    faces?: readonly IsoCardWord[] | null;
    /** Cards that have left the lever so far (moves the face window). */
    launched?: number;
}

/** The curve's x / y easings and the grow (the reverse of IsoCardSweep's shrink), time-reversed (see above). */
const LAUNCH_X_EASE = "cubic-bezier(0.35, 0, 0.5, 1.55)";
const LAUNCH_Y_EASE = "cubic-bezier(0.5, 0, 0.75, 0.5)";
const GROW_EASE = "cubic-bezier(0.25, 0, 0.65, 1)";

const LAUNCH_CSS = `
@keyframes iso-card-launch-fly-x { from { transform: translateX(var(--fly-x)); } to { transform: translateX(0); } }
@keyframes iso-card-launch-fly-y { from { transform: translateY(var(--fly-y)); } to { transform: translateY(0); } }
@keyframes iso-card-launch-grow { from { transform: scale(0); } to { transform: scale(1); } }
.iso-card-launch__grow { transform-box: fill-box; transform-origin: center; }
`;

/** One launched card's fixed end point and timing (worked out once per plan). */
interface LaunchedCardSpec {
    end: WorldRect;
    vars: React.CSSProperties;
    delayMs: number;
}

/** One launched card: memoised, so only a card whose face comes or goes re-renders. */
const LaunchedCardView = React.memo(function LaunchedCardView({ spec, z, word }: { spec: LaunchedCardSpec; z: number; word?: IsoCardWord }) {
    const delay = spec.delayMs.toFixed(0);
    return (
        <g className="iso-card-launch__fly-x" style={{ ...spec.vars, animation: `iso-card-launch-fly-x ${FLY_MS}ms ${LAUNCH_X_EASE} ${delay}ms both` }}>
            <g className="iso-card-launch__fly-y" style={{ animation: `iso-card-launch-fly-y ${FLY_MS}ms ${LAUNCH_Y_EASE} ${delay}ms both` }}>
                <g className="iso-card-launch__grow" style={{ animation: `iso-card-launch-grow ${FLY_MS}ms ${GROW_EASE} ${delay}ms both` }}>
                    <IsoCard rect={spec.end} z={z} thickness={CARD_THICKNESS} printOpacity={0} word={word} />
                </g>
            </g>
        </g>
    );
});

const IsoCardLaunch: React.FC<IsoCardLaunchProps> = ({ rect, plan, source, faces, launched = 0 }) => {
    const proj = useIsoProjector();
    const t = CARD_THICKNESS;

    const specs = useMemo(() => {
        const from = proj.project(source.x, source.y, source.z);
        return plan.launchesMs.map((at, i): LaunchedCardSpec => {
            const { dx, dy } = plan.spread[i];
            const end: WorldRect = { ...rect, x: rect.x + dx, y: rect.y + dy };
            // Per card: under the perspective camera each end point projects differently.
            const centre = proj.project(end.x + end.w / 2, end.y + end.d / 2, plan.skyZ + t / 2);
            const vars = {
                "--fly-x": `${(from.x - centre.x).toFixed(2)}px`,
                "--fly-y": `${(from.y - centre.y).toFixed(2)}px`,
            } as React.CSSProperties;
            return { end, vars, delayMs: at };
        });
    }, [proj, rect, t, plan, source.x, source.y, source.z]);

    const window = launchFaceRanks(launched);
    const ahead = preloadRanks(window);
    usePreloadImages(faces ? faces.slice(ahead.from, ahead.to).map((f) => f.iconHref) : []);

    return (
        <g className="iso-card-launch" pointerEvents="none">
            <style>{LAUNCH_CSS}</style>
            {specs.map((spec, i) => (
                <LaunchedCardView key={i} spec={spec} z={plan.skyZ} word={faces && i >= window.from && i < window.to ? faces[i] : undefined} />
            ))}
        </g>
    );
};

export default IsoCardLaunch;
