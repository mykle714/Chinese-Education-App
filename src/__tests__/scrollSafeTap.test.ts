import { createElement, type TouchEvent as ReactTouchEvent } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { useScrollSafeTap, type ScrollSafeTapHandlers } from "../hooks/useScrollSafeTap";

/**
 * useScrollSafeTap (src/hooks/useScrollSafeTap.ts): one action per tap, whether or not the
 * browser sends the trailing `click`. The suite has no DOM, so the hook is rendered once to a
 * string for its handlers, which keep their state in refs.
 */
function handlersFor(onTap: () => void): ScrollSafeTapHandlers {
    let handlers: ScrollSafeTapHandlers | undefined;
    const Probe = () => {
        handlers = useScrollSafeTap(onTap);
        return null;
    };
    renderToString(createElement(Probe));
    return handlers!;
}

/** A touch event at `y` with `fingers` on the screen. */
const touchAt = (y: number, fingers = 1) => {
    const touch = { clientX: 0, clientY: y };
    return { touches: Array(fingers).fill(touch), changedTouches: [touch] } as unknown as ReactTouchEvent;
};

describe("useScrollSafeTap", () => {
    it("fires on touchend with no click (a tap that caught a fling)", () => {
        const onTap = vi.fn();
        const h = handlersFor(onTap);
        h.onTouchStart(touchAt(100));
        h.onTouchEnd(touchAt(102));
        expect(onTap).toHaveBeenCalledTimes(1);
    });

    it("does not depend on pointer events, which iOS cancels mid-fling", () => {
        expect(Object.keys(handlersFor(() => {})).filter((name) => name.startsWith("onPointer"))).toEqual([]);
    });

    it("swallows the trailing click of an ordinary tap", () => {
        const onTap = vi.fn();
        const h = handlersFor(onTap);
        h.onTouchStart(touchAt(100));
        h.onTouchEnd(touchAt(100));
        h.onClick();
        expect(onTap).toHaveBeenCalledTimes(1);
    });

    it("ignores a drag, a cancelled touch and a second finger", () => {
        const onTap = vi.fn();
        const h = handlersFor(onTap);
        h.onTouchStart(touchAt(100));
        h.onTouchEnd(touchAt(140));
        h.onTouchStart(touchAt(100));
        h.onTouchCancel();
        h.onTouchEnd(touchAt(100));
        h.onTouchStart(touchAt(100, 2));
        h.onTouchEnd(touchAt(100));
        expect(onTap).not.toHaveBeenCalled();
    });

    it("still fires on a plain click (mouse, keyboard)", () => {
        const onTap = vi.fn();
        handlersFor(onTap).onClick();
        expect(onTap).toHaveBeenCalledTimes(1);
    });
});
