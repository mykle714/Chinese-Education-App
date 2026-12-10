import React, { useEffect, useRef } from "react";
import { Box } from "@mui/material";
import FireCount, { HEADER_FIRE_COUNT_FONT_SIZE, HEADER_FIRE_GLYPH_PX, INK_BOTTOM_PCT, INK_TOP_PCT } from "./FireCount";
import { useMinutePoints } from "./useMinutePoints";
import { useAuth } from "../AuthContext";
import { useMinutePointsPaused } from "./minutePointsPause";
import { COLORS } from "../theme/colors";
import { useBankingAnchorRef, useBankingFrame } from "./dailyBanking/DailyBankingContext";
import { flameToneFor } from "./progressBracket";
import { usePinnedFlame } from "./flameBracketOverride";

/**
 * The largest rise (in points of the ink band) that is allowed to ANIMATE. One second of
 * study advances the level by exactly 1/60 of the band, so anything appreciably larger is
 * not a tick — it is the first paint after the day's total loads from the server, or a
 * resume, or any other jump — and animating it would sweep the flame from empty to its
 * real level in a single second, which reads as sixty seconds of progress arriving at
 * once. Those jumps snap; only the per-second creep is interpolated.
 */
const SMOOTH_STEP_LIMIT_PCT = ((INK_TOP_PCT - INK_BOTTOM_PCT) / 60) * 1.6;

/**
 * The minute-points flame — the app's single earning indicator, in every header.
 *
 * The VISUAL is `FireCount` — the design's `.hd .fire` / `.lhd .fire` treatment: a
 * `local_fire_department` flame (`BracketFlame`: one tone under 10 minutes, two from 10,
 * three and burning from 20) beside a mono count at `HEADER_FIRE_COUNT_FONT_SIZE` (18px since 2026-11-05 — 16px in the header scale-up, then bumped once more; 14px from 2026-10-26; the design's 11px before)
 * in `FIRE_COUNT_INK` (medium),
 * both in the flame colour of today's progress bracket (`flameToneFor` — `COLORS.fireActive`
 * #E65100 under 10 minutes, the design's hex; `fireBlue` from 10, `firePurple` from 20;
 * docs/MINUTE_POINTS_SYSTEM.md § "Bracketed progress"), with a 4px gap. Nothing else: no MUI `Badge` bubble, no bordered counter chip, no drop-shadow
 * glow, no circular ground. This file is the STATE around it — the hooks, the
 * eligibility branch, the per-second tick and the pulse — and owns no markup of its own
 * beyond the pulse wrapper. The split exists because the profile page shows somebody
 * ELSE's minutes with the same visual and must not inherit this file's viewer-scoped
 * hooks; see `FireCount`'s header.
 *
 * ── WHY IT GOT SMALLER RATHER THAN RESTYLED ──────────────────────────────────────────
 * The old badge was a 24px filled MUI icon carrying an overlaid count bubble and an
 * animated orange glow. It read as the loudest thing in the header on every page — and it
 * is ambient: it reports that time is accruing, which is true almost all of the time. The
 * design demotes it to a quiet mono readout beside a small glyph, so it is legible when
 * looked at and silent when not. The one moment it should be noticed — a point actually
 * landing — is still animated, and now that it is the only motion in the component, a
 * short scale pulse is enough.
 *
 * ── THE FLAME IS THE SECONDS COUNTER ─────────────────────────────────────────────────
 * Progress toward the next point used to be a literal `42s` suffix beside the count. Two
 * numbers sat side by side in the same readout, one of which (the count) matters and one
 * of which (the seconds) is pure countdown noise the eye has to parse to discard. The
 * seconds are now drawn INSIDE the glyph: the flame renders twice, a hollow ghost of
 * itself underneath and a solid `fireActive` copy on top clipped to a bottom-anchored
 * window whose height is `progressToNextPoint`. The flame therefore fills with orange over
 * the minute and empties the instant a point lands — the same information, read as a level
 * rather than as a number, and it costs no horizontal space in the header.
 *
 * The clip height carries a 1s LINEAR transition so the level creeps continuously between
 * the hook's one-second ticks instead of stepping. That transition plays for ONE shape of
 * change only — a rise of about 1/60 of the band, which is what one second of study is
 * worth (`SMOOTH_STEP_LIMIT_PCT`). Everything else snaps: the wrap at a point landing
 * (interpolating it would drain the flame over a second and read as losing progress — the
 * scale pulse marks the moment instead), and any larger rise, which is a load or a resync
 * and would otherwise sweep a whole minute of progress past the eye in one second.
 *
 * ── THE STATES ───────────────────────────────────────────────────────────────────────
 * The badge draws in one of two MODES, chosen by whether the current page can earn at all
 * (`isEligiblePage`). The gauge only exists where the number it reports can move.
 *
 *   OFF-STUDY MODE (every menu, hub and browse surface — the deck browsers, the hubs, the
 *   mastery centers; the cdps and the dictionary left this group on 2026-09-04, when they
 *   became study surfaces). One flat, solid `fireActive` flame beside the count. No ghost, no clipped fill
 *   layer, no pulse. A part-full gauge on a page that cannot fill it is a lie the eye has
 *   to re-check every time it lands there: it invites the learner to watch a level that
 *   is frozen by construction. The count is still the real balance, so the flame here is
 *   pure identity — "this is your minutes number" — and nothing more.
 *
 *   STUDY MODE (`MINUTE_POINTS_ELIGIBLE_PAGES`) — the ghost + fill treatment, in two
 *   activity states:
 *     active  the flame in fireActive orange, filling; time is accruing.
 *     idle    the same flame and the same level, in muted ink — an eligible page the user
 *             has gone quiet on. Only the COLOUR changes between active and idle: the
 *             level is neither reset nor flattened, because the banked seconds are not
 *             lost, because resetting it made every resume replay the whole fill in one
 *             second, and because a learner returning to the page should find the flame
 *             where they left it.
 *     paused  same muted ink plus a struck-through count — accumulation is deliberately on
 *             hold (flp icon-layout editor). The old treatment overlaid a large red
 *             no-entry glyph on the flame, which at header sizes is a red smudge, and
 *             which would now also obscure the fill level; a line through the number says
 *             "this is not counting" at any size and leaves the glyph alone.
 *
 * Calls `useMinutePoints` internally rather than taking it as a prop, so the per-second
 * tick re-renders this leaf only — never the page hosting it, which would interrupt an
 * in-progress drag gesture.
 *
 * Rendered by: `PageHeader` itself, LAST in its right slot, on EVERY header in the app —
 * pages neither import nor pass it. On a page that is not in MINUTE_POINTS_ELIGIBLE_PAGES
 * `useMinutePoints` also forces `isActive` false; the badge does not lean on that, it
 * branches on `isEligiblePage` directly, because "cannot earn here" and "could earn here
 * but has gone quiet" are different answers and only the second one has a level to show.
 *
 * Renders nothing when signed out — there is no balance to report, and "0" would read
 * as a broken counter rather than as "no account".
 *
 * ── THE DAILY BANKING RUN (td only) ──────────────────────────────────────────────────
 * Under DeckTowerPage's `DailyBankingProvider`, the first td visit of a streak day plays a
 * banking run (docs/DAILY_MINUTE_BANKING.md): while a frame is live the badge draws the
 * RUN's count and fill instead of its own — yesterday's figure on a full flame, draining
 * to 0 while embers leave for the avatar, then counting up to today's figure. The
 * badge also registers itself as the embers' `flame` anchor. Outside the provider the
 * frame is always null and none of this applies.
 */
const MinutePointsFireBadge: React.FC = () => {
    const { user } = useAuth();
    const minutePoints = useMinutePoints();
    const paused = useMinutePointsPaused();
    // Non-null only during an td banking run — see THE DAILY BANKING RUN above.
    const banking = useBankingFrame();
    const flameAnchorRef = useBankingAnchorRef("flame");
    // Feature-tester pin (flameBracketOverride.ts): a bracket's flame instead of today's, or
    // the empty (unlit) flame. Look only; the count and minute points stay real.
    const pinnedFlame = usePinnedFlame();
    const pinnedEmpty = pinnedFlame?.kind === "empty";
    const pinnedFlameMinutes = pinnedFlame?.kind === "bracket" ? pinnedFlame.minutes : null;

    // A page that cannot accrue minutes gets the flat solid flame — see OFF-STUDY MODE
    // above. Note this is NOT `!isActive`: an eligible page the learner has gone quiet on
    // is still a study surface and keeps its (greyed) gauge.
    const isStudySurface = minutePoints.isEligiblePage;
    const earning = !paused && minutePoints.isActive;
    // Off-study the flame is always solid: there is no earning/idle distinction to report
    // there, so greying it would only ask a question the page cannot answer. Its colour is
    // TODAY's progress bracket (src/minutePoints/progressBracket.ts) — orange through the
    // ninth minute, light blue from the tenth, purple from the twentieth — so the flame
    // changes colour the moment today crosses 10 and 20. `currentPoints` is today's
    // minutes for the selected language, the same figure the badge prints.
    // A bracket pin replaces today's minutes as the flame's bracket, and keeps the flame lit
    // even while idle: an idle-grey flame would hide the layers being tested. The empty pin
    // does the opposite: unlit everywhere, off-study pages included.
    const flameMinutes = pinnedFlameMinutes ?? minutePoints.currentPoints;
    const flameLit = !pinnedEmpty && (earning || !isStudySurface || pinnedFlameMinutes !== null);
    const bracketTone = flameToneFor(flameMinutes);
    const tone = flameLit ? bracketTone : COLORS.textSecondary;

    // 0–100 progress toward the next minute point, mapped onto the glyph's ink band.
    // Computed whether or not we are earning: the seconds already banked are not lost when
    // the learner goes quiet, so the LEVEL must not move on an activity change — only its
    // colour does. (Zeroing it while idle made every resume replay a 0→level rise in one
    // second, and `ACTIVITY_TIMEOUT_MS` is 15s, so that was most of the time.)
    const progress = Math.min(100, Math.max(0, minutePoints.progressToNextPoint));
    const fillHeightPct = progress <= 0
        ? 0
        : INK_BOTTOM_PCT + (progress / 100) * (INK_TOP_PCT - INK_BOTTOM_PCT);

    // Animate ONLY a plausible one-second rise (1/60 of the band). A drop is the wrap at a
    // point landing — interpolating it would drain the flame over a second and read as
    // losing progress. A rise bigger than one tick is a load or a resync, and sweeping up
    // to it would look like a minute passing in a second. Both snap.
    // Compared against the level the DOM currently shows: the effect below updates the ref
    // AFTER the render, so this render still sees the previous one.
    const prevFillRef = useRef<number>(fillHeightPct);
    const step = fillHeightPct - prevFillRef.current;
    const isSmoothTick = step > 0 && step <= SMOOTH_STEP_LIMIT_PCT;
    useEffect(() => {
        prevFillRef.current = fillHeightPct;
    });

    // Hooks first, then bail: a signed-out visitor on a public page has no minute
    // balance, so the header shows no flame at all.
    if (!user) return null;

    if (banking) {
        // The run's frame replaces the live readout wholesale. Always lit (the run only
        // plays on the off-study td), in the bracket of the count it is SHOWING — so a
        // 20+ day opens purple and steps down to blue and orange as it drains, then climbs
        // back through today's brackets on the count-up. Always a gauge (the fill IS the
        // drain), never the point-landing pulse (the drain and the embers are the motion).
        const bankingFillPct = banking.fillLevel <= 0
            ? 0
            : INK_BOTTOM_PCT + banking.fillLevel * (INK_TOP_PCT - INK_BOTTOM_PCT);
        return (
            <Box
                className="minute-points-fire-badge minute-points-fire-badge--banking"
                ref={flameAnchorRef}
                sx={{ display: "inline-flex" }}
            >
                <FireCount
                    value={banking.displayCount}
                    tone={flameToneFor(banking.displayCount)}
                    flameMinutes={banking.displayCount}
                    glyphSize={HEADER_FIRE_GLYPH_PX}
                    countFontSize={HEADER_FIRE_COUNT_FONT_SIZE}
                    fillPct={bankingFillPct}
                    title={`${banking.displayCount} minute points`}
                />
            </Box>
        );
    }

    return (
        // The pulse is the one thing that is NOT `FireCount`'s: it marks a point
        // LANDING, which is an event in this component's state rather than a property
        // of the readout, and it has to scale the glyph and numeral together — so it
        // belongs on a wrapper rather than inside the shared visual.
        <Box
            className="minute-points-fire-badge"
            ref={flameAnchorRef}
            sx={{
                display: "inline-flex",
                animation: (earning && minutePoints.isAnimating)
                    ? "minutePointsFirePulse 0.6s ease-out"
                    : "none",
                "@keyframes minutePointsFirePulse": {
                    "0%, 100%": { transform: "scale(1)" },
                    "50%": { transform: "scale(1.16)" },
                },
            }}
        >
            <FireCount
                value={minutePoints.currentPoints}
                tone={tone}
                // The bracket's layered flame only while lit; idle/paused grey is one tone.
                flameMinutes={flameLit ? flameMinutes : undefined}
                glyphSize={HEADER_FIRE_GLYPH_PX}
                    countFontSize={HEADER_FIRE_COUNT_FONT_SIZE}
                // Off-study there is no level to show — see OFF-STUDY MODE above.
                // `undefined` is what tells `FireCount` to draw one flat solid flame.
                // The empty pin drains the gauge (study pages only: off-study has none).
                fillPct={isStudySurface ? (pinnedEmpty ? 0 : fillHeightPct) : undefined}
                animateFill={isSmoothTick}
                struck={paused}
                // The seconds are no longer written out, so the only place the exact
                // figure survives is the accessible name.
                title={`${minutePoints.currentPoints} minute points — ${minutePoints.liveSeconds}s toward the next`}
            />
        </Box>
    );
};

export default MinutePointsFireBadge;
