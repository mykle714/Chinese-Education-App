import { useEffect, useState } from "react";
import { Box } from "@mui/material";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { INVALID_SHAKE_ANIMATION, INVALID_SHAKE_KEYFRAMES } from "../../theme/invalidShake";
import { LEADING, SIZE, WEIGHT } from "../../theme/scale";
import { keycapShadow } from "../../theme/keycapButton";
import { SHADOW } from "../../theme/shadows";
import { LAUNCH_TUNING, type LaunchBlockView } from "../../../server/contracts/launchDuel";
import { BENCH_HEIGHT, BENCH_TOP, GAME_HUE, STAGE_WIDTH } from "./launchStyles";
import { useStageDrag } from "./useStageDrag";

/**
 * LaunchBench — my queue of definition blocks (docs/LAUNCH_GAME.md § 4). A block slides in from the
 * right and stops against the one ahead. Drag it onto its word, or tap it away.
 *
 * A played or dismissed block is hidden at once, before the server answers. It comes back if the
 * server disagrees (a wrong drop) or says nothing.
 *
 * Used by: LaunchBoard.tsx.
 */
const GAP = 6;
const BLOCK_WIDTH = (STAGE_WIDTH - GAP * (LAUNCH_TUNING.benchBlocks + 1)) / LAUNCH_TUNING.benchBlocks;
/** How long a hidden block waits for the server before it returns. */
const ANSWER_MS = 1_500;

interface LaunchBenchProps {
    bench: LaunchBlockView[];
    /** False outside the duel and while locked. */
    canAct: boolean;
    locked: boolean;
    wrong: { seq: number; blockId: number } | null;
    /** A held block moved; null when let go. */
    onAim(point: { x: number; y: number } | null): void;
    /** Returns whether the point was on a word, i.e. whether a drop was sent. */
    onDrop(blockId: number, point: { x: number; y: number }): boolean;
    onDismiss(blockId: number): void;
}

export default function LaunchBench({ bench, canAct, locked, wrong, onAim, onDrop, onDismiss }: LaunchBenchProps) {
    return (
        <Box
            className="launch-bench"
            sx={{ position: "absolute", left: 0, top: BENCH_TOP, width: STAGE_WIDTH, height: BENCH_HEIGHT, backgroundColor: GAME_HUE.surface, borderTop: `1px solid ${COLORS.border}`, opacity: locked ? 0.6 : 1, transition: "opacity 0.15s", zIndex: 3, ...INVALID_SHAKE_KEYFRAMES }}
        >
            {bench.map((block, index) => (
                <BenchBlock
                    key={block.id}
                    block={block}
                    index={index}
                    canAct={canAct}
                    wrongSeq={wrong?.blockId === block.id ? wrong.seq : 0}
                    locked={locked}
                    onAim={onAim}
                    onDrop={onDrop}
                    onDismiss={onDismiss}
                />
            ))}
        </Box>
    );
}

interface BenchBlockProps extends Pick<LaunchBenchProps, "canAct" | "locked" | "onAim" | "onDrop" | "onDismiss"> {
    block: LaunchBlockView;
    index: number;
    wrongSeq: number;
}

function BenchBlock({ block, index, canAct, wrongSeq, locked, onAim, onDrop, onDismiss }: BenchBlockProps) {
    const [sent, setSent] = useState(false);
    useEffect(() => {
        if (!sent) return;
        const id = setTimeout(() => setSent(false), ANSWER_MS);
        return () => clearTimeout(id);
    }, [sent]);
    // A wrong drop: the block is still mine, so show it again.
    useEffect(() => {
        if (wrongSeq > 0) setSent(false);
    }, [wrongSeq]);

    const { ref, dragging, handlers } = useStageDrag({
        disabled: !canAct || sent,
        onMove: onAim,
        onDrop: (point) => {
            onAim(null);
            if (onDrop(block.id, point)) setSent(true);
        },
        onTap: () => {
            setSent(true);
            onDismiss(block.id);
        },
        onCancel: () => onAim(null),
    });
    const wrongNow = wrongSeq > 0 && locked;
    const face = wrongNow ? COLORS.redM : COLORS.cardFace;

    return (
        // The slot slides along the bench; the block inside it follows the finger.
        <Box
            className="launch-bench__slot"
            sx={{
                position: "absolute",
                top: 8,
                left: 0,
                width: `${BLOCK_WIDTH}px`,
                height: BENCH_HEIGHT - 19,
                zIndex: dragging ? 2 : 1,
                transition: "transform 0.3s ease-out",
                "@keyframes launchBlockIn": { from: { translate: `${STAGE_WIDTH}px 0` }, to: { translate: "0 0" } },
                animation: "launchBlockIn 0.35s ease-out",
                "@media (prefers-reduced-motion: reduce)": { animation: "none", transition: "none" },
            }}
            style={{ transform: `translateX(${GAP + index * (BLOCK_WIDTH + GAP)}px)`, visibility: sent ? "hidden" : "visible" }}
        >
            <Box ref={ref} {...handlers} className="launch-bench__drag" sx={{ width: "100%", height: "100%", touchAction: "none", cursor: "grab", transition: dragging ? "none" : "transform 0.18s ease-out" }}>
                <Box
                    key={wrongSeq}
                    className="launch-bench__block"
                    sx={{
                        width: "100%",
                        height: "100%",
                        boxSizing: "border-box",
                        px: "6px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        textAlign: "center",
                        borderRadius: "10px",
                        backgroundColor: face,
                        boxShadow: dragging ? `${keycapShadow(face)}, ${SHADOW.raised}` : keycapShadow(face),
                        color: COLORS.onSurface,
                        fontFamily: FONTS.sans,
                        fontSize: block.dd.length > 22 ? SIZE.caption : SIZE.body,
                        fontWeight: WEIGHT.semibold,
                        lineHeight: LEADING.tight,
                        overflowWrap: "anywhere",
                        animation: wrongNow ? INVALID_SHAKE_ANIMATION : "none",
                    }}
                >
                    {block.dd}
                </Box>
            </Box>
        </Box>
    );
}
