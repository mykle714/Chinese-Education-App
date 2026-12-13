import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Box, Typography } from "@mui/material";
import ForeignText from "../../components/ForeignText";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { LEADING, WEIGHT } from "../../theme/scale";
import { stripParentheses } from "../../utils/definitionUtils";
import type { ImposterRole, ImposterRoomView } from "../../../server/contracts/imposter";
import { REVEAL_FILL } from "./imposterStyles";
import {
    REVEAL_DEFAULTS,
    layoutRevealPieces,
    randomTiltUnit,
    type RevealLayout,
    type RevealPiece,
    type RevealTuning,
} from "./imposterRevealLayout";

/**
 * ImposterRoleReveal — the full-screen card that greets you when a game starts
 * (docs/IMPOSTER_GAME.md § 2a "The role reveal"), shown for the whole `roles` phase
 * (IMPOSTER_ROLES_MS).
 *
 * A solid page in your role's reveal fill (imposterStyles → REVEAL_FILL: strong teal for crew,
 * deep salmon for an imposter) holding three pieces: YOUR WORD (the target for crew, the hint
 * for an imposter) as a cpcd row with pinyin, "You are crew" / "You are an imposter", and the
 * word's English dd. Each piece gets a random tilt and a random CENTRE inside a centred square
 * box (`boxShare` of the page's width); the box bounds the centres only, so a piece reaches out
 * of it as far as the page's edge. The pieces grow together to the largest size at which no two
 * overlap (imposterRevealLayout → layoutRevealPieces).
 *
 * Every size, the tilt and the gap come from imposterRevealLayout → REVEAL_DEFAULTS, tuned in
 * the "Imposter reveal lab" artifact (a standalone page that ports layoutRevealPieces; § 2a
 * "The reveal lab"). A tilt is drawn once per piece as a unit value and scaled by `maxTiltDeg`.
 *
 * Measure-then-place: the pieces render hidden at their BASE sizes, those are read in a layout
 * effect, and only then do they appear at their spots, scaled by the layout's grow (a transform,
 * so a size change never re-wraps the dd: it wraps in em). A piece whose content changes (the dd or pinyin can
 * land in a later snapshot, when the server's word-facts lookup misses its cache) is
 * re-measured; the others keep their spots unless the newcomer cannot fit.
 *
 * In the game the overlay mounts in NodePage's `overlay` slot, so it covers the header and the
 * chat tray too. It fades out when the phase moves on. It is not interactive: the word here is
 * not an ImposterWord (the role card under it has the tappable one).
 *
 * Referenced by: src/features/imposter/ImposterPage.tsx.
 */
export type RevealRoom = Pick<ImposterRoomView, "myRole" | "target" | "hint" | "pinyin" | "gloss">;

export interface ImposterRoleRevealProps {
    open: boolean;
    room: RevealRoom;
}

/** The fade out when the phase moves on, ms. */
const FADE_OUT_MS = 320;
/** Pieces pop in this far apart, ms. */
const STAGGER_MS = 110;
const ROLE_LINE: Record<ImposterRole, string> = { crew: "You are crew", imposter: "You are an imposter" };

type PieceKey = "word" | "role" | "dd";

interface PieceSpec {
    key: PieceKey;
    /** What the piece shows, as text: a change re-measures it. */
    signature: string;
    node: ReactNode;
}

export default function ImposterRoleReveal(props: ImposterRoleRevealProps) {
    const { open } = props;
    // Stay mounted through the fade out.
    const [mounted, setMounted] = useState(open);
    useEffect(() => {
        if (open) {
            setMounted(true);
            return;
        }
        const id = window.setTimeout(() => setMounted(false), FADE_OUT_MS);
        return () => window.clearTimeout(id);
    }, [open]);

    if (!mounted) return null;
    return <RevealCard {...props} />;
}

function RevealCard({ open, room }: ImposterRoleRevealProps) {
    const tuning: RevealTuning = REVEAL_DEFAULTS;
    const isCrew = room.myRole === "crew";
    const word = (isCrew ? room.target : room.hint) ?? "";
    const pinyin = room.pinyin[word] ?? null;
    const gloss = room.gloss[word] ?? null;
    const dd = gloss ? stripParentheses(gloss) : null;

    const rootRef = useRef<HTMLDivElement | null>(null);
    const pieceRefs = useRef<Partial<Record<PieceKey, HTMLDivElement | null>>>({});
    // One tilt per piece for the life of the reveal: a re-layout must not wobble it.
    const tiltUnits = useRef<Record<PieceKey, number>>({ word: randomTiltUnit(), role: randomTiltUnit(), dd: randomTiltUnit() });
    const [page, setPage] = useState({ width: 0, height: 0 });
    const [layout, setLayout] = useState<RevealLayout | null>(null);
    // The last layout, so unchanged pieces keep their spots when the effect re-runs.
    const layoutRef = useRef<{ layout: RevealLayout; areaKey: string } | null>(null);
    // The square the pieces' CENTRES fall in; the pieces themselves may reach the page's edge.
    const side = Math.round(page.width * tuning.boxShare);

    // The layout tracks the page's size (both axes: a piece may reach the top and bottom edges).
    useLayoutEffect(() => {
        const root = rootRef.current;
        if (!root) return;
        const measure = () => setPage((prev) => (prev.width === root.clientWidth && prev.height === root.clientHeight ? prev : { width: root.clientWidth, height: root.clientHeight }));
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(root);
        return () => observer.disconnect();
    }, []);

    const textSx = { fontFamily: FONTS.sans, lineHeight: LEADING.tight, color: COLORS.onSurface } as const;
    const pieces: PieceSpec[] = [
        {
            key: "word",
            signature: `${word}|${pinyin ?? ""}|${tuning.wordSize}`,
            node: <ForeignText text={word} pronunciation={pinyin} language="zh" size={tuning.wordSize} />,
        },
        {
            key: "role",
            signature: `${room.myRole}|${tuning.roleFontPx}`,
            node: <Typography sx={{ ...textSx, fontSize: tuning.roleFontPx, fontWeight: WEIGHT.bold, whiteSpace: "nowrap" }}>{ROLE_LINE[room.myRole]}</Typography>,
        },
    ];
    if (dd) {
        pieces.push({
            key: "dd",
            signature: `${dd}|${tuning.ddFontPx}|${tuning.ddMaxEm}`,
            node: (
                // Wraps in em, not px, so it breaks the same lines whatever the grow.
                <Typography sx={{ ...textSx, fontSize: tuning.ddFontPx, fontWeight: WEIGHT.medium, textAlign: "center", maxWidth: `${tuning.ddMaxEm}em` }}>
                    {dd}
                </Typography>
            ),
        });
    }
    const signatures = pieces.map((p) => `${p.key}:${p.signature}`).join("¦");
    const layoutKey = `${signatures}¦${page.width}x${page.height}¦${side}¦${tuning.maxTiltDeg}¦${tuning.gapPx}¦${tuning.edgePx}¦${tuning.allowOverlap}¦${tuning.maxGrow}¦${tuning.minGrow}`;

    // Measure every piece, then place them. Runs when the page resizes or any piece's content
    // changes; unchanged pieces keep their spots and grow (`previous`).
    useLayoutEffect(() => {
        if (side <= 0 || page.height <= 0) return;
        const measured: RevealPiece[] = [];
        for (const { key } of pieces) {
            const el = pieceRefs.current[key];
            if (!el) return;
            measured.push({ key, w: el.offsetWidth, h: el.offsetHeight, angle: tiltUnits.current[key] * tuning.maxTiltDeg });
        }
        const area = { width: page.width, height: page.height, boxSide: side };
        // A resize re-lays everything: the old spots were for another page.
        const previous = layoutRef.current && layoutRef.current.areaKey === `${page.width}x${page.height}` ? layoutRef.current.layout : null;
        const next = layoutRevealPieces(measured, area, previous, Math.random, {
            gapPx: tuning.gapPx,
            edgePx: tuning.edgePx,
            allowOverlap: tuning.allowOverlap,
            maxGrow: tuning.maxGrow,
            minGrow: tuning.minGrow,
        });
        layoutRef.current = { layout: next, areaKey: `${page.width}x${page.height}` };
        setLayout(next);
        // `pieces` is rebuilt every render; `layoutKey` is their content.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [layoutKey]);

    return (
        <Box
            ref={rootRef}
            className={`imposter-reveal imposter-reveal--${room.myRole}`}
            role="status"
            aria-label={`${ROLE_LINE[room.myRole]}. ${word}${dd ? `: ${dd}` : ""}`}
            sx={{
                position: "absolute",
                inset: 0,
                // Above the header, the scroll area and the chat tray (NodePage's overlay slot).
                zIndex: 20,
                backgroundColor: REVEAL_FILL[room.myRole],
                overflow: "hidden",
                opacity: open ? 1 : 0,
                transition: `opacity ${FADE_OUT_MS}ms ease`,
                pointerEvents: open ? "auto" : "none",
                touchAction: "none",
            }}
        >
            {/* Spots are page coordinates, so the pieces sit on a full-page stage; the centres'
                box is geometry only and draws nothing. */}
            <Box className="imposter-reveal__stage" sx={{ position: "absolute", inset: 0 }}>
                {pieces.map(({ key, node }, order) => {
                    const spot = layout?.pieces.find((p) => p.key === key);
                    return (
                        <Box
                            key={key}
                            ref={(el: HTMLDivElement | null) => {
                                pieceRefs.current[key] = el;
                            }}
                            className={`imposter-reveal__piece imposter-reveal__piece--${key}`}
                            sx={{
                                position: "absolute",
                                left: 0,
                                top: 0,
                                // Measured unconstrained at its base size; the layout scales it.
                                width: "max-content",
                                visibility: spot ? "visible" : "hidden",
                                // Centre the piece on its spot, then tilt and scale about its centre.
                                transform: spot
                                    ? `translate(${spot.cx - spot.w / 2}px, ${spot.cy - spot.h / 2}px) rotate(${spot.angle}deg) scale(${spot.scale})`
                                    : "none",
                            }}
                        >
                            {/* The pop-in lives on an inner box so its scale grows about the
                                piece's own centre, not under the placement transform. */}
                            <Box
                                className="imposter-reveal__pop"
                                sx={{
                                    "@keyframes imposterRevealPop": {
                                        from: { opacity: 0, transform: "scale(0.6)" },
                                        to: { opacity: 1, transform: "scale(1)" },
                                    },
                                    animation: spot ? `imposterRevealPop 260ms cubic-bezier(0.2, 1.4, 0.4, 1) ${order * STAGGER_MS}ms both` : "none",
                                    "@media (prefers-reduced-motion: reduce)": { animation: "none" },
                                }}
                            >
                                {node}
                            </Box>
                        </Box>
                    );
                })}
            </Box>
        </Box>
    );
}
