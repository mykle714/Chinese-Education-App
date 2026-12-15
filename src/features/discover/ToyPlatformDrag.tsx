import React, { useEffect, useRef } from "react";

/**
 * ToyPlatformDrag — makes one acp sort bin a toy: grab its platform and it follows the
 * finger a little, stiffening the farther it goes (a rubber band), and springs back
 * into place with a small wobble when let go (docs/SORT_CARDS_REQUIREMENTS.md § 5.3
 * "Bins → Toy drag"; user request 2026-12-13).
 *
 * Only an EMPTY bin is a toy: on a bin holding cards a press picks its top card back up
 * (`disabled`; useBinCardMove).
 *
 * Layer: feature UI (`src/features/discover`). Purely cosmetic: it never sorts, never
 * moves the bin's hit-test geometry (SortBins → `SortBinsHitTester` still reads the
 * resting `LAYOUT.origins`, so the offset is visual only),
 * and never re-renders React — the offset is written straight to the <g>'s `transform`
 * attribute, once per pointer move and once per spring frame.
 *
 * Why its own <g>: in SortBins the bin slot's CSS transform owns the page's entrance
 * slide and the bin's own <g> owns the active-hover scale. A third element between
 * them carries the toy offset as an SVG `transform` ATTRIBUTE, so none of the three
 * replaces another.
 *
 * Depends on: nothing app-specific. Depended on by: SortBins.tsx.
 * Referenced by: docs/SORT_CARDS_REQUIREMENTS.md § 5.3.
 */

/**
 * The farthest a platform can ever be pulled, scene (viewBox) units (≈ screen px on a
 * phone, where the scene is ~390 wide). The rubber band approaches it but never reaches it.
 */
const TOY_REACH = 64;
/**
 * The rubber band's starting give: near rest the platform moves this fraction of the
 * finger's travel, and the fraction shrinks the farther it goes. With TOY_REACH 64 a
 * 20px pull moves it ~14, 60px ~29, 150px ~43 (loosened 2026-12-13 from 28 / 0.7).
 */
const TOY_GIVE = 0.9;
/**
 * The spring back (unit mass): STIFFNESS pulls toward rest, DAMPING bleeds speed. Damping
 * ratio 14 / (2·√520) ≈ 0.31, so it overshoots rest and wobbles a couple of times before
 * settling. That wobble is the "toy" feel.
 */
const SPRING_STIFFNESS = 520;
const SPRING_DAMPING = 14;
/** Below both of these (units, units/s) the spring snaps to rest and stops. */
const REST_DISTANCE = 0.05;
const REST_SPEED = 0.5;
/** The spring integrates in steps no longer than this (s), so a dropped frame cannot blow it up. */
const MAX_STEP_S = 1 / 120;

/**
 * The rubber band: maps a raw pull of `distance` units to how far the platform actually
 * moves. Slope TOY_GIVE at 0, flattening toward TOY_REACH, so every extra pixel of
 * finger travel buys less movement: the farther from home, the harder to drag.
 */
function rubberBand(distance: number, reach = TOY_REACH, give = TOY_GIVE): number {
    if (distance <= 0) return 0;
    return reach * (1 - 1 / (1 + (distance * give) / reach));
}

/** rubberBand's inverse: the raw pull that moves the platform `shown` units (< reach). */
function unRubberBand(shown: number, reach = TOY_REACH, give = TOY_GIVE): number {
    const f = Math.min(shown / reach, 0.99);
    return (reach / give) * (1 / (1 - f) - 1);
}

const prefersReducedMotion = () =>
    typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;

interface ToyPlatformDragProps {
    className?: string;
    /**
     * No new tug starts (a wobble already playing finishes). SortBins sets it while the
     * bin holds cards: a press there picks the top card back up instead
     * (useBinCardMove, docs/SORT_CARDS_REQUIREMENTS.md § 5.3 "Moving a sorted card").
     */
    disabled?: boolean;
    children: React.ReactNode;
}

const ToyPlatformDrag: React.FC<ToyPlatformDragProps> = ({ className, disabled = false, children }) => {
    const groupRef = useRef<SVGGElement>(null);
    // All drag/spring state lives in refs: it changes every frame and nothing renders from it.
    const offset = useRef({ x: 0, y: 0 });
    const velocity = useRef({ x: 0, y: 0 });
    // The held pointer: its id, where it went down (screen px), and screen px per scene unit.
    const grab = useRef<{ pointerId: number; startX: number; startY: number; pxPerUnit: number } | null>(null);
    const frame = useRef<number | null>(null);

    const write = () => {
        const { x, y } = offset.current;
        groupRef.current?.setAttribute("transform", x === 0 && y === 0 ? "" : `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
    };
    const stopSpring = () => {
        if (frame.current != null) cancelAnimationFrame(frame.current);
        frame.current = null;
    };
    useEffect(() => stopSpring, []);

    const springBack = () => {
        stopSpring();
        if (prefersReducedMotion()) {
            offset.current = { x: 0, y: 0 };
            write();
            return;
        }
        velocity.current = { x: 0, y: 0 };
        let last = performance.now();
        const tick = (now: number) => {
            let remaining = Math.min((now - last) / 1000, 0.1);
            last = now;
            const o = offset.current;
            const v = velocity.current;
            // Semi-implicit Euler in short sub-steps: stable for this stiffness.
            while (remaining > 0) {
                const dt = Math.min(remaining, MAX_STEP_S);
                v.x += (-SPRING_STIFFNESS * o.x - SPRING_DAMPING * v.x) * dt;
                v.y += (-SPRING_STIFFNESS * o.y - SPRING_DAMPING * v.y) * dt;
                o.x += v.x * dt;
                o.y += v.y * dt;
                remaining -= dt;
            }
            const settled = Math.hypot(o.x, o.y) < REST_DISTANCE && Math.hypot(v.x, v.y) < REST_SPEED;
            if (settled) {
                offset.current = { x: 0, y: 0 };
                frame.current = null;
            } else {
                frame.current = requestAnimationFrame(tick);
            }
            write();
        };
        frame.current = requestAnimationFrame(tick);
    };

    const handlePointerDown = (e: React.PointerEvent<SVGGElement>) => {
        if (disabled || grab.current || (e.pointerType === "mouse" && e.button !== 0)) return;
        const parent = groupRef.current?.parentNode as SVGGraphicsElement | null;
        // Screen px per scene unit (the scene is scaled uniformly, no rotation).
        const pxPerUnit = parent?.getScreenCTM?.()?.a;
        if (!pxPerUnit) return;
        e.stopPropagation();
        stopSpring();
        // Grabbing mid-wobble picks the platform up where it is: the finger's travel
        // continues from the current offset rather than snapping it.
        // So the start point is moved back by the raw pull that rubber-bands to that offset.
        const o = offset.current;
        const shown = Math.hypot(o.x, o.y);
        const back = shown === 0 ? 0 : (unRubberBand(shown) / shown) * pxPerUnit;
        grab.current = { pointerId: e.pointerId, startX: e.clientX - o.x * back, startY: e.clientY - o.y * back, pxPerUnit };
        groupRef.current?.setPointerCapture?.(e.pointerId);
    };
    const handlePointerMove = (e: React.PointerEvent<SVGGElement>) => {
        const g = grab.current;
        if (!g || e.pointerId !== g.pointerId) return;
        const dx = (e.clientX - g.startX) / g.pxPerUnit;
        const dy = (e.clientY - g.startY) / g.pxPerUnit;
        const raw = Math.hypot(dx, dy);
        // Keep the pull's direction; band only its length.
        const scale = raw === 0 ? 0 : rubberBand(raw) / raw;
        offset.current = { x: dx * scale, y: dy * scale };
        write();
    };
    const handlePointerEnd = (e: React.PointerEvent<SVGGElement>) => {
        const g = grab.current;
        if (!g || e.pointerId !== g.pointerId) return;
        grab.current = null;
        groupRef.current?.releasePointerCapture?.(e.pointerId);
        springBack();
    };

    return (
        <g
            ref={groupRef}
            className={className}
            style={{ cursor: "grab", touchAction: "none" }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            onLostPointerCapture={handlePointerEnd}
        >
            {children}
        </g>
    );
};

export default ToyPlatformDrag;
