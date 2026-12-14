import { useEffect, useRef, useState } from "react";
import { Box, Typography } from "@mui/material";
import Icon from "../components/Icon";
import { Label, SectionCard } from "../components/primitives";
import { useAuth } from "../AuthContext";
import { fetchLanguageSummary } from "./minutePointsSync";
import { COLORS } from "../theme/colors";
import { DATA_TYPE, FONTS } from "../theme/fonts";
import { LEADING, SIZE, WEIGHT } from "../theme/scale";
import { minutesAsDurationParts } from "../utils/formatDuration";
import { bracketPaintFor } from "./progressBracket";
import BracketFlame from "./BracketFlame";

/**
 * BankBanner — the AccountSheet's minute bank (docs/DAILY_MINUTE_BANKING.md § 6),
 * directly under the profile row.
 *
 *   ┌────────────────────────────┬────────────┐
 *   │    Accumulated minutes     │  TODAY'S   │  ← today column: tinted section,
 *   │                            │  MINUTES   │     the card's full-height right
 *   │        🔥 21h 24m          │(+🔥 1h 26) │     side; pill with today's minutes
 *   │                            │            │     (not yet banked)
 *   └────────────────────────────┴────────────┘
 *     accumulated column (1fr)     today column (auto)
 *
 * The today column is painted in today's PROGRESS BRACKET (src/minutePoints/progressBracket.ts):
 * orgTint ground + org pill under 10 minutes, blu from 10, pur from 20, the flame and
 * figure in that bracket's flame ink.
 *
 * The real balance is the sum of the two. The split is presentational — the server has
 * already credited today's minutes to the NET wallet (§ 2) — and it mirrors the hp
 * banking run, which re-enacts today's minutes joining the bank on the next streak day.
 *
 *   • Main figure = `max(0, totalMinutePoints − todayMinutes)`. Clamped because the
 *     template-author −N tool debits NET without lowering today's `minutesEarned`.
 *   • The today column is NOT rendered while today is 0 (Q11b); the accumulated column
 *     then spans the whole card.
 *   • No caption under the figure.
 *
 * STRUCTURE: a two-column CSS grid directly on `SectionCard` (`1fr auto`), padding 0 and
 * `overflow: hidden` so the today column's tint is clipped to the card's rounded corners.
 * Each column pads itself. DOM order = reading order (accumulated, then today). Not built
 * on `StatCard`: that primitive is one centered figure under a mono overline, and this
 * card is two columns with a header-style title.
 *
 * Fetches its own summary on mount, like the sheet's library counts and velocity: the
 * sheet is mounted only while open, so every open is fresh.
 *
 * Not tappable, so it carries the card hairline, not the button outline. Language-scoped
 * to `user.selectedLanguage`.
 *
 * LAYER: client view (minute-points feature). Server call via `minutePointsSync`.
 */
function BankBanner({ className }: { className?: string }) {
    const { user, token } = useAuth();
    const language = user?.selectedLanguage || "zh";
    const [figures, setFigures] = useState<{ banked: number; today: number } | null>(null);

    // Token via a ref: a silent refresh must not re-run the load (CLAUDE.md).
    const tokenRef = useRef(token);
    useEffect(() => { tokenRef.current = token; }, [token]);

    useEffect(() => {
        if (!user?.id) return;
        let cancelled = false;
        fetchLanguageSummary(language, tokenRef.current).then((summary) => {
            if (cancelled || !summary) return;
            setFigures({
                banked: Math.max(0, summary.totalMinutePoints - summary.todayMinutes),
                today: summary.todayMinutes,
            });
        });
        return () => { cancelled = true; };
    }, [user?.id, language]);

    const showToday = figures !== null && figures.today > 0;
    // The today column wears today's progress bracket (src/minutePoints/progressBracket.ts):
    // grey under 3 minutes, orange from 3, light blue from 10, purple from 20 — ground, pill and ink.
    const todayPaint = bracketPaintFor(figures?.today ?? 0);

    return (
        <SectionCard
            className={className ? `bank-banner ${className}` : "bank-banner"}
            sx={{
                display: "grid",
                // Accumulated takes the rest; today sizes to its content. With no today
                // column the single `1fr` track spans the card.
                gridTemplateColumns: showToday ? "1fr auto" : "1fr",
                padding: 0,
                overflow: "hidden",
            }}
        >
            {/* ── Accumulated column: header + big figure, both centered in the column ── */}
            <Box
                className="bank-banner__accumulated"
                sx={{
                    minWidth: 0,
                    padding: "14px 16px",
                    textAlign: "center",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "center",
                }}
            >
                <Typography
                    component="h3"
                    className="bank-banner__title"
                    sx={{
                        fontFamily: FONTS.sans,
                        fontSize: SIZE.subtitle,
                        fontWeight: WEIGHT.semibold,
                        lineHeight: LEADING.tight,
                        color: COLORS.onSurface,
                    }}
                >
                    Accumulated minutes
                </Typography>
                {/* Same numeral recipe as StatCard's `.stat-card__value` (38px / 600 /
                    −0.035em), so this figure matches the app's other big stats. */}
                <Typography
                    component="div"
                    className="bank-banner__value"
                    sx={{
                        fontFamily: FONTS.sans,
                        fontSize: 38,
                        fontWeight: 600,
                        letterSpacing: "-0.035em",
                        lineHeight: 1.05,
                        marginTop: "4px",
                        color: COLORS.onSurface,
                    }}
                >
                    {/* Flame + duration centered TOGETHER as one unit: the flame sits in
                        the flow, so it counts toward the width the column centers. */}
                    <Box component="span" className="bank-banner__value-figure" sx={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                        <Icon
                            className="bank-banner__value-flame"
                            name="local_fire_department"
                            size={32}
                            color={COLORS.fireActive}
                            fill={1}
                        />
                        {/* Held at an em dash until the summary lands, so the card keeps
                            its height and nothing under it shifts. */}
                        {figures ? (
                            <DurationFigure minutes={figures.banked} unitFontSize={20} unitColor={COLORS.textSecondary} partClassName="bank-banner__value-part" />
                        ) : "—"}
                    </Box>
                </Typography>
            </Box>

            {/* ── Today column: the card's right side ──
                Full card height (a grid cell stretches), clipped to the card's right
                corners by the card's `overflow: hidden`. One `rowBorder` hairline on its
                inner edge divides it from the accumulated column. Painted in today's
                progress bracket (`todayPaint`): ground the bracket's palest tint
                (orgTint / bluTint / purTint); the PILL inside sits on its stronger surface
                (org / blu / pur) in its flame ink, so the number is the one saturated
                thing in it. */}
            {showToday && (
                <Box
                    className="bank-banner__today"
                    title={`${figures.today} minutes today — added at the start of tomorrow`}
                    sx={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "6px",
                        // 16px sides (was 8px) so the pill doesn't press against
                        // the divider and the card edge (user, 2026-11-14).
                        padding: "10px 16px",
                        backgroundColor: todayPaint.tint,
                        borderLeft: `1px solid ${COLORS.rowBorder}`,
                    }}
                >
                    {/* Two lines on purpose: on one, the 10px tracked caps run ~112px and
                        widen the column, squeezing the accumulated side on small phones.
                        `textSecondary` rather than Label's default `textFaint`, which
                        washes out on the orgTint ground. */}
                    <Label className="bank-banner__today-label" color={COLORS.textSecondary} sx={{ lineHeight: 1.25 }}>
                        Today's
                        <br />
                        minutes
                    </Label>
                    {/* One pill reading "+🔥 26": the `+` sits INSIDE it, directly against
                        the flame (user, 2026-12-13 — outside the pill it floated ~14px away:
                        the 3px row gap, the pill's 7px left padding and the flame glyph's own
                        side bearing all stacked up between the sign and the flame). */}
                    <Box
                        className="bank-banner__today-pill"
                        sx={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "2px",
                            padding: "4px 9px 4px 7px",
                            borderRadius: "999px",
                            backgroundColor: todayPaint.surface,
                            color: todayPaint.flame,
                            ...DATA_TYPE,
                            // Proportional digits here, overriding DATA_TYPE's tabular-nums:
                            // the pill shows one figure that never lines up in a column, and
                            // a tabular "1" carries 2–3px of air on its left, which widened
                            // the flame-to-digit gap and made the flame look pushed left.
                            fontVariantNumeric: "normal",
                            // Digits at 15px, unit letters at 11px — the same
                            // big-digits / small-units split as the main figure.
                            fontSize: 15,
                            lineHeight: 1,
                            whiteSpace: "nowrap",
                        }}
                    >
                        {/* 18px, a touch above the 15px digits so the sign holds its own
                            beside the 19px flame. The negative right margin cancels the
                            pill's 2px gap (the Material flame fills only x 160–800 of its
                            960 box, so ~3px of its own air still sits between sign and
                            flame — the same as on the flame's right, keeping it centred
                            between the sign and the digits; -3px made the left side tight). */}
                        <Box component="span" className="bank-banner__today-sign" sx={{ fontSize: 18, fontWeight: 600, marginRight: "-2px" }}>
                            +
                        </Box>
                        {/* 19px, a step above the 15px digits: the flame is the pill's
                            emblem, and at digit size it read as a stray glyph.
                            Lifted 1px (user, 2026-12-13): the flame's ink sits ~0.7px low in
                            its 960 box (149 units of air above the tip, 80 below the base)
                            while the `+` and digits sit high in theirs, so box-centred it
                            read as sagging. Transform on the svg root only; the sway/swell
                            groups inside keep their own origins. */}
                        <BracketFlame className="bank-banner__today-flame" minutes={figures.today} size={19} sx={{ transform: "translateY(-1px)" }} />
                        <span className="bank-banner__today-duration">
                            <DurationFigure minutes={figures.today} unitFontSize={11} unitColor="inherit" partClassName="bank-banner__today-part" hideMinuteUnit />
                        </span>
                    </Box>
                </Box>
            )}
        </SectionCard>
    );
}

/**
 * A minute balance as "1h 26m" (y-w-d-h-m ladder, docs/DAILY_MINUTE_BANKING.md § 6),
 * the digits at the surrounding font size and the unit letters smaller. Used twice:
 *   • the main figure — 38px digits, 20px units in the secondary ink. Shrinking the
 *     suffixes cuts the width by about a third, which is what keeps a long balance
 *     ("2w 3d 4h 10m") inside the accumulated column on a phone;
 *   • the today pill — 15px digits, 11px units in the pill's own flame ink, with the
 *     trailing "m" dropped (`hideMinuteUnit`; user, 2026-11-14): the "Today's minutes"
 *     label above already names the unit, so "+🔥 26" / "+🔥 1h 26" reads cleanly.
 */
function DurationFigure({
    minutes,
    unitFontSize,
    unitColor,
    partClassName,
    hideMinuteUnit = false,
}: {
    minutes: number;
    unitFontSize: number;
    /** A COLORS token, or "inherit" to take the surrounding ink. */
    unitColor: string;
    /** BEM base for each part; the unit letter gets `${partClassName}-unit`. */
    partClassName: string;
    /** Omit the "m" suffix on the minutes part (the larger units keep theirs). */
    hideMinuteUnit?: boolean;
}) {
    const parts = minutesAsDurationParts(minutes, { weeks: true, years: true });
    return (
        <>
            {parts.map(({ value, unit }, index) => (
                <span key={unit} className={partClassName}>
                    {index > 0 && " "}
                    {value}
                    {!(hideMinuteUnit && unit === "m") && (
                    <Box
                        component="span"
                        className={`${partClassName}-unit`}
                        sx={{ fontSize: unitFontSize, fontWeight: 500, letterSpacing: 0, color: unitColor, marginLeft: "1px" }}
                    >
                        {unit}
                    </Box>
                    )}
                </span>
            ))}
        </>
    );
}

export default BankBanner;
