import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "./iso";

/**
 * usePopUpMotion — the animated numbers of a fixture that rises out of a floor hatch and
 * sinks back into it (IsoHatch's `sink` and `hatch`): the focus lever
 * (useLeverMotion).
 * Layer: page logic; it draws nothing (docs/DECK_TOWER.md § "Floor fixtures").
 *
 *   visible false → true : the hatch's flaps swing down open, THEN the fixture rises out on
 *                          its lift, which stops flush with the floor.
 *   visible true → false : the fixture recedes into the platform, THEN the flaps swing up
 *                          and shut over the hole it left.
 *
 * Each number is its own tween; the visibility sequence is two tweens with the second
 * started by a timer, so a reversal mid-sequence simply retargets whatever is moving.
 * Under prefers-reduced-motion every change jumps — and so does a visibility change made
 * while `instant` is set (the focus lever's first load: it is already there, not arriving).
 */

const HATCH_MS = 260;
const RISE_MS = 460;
const RECEDE_MS = 380;
const SHUT_MS = 320;

export const easeOut = (u: number) => 1 - (1 - u) * (1 - u);
export const easeIn = (u: number) => u * u;
/** Ease-out with a small overshoot past the target — a spring (a lever's stick, the flaps). */
export const easeOutBack = (u: number) => {
    const k = 1.4;
    return 1 + (k + 1) * Math.pow(u - 1, 3) + k * Math.pow(u - 1, 2);
};

/** A number that eases to `target` over `ms` whenever `target` changes; starts AT it. */
export function useTween(target: number, ms: number, ease: (u: number) => number): number {
    const [value, setValue] = useState(target);
    const valueRef = useRef(target);
    useEffect(() => {
        const from = valueRef.current;
        if (from === target) return;
        if (prefersReducedMotion() || ms <= 0) {
            valueRef.current = target;
            setValue(target);
            return;
        }
        const start = performance.now();
        let frame = 0;
        const tick = (now: number) => {
            const u = Math.min(1, (now - start) / ms);
            const next = from + (target - from) * ease(u);
            valueRef.current = u >= 1 ? target : next;
            setValue(valueRef.current);
            if (u < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
        // `ease` and `ms` are fixed per call site; only a new target restarts the tween.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [target]);
    return value;
}

export interface PopUpMotion {
    sink: number;
    hatch: number;
}

export function usePopUpMotion({
    visible,
    instant = false,
}: {
    visible: boolean;
    instant?: boolean;
}): PopUpMotion {
    // The visibility sequence's two targets. The SECOND step of each direction waits for
    // the first to finish (a timer), so the fixture never rises through shut flaps and the
    // flaps never shut on a fixture still standing.
    const [sinkTarget, setSinkTarget] = useState(visible ? 0 : 1);
    const [hatchTarget, setHatchTarget] = useState(visible ? 1 : 0);
    // `instant` is read when `visible` changes, not tracked: it only decides HOW that change plays.
    const jump = useRef(instant);
    jump.current = instant;
    // A skipped visibility change still waiting for its targets to reach the tweens.
    const snap = useRef(false);
    useEffect(() => {
        const skip = prefersReducedMotion() || jump.current;
        if (skip) {
            // The targets set here only reach the tweens on the NEXT render, by which time
            // the caller's `instant` may already be false (the focus lever's first-load
            // jump lasts one render). `snap` carries the jump to that render. Set only when
            // a target actually moves, or nothing would clear it before a later, animated
            // change. (`sinkTarget` / `hatchTarget` are this commit's values.)
            if (sinkTarget !== (visible ? 0 : 1) || hatchTarget !== (visible ? 1 : 0)) snap.current = true;
            setHatchTarget(visible ? 1 : 0);
            setSinkTarget(visible ? 0 : 1);
            return;
        }
        if (visible) {
            setHatchTarget(1);
            const timer = window.setTimeout(() => setSinkTarget(0), HATCH_MS);
            return () => window.clearTimeout(timer);
        }
        setSinkTarget(1);
        const timer = window.setTimeout(() => setHatchTarget(0), RECEDE_MS);
        return () => window.clearTimeout(timer);
        // `sinkTarget` / `hatchTarget` are read only to tell whether a skip moves anything.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [visible]);

    // The rise eases out without overshoot: the lift stops flush with the floor.
    const jumpNow = instant || snap.current;
    const sink = useTween(sinkTarget, jumpNow ? 0 : sinkTarget === 0 ? RISE_MS : RECEDE_MS, sinkTarget === 0 ? easeOut : easeIn);
    const hatch = useTween(hatchTarget, jumpNow ? 0 : hatchTarget === 1 ? HATCH_MS : SHUT_MS, hatchTarget === 1 ? easeOut : easeOutBack);
    // Cleared once the jumped targets have been handed to the tweens (their effects run
    // before this one in the same commit).
    useEffect(() => {
        snap.current = false;
    }, [sinkTarget, hatchTarget]);
    // Put away instantly: report it sunk and shut in this very render, not after the tween's
    // effects catch up.
    if (instant && !visible) return { sink: 1, hatch: 0 };
    return { sink, hatch };
}
