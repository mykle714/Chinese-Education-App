import { Box, Typography } from "@mui/material";
import type { SxProps, Theme } from "@mui/material/styles";
import Icon from "./Icon";
import { Label } from "./primitives";
import { useCalendarMinutePoints, type CalendarDayData } from "../hooks/useCalendarMinutePoints";
import { streakDayLabel } from "../minutePoints/streakDay";
import { bracketPaintFor } from "../minutePoints/progressBracket";
import BracketFlame from "../minutePoints/BracketFlame";
import { PROGRESS_BRACKETS } from "../../server/contracts/wire";
import { COLORS } from "../theme/colors";
import { DATA_TYPE, FONTS } from "../theme/fonts";
import { LEADING, SIZE, WEIGHT } from "../theme/scale";

/**
 * MonthlyCalendar — this month's study days for the selected language, drawn as a BOARD
 * in the Deck Tower's object style: a recognisable thing of its own (user, 2026-12-10 —
 * "more of a thing … an item users can recognize throughout the app"), not a grid printed
 * on the page (docs/MINUTE_POINTS_SYSTEM.md, docs/TOWER_STYLE_SHIFT.md).
 *
 *   ┏━━━━━━━━━━━━━━━━━━━━━━━━━┓
 *   ┃      December 2026      ┃▚         ← title strip (`COLORS.cardBeige`, the stock's panel tone)
 *   ┣───┬───┬───┬───┬───┬───┬─┫▐▌
 *   ┃ S │ M │ T │ W │ T │ F │S┃▐▌        ← Label overlines
 *   ┠───┼───┼───┼───┼───┼───┼─┨▐▌
 *   ┃1  │2  │3  │ …           ┃▐▌        ← day number top-left, minutes figure centred
 *   ┃🔥9│🔥30│   │             ┃▐▌
 *   ┗━━━━━━━━━━━━━━━━━━━━━━━━━┛▐▌        ← heavy ink outline round the face
 *     ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▘        ← the board's thick wall, one ink outline round all of it
 *     🔥 3m+   🔥 10m+   🔥 20m+   🔥 Under goal   −N Penalty
 *
 * NEUTRAL ON PURPOSE (user, 2026-12-10): the day cells are the colourful part (the
 * bracket flames and tints, the red penalty tint), so the board itself is the tower's card stock — cream face
 * (`COLORS.cardFace`), beige title strip, `COLORS.cardWall` wall — plus ink.
 *
 * THE BOARD (user, 2026-12-10: "styled like td … just a board … thicken and blacken the
 * outer outline"; the desk-calendar binder rings of the same morning were dropped):
 *   • face    cream, SectionCard's 18px radius; `overflow: hidden` clips the cells' tints to it.
 *   • wall    `BOARD_WALL_PX` thick, DIAGONAL down-right — the face's silhouette stepped
 *             1px at a time along the tower's (1, 1), as the card stock's wall is — in `cardWall`.
 *   • outline ONE `BOARD_OUTLINE_PX` ink outline traced round the whole object, face and wall
 *             as a single silhouette (user, 2026-12-10: "an outline for the entire component,
 *             not based on surfaces" — the selected card stock's ring, miniCardStock.ts →
 *             `cardStockSelectedShadow`). No line between face and wall: the colour change is the edge.
 *   • no cast shadow (user, 2026-12-10).
 *   No hairline rounded edge (theme/roundedEdge.ts): against a heavy ink outline its rim
 *   light reads as a second outline, as on td's floating plates (an exception to
 *   docs/designGuidelines.md § "The rounded edge").
 * The root's right margin leaves room for wall + outline; a host that overrides the margin
 * must keep it (`BOARD_ROOM_RIGHT_PX`).
 *
 * NO INTERACTION YET (user, 2026-12-10: "we'll do that later") — it is not pressable, so it
 * has no keycap press. Placing the object elsewhere in the app is also deferred.
 *
 * NO INNER PADDING (user, 2026-12-10): the cells run edge to edge to the face's edge, so
 * the outline IS the grid's outer line.
 *
 * THE MINUTES FIGURE borrows the minute bank's fire language (BankBanner,
 * MinutePointsFireBadge): a flame + the day's minutes.
 *   • met     (`streakMaintained`, minutes > 0) → FILLED flame + digits in the day's
 *                                                  PROGRESS BRACKET colour, cell on that
 *                                                  bracket's tint: 3–9m fireActive on
 *                                                  orgTint, 10–19m fireBlue on bluTint,
 *                                                  20m+ firePurple on purTint
 *                                                  (src/minutePoints/progressBracket.ts)
 *   • under   (minutes > 0, goal not met)       → OUTLINED flame + digits in `textSecondary`
 *                                                  — the badge's "not accruing" tone
 *   • penalty (`penaltyMinutes > 0`, not met)   → `−N` in ink on `redTint`, no flame
 *   • quiet   (tracked, nothing moved)          → number only
 *   • inactive (before first activity / future) → faint number only
 * TODAY's day number sits in a solid ink pill, white digits.
 *
 * TODAY IS THE STREAK DAY (user, 2026-12-10): the month and today's pill follow the app's
 * 04:00-local day boundary (minutePoints/streakDay.ts → `streakDayLabel`), not midnight,
 * so a date has no data and no pill until 04:00 on it.
 *
 * LOADING: the month's grid is laid out client-side from today's streak day, so the calendar has
 * its final height before the data lands (cells fill in place) — nothing below shifts.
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
const GRIDLINE = `1px solid ${COLORS.rowBorder}`;

/* ── The board (see THE BOARD above) ── */
/** The ink outline traced round the whole board (face + wall as one silhouette), px. */
const BOARD_OUTLINE_PX = 2.5;
/** The board's thickness: its diagonal wall, px (chunkier than the card stock's 4px). */
const BOARD_WALL_PX = 6;
/** The face's corner radius — SectionCard's, so the board belongs with the cards above it. */
const BOARD_RADIUS_PX = 18;
/** Room the root's right margin leaves for the wall + the outline, px. */
export const BOARD_ROOM_RIGHT_PX = Math.ceil(BOARD_WALL_PX + BOARD_OUTLINE_PX) + 2;

const WALL_STEPS = Array.from({ length: BOARD_WALL_PX }, (_, i) => i + 1);
/**
 * The board's box-shadow (first-listed paints on top), the selected card stock's recipe
 * (components/miniCardStock.ts → `cardStockSelectedShadow`):
 *   1. the wall — the face's silhouette stepped 1px at a time along (1, 1), in `cardWall`;
 *   2. ONE ink outline round the WHOLE silhouette, face and wall together: the face and the
 *      same (k, k) copies again, each with a `BOARD_OUTLINE_PX` spread, painted under them,
 *      so only the band outside their union shows. Not a border per surface: the slab is a
 *      face stepped down-right, so per-surface outlines (or a box ring) would split the face
 *      from its wall or leave empty corners top-right and bottom-left;
 * No cast shadow (user, 2026-12-10): the board stands on the sheet without one.
 */
const BOARD_SHADOW = [
    ...WALL_STEPS.map((k) => `${k}px ${k}px 0 ${COLORS.cardWall}`),
    `0 0 0 ${BOARD_OUTLINE_PX}px ${COLORS.onSurface}`,
    ...WALL_STEPS.map((k) => `${k}px ${k}px 0 ${BOARD_OUTLINE_PX}px ${COLORS.onSurface}`),
].join(", ");

/** The visual state a day cell is drawn in — see THE MINUTES FIGURE above. */
type DayTone = "met" | "under" | "penalty" | "quiet" | "inactive";

function dayTone(day: CalendarDayData | undefined): DayTone {
    if (!day || !day.hasData) return "inactive";
    if (day.penaltyMinutes > 0 && !day.streakMaintained) return "penalty";
    if (day.minutesEarned > 0) return day.streakMaintained ? "met" : "under";
    return "quiet";
}

/** The cell's ground. A met day takes its progress bracket's tint; the rest are fixed. */
function toneGround(tone: DayTone, day: CalendarDayData | undefined): string {
    if (tone === "met") return bracketPaintFor(day?.minutesEarned ?? 0).tint;
    if (tone === "penalty") return COLORS.redTint;
    return "transparent";
}

/**
 * The legend's met entries, one per lit bracket, labelled by the bracket's floor
 * ("3m+", "10m+", "20m+") so the legend follows the wire contract if a floor moves.
 */
const LEGEND_BRACKETS = PROGRESS_BRACKETS.filter((b) => b.id !== "penalty");

interface MonthlyCalendarProps {
    className?: string;
    /** Placement overrides for the root (default margin `14px 12px 0`). */
    sx?: SxProps<Theme>;
}

function MonthlyCalendar({ className, sx }: MonthlyCalendarProps) {
    const { calendarData, error } = useCalendarMinutePoints();

    // The grid is built from the current STREAK DAY — the app's 04:00-bounded day
    // (minutePoints/streakDay.ts, the same rule the server files minutes under) — not the
    // midnight calendar date: between midnight and 04:00 it is still yesterday, so today's
    // pill stays on yesterday and the new date reads as not yet started. The hook fetches
    // the same month, so the grid can be drawn before the data arrives.
    const [streakYear, streakMonth, todayNumber] = streakDayLabel(new Date()).split("-").map(Number);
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

    // Gridlines: every cell draws its bottom line unless it is in the last row, and its right
    // line unless it ends a row; the frame draws the outer edge. So no line is ever doubled.
    const lastRowStart = cells.length - COLUMNS;
    const cellLines = (index: number, isLastRow = false) => ({
        borderBottom: isLastRow ? "none" : GRIDLINE,
        borderRight: index % COLUMNS === COLUMNS - 1 ? "none" : GRIDLINE,
    });

    return (
        <Box
            className={className ? `monthly-calendar ${className}` : "monthly-calendar"}
            sx={[
                // Room to the right for the wall + outline.
                { margin: `14px ${BOARD_ROOM_RIGHT_PX}px 0 12px` },
                ...(Array.isArray(sx) ? sx : [sx]),
            ]}
        >
            {/* The board: cream face on its diagonal wall, one ink outline round both. */}
            <Box className="monthly-calendar__board" sx={{ position: "relative" }}>
                <Box
                    className="monthly-calendar__face"
                    sx={{
                        backgroundColor: COLORS.cardFace,
                        borderRadius: `${BOARD_RADIUS_PX}px`,
                        boxShadow: BOARD_SHADOW,
                        overflow: "hidden",
                    }}
                >
                    {/* The title strip: the month, on the card stock's beige panel tone. */}
                    <Box
                        className="monthly-calendar__title-strip"
                        sx={{ backgroundColor: COLORS.cardBeige, borderBottom: GRIDLINE, py: "12px" }}
                    >
                        <Typography
                            component="h3"
                            className="monthly-calendar__title"
                            sx={{
                                fontFamily: FONTS.sans,
                                fontSize: SIZE.subtitle,
                                fontWeight: WEIGHT.semibold,
                                lineHeight: LEADING.tight,
                                color: COLORS.onSurface,
                                textAlign: "center",
                            }}
                        >
                            {monthTitle}
                        </Typography>
                    </Box>

                    <Box className="monthly-calendar__grid" sx={GRID_SX}>
                {/* Weekday overlines — a header row inside the same grid, so its lines align. */}
                {WEEKDAY_INITIALS.map((initial, i) => (
                    <Box key={`weekday-${i}`} className="monthly-calendar__weekday" sx={{ ...cellLines(i), py: "6px", textAlign: "center" }}>
                        <Label sx={{ letterSpacing: 0 }}>{initial}</Label>
                    </Box>
                ))}

                {cells.map((dayNumber, index) => {
                    if (dayNumber === null) {
                        return <Box key={`blank-${index}`} className="monthly-calendar__blank" sx={cellLines(index, index >= lastRowStart)} />;
                    }
                    const day = daysByNumber.get(dayNumber);
                    const tone = dayTone(day);
                    const isToday = dayNumber === todayNumber;
                    return (
                        <Box
                            key={dayNumber}
                            className={`monthly-calendar__day monthly-calendar__day--${tone}${isToday ? " monthly-calendar__day--today" : ""}`}
                            sx={{
                                ...cellLines(index, index >= lastRowStart),
                                position: "relative",
                                minWidth: 0,
                                // Square cells: the height follows the column width.
                                aspectRatio: "1",
                                backgroundColor: toneGround(tone, day),
                                ...DATA_TYPE,
                            }}
                        >
                            {/* Day number, top-left. Today's sits in a solid ink pill. */}
                            <Box
                                component="span"
                                className="monthly-calendar__day-number"
                                sx={{
                                    position: "absolute",
                                    top: 4,
                                    left: 4,
                                    minWidth: 18,
                                    height: 18,
                                    px: "4px",
                                    borderRadius: "999px",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    fontSize: 11,
                                    lineHeight: 1,
                                    fontWeight: isToday ? WEIGHT.bold : WEIGHT.medium,
                                    backgroundColor: isToday ? COLORS.onSurface : "transparent",
                                    color: isToday ? COLORS.white : tone === "inactive" ? COLORS.textFaint : COLORS.textSecondary,
                                }}
                            >
                                {dayNumber}
                            </Box>

                            {day && <DayFigure day={day} tone={tone} />}
                        </Box>
                    );
                })}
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

            {/* Legend — the same figures the cells draw, labelled in the overline voice. */}
            <Box
                className="monthly-calendar__legend"
                sx={{ display: "flex", justifyContent: "center", flexWrap: "wrap", gap: "6px 16px", mt: "16px" }}
            >
                {LEGEND_BRACKETS.map((bracket) => (
                    <Box
                        key={bracket.id}
                        className={`monthly-calendar__legend-item monthly-calendar__legend-met monthly-calendar__legend-${bracket.id}`}
                        sx={LEGEND_ITEM_SX}
                    >
                        <BracketFlame className="monthly-calendar__legend-flame" minutes={bracket.minMinutes} size={14} />
                        {/* Label is an uppercase overline; the unit stays lowercase so
                            "3M+" cannot read as three million. */}
                        <Label color={COLORS.textSecondary}>
                            {bracket.minMinutes}
                            <Box component="span" sx={{ textTransform: "none" }}>m</Box>+
                        </Label>
                    </Box>
                ))}
                <Box className="monthly-calendar__legend-item monthly-calendar__legend-under" sx={LEGEND_ITEM_SX}>
                    <Icon name="local_fire_department" size={14} color={COLORS.textSecondary} />
                    <Label color={COLORS.textSecondary}>Under goal</Label>
                </Box>
                <Box className="monthly-calendar__legend-item monthly-calendar__legend-penalty" sx={LEGEND_ITEM_SX}>
                    <Box component="span" sx={{ ...DATA_TYPE, fontSize: 12, fontWeight: WEIGHT.semibold, color: COLORS.onSurface }}>−N</Box>
                    <Label color={COLORS.textSecondary}>Penalty</Label>
                </Box>
            </Box>
        </Box>
    );
}

/** The cell's centred minutes figure: flame + minutes, or `−N` for a penalty. */
function DayFigure({ day, tone }: { day: CalendarDayData; tone: DayTone }) {
    if (tone === "quiet" || tone === "inactive") return null;
    const isPenalty = tone === "penalty";
    const ink = tone === "met"
        ? bracketPaintFor(day.minutesEarned).flame
        : isPenalty ? COLORS.onSurface : COLORS.textSecondary;
    return (
        <Box
            className={`monthly-calendar__figure monthly-calendar__figure--${tone}`}
            sx={{
                position: "absolute",
                left: 0,
                right: 0,
                // Below the day number's row, centred in what remains.
                top: 22,
                bottom: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "1px",
                color: ink,
                fontSize: 13,
                fontWeight: WEIGHT.semibold,
                lineHeight: 1,
                whiteSpace: "nowrap",
            }}
        >
            {isPenalty ? (
                `−${day.penaltyMinutes}`
            ) : (
                <>
                    {tone === "met" ? (
                        // The bracket's flame: one tone (3m+), two (10m+), or three and
                        // burning (20m+). Each purple day burns out of step with its
                        // neighbours (offset by day of month), so a run of them flickers
                        // like separate fires rather than one pulsing grid.
                        <BracketFlame
                            className="monthly-calendar__figure-flame"
                            minutes={day.minutesEarned}
                            size={15}
                            phaseOffsetMs={Number(day.date.slice(8, 10)) * 373}
                        />
                    ) : (
                        <Icon name="local_fire_department" size={15} color={ink} fill={0} />
                    )}
                    {day.minutesEarned}
                </>
            )}
        </Box>
    );
}

const GRID_SX = { display: "grid", gridTemplateColumns: `repeat(${COLUMNS}, minmax(0, 1fr))` } as const;
const LEGEND_ITEM_SX = { display: "flex", alignItems: "center", gap: "4px" } as const;

export default MonthlyCalendar;
