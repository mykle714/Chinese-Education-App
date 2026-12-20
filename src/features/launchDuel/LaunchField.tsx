import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { Box } from "@mui/material";
import { COLORS } from "../../theme/colors";
import { INVALID_SHAKE_ANIMATION, INVALID_SHAKE_KEYFRAMES } from "../../theme/invalidShake";
import { LAUNCH_TUNING, launchWordBox, type LaunchWordView } from "../../../server/contracts/launchDuel";
import LaunchWordText from "./LaunchWordText";
import { stagePosition } from "./fieldGeometry";
import { BENCH_TOP, PARTITION_Y, SIDE_HUE, STAGE_WIDTH, TOP_STRIP } from "./launchStyles";

/**
 * LaunchField — both sides, the partition and every word (docs/LAUNCH_GAME.md § 3).
 *
 * React draws the words; their POSITIONS are written straight to the DOM. Each snapshot places
 * every word, and while any of them is moving one animation-frame loop replays the server's paths
 * against the shared clock (`serverNow`). Nothing here decides where a word goes.
 *
 * Reduced motion: a flying word fades in at its landing spot instead of crossing the field.
 *
 * Used by: LaunchBoard.tsx.
 */
interface LaunchFieldProps {
    words: LaunchWordView[];
    serverNow(): number;
    /** The word a held block would drop on. */
    targetId: number | null;
    /** The word of my latest wrong drop; it shakes when `seq` rises and stays red while `locked`. */
    wrong: { seq: number; wordId: number } | null;
    locked: boolean;
    /** The word that crossed the line. */
    losingId: number | null;
}

export default function LaunchField({ words, serverNow, targetId, wrong, locked, losingId }: LaunchFieldProps) {
    const elements = useRef(new Map<number, HTMLDivElement>());
    /** Tilt currently drawn, eased towards the word's landing tilt. */
    const tilts = useRef(new Map<number, number>());
    const frame = useRef(0);
    const latest = useRef(words);

    const place = useCallback((): boolean => {
        const now = serverNow();
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let moving = false;
        for (const word of latest.current) {
            const el = elements.current.get(word.id);
            if (!el) continue;
            const end = word.motion === null ? 0 : word.motion.kind === "fall" ? word.motion.end : word.motion.points[word.motion.points.length - 1].t;
            const active = now < end;
            const { x, y } = stagePosition(word, reduced ? Infinity : now);
            const shown = tilts.current.get(word.id) ?? word.tilt;
            const tilt = reduced || Math.abs(word.tilt - shown) < 0.5 ? word.tilt : shown + (word.tilt - shown) * 0.15;
            tilts.current.set(word.id, tilt);
            el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${tilt}deg)`;
            el.style.opacity = reduced && active ? "0.35" : "1";
            if (active || tilt !== word.tilt) moving = true;
        }
        return moving;
    }, [serverNow]);

    useLayoutEffect(() => {
        latest.current = words;
        const alive = new Set(words.map((w) => w.id));
        for (const id of tilts.current.keys()) if (!alive.has(id)) tilts.current.delete(id);
        cancelAnimationFrame(frame.current);
        const step = () => {
            if (place()) frame.current = requestAnimationFrame(step);
        };
        step();
    }, [words, place]);
    useEffect(() => () => cancelAnimationFrame(frame.current), []);

    return (
        <Box className="launch-field" sx={{ position: "absolute", left: 0, top: TOP_STRIP, width: STAGE_WIDTH, height: BENCH_TOP - TOP_STRIP, overflow: "hidden" }}>
            <Box className="launch-field__their-side" sx={{ position: "absolute", inset: 0, height: LAUNCH_TUNING.sideHeight, backgroundColor: SIDE_HUE.theirs.tint }} />
            <Box className="launch-field__my-side" sx={{ position: "absolute", inset: 0, top: LAUNCH_TUNING.sideHeight, backgroundColor: SIDE_HUE.mine.surface }} />
            <Box className="launch-field__partition" sx={{ position: "absolute", left: 0, right: 0, top: PARTITION_Y - TOP_STRIP - 1, borderTop: `2px dashed ${COLORS.iconColor}` }} />
            {/* Words are placed in stage units; this shifts them into the clipped field. */}
            <Box className="launch-field__words" sx={{ position: "absolute", left: 0, top: -TOP_STRIP, ...INVALID_SHAKE_KEYFRAMES }}>
                {words.map((word) => {
                    const box = launchWordBox(word.text, word.font);
                    const isWrong = wrong?.wordId === word.id;
                    const ring = (isWrong && locked) || losingId === word.id ? COLORS.redMk : targetId === word.id ? COLORS.bluMk : null;
                    return (
                        <Box
                            key={word.id}
                            ref={(el: HTMLDivElement | null) => {
                                if (el) elements.current.set(word.id, el);
                                else elements.current.delete(word.id);
                            }}
                            className={`launch-field__word launch-field__word--${word.side}`}
                            sx={{ position: "absolute", left: 0, top: 0, width: `${box.w}px`, height: `${box.h}px`, willChange: "transform", zIndex: ring ? 2 : 1 }}
                        >
                            {/* Keyed by the wrong drop, so a second one replays the shake. */}
                            <Box key={isWrong ? wrong.seq : 0} className="launch-field__shake" sx={{ animation: isWrong && locked ? INVALID_SHAKE_ANIMATION : "none" }}>
                                <LaunchWordText text={word.text} font={word.font} ring={ring} />
                            </Box>
                        </Box>
                    );
                })}
            </Box>
        </Box>
    );
}
