import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from "react";
import { Box, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";
import { keyframes } from "@mui/system";
import MonthlyCalendar from "../components/MonthlyCalendar";
import StickerArt from "./StickerArt";
import { useBlockEdgeSwipe } from "../hooks/useBlockEdgeSwipe";
import { prefersReducedMotion } from "../utils/pageTransition";
import { COLORS } from "../theme/colors";
import { FONTS } from "../theme/fonts";
import { SIZE, WEIGHT } from "../theme/scale";
import { SAFE_TOP } from "../theme/safeArea";
import { STICKER_PLACEMENT } from "../../server/contracts/stickers";
import { placeSticker, type PendingSticker, type PlacedSticker } from "../api/stickers";
import { applyPlacedSticker, useMonthStickers } from "./stickerStore";
import { STICKER_ERASE_MS, STICKER_PLACE_MS, type StickerAnimation } from "./stickerArt";

/**
 * StickerScene — the full-frame scene in which the learner places earned stickers on their
 * calendar (docs/CALENDAR_STICKERS.md § 4).
 *
 *   offstage the first frame: board off to the right, scrim clear (a start state to animate from)
 *   enter    the board slides in from the right over a scrim
 *   zoomIn   the view zooms onto the sticker's day cell (the day it was EARNED on, not
 *            today); a large faded border (a radial fade to the paper ground) keeps the
 *            zoomed board from filling the screen
 *   erase    (an upgrade only) the old tier peels off
 *   place    "Touch to place your sticker!" with the sticker drawn beside the text. A
 *            touch-DOWN places it (owner, 2026-12-12 — not on release):
 *              • one finger: at the touch, `DEFAULT_SIZE` cell-widths, a random tilt
 *                within ±`RANDOM_ANGLE_BOUND_DEG`
 *              • two fingers: at their MIDPOINT, tilted along the line between them,
 *                sized by their spread
 *            A placement point outside the day's cell is ignored.
 *   cheer    a canned exclamation pops by the sticker; then the next pending sticker
 *            (zoom out → zoomIn on its day), or
 *   zoomOut  back to the whole board, then
 *   rest     the board waits, with a hint under it (owner, 2026-12-12):
 *              • a tap OFF the board closes the scene (→ leaving)
 *              • a tap on a day cell zooms into that day (→ inspect)
 *   inspect  zoomed into the tapped day, to look at its stickers; a tap anywhere zooms
 *            back out (→ zoomOut → rest)
 *   leaving  the board slides off to the left and the scrim clears
 *
 * REST TAPS ARE CLICKS (on release), unlike placement: the scene unmounts `FLY_OFF_MS` after
 * a close, and a close on touch-down would let a long press release onto the app beneath.
 *
 * ONE FINGER WAITS A BEAT: a two-finger touch never lands both fingers in the same frame,
 * so a lone touch waits `SECOND_FINGER_GRACE_MS` for a second one before placing. A finger
 * that LIFTS during the wait places right then: a quick tap is often shorter than the grace.
 * A mouse or pen places at once.
 *
 * Placements are written as they happen (`POST /api/stickers/place`); the scene shows the
 * sticker optimistically and only takes it back if the server refuses it.
 *
 * LAYER: client feature component (src/stickers). Mounted by StickerSceneHost, which owns
 * WHEN it plays; this component owns only the scene itself.
 */

/** Canned cheers (owner, 2026-12-12). */
const CHEERS = ["success!!", "Congrats!!", "yay!!", "hurray!!", "let's go!!"] as const;

const SLIDE_MS = 460;
const ZOOM_MS = 720;
/** How long the cheer holds before the scene moves on. */
const CHEER_HOLD_MS = 1500;
const FLY_OFF_MS = 320;
/** See ONE FINGER WAITS A BEAT. */
const SECOND_FINGER_GRACE_MS = 90;
/** The zoomed day cell's width as a share of the scene's width. */
const ZOOM_CELL_SHARE = 0.46;
/** The furthest the board is ever magnified, however small its cells. */
const MAX_ZOOM_SCALE = 6;
/** The faded border: clear out to this many zoomed cell-widths from the cell's centre… */
const FADE_CLEAR_CELLS = 0.95;
/** …and fully faded to the paper ground by this many. */
const FADE_FULL_CELLS = 1.75;
/** The scene sits above sheets (1200s) and the Beginner Keyboard (1300), under notifications (2000). */
const SCENE_Z = 1500;

type Stage = "offstage" | "enter" | "zoomIn" | "erase" | "place" | "cheer" | "zoomOut" | "rest" | "inspect" | "leaving";

interface Zoom {
    scale: number;
    tx: number;
    ty: number;
    /** The zoomed cell's centre and width in scene px, for the faded border. */
    cx: number;
    cy: number;
    cellPx: number;
}

interface Cheer {
    text: string;
    /** Scene px. */
    x: number;
    y: number;
    tilt: number;
    key: number;
}

/** Eight white offsets: a 2px keyline round the cheer's glyphs. */
const CHEER_KEYLINE = [[2, 0], [-2, 0], [0, 2], [0, -2], [1.5, 1.5], [-1.5, 1.5], [1.5, -1.5], [-1.5, -1.5]]
    .map(([x, y]) => `${x}px ${y}px 0 ${COLORS.white}`)
    .join(", ");

const POP = keyframes`
    0%   { transform: translate(-50%, -50%) scale(0.4); opacity: 0; }
    35%  { transform: translate(-50%, -120%) scale(1.12); opacity: 1; }
    100% { transform: translate(-50%, -150%) scale(1); opacity: 1; }
`;

/** How far the board is magnified so a cell `cellWidth` px wide fills its share of the scene. */
const zoomScaleFor = (sceneWidth: number, cellWidth: number): number =>
    Math.min(MAX_ZOOM_SCALE, (sceneWidth * ZOOM_CELL_SHARE) / cellWidth);

const pick = <T,>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)];

/** Normalise a line's angle to (−90°, 90°], so two fingers never turn a sticker upside down. */
function lineAngleDeg(ax: number, ay: number, bx: number, by: number): number {
    let deg = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
    if (deg > 90) deg -= 180;
    if (deg <= -90) deg += 180;
    return deg;
}

interface StickerSceneProps {
    language: string;
    /** Every sticker to place in this scene, oldest day first (owner: one scene for all). */
    pending: readonly PendingSticker[];
    /** The board was put away: unmount the scene. */
    onDone: () => void;
    /**
     * Test rehearsal (td's "🔥 Sticker" tester chip): placements stay local and are never sent to the
     * server, so they vanish with the scene. See StickerSceneHost's header.
     */
    rehearsal?: boolean;
}

export default function StickerScene({ language, pending, onDone, rehearsal = false }: StickerSceneProps) {
    useBlockEdgeSwipe(true);
    const reduced = useMemo(prefersReducedMotion, []);
    const ms = (n: number) => (reduced ? 1 : n);

    const rootRef = useRef<HTMLDivElement | null>(null);
    const zoomRef = useRef<HTMLDivElement | null>(null);

    const [stage, setStage] = useState<Stage>("offstage");
    const [index, setIndex] = useState(0);
    const current = pending[Math.min(index, pending.length - 1)];
    const yearMonth = current.streakDate.slice(0, 7);
    const day = Number(current.streakDate.slice(8, 10));

    const [zoom, setZoom] = useState<Zoom | null>(null);
    /**
     * DRAWN AT THE ZOOMED SIZE FROM THE START (docs/CALENDAR_STICKERS.md § 4). A browser
     * draws a layer once and stretches that picture while its transform animates, so a board
     * drawn at 1× was blurry through the zoom and snapped sharp on landing. Instead the board
     * is painted `rasterScale`× large (a static scale on `.sticker-scene__raster`) and the
     * animated parent shrinks it back by the same factor, reaching scale 1 when zoomed in.
     * Layout stays at 1×, so every measurement here is unaffected.
     */
    const [rasterScale, setRasterScale] = useState(1);
    /** The day tapped at rest, zoomed into while `inspect`. */
    const [inspectDay, setInspectDay] = useState<number | null>(null);
    /** Which prompt shows — latched, so the text holds while the prompt fades out. */
    const [promptKind, setPromptKind] = useState<"place" | "inspect">("place");
    useEffect(() => {
        if (stage === "place" || stage === "inspect") setPromptKind(stage);
    }, [stage]);
    const [cheer, setCheer] = useState<Cheer | null>(null);

    // ── What the board draws: the stored month, minus what the scene erased or is standing
    // in for, plus the scene's own optimistic placements (each kept under its temp id so a
    // server reply never remounts — and so never re-stamps — the sticker).
    const stored = useMonthStickers(language, yearMonth);
    const [hiddenIds, setHiddenIds] = useState<ReadonlySet<number>>(new Set());
    const [local, setLocal] = useState<PlacedSticker[]>([]);
    const [animations, setAnimations] = useState<Record<number, StickerAnimation>>({});
    const tempIdRef = useRef(-1);
    const stickers = useMemo(
        () => [
            ...(stored ?? []).filter((s) => !hiddenIds.has(s.id)),
            ...local.filter((s) => s.streakDate.startsWith(yearMonth)),
        ],
        [stored, hiddenIds, local, yearMonth]
    );

    // ── Stage clock ─────────────────────────────────────────────────────────────────
    useEffect(() => {
        let timer = 0;
        const after = (delay: number, next: () => void) => {
            timer = window.setTimeout(next, ms(delay));
        };
        let frame = 0;
        switch (stage) {
            case "offstage":
                // Two frames: the first paints the off-screen start state, so the slide has
                // something to transition from.
                frame = requestAnimationFrame(() => {
                    frame = requestAnimationFrame(() => setStage("enter"));
                });
                break;
            case "enter":
                after(SLIDE_MS, () => setStage("zoomIn"));
                break;
            case "zoomIn":
                after(ZOOM_MS, () => setStage(current.replacesId !== null ? "erase" : "place"));
                break;
            case "erase": {
                const id = current.replacesId;
                if (id === null) {
                    setStage("place");
                    break;
                }
                setAnimations((a) => ({ ...a, [id]: "erase" }));
                after(STICKER_ERASE_MS, () => {
                    setHiddenIds((h) => new Set(h).add(id));
                    setStage("place");
                });
                break;
            }
            case "cheer":
                after(STICKER_PLACE_MS + CHEER_HOLD_MS, () => {
                    setCheer(null);
                    setStage("zoomOut");
                });
                break;
            case "zoomOut":
                after(ZOOM_MS, () => {
                    if (index < pending.length - 1) {
                        setIndex((i) => i + 1);
                        setStage("zoomIn");
                    } else {
                        setStage("rest");
                    }
                });
                break;
            case "leaving":
                after(FLY_OFF_MS, onDone);
                break;
        }
        return () => {
            window.clearTimeout(timer);
            cancelAnimationFrame(frame);
        };
        // `current`/`index` change only between stages; the stage drives this clock.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [stage]);

    // ── Raster scale: the zoom's own scale, measured before the first paint ───────────
    useLayoutEffect(() => {
        const rootWidth = rootRef.current?.getBoundingClientRect().width ?? 0;
        const cellWidth = zoomRef.current?.querySelector<HTMLElement>("[data-day]")?.getBoundingClientRect().width ?? 0;
        if (rootWidth > 0 && cellWidth > 0) setRasterScale(Math.max(1, zoomScaleFor(rootWidth, cellWidth)));
    }, []);

    // ── Zoom geometry: measured on entering zoomIn, with the board untransformed ──────
    useLayoutEffect(() => {
        if (stage === "zoomOut" || stage === "rest" || stage === "enter" || stage === "offstage") {
            setZoom(null);
            return;
        }
        if (stage !== "zoomIn" && stage !== "inspect") return;
        const target = stage === "inspect" ? inspectDay : day;
        const root = rootRef.current;
        const wrap = zoomRef.current;
        const cell = wrap?.querySelector<HTMLElement>(`[data-day="${target}"]`);
        if (!root || !wrap || !cell) return;
        const rootRect = root.getBoundingClientRect();
        const wrapRect = wrap.getBoundingClientRect();
        const cellRect = cell.getBoundingClientRect();
        const scale = zoomScaleFor(rootRect.width, cellRect.width);
        // Cell centre in the wrapper's own (untransformed) coordinates…
        const cx = cellRect.left - wrapRect.left + cellRect.width / 2;
        const cy = cellRect.top - wrapRect.top + cellRect.height / 2;
        // …mapped by translate(t) scale(s) about the wrapper's top-left onto the scene's centre.
        const vx = rootRect.left + rootRect.width / 2 - wrapRect.left;
        const vy = rootRect.top + rootRect.height / 2 - wrapRect.top;
        setZoom({
            scale,
            tx: vx - scale * cx,
            ty: vy - scale * cy,
            cx: rootRect.width / 2,
            cy: rootRect.height / 2,
            cellPx: cellRect.width * scale,
        });
    }, [stage, day, inspectDay]);

    // ── Placement ───────────────────────────────────────────────────────────────────
    const pointers = useRef(new Map<number, { x: number; y: number }>());
    /** The lone touch's pending wait (see ONE FINGER WAITS A BEAT); 0 when none is pending. */
    const graceTimer = useRef(0);
    const cancelGrace = useCallback(() => {
        window.clearTimeout(graceTimer.current);
        graceTimer.current = 0;
    }, []);
    const placedRef = useRef(false);
    useEffect(() => {
        // A fresh sticker to place: forget the last one's fingers.
        if (stage === "place") placedRef.current = false;
        pointers.current.clear();
        cancelGrace();
    }, [stage, cancelGrace]);

    const place = useCallback(
        (clientX: number, clientY: number, angle: number, size: number) => {
            const root = rootRef.current;
            const cell = zoomRef.current?.querySelector<HTMLElement>(`[data-day="${day}"]`);
            if (!root || !cell || placedRef.current) return false;
            // The cell's on-screen box, transforms included.
            const rect = cell.getBoundingClientRect();
            const x = (clientX - rect.left) / rect.width;
            const y = (clientY - rect.top) / rect.height;
            // Outside the cell: ignored (owner, 2026-12-12).
            if (x < 0 || x > 1 || y < 0 || y > 1) return false;
            placedRef.current = true;

            const clampedSize = Math.min(STICKER_PLACEMENT.MAX_SIZE, Math.max(STICKER_PLACEMENT.MIN_SIZE, size));
            const tempId = tempIdRef.current--;
            const optimistic: PlacedSticker = {
                id: tempId,
                streakDate: current.streakDate,
                kind: current.kind,
                tier: current.tier,
                x,
                y,
                angle,
                size: clampedSize,
                placedAt: new Date().toISOString(),
            };
            setLocal((l) => [...l, optimistic]);
            setAnimations((a) => ({ ...a, [tempId]: "place" }));

            const rootRect = root.getBoundingClientRect();
            setCheer({
                text: pick(CHEERS),
                x: clientX - rootRect.left,
                // Above the sticker's top edge.
                y: clientY - rootRect.top - (clampedSize * rect.width) / 2,
                tilt: (Math.random() - 0.5) * 16,
                key: tempId,
            });
            setStage("cheer");

            // A rehearsal keeps its stand-in and stops here: nothing is stored.
            if (rehearsal) return true;
            placeSticker({ language, streakDate: current.streakDate, kind: current.kind, x, y, angle, size: clampedSize })
                .then((saved) => {
                    // The stored copy now has it (other calendars see it); the scene keeps
                    // drawing its own stand-in, so hide the stored row here.
                    setHiddenIds((h) => new Set(h).add(saved.id));
                    applyPlacedSticker(language, saved);
                })
                .catch((err) => {
                    // Refused (nothing owed — e.g. another device placed it) or offline. Take
                    // the stand-in back; an owed sticker is offered again on the next check.
                    console.warn("[stickers] placement failed", err);
                    setAnimations((a) => ({ ...a, [tempId]: "erase" }));
                    window.setTimeout(() => setLocal((l) => l.filter((s) => s.id !== tempId)), STICKER_ERASE_MS);
                });
            return true;
        },
        [day, current, language, rehearsal]
    );

    const placeOneFinger = useCallback(
        (clientX: number, clientY: number) => {
            const bound = STICKER_PLACEMENT.RANDOM_ANGLE_BOUND_DEG;
            return place(clientX, clientY, (Math.random() * 2 - 1) * bound, STICKER_PLACEMENT.DEFAULT_SIZE);
        },
        [place]
    );

    const placeTwoFinger = useCallback(
        (a: { x: number; y: number }, b: { x: number; y: number }) => {
            const cell = zoomRef.current?.querySelector<HTMLElement>(`[data-day="${day}"]`);
            if (!cell) return false;
            const cellWidth = cell.getBoundingClientRect().width;
            const spread = Math.hypot(b.x - a.x, b.y - a.y);
            return place((a.x + b.x) / 2, (a.y + b.y) / 2, lineAngleDeg(a.x, a.y, b.x, b.y), spread / cellWidth);
        },
        [day, place]
    );

    const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
        if (stage !== "place" || placedRef.current) return;
        pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (e.pointerType !== "touch") {
            placeOneFinger(e.clientX, e.clientY);
            pointers.current.clear();
            return;
        }
        const fingers = [...pointers.current.values()];
        if (fingers.length >= 2) {
            cancelGrace();
            // A midpoint outside the cell is ignored like any other; the fingers must lift.
            placeTwoFinger(fingers[0], fingers[1]);
            return;
        }
        cancelGrace();
        graceTimer.current = window.setTimeout(() => {
            graceTimer.current = 0;
            const only = pointers.current.get(e.pointerId);
            if (only && pointers.current.size === 1) placeOneFinger(only.x, only.y);
        }, SECOND_FINGER_GRACE_MS);
    };
    const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
        if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    };
    const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
        const lifted = pointers.current.get(e.pointerId);
        pointers.current.delete(e.pointerId);
        // Still waiting for a second finger: this was a quick one-finger tap, so place it now.
        // (Left to the timer, it would find no finger down and drop the tap.)
        if (lifted && graceTimer.current !== 0) {
            cancelGrace();
            placeOneFinger(lifted.x, lifted.y);
        }
    };
    /** The browser or OS took the touch over: it was not a tap, so nothing is placed. */
    const onPointerCancel = (e: ReactPointerEvent<HTMLDivElement>) => {
        pointers.current.delete(e.pointerId);
        cancelGrace();
    };

    // ── Rest: tap off the board to close, tap a day to zoom into it ────────────────
    const onClick = (e: ReactMouseEvent<HTMLDivElement>) => {
        if (stage === "inspect") {
            setStage("zoomOut");
            return;
        }
        if (stage !== "rest") return;
        const target = e.target as HTMLElement;
        const wrap = zoomRef.current;
        const cell = target.closest<HTMLElement>("[data-day]");
        if (cell && wrap?.contains(cell)) {
            setInspectDay(Number(cell.dataset.day));
            setStage("inspect");
            return;
        }
        // On the board but not on a day (the title strip, a blank cell): nothing.
        const board = wrap?.querySelector<HTMLElement>(".monthly-calendar__board");
        if (board && board.contains(target)) return;
        setStage("leaving");
    };

    // ── Styles derived from the stage ───────────────────────────────────────────────
    const zoomed = zoom !== null;
    const boardTransform =
        stage === "offstage" ? "translateX(115%)"
        : stage === "leaving" ? "translateX(-130%)"
        : undefined;
    const paper = COLORS.background;
    const fade = zoom
        ? `radial-gradient(circle at ${zoom.cx}px ${zoom.cy}px, ${alpha(paper, 0)} ${zoom.cellPx * FADE_CLEAR_CELLS}px, ${alpha(paper, 0.92)} ${zoom.cellPx * FADE_FULL_CELLS}px, ${paper} ${zoom.cellPx * (FADE_FULL_CELLS + 0.6)}px)`
        : "none";

    return (
        <Box
            ref={rootRef}
            className={`sticker-scene sticker-scene--${stage}`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerCancel}
            onClick={onClick}
            sx={{
                position: "absolute",
                inset: 0,
                zIndex: SCENE_Z,
                overflow: "hidden",
                // The scene owns every gesture: no page scroll or pinch-zoom under two fingers.
                touchAction: "none",
            }}
        >
            {/* The scrim over the app. */}
            <Box
                className="sticker-scene__scrim"
                sx={{
                    position: "absolute",
                    inset: 0,
                    backgroundColor: COLORS.modalScrim,
                    opacity: stage === "offstage" || stage === "leaving" ? 0 : 1,
                    transition: `opacity ${ms(SLIDE_MS)}ms ease`,
                }}
            />

            {/* The board, centred; slides in from the right, and off to the left when closed. */}
            <Box
                className="sticker-scene__stage"
                sx={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", justifyContent: "center" }}
            >
                <Box
                    className="sticker-scene__board"
                    style={boardTransform ? { transform: boardTransform } : undefined}
                    sx={{
                        transition:
                            stage === "leaving"
                                ? `transform ${ms(FLY_OFF_MS)}ms ease-in`
                                : `transform ${ms(SLIDE_MS)}ms cubic-bezier(0.2, 0.8, 0.25, 1)`,
                    }}
                >
                    <Box
                        ref={zoomRef}
                        className="sticker-scene__zoom"
                        style={{
                            // Divided by rasterScale: the child below is painted that much larger.
                            transform: `translate(${zoom?.tx ?? 0}px, ${zoom?.ty ?? 0}px) scale(${(zoom?.scale ?? 1) / rasterScale})`,
                        }}
                        sx={{
                            transformOrigin: "0 0",
                            // Keeps the one full-size drawing: without it Chromium redraws the
                            // layer at its on-screen (shrunk) size, undoing rasterScale.
                            willChange: "transform",
                            // None while offstage, so setting rasterScale on mount does not animate.
                            transition: stage === "offstage" ? "none" : `transform ${ms(ZOOM_MS)}ms cubic-bezier(0.3, 0.7, 0.2, 1)`,
                        }}
                    >
                        <Box
                            className="sticker-scene__raster"
                            style={{ transform: `scale(${rasterScale})` }}
                            sx={{ transformOrigin: "0 0" }}
                        >
                            <MonthlyCalendar
                                className="sticker-scene__calendar"
                                yearMonth={yearMonth}
                                stickers={stickers}
                                stickerAnimations={animations}
                                sideInsetPx={16}
                                sx={{ mt: 0 }}
                            />
                        </Box>
                    </Box>
                    {/* The hint under the board, at rest only. */}
                    <Typography
                        className="sticker-scene__hint"
                        sx={{
                            mt: "18px",
                            textAlign: "center",
                            fontFamily: FONTS.sans,
                            fontSize: SIZE.body,
                            fontWeight: WEIGHT.medium,
                            color: COLORS.white,
                            opacity: stage === "rest" ? 1 : 0,
                            transition: `opacity ${ms(300)}ms ease`,
                        }}
                    >
                        Tap anywhere outside to close
                    </Typography>
                </Box>
            </Box>

            {/* The faded border round the zoomed cell (first attempt; owner will tune). */}
            <Box
                className="sticker-scene__fade"
                sx={{
                    position: "absolute",
                    inset: 0,
                    pointerEvents: "none",
                    background: fade,
                    opacity: zoomed ? 1 : 0,
                    transition: `opacity ${ms(ZOOM_MS)}ms ease`,
                }}
            />

            {/* The prompt, at the top of the faded area: while placing, with the sticker being
                placed beside it; while inspecting a tapped day, how to zoom back out. */}
            <Box
                className="sticker-scene__prompt"
                sx={{
                    position: "absolute",
                    left: 0,
                    right: 0,
                    top: `calc(${SAFE_TOP} + 56px)`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "10px",
                    pointerEvents: "none",
                    opacity: stage === "place" || stage === "inspect" ? 1 : 0,
                    transform: stage === "place" || stage === "inspect" ? "none" : "translateY(-8px)",
                    transition: `opacity ${ms(260)}ms ease, transform ${ms(260)}ms ease`,
                }}
            >
                <Typography
                    className="sticker-scene__prompt-text"
                    sx={{ fontFamily: FONTS.sans, fontSize: SIZE.subtitle, fontWeight: WEIGHT.semibold, color: COLORS.onSurface }}
                >
                    {promptKind === "inspect" ? "Tap anywhere to zoom out" : "Touch to place your sticker!"}
                </Typography>
                {promptKind === "place" && (
                    <StickerArt className="sticker-scene__prompt-sticker" kind={current.kind} tier={current.tier} size={34} />
                )}
            </Box>

            {/* The cheer, by the sticker. */}
            {cheer && (
                <Typography
                    key={cheer.key}
                    className="sticker-scene__cheer"
                    sx={{
                        position: "absolute",
                        left: cheer.x,
                        top: cheer.y,
                        pointerEvents: "none",
                        whiteSpace: "nowrap",
                        fontFamily: FONTS.serif,
                        fontSize: SIZE.heading,
                        color: COLORS.onSurface,
                        // A white keyline so the cheer reads over any cell or sticker. Shadows,
                        // not -webkit-text-stroke: without `paint-order` (uneven on WebKit) a
                        // stroke eats into the glyphs.
                        textShadow: CHEER_KEYLINE,
                        rotate: `${cheer.tilt}deg`,
                        animation: `${POP} ${ms(STICKER_PLACE_MS)}ms cubic-bezier(0.2, 0.9, 0.3, 1.2) both`,
                    }}
                >
                    {cheer.text}
                </Typography>
            )}
        </Box>
    );
}
