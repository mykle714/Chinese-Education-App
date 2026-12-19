import { Box } from "@mui/material";
import { COLORS, RAMP, type RampHue } from "../../theme/colors";
import { LEADING, SIZE, WEIGHT } from "../../theme/scale";
import { RUN_TIER_COUNT, formatAccuracy, runTierName, type RunTier, type RunTiers } from "./runTiers";

/**
 * RunTierMeters — a finished run's grades (docs/GAMES_FEATURE.md § Run tiers): one row per
 * axis with the rank's NAME and a seven-step bar. More filled is better, so tier 1 fills the
 * bar; the tier's number is never shown, because "7" reads as a high score.
 *
 * The accuracy row also carries its fraction. The run's time is the card's headline
 * (GameBreakResultCard), so the speed row does not repeat it. A game that keeps no error
 * count has no accuracy row.
 *
 * Presentation only. Rendered by GameBreakResultCard.
 */
export default function RunTierMeters({ tiers, hue, className }: {
    tiers: RunTiers;
    /** The game's hue: the filled steps. */
    hue: RampHue;
    className?: string;
}) {
    return (
        <Box
            className={`run-tier-meters${className ? ` ${className}` : ""}`}
            sx={{ display: "flex", flexDirection: "column", gap: 1.5, width: "100%", maxWidth: 300 }}
        >
            <RunTierMeter axis="speed" label="Speed" tier={tiers.speed.tier} hue={hue} />
            {tiers.accuracy && (
                <RunTierMeter
                    axis="accuracy"
                    label="Accuracy"
                    tier={tiers.accuracy.tier}
                    hue={hue}
                    figure={formatAccuracy(tiers.accuracy.correct, tiers.accuracy.attempts)}
                />
            )}
        </Box>
    );
}

function RunTierMeter({ axis, label, tier, hue, figure }: {
    axis: "speed" | "accuracy";
    label: string;
    tier: RunTier;
    hue: RampHue;
    figure?: string;
}) {
    const filled = RUN_TIER_COUNT + 1 - tier;
    return (
        <Box className={`run-tier-meters__row run-tier-meters__row--${axis}`} sx={{ display: "flex", flexDirection: "column", gap: 0.75 }}>
            <Box
                className="run-tier-meters__caption"
                sx={{ display: "flex", alignItems: "baseline", gap: 0.75, fontSize: SIZE.body, lineHeight: LEADING.tight, color: COLORS.onSurface }}
            >
                <span className="run-tier-meters__label">{label}</span>
                {figure && (
                    <Box component="span" className="run-tier-meters__figure" sx={{ fontSize: SIZE.caption, color: COLORS.textSecondary }}>
                        {figure}
                    </Box>
                )}
                <Box component="span" className="run-tier-meters__rank" sx={{ marginLeft: "auto", fontWeight: WEIGHT.bold }}>
                    {runTierName(tier)}
                </Box>
            </Box>
            <Box
                className="run-tier-meters__bar"
                role="img"
                aria-label={`${label}: ${filled} of ${RUN_TIER_COUNT}`}
                sx={{ display: "flex", gap: "3px" }}
            >
                {Array.from({ length: RUN_TIER_COUNT }, (_, step) => (
                    <Box
                        key={step}
                        className={`run-tier-meters__step run-tier-meters__step--${step < filled ? "filled" : "empty"}`}
                        sx={{
                            flex: 1,
                            height: 8,
                            borderRadius: "4px",
                            backgroundColor: step < filled ? RAMP[hue].mark : "transparent",
                            boxShadow: `inset 0 0 0 1px ${step < filled ? COLORS.markOutline : COLORS.border}`,
                        }}
                    />
                ))}
            </Box>
        </Box>
    );
}
