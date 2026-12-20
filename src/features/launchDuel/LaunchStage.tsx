import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Box } from "@mui/material";
import { COLORS } from "../../theme/colors";
import { SAFE_BOTTOM, SAFE_TOP } from "../../theme/safeArea";
import { STAGE_HEIGHT, STAGE_WIDTH } from "./launchStyles";

/**
 * LaunchStage — the full-page surface a duel is played on (docs/LAUNCH_GAME.md § 3f).
 *
 * Covers the node page, header included. Its children are laid out in the server's field units on
 * one fixed-size stage, scaled to the largest size that fits inside the safe areas.
 * `useStagePoint` turns a pointer event into stage units.
 *
 * Used by: LaunchDuelPage.tsx.
 */
type ToStagePoint = (event: { clientX: number; clientY: number }) => { x: number; y: number };

const StagePointContext = createContext<ToStagePoint>((e) => ({ x: e.clientX, y: e.clientY }));
export const useStagePoint = (): ToStagePoint => useContext(StagePointContext);

export default function LaunchStage({ children }: { children: ReactNode }) {
    const roomRef = useRef<HTMLDivElement | null>(null);
    const stageRef = useRef<HTMLDivElement | null>(null);
    const [scale, setScale] = useState(1);

    useLayoutEffect(() => {
        const room = roomRef.current;
        if (!room) return;
        const fit = () => setScale(Math.min(room.clientWidth / STAGE_WIDTH, room.clientHeight / STAGE_HEIGHT) || 1);
        fit();
        const observer = new ResizeObserver(fit);
        observer.observe(room);
        return () => observer.disconnect();
    }, []);

    const toPoint = useCallback<ToStagePoint>((e) => {
        const rect = stageRef.current?.getBoundingClientRect();
        if (!rect || rect.width === 0) return { x: 0, y: 0 };
        const unit = STAGE_WIDTH / rect.width;
        return { x: (e.clientX - rect.left) * unit, y: (e.clientY - rect.top) * unit };
    }, []);

    const stage = useMemo(() => <StagePointContext.Provider value={toPoint}>{children}</StagePointContext.Provider>, [children, toPoint]);

    return (
        <Box
            className="launch-stage"
            sx={{
                position: "absolute",
                inset: 0,
                // Above the node page's header and scroll area (NodePage's overlay slot).
                zIndex: 20,
                pt: SAFE_TOP,
                pb: SAFE_BOTTOM,
                display: "flex",
                backgroundColor: COLORS.background,
                overflow: "hidden",
                touchAction: "none",
            }}
        >
            <Box ref={roomRef} className="launch-stage__room" sx={{ flex: 1, minWidth: 0, position: "relative" }}>
                <Box
                    ref={stageRef}
                    className="launch-stage__scaled"
                    sx={{
                        position: "absolute",
                        left: "50%",
                        top: "50%",
                        width: STAGE_WIDTH,
                        height: STAGE_HEIGHT,
                        ml: `${-STAGE_WIDTH / 2}px`,
                        mt: `${-STAGE_HEIGHT / 2}px`,
                    }}
                    style={{ transform: `scale(${scale})` }}
                >
                    {stage}
                </Box>
            </Box>
        </Box>
    );
}
