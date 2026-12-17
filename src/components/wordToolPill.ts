import { COLORS } from "../theme/colors";

/**
 * The look of a word-tools pill (`.wtl b` in `shelf-system.css`). Its own module so that
 * `PracticeWritingButton` (the pill) and `WordToolsRail` (its row) do not import each other.
 */
export const WORD_TOOL_PILL_SX = {
    flex: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "7px",
    padding: "11px 0",
    borderRadius: "999px",
    backgroundColor: COLORS.white,
    border: `1px solid ${COLORS.border}`,
    fontSize: 12.5,
    fontWeight: 600,
    letterSpacing: "-0.012em",
    color: COLORS.iconColor,
    cursor: "pointer",
    userSelect: "none",
    whiteSpace: "nowrap",
} as const;
