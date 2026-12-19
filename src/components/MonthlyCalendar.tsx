import { useEffect, useRef, useState } from "react";
import { Box, ButtonBase, Typography } from "@mui/material";
import type { SxProps, Theme } from "@mui/material/styles";
import { keyframes } from "@mui/system";
import Icon from "./Icon";
import { Label } from "./primitives";
import { useCalendarMinutePoints, type CalendarDayData } from "../hooks/useCalendarMinutePoints";
import { streakDayLabel } from "../minutePoints/streakDay";
import { bracketPaintFor } from "../minutePoints/progressBracket";
import { COLORS, RAMP } from "../theme/colors";
import { DATA_TYPE, FONTS } from "../theme/fonts";
import { LEADING, SIZE, WEIGHT } from "../theme/scale";
import { halfKeycapSx } from "../theme/halfKeycap";
import { silhouetteCenteredInsets } from "../theme/diagonalWall";
import { BAND_MARK } from "../utils/categoryColors";
import { useAuth } from "../AuthContext";
import { prefersReducedMotion } from "../utils/pageTransition";
import { useMonthStickers } from "../stickers/stickerStore";
import StickerLayer from "../stickers/StickerLayer";
import type { StickerAnimation } from "../stickers/stickerArt";
import type { PlacedSticker } from "../api/stickers";
import { ARENA_CLOSE_DOW, ARENA_WEEK_START_DOW } from "../utils/arenaWeek";
import { isFeatureEnabled } from "../../server/contracts/featureFlags";

/**
 * MonthlyCalendar — this month's study days for the selected language, drawn as a BOARD
 * in the Deck Tower's object style: a recognisable thing of its own (user, 2026-12-10 —
 * "more of a thing … an item users can recognize throughout the app"), not a grid printed
 * on the page (docs/MINUTE_POINTS_SYSTEM.md, docs/TOWER_STYLE_SHIFT.md).
 *
 *   ┏━━━━━━━━━━━━━━━━━━━━━━━━━┓
 *   ┃ December 2026 [‹][›][🔥]┃          ← title strip (month left-set, `COLORS.header` grey) + the title keys
 *   ┃  S   M   T   W   T   F  S┃          ← weekday overlines, in the strip, over each column
 *   ┣───┬───┬───┬───┬───┬───┬─┫
 *   ┃1  │2  │3  │ …           ┃          ← ONE figure per cell, top-left: the date, or
 *   ┃   │   │   │             ┃            (key latched) the day's minutes
 *   ┗━━━━━━━━━━━━━━━━━━━━━━━━━┛▐▌        ← the face, on a diagonal wall
 *     ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▘        ← the wall in the blended utcm colours; ink round the face and round the whole
 *
 * TITLE KEYS (user, 2026-12-12): every key in the title strip is a `TITLE_KEY_PX` (34px) half
 * keycap, right-aligned and centred on the title row: the MONTH KEYS (when on) then the
 * MINUTES KEY. "Make all the buttons bigger, they are too small": the minutes key was 26px.
 *
 * MONTH NAV (`monthNav`, user 2026-12-12; the FIRST calendar feature that only one host
 * gets — the AccountSheet's, `src/pages/account/AccountPane.tsx`): ‹ › keys step through
 * months. Back stops at the month of the learner's first activity
 * (`userFirstActivityDate`); forward stops at the current streak month — no future months.
 * The stepped-to month is component state, not remembered; a language switch resets it.
 * A step SWIPES THE WHOLE BOARD (user, 2026-12-12: "using the buttons should do a swiping
 * animation"; then "the entire calendar panel should slide, not its content"): the board —
 * face, wall, outline, title strip and keys — slides out toward the side the arrow points away
 * from, the month swaps, and the new board slides in from the other side
 * (`MONTH_SLIDE_OUT_MS` ease-in, then `MONTH_SLIDE_IN_MS` ease-out). The root clips it at the
 * host's edges (`overflow: hidden`, month nav only), so it never widens a scrolling host.
 * One month is mounted at a time (no two-board track), so the new month's data loads during
 * the slide. Taps during a slide are ignored; reduced motion swaps at once.
 * A host that pins `yearMonth` (the sticker scene) never shows them. While a month loads,
 * the cells show bare dates rather than the last month's figures (the hook's data is used
 * only when its `yearMonth` is the one shown).
 *
 * NO LEGEND (user, 2026-12-12: "let's get rid of the legend"). The flame/penalty key that sat
 * under the board was removed; the minutes figures' bracket inks carry no key now.
 *
 * NEUTRAL ON PURPOSE (user, 2026-12-10): the colour lives in the minutes figures (bracket
 * inks), so the board itself is white and grey — a `COLORS.white` face, a
 * `COLORS.header` grey title strip — plus ink. The one exception is the
 * board's SIDES (THE BOARD, below). WHITE/GREY, NOT CARD STOCK (user, 2026-12-12:
 * "change the color scheme from beige to white/grey"); it was the tower's cream `cardFace` +
 * beige `cardBeige` until then.
 *
 * THE BOARD (user, 2026-12-10: "styled like td … just a board … thicken and blacken the
 * outer outline"; the desk-calendar binder rings of the same morning were dropped):
 *   • face    white, SectionCard's 18px radius; `overflow: hidden` clips the grid to its corners.
 *   • wall    `BOARD_WALL_PX` thick, DIAGONAL down-right — the face's silhouette stepped 1px
 *             at a time along the tower's (1, 1). Filled with the four utcm band colours
 *             (`BAND_MARK`: red, yellow, green, blue, repeating), each blending
 *             into the next (user, 2026-12-18: "go back to the keycap style but … move our
 *             rainbow border to be the sides' fill color"), its colour lines square to the
 *             face's edges and fanning round the corner (`wallFillSx`). The bottom-right
 *             corner is a little rounder than the face's (`BOARD_OUTER_CORNER_EXTRA_PX`), and both
 *             ink lines thin through it alike (`BOARD_CORNER_TAPER_PX`). From 2026-12-12 to then the board
 *             was flat and those colours were its outline; before that the wall was the card
 *             stock's `cardWall`.
 *   • outline `BOARD_OUTLINE_PX` ink on every edge of the solid (user, 2026-12-18: "also …
 *             a thick outline for the top face"): round the top face, so a black line parts
 *             it from the wall, and round face + wall as one silhouette. Tried earlier that
 *             day: the silhouette alone, then ink on the bottom face with a light hairline on top.
 *             Wall and outline are drawn by `BoardWall`.
 *   • no cast shadow (user, 2026-12-10).
 *   No hairline rounded edge (theme/roundedEdge.ts): against a heavy outline its rim
 *   light reads as a second outline, as on td's floating plates (an exception to
 *   docs/designGuidelines.md § "The rounded edge").
 * SIDE INSETS: a host sets `sideInsetPx`; the face then moves left by half the wall
 * (theme/diagonalWall.ts → `silhouetteCenteredInsets`) so face + wall is centred. By
 * default the outlined board keeps the page's 18px gutter (`DEFAULT_SIDE_INSET_PX`).
 *
 * NOT PRESSABLE AS A WHOLE (user, 2026-12-10): the board has no keycap press. Its one
 * control is the MINUTES KEY (below). Placing the object elsewhere in the app is deferred.
 *
 * NO INNER PADDING (user, 2026-12-10): the cells run edge to edge to the face's edge, so
 * the face's edge IS the grid's outer line.
 *
 * ONE FIGURE PER CELL, top-left (user, 2026-12-12: "get rid of the counts in the cells"; the
 * centred flame + minutes figure went). Which
 * figure is the MINUTES KEY's call — a half keycap (theme/halfKeycap.ts) at the title
 * strip's right, LATCHED down while minutes show. Not remembered: the board always opens
 * on dates. NO CELL TINTS (user, 2026-12-12: "drop the cell background tinting"): every
 * cell sits on the bare white face, so in date mode a day's result does not show at all;
 * the minutes key is how to read it. The key flips only TODAY AND EARLIER (user,
 * 2026-12-12): a future day keeps its faint date in both modes. Minutes mode:
 *   • met     (`streakMaintained`, minutes > 0) → minutes in the day's PROGRESS BRACKET
 *                                                  ink (3–9m fireActive, 10–19m
 *                                                  fireBlue, 20–39m firePurple, 40m+
 *                                                  fireGoldRim, gold's bronze rim —
 *                                                  src/minutePoints/progressBracket.ts)
 *   • under   (minutes > 0, goal not met)       → minutes in `textSecondary`
 *   • penalty (`penaltyMinutes > 0`, not met)   → the NET (earned − penalty): `−N` in
 *                                                  `dangerInk` (ink); a net ≥ 0 in grey
 *                                                  (user, 2026-12-12: "just show the sum")
 *   • quiet   (tracked, nothing moved)          → no minutes figure (blank)
 *   • inactive (no data yet: before first activity) → no minutes figure (blank)
 * WEEKDAY LABELS LIVE IN THE HEADER (user, 2026-12-12: "break the dow labels out of their
 * own cells and just have them listed above each column within the header area"): a
 * line-free row at the foot of the title strip, laid out on the grid's own column template
 * (`GRID_SX`) so each initial centres over its column. The strip's bottom gridline is then
 * the line above the first week.
 *
 * TODAY's CELL is outlined in ink (user, 2026-12-12: "an outline of the cell instead of
 * highlighting the number" — it replaced a solid ink pill behind the day number). The
 * `TODAY_OUTLINE_PX` ring is drawn OVER the cell's four gridlines (its own right/bottom and
 * its neighbours' left/top), so it reads as one box, not a box inside a box; a side on the
 * face's edge is left undrawn, so the board's ink outline IS that side (user, 2026-12-12). Today's number
 * keeps only an ink, bold weight (as do its minutes).
 *
 * TODAY IS THE STREAK DAY (user, 2026-12-10): the month and today's outline follow the app's
 * 04:00-local day boundary (minutePoints/streakDay.ts → `streakDayLabel`), not midnight,
 * so a date has no data and no outline until 04:00 on it.
 *
 * LOADING: the month's grid is laid out client-side from today's streak day, so the calendar has
 * its final height before the data lands (cells fill in place) — nothing below shifts.
 *
 * STICKERS (docs/CALENDAR_STICKERS.md § 5): every render draws the learner's placed stickers
 * (this language) in one `StickerLayer` over the whole grid, so a sticker may bleed across
 * cells and the face's `overflow: hidden` clips it at the board's edge. The sticker scene
 * (src/stickers/StickerScene.tsx) passes its own `stickers` + `stickerAnimations` to play
 * placements and upgrades, and finds a day's cell by its `data-day` attribute. Stickers
 * cover the DATE figures; in minutes mode the MINUTES figures are lifted over them.
 *
 * ARENA DAYS (user, 2026-12-14): a FUTURE day that is an arena boundary carries a small faint
 * caption centred under its date — "Arena opens!" on Tuesday (the week forms at 04:00) and "Last
 * day for arena!" on Sunday (scoring closes at 16:00) — docs/ARENA_FEATURE.md § 3 — and the
 * cell is TINTED a near-white warm orange (`RAMP.org.tint`; user, 2026-12-14: "much lighter" than
 * `RAMP.gld.tint`, the arena's gold — gold has no near-white tier, and org's 97.5% tint is
 * the nearest hue). The only tinted cells on the board: an explicit exception
 * (user, 2026-12-14) to NO CELL TINTS above. Shown to everyone
 * while `FEATURE_FLAGS.arena` is on, opted in or not; today and past days never carry it.
 * Derived from the weekday alone (`arenaWeek.ts` → `ARENA_WEEK_START_DOW` / `ARENA_CLOSE_DOW`):
 * both boundaries fall at 04:00 or later, so the streak day and the arena's local day agree.
 * Sits under the stickers like the date does.
 *
 * LAYER: shared presentational component (src/components); data via the
 * `useCalendarMinutePoints` hook (language-scoped to `user.selectedLanguage`).
 *
 * Hosts: `src/pages/account/AccountPane.tsx` (between the library panel and Goals),
 * `src/pages/TesterDashboardPage.tsx`. Referenced by docs/MINUTE_POINTS_SYSTEM.md.
 */

// Sunday-first, matching `Date.getDay()` so the leading blanks are just `getDay()` of the 1st.
const WEEKDAY_INITIALS = ["S", "M", "T", "W", "T", "F", "S"];
const COLUMNS = 7;
const GRIDLINE_PX = 1;
const GRIDLINE = `${GRIDLINE_PX}px solid ${COLORS.rowBorder}`;
/** The ink ring round today's cell, px — a step under the board's `BOARD_OUTLINE_PX`. */
const TODAY_OUTLINE_PX = 2;

/* ── The board (see THE BOARD above) ── */
/** The ink outline round the top face and round the whole board, px; takes no layout space. */
const BOARD_OUTLINE_PX = 2.25;
/**
 * The board's thickness: its diagonal wall, px. Takes no layout space. The top face's outline
 * covers the first `BOARD_OUTLINE_PX` of it, so 7.75px of colour shows.
 */
const BOARD_WALL_PX = 10;
/**
 * Extra rounding on both ink lines' outer curve at the bottom-right corner, px, which thins the
 * outline from `BOARD_OUTLINE_PX` on the sides to about 1.6px mid-corner (each px takes off
 * √2 − 1 ≈ 0.41px). 0 = the same thickness all the way round.
 */
const BOARD_CORNER_TAPER_PX = 1.5;
/** The face's corner radius — SectionCard's, so the board belongs with the cards above it. */
const BOARD_RADIUS_PX = 18;
/**
 * How much rounder the board's outer bottom-right corner is than the face's, px. Tuned by eye
 * (user, 2026-12-18) between two extremes: 0 = the face's own radius, which looked too pointy;
 * `BOARD_WALL_PX` = concentric with the face's corner, which looked mismatched with it.
 */
const BOARD_OUTER_CORNER_EXTRA_PX = BOARD_WALL_PX / 2;
/**
 * The `sideInsetPx` at which the board's silhouette (wall + outline included) exactly spans its
 * host, with no gap either side — for a host whose column already carries the gutter.
 */
export const BOARD_FLUSH_SIDE_INSET_PX = BOARD_OUTLINE_PX + BOARD_WALL_PX / 2;
/** The page gutter, px: SectionCard's side margin (src/components/primitives/SectionCard.tsx). */
const PAGE_GUTTER_PX = 18;
/**
 * The default `sideInsetPx`: the whole silhouette, not just the face, keeps the page gutter, so
 * the board lines up with the cards above it (user, 2026-12-18: "more normal margins").
 */
const DEFAULT_SIDE_INSET_PX = PAGE_GUTTER_PX + BOARD_FLUSH_SIDE_INSET_PX;

/** The wall's colours: the utcm bands in mastery order, repeating from the bottom-left corner round to the top-right. */
const BOARD_WALL_COLORS = [
    BAND_MARK.Unfamiliar,
    BAND_MARK.Target,
    BAND_MARK.Comfortable,
    BAND_MARK.Mastered,
] as const;
/** One colour's run along a side, px: pure at its start, faded into the next by its end. */
const BOARD_WALL_SEGMENT_PX = 72;
/**
 * Where the wall turns the bottom-right corner: the pivot's distance in from the FACE's right
 * and bottom edges, px. Midway between the centres of the face's curve and the wall's outer
 * curve (which differ unless the two are concentric), so the colour lines are as near square to
 * both curves as one fan can be.
 */
const BOARD_WALL_PIVOT_PX = BOARD_RADIUS_PX - (BOARD_WALL_PX - BOARD_OUTER_CORNER_EXTRA_PX) / 2;
/** The length of the turn, px: a quarter circle round the pivot, measured mid-wall. */
const BOARD_WALL_TURN_PX = (Math.PI / 2) * (BOARD_WALL_PIVOT_PX + BOARD_WALL_PX / 2);
/** How much of the corner's colour run lies on each straight side, px: the turn sits mid-run. */
const BOARD_WALL_RUN_IN_PX = (BOARD_WALL_SEGMENT_PX - BOARD_WALL_TURN_PX) / 2;
/** The band whose run into the next one turns the corner (Target → Comfortable, yellow → green). */
const BOARD_WALL_CORNER_INDEX = 1;
/** The sides' backgrounds run this far under the corner's, px, so no sub-pixel seam opens between them. */
const BOARD_WALL_TILE_OVERLAP_PX = 1;
const wallColor = (index: number) => BOARD_WALL_COLORS[(index + BOARD_WALL_COLORS.length) % BOARD_WALL_COLORS.length];

/**
 * A straight side's gradient, running AWAY from the corner. It starts part-way through the
 * corner's run (hence a first stop before 0), so it meets the fan at the same colour. `step`
 * is −1 along the bottom (back toward red) and +1 up the right side (on toward blue).
 * (Hard-edged bands were tried for one look, 2026-12-18; the user asked for the blend back.)
 */
const wallSideGradient = (direction: "to left" | "to top", nearIndex: number, step: 1 | -1) => {
    const nearStop = BOARD_WALL_TILE_OVERLAP_PX + BOARD_WALL_RUN_IN_PX;
    // i = -1 is the run's far colour, on the other side of the corner; the last stop repeats it.
    const stops = [-1, 0, 1, 2, 3].map(
        (i) => `${wallColor(nearIndex + i * step)} ${(nearStop + i * BOARD_WALL_SEGMENT_PX).toFixed(2)}px`
    );
    return `repeating-linear-gradient(${direction}, ${stops.join(", ")})`;
};

const WALL_BOTTOM_GRADIENT = wallSideGradient("to left", BOARD_WALL_CORNER_INDEX, -1);
const WALL_RIGHT_GRADIENT = wallSideGradient("to top", BOARD_WALL_CORNER_INDEX + 1, 1);
/** The corner run's share on each straight side, as degrees of the fan. */
const WALL_FAN_RUN_IN_DEG = BOARD_WALL_RUN_IN_PX * (90 / BOARD_WALL_TURN_PX);
/** The turn: a fan round the pivot. CSS angles run clockwise from up, so right = 90°, down = 180°. */
const WALL_CORNER_GRADIENT =
    `conic-gradient(from ${(90 - WALL_FAN_RUN_IN_DEG).toFixed(2)}deg at 0 0, ` +
    `${wallColor(BOARD_WALL_CORNER_INDEX + 1)} 0deg, ` +
    `${wallColor(BOARD_WALL_CORNER_INDEX)} ${(90 + 2 * WALL_FAN_RUN_IN_DEG).toFixed(2)}deg)`;

/**
 * The wall's fill on the copy of the silhouette `stepPx` along (1, 1). Every colour line is
 * PERPENDICULAR to the face's edge (user, 2026-12-18, so the rainbow "wraps around the corner"
 * and reads as a side): upright along the bottom, level up the right side, fanning
 * round the corner between them. Three backgrounds meet at the pivot. They are sized from the
 * copy's own right and bottom edges, which move by `stepPx`, so the pivot and every colour stay at
 * the same place on the page in all the copies.
 */
const wallFillSx = (stepPx: number) => {
    const strip = `${BOARD_WALL_PIVOT_PX + stepPx}px`;
    const rest = `calc(100% - ${BOARD_WALL_PIVOT_PX + stepPx - BOARD_WALL_TILE_OVERLAP_PX}px)`;
    return {
        backgroundImage: [WALL_CORNER_GRADIENT, WALL_BOTTOM_GRADIENT, WALL_RIGHT_GRADIENT].join(", "),
        backgroundSize: `${strip} ${strip}, ${rest} ${strip}, ${strip} ${rest}`,
        backgroundPosition: "right bottom, left bottom, right top",
        backgroundRepeat: "no-repeat",
    } as const;
};

/**
 * The arena caption a FUTURE day carries (ARENA DAYS), or null. `dow` is the cell's column
 * (0 = Sunday, the grid is Sunday-first).
 */
function arenaCaptionFor(dow: number): string | null {
    if (!isFeatureEnabled("arena")) return null;
    if (dow === ARENA_WEEK_START_DOW) return "Arena opens!";
    // Broken by hand so it always sets as two lines, "Last day" over "for arena!" (user,
    // 2026-12-14); the caption's `pre-line` honours the \n.
    if (dow === ARENA_CLOSE_DOW) return "Last day\nfor arena!";
    return null;
}

/** The visual state a day cell is drawn in — see THE MINUTES FIGURE above. */
type DayTone = "met" | "under" | "penalty" | "quiet" | "inactive";

function dayTone(day: CalendarDayData | undefined): DayTone {
    if (!day || !day.hasData) return "inactive";
    if (day.penaltyMinutes > 0 && !day.streakMaintained) return "penalty";
    if (day.minutesEarned > 0) return day.streakMaintained ? "met" : "under";
    return "quiet";
}

/** A cell's one figure — see ONE FIGURE PER CELL. */
interface CellFigure {
    /** Drives the figure's class name (`monthly-calendar__figure--<kind>`). */
    kind: "date" | "minutes" | "penalty";
    text: string;
    ink: string;
}

/**
 * A cell's one figure: the date; or (minutes mode) the day's minutes. A PENALTY day shows its
 * NET — minutes earned minus the minutes the inactivity penalty took. A day can carry both
 * (the cron penalises any day under the 3-minute goal, so 1–2 minutes still lose some; PPE,
 * 2026-12-12: 52 of 248 penalty rows), and the user chose one summed figure over two
 * (2026-12-12). `null` = the cell shows nothing (a quiet / inactive day).
 */
function cellFigure(
    dayNumber: number,
    day: CalendarDayData | undefined,
    tone: DayTone,
    showMinutes: boolean,
    isToday: boolean,
): CellFigure | null {
    if (!showMinutes) {
        const ink = isToday ? COLORS.onSurface : tone === "inactive" ? COLORS.textFaint : COLORS.textSecondary;
        return { kind: "date", text: String(dayNumber), ink };
    }
    if (!day) return null;
    switch (tone) {
        case "met":
            return { kind: "minutes", text: String(day.minutesEarned), ink: bracketPaintFor(day.minutesEarned).ink };
        case "under":
            return { kind: "minutes", text: String(day.minutesEarned), ink: COLORS.textSecondary };
        case "penalty": {
            const net = day.minutesEarned - day.penaltyMinutes;
            // A net loss in `dangerInk`, the framework's negative-delta role (ink in v2;
            // colors.ts). A floor-absorbed penalty can leave the day at or above zero → grey.
            return net < 0
                ? { kind: "penalty", text: `−${-net}`, ink: COLORS.dangerInk }
                : { kind: "penalty", text: String(net), ink: COLORS.textSecondary };
        }
        default:
            return null;
    }
}

/**
 * A cell figure's box, px: tucked close into the cell's top-left corner (user, 2026-12-18), which
 * leaves the arena caption below it room to clear the cell's bottom edge.
 */
const FIGURE_TOP_PX = 2;
const FIGURE_HEIGHT_PX = 14;
/**
 * The figure's left edge, px. Left-set, not centred in a box, so one- and two-digit dates start at
 * the same place; with the digit's own side bearing the ink sits about 5px in, the same as
 * its gap from the top (the 11px digits are centred in the box above).
 */
const FIGURE_LEFT_PX = 4;
/** The title's left inset, px — clears the face's 18px corner radius. */
const TITLE_INSET_PX = 16;
/** The title keys' gap from the face's right edge, px. */
const TITLE_KEYS_RIGHT_PX = 10;
/**
 * Every title-strip key's face, px — square (user, 2026-12-12: "make all the buttons bigger,
 * they are too small"; was 26).
 */
const TITLE_KEY_PX = 34;
/** The glyph inside a title key, px (was 16 on the 26px key). */
const TITLE_KEY_ICON_PX = 20;
/** The gap between neighbouring title keys, px. */
const TITLE_KEY_GAP_PX = 6;

/** The board's own white/grey half keycap (a `white` face on a `card` grey lip, the app's `border` ring). */
const titleKeySx = (latched: boolean) => ({
    width: TITLE_KEY_PX,
    height: TITLE_KEY_PX,
    flexShrink: 0,
    touchAction: "manipulation",
    ...halfKeycapSx({ face: COLORS.white, lip: COLORS.card, outline: COLORS.border, latched, radiusPx: 9 }),
});

/**
 * The MINUTES KEY — the rightmost title key. A half keycap carrying a flame: raised = dates,
 * LATCHED (pressed flush) = minutes. `aria-pressed` carries the state.
 */
function MinutesKey({ showMinutes, onToggle }: { showMinutes: boolean; onToggle: () => void }) {
    return (
        <ButtonBase
            className={`monthly-calendar__minutes-key${showMinutes ? " monthly-calendar__minutes-key--latched" : ""}`}
            aria-label={showMinutes ? "Show dates" : "Show minutes"}
            aria-pressed={showMinutes}
            onClick={onToggle}
            disableRipple
            sx={titleKeySx(showMinutes)}
        >
            <Icon
                name="local_fire_department"
                size={TITLE_KEY_ICON_PX}
                // Lit while minutes show; an unfilled grey outline while dates show.
                color={showMinutes ? COLORS.fireActive : COLORS.textSecondary}
                fill={showMinutes ? 1 : 0}
            />
        </ButtonBase>
    );
}

/**
 * A MONTH KEY — previous / next month, left of the minutes key (MONTH NAV). Disabled at the
 * ends of the range: the glyph fades to `textFaint` and the key stays raised.
 */
function MonthKey({ direction, disabled, onStep }: { direction: "prev" | "next"; disabled: boolean; onStep: () => void }) {
    return (
        <ButtonBase
            className={`monthly-calendar__month-key monthly-calendar__month-key--${direction}`}
            aria-label={direction === "prev" ? "Previous month" : "Next month"}
            onClick={onStep}
            disabled={disabled}
            disableRipple
            sx={titleKeySx(false)}
        >
            <Icon
                name={direction === "prev" ? "chevron_left" : "chevron_right"}
                size={TITLE_KEY_ICON_PX + 2}
                color={disabled ? COLORS.textFaint : COLORS.onSurface}
            />
        </ButtonBase>
    );
}

/* ── MONTH NAV's swipe (see MONTH NAV above) ── */
const MONTH_SLIDE_OUT_MS = 170;
const MONTH_SLIDE_IN_MS = 240;
/**
 * How far the board travels: its own width plus the side inset and what it draws outside its face, so it clears the
 * root's clip entirely. Set per render as `--month-slide-distance` on the board.
 */
const monthSlideDistance = (sideInsetPx: number) => `calc(100% + ${sideInsetPx + BOARD_WALL_PX / 2 + BOARD_OUTLINE_PX}px)`;
/** `dir` = +1 stepping forward (the board leaves to the left), −1 back (leaves to the right). */
const boardOut = (dir: 1 | -1) => keyframes`
    from { transform: translateX(0); }
    to   { transform: translateX(calc(${-dir} * var(--month-slide-distance))); }
`;
const boardIn = (dir: 1 | -1) => keyframes`
    from { transform: translateX(calc(${dir} * var(--month-slide-distance))); }
    to   { transform: translateX(0); }
`;
const MONTH_SLIDES = {
    out: { 1: boardOut(1), [-1]: boardOut(-1) },
    in: { 1: boardIn(1), [-1]: boardIn(-1) },
} as const;

/** YYYY-MM stepped by `delta` months. */
function stepYearMonth(yearMonth: string, delta: number): string {
    const [year, month] = yearMonth.split("-").map(Number);
    const d = new Date(year, month - 1 + delta, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/**
 * Today's ink ring — see TODAY's CELL in the header. Absolutely placed over the cell and
 * pushed out by one gridline on each side that HAS a gridline (its own right/bottom; the
 * neighbour's left/top), so the ring covers the grid's lines instead of sitting inside them.
 * A side on the FACE'S EDGE is not drawn at all (user, 2026-12-12: "the selected cells'
 * border should overlap with the calendar's border"): the board's ink outline is that side, so
 * the two read as one line rather than a ring parked inside the outline. `zIndex` lifts it over
 * the later sibling cells, which would otherwise paint over its outward pixel.
 */
function TodayOutline({ index, isLastRow }: { index: number; isLastRow: boolean }) {
    const isFirstColumn = index % COLUMNS === 0;
    const isLastColumn = index % COLUMNS === COLUMNS - 1;
    return (
        <Box
            className="monthly-calendar__today-outline"
            aria-hidden
            sx={{
                position: "absolute",
                // Always a line above: the title strip's bottom gridline or the previous week's row.
                top: -GRIDLINE_PX,
                left: isFirstColumn ? 0 : -GRIDLINE_PX,
                right: isLastColumn ? 0 : -GRIDLINE_PX,
                bottom: isLastRow ? 0 : -GRIDLINE_PX,
                border: `${TODAY_OUTLINE_PX}px solid ${COLORS.onSurface}`,
                // Face-edge sides: the board's outline stands in for them (see above).
                ...(isFirstColumn && { borderLeft: "none" }),
                ...(isLastColumn && { borderRight: "none" }),
                ...(isLastRow && { borderBottom: "none" }),
                zIndex: 1,
                pointerEvents: "none",
            }}
        />
    );
}

/**
 * One copy of the face's silhouette, `offsetPx` along (1, 1) and grown by `growPx` all round.
 * The bottom-right corner gets rounder step by step, from the face's radius to
 * `BOARD_OUTER_CORNER_EXTRA_PX` more at the full wall. `taperPx` rounds that corner further, to
 * thin an ink copy there.
 */
const silhouetteSx = (offsetPx: number, growPx: number, taperPx = 0) => ({
    position: "absolute",
    top: offsetPx - growPx,
    left: offsetPx - growPx,
    right: -offsetPx - growPx,
    bottom: -offsetPx - growPx,
    borderRadius: `${BOARD_RADIUS_PX + growPx}px`,
    borderBottomRightRadius: `${BOARD_RADIUS_PX + growPx + taperPx + (BOARD_OUTER_CORNER_EXTRA_PX * offsetPx) / BOARD_WALL_PX}px`,
} as const);

/**
 * The board's thickness and outline, drawn under the face (THE BOARD in the header), back to
 * front: the silhouette stepped 1px at a time along (1, 1) in ink, grown by the outline (the
 * outer line, slanted corner edges included); the same steps at true size in the rainbow;
 * then one more ink copy at the top face's own position (the line round the face).
 * Elements rather than the tower's usual stepped box-shadow (theme/towerKeycap.ts) because a
 * box-shadow cannot hold a gradient, and because each layer then runs on beneath the next: no
 * hairline gap opens between them when the sticker scene zooms in.
 */
function BoardWall() {
    return (
        <Box className="monthly-calendar__wall" aria-hidden sx={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
            {Array.from({ length: BOARD_WALL_PX + 1 }, (_, k) => (
                <Box key={`ink-${k}`} className="monthly-calendar__wall-ink" sx={{ ...silhouetteSx(k, BOARD_OUTLINE_PX, BOARD_CORNER_TAPER_PX), backgroundColor: COLORS.onSurface }} />
            ))}
            {Array.from({ length: BOARD_WALL_PX }, (_, i) => i + 1).map((k) => (
                <Box key={`fill-${k}`} className="monthly-calendar__wall-fill" sx={{ ...silhouetteSx(k, 0), ...wallFillSx(k) }} />
            ))}
            <Box className="monthly-calendar__face-outline" sx={{ ...silhouetteSx(0, BOARD_OUTLINE_PX, BOARD_CORNER_TAPER_PX), backgroundColor: COLORS.onSurface }} />
        </Box>
    );
}

interface MonthlyCalendarProps {
    className?: string;
    /**
     * The board's inset from each side of the host, px (default: an 18px gutter outside the outline) — see SIDE INSETS.
     * `BOARD_FLUSH_SIDE_INSET_PX` makes the outlined board span the host exactly.
     */
    sideInsetPx?: number;
    /** Vertical placement overrides for the root (default `mt` 14px, `mb` 0). Set the sides with `sideInsetPx`. */
    sx?: SxProps<Theme>;
    /** The month to draw (YYYY-MM); defaults to the current streak day's month. */
    yearMonth?: string;
    /** Draw these stickers instead of the stored ones (the sticker scene's live copy). */
    stickers?: readonly PlacedSticker[];
    /** One-shot sticker animations by id (the sticker scene's placements and upgrades). */
    stickerAnimations?: Readonly<Record<number, StickerAnimation>>;
    /**
     * Show the previous / next month keys (MONTH NAV). Ignored when `yearMonth` is set (that
     * host pins the month). Only the AccountSheet's calendar turns it on (user, 2026-12-12).
     */
    monthNav?: boolean;
}

function MonthlyCalendar({
    className,
    sideInsetPx = DEFAULT_SIDE_INSET_PX,
    sx,
    yearMonth,
    stickers,
    stickerAnimations,
    monthNav = false,
}: MonthlyCalendarProps) {
    const { user } = useAuth();
    const faceInsets = silhouetteCenteredInsets(sideInsetPx, BOARD_WALL_PX);
    const language = user?.selectedLanguage || "zh";
    const todayLabel = streakDayLabel(new Date());
    const currentYearMonth = todayLabel.slice(0, 7);
    // MONTH NAV: the month the keys have stepped to (null = the current month).
    const [navYearMonth, setNavYearMonth] = useState<string | null>(null);
    const showMonthNav = monthNav && !yearMonth;
    const shownYearMonth = yearMonth ?? (showMonthNav ? navYearMonth ?? currentYearMonth : currentYearMonth);
    const { calendarData: fetchedData, error } = useCalendarMinutePoints(shownYearMonth);
    // Only the shown month's data: while a stepped-to month loads (or a slow reply for a month
    // already stepped past lands late), the cells must not wear another month's figures.
    const calendarData = fetchedData?.yearMonth === shownYearMonth ? fetchedData : null;
    // The back key stops at the month of the learner's first activity (the server sends it
    // with every month); remembered so it holds while the next month loads. No activity at
    // all = nowhere to go back to.
    const [firstActivityMonth, setFirstActivityMonth] = useState<string | null>(null);
    const fetchedFirstActivity = fetchedData?.userFirstActivityDate;
    useEffect(() => {
        if (fetchedFirstActivity) setFirstActivityMonth(fetchedFirstActivity.slice(0, 7));
    }, [fetchedFirstActivity]);
    // A language switch is a different calendar: back to the current month.
    useEffect(() => {
        setNavYearMonth(null);
        setFirstActivityMonth(null);
    }, [language]);
    const canGoBack = firstActivityMonth !== null && shownYearMonth > firstActivityMonth;
    const canGoForward = shownYearMonth < currentYearMonth;
    // The swipe between months (MONTH NAV): out, swap the month, in, done.
    const [slide, setSlide] = useState<{ dir: 1 | -1; phase: "out" | "in" } | null>(null);
    const slideTimer = useRef(0);
    useEffect(() => () => window.clearTimeout(slideTimer.current), []);
    const stepMonth = (dir: 1 | -1) => {
        if (slide) return; // mid-swipe: ignore
        const next = stepYearMonth(shownYearMonth, dir);
        const swap = () => setNavYearMonth(next >= currentYearMonth ? null : next);
        if (prefersReducedMotion()) {
            swap();
            return;
        }
        setSlide({ dir, phase: "out" });
        slideTimer.current = window.setTimeout(() => {
            swap();
            setSlide({ dir, phase: "in" });
            slideTimer.current = window.setTimeout(() => setSlide(null), MONTH_SLIDE_IN_MS);
        }, MONTH_SLIDE_OUT_MS);
    };
    const slideFrames = slide ? MONTH_SLIDES[slide.phase][slide.dir] : null;
    // `both` holds the out-frame's end (off-screen) until the swap, and the in-frame's start
    // from its first frame, so the new month never flashes in place before sliding.
    const slideTiming = slide?.phase === "out" ? `${MONTH_SLIDE_OUT_MS}ms ease-in both` : `${MONTH_SLIDE_IN_MS}ms cubic-bezier(0.2, 0.8, 0.25, 1) both`;
    // Every calendar render shows the stickers (owner, 2026-12-12); a host may pass its own.
    const storedStickers = useMonthStickers(language, shownYearMonth);
    const shownStickers = stickers ?? storedStickers ?? [];
    // Dates vs minutes in the cells — the MINUTES KEY. Not persisted (user, 2026-12-12).
    const [showMinutes, setShowMinutes] = useState(false);

    // The grid is built from the current STREAK DAY — the app's 04:00-bounded day
    // (minutePoints/streakDay.ts, the same rule the server files minutes under) — not the
    // midnight calendar date: between midnight and 04:00 it is still yesterday, so today's
    // pill stays on yesterday and the new date reads as not yet started. The hook fetches
    // the same month, so the grid can be drawn before the data arrives.
    // A month other than today's has no today: every day is past (earlier) or future (later).
    const [streakYear, streakMonth] = shownYearMonth.split("-").map(Number);
    const todayNumber =
        shownYearMonth === todayLabel.slice(0, 7) ? Number(todayLabel.slice(8, 10))
        : shownYearMonth < todayLabel.slice(0, 7) ? Number.POSITIVE_INFINITY
        : 0;
    const monthStart = new Date(streakYear, streakMonth - 1, 1);
    const monthTitle = monthStart.toLocaleString("default", { month: "long", year: "numeric" });
    const leadingBlanks = monthStart.getDay();
    const daysInMonth = new Date(streakYear, streakMonth, 0).getDate();

    // Server days keyed by day-of-month. The date string is YYYY-MM-DD; parsing the day
    // out of it directly avoids a UTC shift from `new Date(dateString)`.
    const daysByNumber = new Map<number, CalendarDayData>();
    for (const day of calendarData?.days ?? []) {
        const dayNumber = Number(day.date.split("-")[2]);
        if (Number.isFinite(dayNumber)) daysByNumber.set(dayNumber, day);
    }

    // Padded with trailing blanks to whole weeks, so the last row's gridlines run the full width.
    const filled = leadingBlanks + daysInMonth;
    const cells: (number | null)[] = [
        ...Array.from({ length: leadingBlanks }, () => null),
        ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
        ...Array.from({ length: (COLUMNS - (filled % COLUMNS)) % COLUMNS }, () => null),
    ];

    const lastRowStart = cells.length - COLUMNS;
    // Gridlines: every cell draws its bottom line unless it is in the last row, and its right
    // line unless it ends a row; the frame draws the outer edge. So no line is ever doubled.
    const cellLines = (index: number, isLastRow = false) => ({
        borderBottom: isLastRow ? "none" : GRIDLINE,
        borderRight: index % COLUMNS === COLUMNS - 1 ? "none" : GRIDLINE,
    });

    return (
        <Box
            className={className ? `monthly-calendar ${className}` : "monthly-calendar"}
            sx={[
                // SIDE INSETS. They are PADDING (as is the room for the outline above, and for
                // the wall + outline below — neither takes layout space) rather than margin, so
                // the month-nav clip cuts at the host's edge and never through the board. The
                // top margin + padding keep the old 14px offset.
                {
                    margin: `${14 - BOARD_OUTLINE_PX}px 0 0`,
                    padding: `${BOARD_OUTLINE_PX}px ${faceInsets.right}px ${BOARD_WALL_PX + BOARD_OUTLINE_PX}px ${faceInsets.left}px`,
                },
                showMonthNav && { overflow: "hidden" },
                ...(Array.isArray(sx) ? sx : [sx]),
            ]}
        >
            {/* The board: a white face on its rainbow wall, ink round the face and round the whole. */}
            <Box
                className="monthly-calendar__board"
                sx={{
                    position: "relative",
                    "--month-slide-distance": monthSlideDistance(sideInsetPx),
                    animation: slideFrames ? `${slideFrames} ${slideTiming}` : "none",
                }}
            >
                <BoardWall />
                <Box
                    className="monthly-calendar__face"
                    sx={{
                        // Positioned, so it paints over the absolutely placed wall.
                        position: "relative",
                        backgroundColor: COLORS.white,
                        borderRadius: `${BOARD_RADIUS_PX}px`,
                        overflow: "hidden",
                    }}
                >
                    {/* The title strip: the month and the weekday initials, on the `header` grey. */}
                    <Box
                        className="monthly-calendar__title-strip"
                        sx={{ backgroundColor: COLORS.header, borderBottom: GRIDLINE, pt: "10px", pb: "6px" }}
                    >
                        {/* The title row: the month, left-set, and the title keys at the right (month
                            keys, when on, then the minutes key), centred on the row. */}
                        <Box
                            className="monthly-calendar__title-row"
                            sx={{ display: "flex", alignItems: "center", minHeight: TITLE_KEY_PX, pr: `${TITLE_KEYS_RIGHT_PX}px` }}
                        >
                            <Typography
                                component="h3"
                                className="monthly-calendar__title"
                                sx={{
                                    fontFamily: FONTS.sans,
                                    // `title` step (22px; was `subtitle`, user 2026-12-12).
                                    fontSize: SIZE.title,
                                    fontWeight: WEIGHT.semibold,
                                    lineHeight: LEADING.tight,
                                    color: COLORS.onSurface,
                                    // Left-set (user, 2026-12-12), balancing the keys at the right.
                                    // 16px clears the face's 18px corner radius; it takes the row's
                                    // leftover width, so a long month wraps before the keys.
                                    flex: 1,
                                    minWidth: 0,
                                    textAlign: "left",
                                    pl: `${TITLE_INSET_PX}px`,
                                    pr: "8px",
                                }}
                            >
                                {monthTitle}
                            </Typography>
                            <Box
                                className="monthly-calendar__title-keys"
                                // Lifted by the half keycap's 2px lip, so face + lip sit centred.
                                sx={{ display: "flex", gap: `${TITLE_KEY_GAP_PX}px`, mt: "-2px" }}
                            >
                                {showMonthNav && (
                                    <>
                                        <MonthKey direction="prev" disabled={!canGoBack} onStep={() => stepMonth(-1)} />
                                        <MonthKey direction="next" disabled={!canGoForward} onStep={() => stepMonth(1)} />
                                    </>
                                )}
                                <MinutesKey showMinutes={showMinutes} onToggle={() => setShowMinutes((on) => !on)} />
                            </Box>
                        </Box>

                        {/* Weekday overlines — no cell lines; the grid's column template centres each over its column (WEEKDAY LABELS). */}
                        <Box className="monthly-calendar__weekdays" sx={{ ...GRID_SX, mt: "10px" }}>
                            {WEEKDAY_INITIALS.map((initial, i) => (
                                <Box key={`weekday-${i}`} className="monthly-calendar__weekday" sx={{ textAlign: "center" }}>
                                    <Label sx={{ letterSpacing: 0 }}>{initial}</Label>
                                </Box>
                            ))}
                        </Box>
                    </Box>

                    <Box
                        className="monthly-calendar__grid"
                        sx={{
                            ...GRID_SX,
                            position: "relative",
                        }}
                    >

                {cells.map((dayNumber, index) => {
                    if (dayNumber === null) {
                        return <Box key={`blank-${index}`} className="monthly-calendar__blank" sx={cellLines(index, index >= lastRowStart)} />;
                    }
                    const day = daysByNumber.get(dayNumber);
                    const tone = dayTone(day);
                    const isToday = dayNumber === todayNumber;
                    // The minutes key flips only days that have happened — today and before.
                    // A future day has no minutes to show, so it keeps its date in both modes
                    // (user, 2026-12-12) rather than going blank.
                    const isFuture = dayNumber > todayNumber;
                    const cellShowsMinutes = showMinutes && !isFuture;
                    const figure = cellFigure(dayNumber, day, tone, cellShowsMinutes, isToday);
                    const arenaCaption = isFuture ? arenaCaptionFor(index % COLUMNS) : null;
                    return (
                        <Box
                            key={dayNumber}
                            data-day={dayNumber}
                            className={`monthly-calendar__day monthly-calendar__day--${tone}${isToday ? " monthly-calendar__day--today" : ""}`}
                            sx={{
                                ...cellLines(index, index >= lastRowStart),
                                position: "relative",
                                minWidth: 0,
                                // 7:6 cells (user, 2026-12-12; 5:4 and 6:5 were a little too flat, 8:7 too tall): a touch flatter than square, so
                                // the board takes less height. The height follows the column width.
                                aspectRatio: "7 / 6",
                                // ARENA DAYS: the board's only cell tint.
                                ...(arenaCaption && { backgroundColor: RAMP.org.tint }),
                                ...DATA_TYPE,
                            }}
                        >
                            {/* The cell's one figure, top-left: date or minutes. Today's is bold; its cell carries the outline. */}
                            {figure && (
                                <Box
                                    component="span"
                                    className={`monthly-calendar__figure monthly-calendar__figure--${figure.kind}`}
                                    sx={{
                                        position: "absolute",
                                        top: FIGURE_TOP_PX,
                                        left: FIGURE_LEFT_PX,
                                        height: FIGURE_HEIGHT_PX,
                                        display: "flex",
                                        alignItems: "center",
                                        fontSize: 11,
                                        lineHeight: 1,
                                        // Minutes are semibold so the bracket colours carry at 11px.
                                        fontWeight: isToday ? WEIGHT.bold : cellShowsMinutes ? WEIGHT.semibold : WEIGHT.medium,
                                        color: figure.ink,
                                        // Minutes read OVER the stickers (StickerLayer is zIndex 2);
                                        // a date sits under them (user, 2026-12-12). Same stacking
                                        // context: the cell is positioned but sets no zIndex.
                                        ...(cellShowsMinutes && { zIndex: 3 }),
                                    }}
                                >
                                    {figure.text}
                                </Box>
                            )}

                            {/* ARENA DAYS: a future boundary day's caption, centred under the date. */}
                            {arenaCaption && (
                                <Box
                                    component="span"
                                    className="monthly-calendar__arena-caption"
                                    sx={{
                                        // Centred across the cell (user, 2026-12-14) and set straight under
                                        // the date figure's box (user, 2026-12-18), so the gap between them
                                        // is the same at every cell size and any spare room falls below.
                                        position: "absolute",
                                        top: FIGURE_TOP_PX + FIGURE_HEIGHT_PX,
                                        left: 2,
                                        right: 2,
                                        bottom: 2,
                                        display: "flex",
                                        alignItems: "flex-start",
                                        justifyContent: "center",
                                        textAlign: "center",
                                        fontFamily: FONTS.sans,
                                        // Below the type scale (SIZE.micro is 11px): the caption must fit
                                        // two lines in a ~50px-wide cell on a phone.
                                        fontSize: 8,
                                        lineHeight: 1.1,
                                        fontWeight: WEIGHT.semibold,
                                        color: COLORS.onSurface,
                                        overflowWrap: "normal",
                                        whiteSpace: "pre-line",
                                    }}
                                >
                                    {arenaCaption}
                                </Box>
                            )}

                            {isToday && <TodayOutline index={index} isLastRow={index >= lastRowStart} />}
                        </Box>
                    );
                })}
                        {/* Over every cell; clipped by the face (STICKERS). */}
                        <StickerLayer
                            stickers={shownStickers}
                            leadingBlanks={leadingBlanks}
                            rows={cells.length / COLUMNS}
                            animations={stickerAnimations}
                        />
                    </Box>
                </Box>
            </Box>

            {error && (
                <Typography
                    className="monthly-calendar__error"
                    sx={{ fontFamily: FONTS.sans, fontSize: SIZE.caption, color: COLORS.dangerInk, textAlign: "center", mt: "14px" }}
                >
                    Couldn't load this month's activity
                </Typography>
            )}

        </Box>
    );
}

const GRID_SX = { display: "grid", gridTemplateColumns: `repeat(${COLUMNS}, minmax(0, 1fr))` } as const;

export default MonthlyCalendar;
