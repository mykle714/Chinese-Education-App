import { Box } from "@mui/material";
import { COLORS, LEADING, SIZE, WEIGHT } from "../../theme";
import { beatEarlierBest, personalBestText, type PersonalBestVerdict } from "./personalBestVerdict";

/**
 * PersonalBestLine — the row under a finished run's time: "Personal best 0:42", or a gold
 * "New best!" pill with what it beat ("12s faster than 0:54").
 *
 * The verdict is the server's and can land after the card does, so the row keeps its height
 * while `verdict` is null and nothing on the card moves when it arrives.
 *
 * Presentation only; the verdict comes from `usePersonalBest`. Rendered by
 * GameBreakResultCard (docs/FLP_GAME_BREAKS.md § 5b).
 */
export default function PersonalBestLine({ verdict, className }: {
    verdict: PersonalBestVerdict | null;
    className?: string;
}) {
    return (
        <Box
            className={`personal-best-line${className ? ` ${className}` : ""}`}
            aria-live="polite"
            sx={{ minHeight: 22, display: "flex", alignItems: "center", justifyContent: "center", gap: 1, color: COLORS.textSecondary, fontSize: SIZE.body, lineHeight: LEADING.tight }}
        >
            {beatEarlierBest(verdict) && (
                <Box
                    component="span"
                    className="personal-best-line__new"
                    sx={{
                        flexShrink: 0,
                        bgcolor: COLORS.gld,
                        color: COLORS.onSurface,
                        border: `1px solid ${COLORS.border}`,
                        borderRadius: 999,
                        px: 1,
                        py: "2px",
                        fontSize: SIZE.caption,
                        fontWeight: WEIGHT.bold,
                    }}
                >
                    New best!
                </Box>
            )}
            {verdict && <span className="personal-best-line__text">{personalBestText(verdict)}</span>}
        </Box>
    );
}
