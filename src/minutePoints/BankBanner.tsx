import { Box, Typography } from "@mui/material";
import { useLayoutEffect, useRef, useState } from "react";
import Icon from "../components/Icon";
import { useBankedMinutes } from "./useBankedMinutes";
import { COLORS } from "../theme/colors";
import { DATA_TYPE, FONTS } from "../theme/fonts";
import { minutesAsDurationParts } from "../utils/formatDuration";
import { bracketPaintFor } from "./progressBracket";
import BracketFlame from "./BracketFlame";

/** The today pill's gap off the figure's right edge (its `marginLeft`). */
const TODAY_PILL_GAP_PX = 4;

/**
 * BankBanner — the AccountSheet's minute bank (docs/DAILY_MINUTE_BANKING.md § 6),
 * directly under the profile row: one centered figure printed straight on the sheet's
 * ground, with today's minutes as a pill badge on its top-right corner — no card, no
 * title, no today box or label (user, 2026-12-14).
 *
 *        🔥 21h 24m (+🔥 1h 26m)   ← today pill: top edge level with the digits' top
 *          ↑ big figure: banked
 *
 * The pill is painted in today's PROGRESS BRACKET (src/minutePoints/progressBracket.ts
 * → `bracketPaintFor`): the bracket's surface as its fill, its flame colour as its ink —
 * grey under 3 minutes, orange from 3, blue from 10, purple from 20, gold from 40.
 *
 * The real balance is the sum of the two. The split is presentational — the server has
 * already credited today's minutes to the NET wallet (§ 2) — and it mirrors the hp
 * banking run, which re-enacts today's minutes joining the bank on the next streak day.
 *
 *   • Main figure = `max(0, totalMinutePoints − todayMinutes)`. Clamped because the
 *     template-author −N tool debits NET without lowering today's `minutesEarned`.
 *   • The today pill is NOT rendered while today is 0 (Q11b). It is absolutely
 *     positioned, so it does not move the banked figure off centre — UNLESS the pill
 *     would run past the banner's right edge (a long balance on a narrow phone). Then
 *     the figure slides left by exactly the overflow, no further, and never past the
 *     banner's left edge (`useTodayPillShift`, user 2026-12-21).
 *   • No title over the figure (dropped 2026-12-14) and no caption under it.
 *
 * STRUCTURE: a bare centered block carrying `SectionCard`'s `14px 18px 0` gutter (the
 * sheet body has no side padding), so it lines up with the library panel below. The
 * pill is a child of the figure's inline box (`position: relative`), anchored at
 * `left: 100%; top: 8px` — its top edge level with the top of the digits.
 *
 * Reads its figures through `useBankedMinutes` (shared with the Deck Tower's floor print,
 * TowerBankPrint), which loads on mount: the sheet is mounted only while open, so every
 * open is fresh.
 *
 * Not tappable and unboxed, so no outline (CLAUDE.md "Buttons & cards"). Language-scoped
 * to `user.selectedLanguage`.
 *
 * LAYER: client view (minute-points feature). Data via `useBankedMinutes`.
 */
function BankBanner({ className }: { className?: string }) {
    const figures = useBankedMinutes();

    const showToday = figures !== null && figures.today > 0;
    // The today pill wears today's progress bracket (src/minutePoints/progressBracket.ts):
    // its surface as the fill, its flame colour as the ink (grey under 3 minutes, orange
    // from 3, blue from 10, purple from 20, gold from 40).
    const todayPaint = bracketPaintFor(figures?.today ?? 0);
    const { bannerRef, figureRef, pillRef, shiftPx } = useTodayPillShift(showToday);

    return (
        // One centered figure printed straight on the sheet's ground — no card, no title,
        // no today box or label (user, 2026-12-14). It keeps `SectionCard`'s `14px 18px 0`
        // gutter so it lines up with the library panel below.
        <Box
            ref={bannerRef}
            className={className ? `bank-banner ${className}` : "bank-banner"}
            sx={{ margin: "14px 18px 0", paddingY: "6px", textAlign: "center" }}
        >
            {/* StatCard's `.stat-card__value` recipe (600 / −0.035em) set larger, 48px
                over its 38: with no title, the figure alone carries the row. */}
            <Typography
                component="div"
                className="bank-banner__value"
                sx={{
                    fontFamily: FONTS.sans,
                    fontSize: 48,
                    fontWeight: 600,
                    letterSpacing: "-0.035em",
                    lineHeight: 1.05,
                    color: COLORS.onSurface,
                }}
            >
                {/* Flame + duration centered TOGETHER as one unit: the flame sits in the
                    flow, so it counts toward the width the row centers. `position:
                    relative` anchors the today pill to this figure's top-right corner.
                    `shiftPx` slides the figure (pill and all) left when the pill would
                    otherwise run off the right edge — see useTodayPillShift. */}
                <Box
                    component="span"
                    ref={figureRef}
                    className="bank-banner__value-figure"
                    sx={{
                        position: "relative",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                        transform: shiftPx > 0 ? `translateX(-${shiftPx}px)` : undefined,
                    }}
                >
                    <Icon
                        className="bank-banner__value-flame"
                        name="local_fire_department"
                        size={40}
                        color={COLORS.fireActive}
                        fill={1}
                    />
                    {/* Held at an em dash until the summary lands, so the row keeps its
                        height and nothing under it shifts. */}
                    {figures ? (
                        <DurationFigure minutes={figures.banked} unitFontSize={24} unitColor={COLORS.textSecondary} partClassName="bank-banner__value-part" />
                    ) : "—"}

                    {/* ── Today pill: a badge on the big figure's top-right corner ──
                        Absolutely positioned (`left: 100%`), so it hangs off the figure
                        and does NOT count toward the width the row centers: the banked
                        figure stays dead-centre whether or not today has minutes. Its TOP
                        edge lines up with the TOP of the digits (user, 2026-12-14), not
                        the line box: the 48px / 1.05 line box puts Instrument Sans's cap
                        line ~0.17em (≈8px) below the box top, so `top: 8px`. Retune it if
                        the figure's size or line-height changes. Not rendered while today
                        is 0 (Q11b). */}
                    {showToday && (
                        <Box
                            ref={pillRef}
                            className="bank-banner__today-pill"
                            title={`${figures.today} minutes today — added at the start of tomorrow`}
                            sx={{
                                position: "absolute",
                                left: "100%",
                                top: "8px",
                                marginLeft: `${TODAY_PILL_GAP_PX}px`,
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
                                // Reset the big figure's tracking, inherited through the span.
                                letterSpacing: 0,
                                // Digits at 15px, unit letters at 11px — the same
                                // big-digits / small-units split as the main figure.
                                fontSize: 15,
                                // Reset the big figure's 600: the pill keeps the body
                                // weight it had when it sat outside the figure.
                                fontWeight: 400,
                                lineHeight: 1,
                                whiteSpace: "nowrap",
                            }}
                        >
                            {/* The `+` sits INSIDE the pill, directly against the flame (user,
                                2026-12-13). 18px, a touch above the 15px digits so the sign
                                holds its own beside the 19px flame. The negative right margin
                                cancels the pill's 2px gap (the Material flame fills only
                                x 160–800 of its 960 box, so ~3px of its own air still sits
                                between sign and flame — the same as on the flame's right). */}
                            <Box component="span" className="bank-banner__today-sign" sx={{ fontSize: 18, fontWeight: 600, marginRight: "-2px" }}>
                                +
                            </Box>
                            {/* 19px, a step above the 15px digits: the flame is the pill's
                                emblem, and at digit size it read as a stray glyph.
                                Lifted 1px (user, 2026-12-13): the flame's ink sits ~0.7px low
                                in its 960 box while the `+` and digits sit high in theirs, so
                                box-centred it read as sagging. Transform on the svg root only;
                                the sway/swell groups inside keep their own origins. */}
                            <BracketFlame className="bank-banner__today-flame" minutes={figures.today} size={19} sx={{ transform: "translateY(-1px)" }} />
                            <span className="bank-banner__today-duration">
                                <DurationFigure minutes={figures.today} unitFontSize={11} unitColor="inherit" partClassName="bank-banner__today-part" />
                            </span>
                        </Box>
                    )}
                </Box>
            </Typography>
        </Box>
    );
}

/**
 * How far to slide the centred banked figure LEFT so its absolutely-positioned today
 * pill stays inside the banner (user, 2026-12-21). The figure is centred in the banner,
 * so with W = banner width, F = figure width, P = pill width:
 *
 *     pill's right edge − banner's right edge = (F − W) / 2 + gap + P
 *
 * A positive value is the overflow; the figure shifts by exactly that, so it stays as
 * close to centre as the pill allows. Clamped to the figure's own centring slack
 * ((W − F) / 2) so its LEFT edge never leaves the banner either; if figure + pill are
 * wider than the banner outright, the pill still overflows by the remainder.
 *
 * Pure layout math over `offsetWidth`s, which ignore the transform this hook applies,
 * so applying the shift can never feed back into the measurement. A ResizeObserver on
 * all three boxes re-measures when the sheet resizes, a figure changes, or the web
 * font lands.
 */
function useTodayPillShift(showToday: boolean) {
    const bannerRef = useRef<HTMLDivElement>(null);
    const figureRef = useRef<HTMLSpanElement>(null);
    const pillRef = useRef<HTMLDivElement>(null);
    const [shiftPx, setShiftPx] = useState(0);

    useLayoutEffect(() => {
        const banner = bannerRef.current;
        const figure = figureRef.current;
        const pill = pillRef.current;
        if (!showToday || !banner || !figure || !pill) {
            setShiftPx(0);
            return;
        }
        const measure = () => {
            const bannerWidth = banner.clientWidth;
            const figureWidth = figure.offsetWidth;
            const overflow = (figureWidth - bannerWidth) / 2 + TODAY_PILL_GAP_PX + pill.offsetWidth;
            const slack = Math.max(0, (bannerWidth - figureWidth) / 2);
            // Whole pixels, so sub-pixel jitter doesn't churn renders.
            setShiftPx(Math.ceil(Math.min(Math.max(0, overflow), slack)));
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(banner);
        observer.observe(figure);
        observer.observe(pill);
        return () => observer.disconnect();
    }, [showToday]);

    return { bannerRef, figureRef, pillRef, shiftPx };
}

/**
 * A minute balance as "1h 26m" (y-w-d-h-m ladder, docs/DAILY_MINUTE_BANKING.md § 6),
 * the digits at the surrounding font size and the unit letters smaller. Used twice:
 *   • the main figure — 48px digits, 24px units in the secondary ink. Shrinking the
 *     suffixes cuts the width by about a third, which is what keeps a long balance
 *     ("2w 3d 4h 10m") inside the accumulated column on a phone;
 *   • the today pill — 15px digits, 11px units in the pill's own flame ink. It shows
 *     its "m" again (2026-12-14): it was dropped while a "Today's minutes" label named
 *     the unit, and that label is gone.
 */
function DurationFigure({
    minutes,
    unitFontSize,
    unitColor,
    partClassName,
}: {
    minutes: number;
    unitFontSize: number;
    /** A COLORS token, or "inherit" to take the surrounding ink. */
    unitColor: string;
    /** BEM base for each part; the unit letter gets `${partClassName}-unit`. */
    partClassName: string;
}) {
    const parts = minutesAsDurationParts(minutes, { weeks: true, years: true });
    return (
        <>
            {parts.map(({ value, unit }, index) => (
                <span key={unit} className={partClassName}>
                    {index > 0 && " "}
                    {value}
                    <Box
                        component="span"
                        className={`${partClassName}-unit`}
                        sx={{ fontSize: unitFontSize, fontWeight: 500, letterSpacing: 0, color: unitColor, marginLeft: "1px" }}
                    >
                        {unit}
                    </Box>
                </span>
            ))}
        </>
    );
}

export default BankBanner;
