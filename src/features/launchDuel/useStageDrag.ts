import { useCallback, useEffect, useRef, useState } from "react";
import { useStagePoint } from "./LaunchStage";
import { TAP_SLOP } from "./launchStyles";

/**
 * Drag one piece (a draft tile or a bench block) with a finger, in stage units
 * (docs/LAUNCH_GAME.md § 2, § 4).
 *
 * The piece stays under the spot it was pressed at, never raised above the finger (owner,
 * 2026-12-19). It is moved imperatively, so a drag re-renders nothing; it springs home when let go,
 * unless the caller hides it. One finger owns the drag: a second touch is ignored. If the piece
 * becomes `disabled` mid-drag (the other player got the tile first, a lock), the drag is dropped.
 *
 * Used by: LaunchDraft.tsx, LaunchBench.tsx.
 */
interface StageDragOptions {
    disabled: boolean;
    onStart?(): void;
    onMove?(point: { x: number; y: number }): void;
    onDrop(point: { x: number; y: number }): void;
    /** Released without moving. Counts as a drop nowhere when omitted. */
    onTap?(): void;
    /** The drag ended with no drop: the touch was lost, or the piece was disabled. */
    onCancel?(): void;
}

export function useStageDrag(options: StageDragOptions) {
    const toPoint = useStagePoint();
    const ref = useRef<HTMLDivElement | null>(null);
    const drag = useRef<{ pointerId: number; from: { x: number; y: number }; moved: boolean } | null>(null);
    const [dragging, setDragging] = useState(false);
    const latest = useRef(options);
    useEffect(() => {
        latest.current = options;
    });

    const finish = useCallback(() => {
        drag.current = null;
        if (ref.current) ref.current.style.transform = "";
        setDragging(false);
    }, []);

    useEffect(() => {
        if (!options.disabled || !drag.current) return;
        finish();
        latest.current.onCancel?.();
    }, [options.disabled, finish]);

    const handlers = {
        onPointerDown: (e: React.PointerEvent) => {
            if (latest.current.disabled || drag.current) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { pointerId: e.pointerId, from: toPoint(e), moved: false };
            setDragging(true);
            latest.current.onStart?.();
        },
        onPointerMove: (e: React.PointerEvent) => {
            const d = drag.current;
            if (!d || d.pointerId !== e.pointerId) return;
            const p = toPoint(e);
            const dx = p.x - d.from.x;
            const dy = p.y - d.from.y;
            if (!d.moved && Math.hypot(dx, dy) < TAP_SLOP) return;
            d.moved = true;
            if (ref.current) ref.current.style.transform = `translate(${dx}px, ${dy}px)`;
            latest.current.onMove?.(p);
        },
        onPointerUp: (e: React.PointerEvent) => {
            const d = drag.current;
            if (!d || d.pointerId !== e.pointerId) return;
            finish();
            const { onTap, onDrop, onCancel } = latest.current;
            if (d.moved) onDrop(toPoint(e));
            else if (onTap) onTap();
            else onCancel?.();
        },
        onPointerCancel: (e: React.PointerEvent) => {
            if (drag.current?.pointerId !== e.pointerId) return;
            finish();
            latest.current.onCancel?.();
        },
    };

    return { ref, dragging, handlers };
}
