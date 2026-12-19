import { useLayoutEffect, useMemo, useRef, type MutableRefObject } from "react";
import { createPortal } from "react-dom";
import { Box } from "@mui/material";
import { dialogContainer } from "../../../components/overlayHost";
import PawnOuchBubble from "./PawnOuchBubble";
import type { OuchBubble } from "./usePawnOuch";

/**
 * PawnOuchOverlay — the Deck Tower pawns' "ouch" bubbles (docs/DECK_TOWER.md § "The scene" →
 * "Tapping a pawn"), the same bubble and lines as the flp's hint pawn (usePawnOuch,
 * PawnOuchBubble).
 *
 * ── Why an HTML overlay that follows the head ────────────────────────────────
 * The bubble is HTML (PawnOuchBubble: text, a CSS balloon), but the tower's pawns are drawn
 * inside the scene's svg, wander the floor and are seen through a camera that moves (a
 * world pan, the study dive). An svg `foreignObject` would carry the HTML along, but WebKit
 * (the iOS Capacitor shell) mis-places foreignObject content under transformed ancestors.
 * So the bubble lives in a portal at the phone frame (`dialogContainer()`, like PawnLoader),
 * and while one is up a requestAnimationFrame loop reads the speaking pawn's HEAD circle
 * (IsoPawn `headRef`) with `getBoundingClientRect` and moves the bubble's tail tip to just
 * off the head, up and to its right — HintPawn's OUCH_TIP, measured from the screen instead
 * of from fixed geometry. The loop runs only while a bubble is up (a couple of seconds per
 * tap: usePawnOuch → OUCH_TTL_MS), so an idle tower pays nothing.
 *
 * A head that is not on screen (its pawn unmounted, a zero box) hides the bubble.
 *
 * Inert (`pointer-events: none`), so a tap under it still reaches the scene.
 *
 * Layer: feature presentation (src/features/deckTower/pawnOuch). Rendered by
 * DeckTowerPlatform (from inside its svg: a portal's children take the host's HTML
 * namespace). Depends on: components/overlayHost.ts (`dialogContainer`), PawnOuchBubble,
 * usePawnOuch (types).
 */

/**
 * Over the scene, under the footer pill (z 100) and every dialog: a bubble near the floor's
 * front edge must never cover the footer's tabs.
 */
const OUCH_OVERLAY_Z = 90;
/** The tail tip's offset from the head's centre, in head radii, up and right (HintPawn → OUCH_TIP). */
const TIP_FROM_CENTRE = 0.85;

export default function PawnOuchOverlay({
    ouches,
    head,
}: {
    ouches: OuchBubble[];
    /** The speaking pawn's head (IsoPawn `headRef`); null: none has spoken. */
    head: MutableRefObject<SVGCircleElement | null> | null;
}) {
    const host = useMemo(() => dialogContainer(), []);
    const anchorRef = useRef<HTMLDivElement | null>(null);
    const up = ouches.length > 0;

    // Follow the head every frame while a bubble is up. Written straight to the DOM: the
    // pawn moves every frame, and re-rendering for it would be wasted work.
    useLayoutEffect(() => {
        if (!up || !head) return;
        let frame = 0;
        const place = () => {
            const anchor = anchorRef.current;
            const circle = head.current;
            if (anchor) {
                const headBox = circle?.getBoundingClientRect();
                if (!headBox || headBox.width === 0) {
                    anchor.style.visibility = "hidden";
                } else {
                    const hostBox = host.getBoundingClientRect();
                    const r = headBox.width / 2;
                    const x = headBox.left + r + r * TIP_FROM_CENTRE - hostBox.left;
                    const y = headBox.top + r - r * TIP_FROM_CENTRE - hostBox.top;
                    // "visible", not "": clearing the inline value would fall back to the
                    // `visibility: hidden` the anchor's sx starts it with.
                    anchor.style.visibility = "visible";
                    anchor.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
                }
            }
            frame = requestAnimationFrame(place);
        };
        place();
        return () => cancelAnimationFrame(frame);
    }, [up, head, host]);

    if (!up) return null;
    return createPortal(
        <Box
            className="pawn-ouch-overlay"
            sx={{
                position: host === document.body ? "fixed" : "absolute",
                inset: 0,
                overflow: "hidden",
                pointerEvents: "none",
                zIndex: OUCH_OVERLAY_Z,
            }}
        >
            {/* A zero-size box at the tail tip; the bubble sits up and to the right of it. */}
            <Box
                ref={anchorRef}
                className="pawn-ouch-overlay__anchor"
                sx={{ position: "absolute", left: 0, top: 0, width: 0, height: 0, visibility: "hidden" }}
            >
                {ouches.map((ouch) => (
                    <PawnOuchBubble key={ouch.id} line={ouch.line} phase={ouch.phase} />
                ))}
            </Box>
        </Box>,
        host,
    );
}
