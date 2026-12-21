import { useEffect, useRef, useState, type RefObject } from "react";
import { Box } from "@mui/material";
import { DeleteOutline, Lock, Undo } from "@mui/icons-material";
import WritingStage from "../../../components/handwriting/WritingStage";
import ResultStamp from "../../../components/handwriting/ResultStamp";
import MiGridGuide from "../../../components/handwriting/MiGridGuide";
import {
    guideFades, LEVEL_BEHAVIOR, levelHasGuide, levelPreview, previewShowsWholeCharacter, regionClipPath, WRITING_FOCUS_SIZE,
} from "../../../components/handwriting/levelBehavior";
import type { Ink, WritingCanvasHandle } from "../../../components/handwriting/types";
import { resolveDisplayDefinition, resolveDisplayPronunciation } from "../../../utils/definitionUtils";
import { WRITING_LEVELS } from "../../../../server/contracts/writingLevels";
import type { VocabEntry } from "../../../types";
import { COLORS, DATA_TYPE } from "../../../theme";
import { SIZE } from "../../../theme/scale";
import { TOWER_CARD_FLIP_MS, FC_FONT_CJK } from "../constants";
import TonedPronunciation from "../../../components/TonedPronunciation";
import GlossText from "../../../components/GlossText";
import { iconImageUrl } from "../../../cardIcons/cardIconLayout";
import type { LookalikeMatch } from "../../../components/handwriting/lookalikes";
import LookalikeNotice from "./LookalikeNotice";
import WritingSourceWords, { WritingCardKey } from "./WritingSourceWords";
import { resolveCardLook } from "../../../cardIcons/cardLook";

/**
 * WritingCardFace — the CONTENT of one face of a writing-flp card
 * (`?world=writing`, docs/WRITING_PRACTICE_REWORK.md § 3). The card itself — surface,
 * stack, flip, fly-out — is the ordinary flp card (FlashCardSection's `writingFace`);
 * this fills a face edge to edge (`CardFaceSide.fill`).
 *
 * The writing flp deals SINGLE CHARACTERS only (since 2026-11-22; the writing deck,
 * dal/shared/writingDeck.ts), so a face has exactly one cell.
 *
 *   FRONT  a header row — tone-coloured pinyin over the dd on the left, the
 *          card's icon on the right (`headerIconId`) — then the TOOL ROW (`FaceToolRow`):
 *          Clear · Undo on the left, the "Used in" button (WritingSourceWords: a popover of
 *          the learner's words containing the character, masked) and the level's assist key
 *          (Show / Next / Flash) on the right — then the one cell, as large as the space
 *          left allows (`useCellSize`). The cell carries the notebook's teal 米字格 guide
 *          (MiGridGuide, under the stage) and the level label ("Level N  ·  name") in its
 *          bottom-right corner, on both faces. The learner WRITES IN THE CELL itself (since
 *          2026-12-21; there is no pop-up editor any more): on the interactive front card
 *          the host passes `drawing` — the live level guide, clock and canvas wiring — and
 *          the cell is a drawable WritingStage that runs the level the way the old editor
 *          did (useLevelGuide's on-entry state, Memorize's study-first lock, Level 8's clock).
 *          The "Tap the card to submit" line is NOT on the card: it stands under it on the
 *          sky (useWritingFlashcard → `prompt`), and only once the learner has sat idle on
 *          a filled cell. A submit tap with the cell empty wiggles the card and the line
 *          reads "Write the character in the white space". A front that is not the
 *          interactive one (the peeking card) previews what the level first shows
 *          (`levelPreview`): the outline for Walk-through / Trace / Step-through, the first
 *          region for Sections, nothing for Memorize / Flash / Blank / Timed (Memorize's
 *          outline is its study phase, shown only once the card is the front).
 *   BACK   the same layout, except the source words show the character unmasked; the cell shows the learner's ink over the WHOLE outline with
 *          its ✓ / ✗, the stroke-order animation looping on the outline behind the ink
 *          (from the end of the flip; every level, only on the interactive card). When the ink
 *          was read as a listed look-alike (`lookalike`) LookalikeNotice sits at the
 *          BOTTOM of the card's content box (`NOTICE_REACH_PX`) and the cell shrinks to the old 2×2 cell size to
 *          make room (`useCellSize(true)`: half the area, the notice taking the other
 *          half). The size change happens
 *          across the flip (the back is its own face), so the learner never sees the cell
 *          jump.
 *
 * Pure presentation: every state and handler is the host's (useWritingFlashcard). The
 * per-character arrays (`inks`, `locked`, `results`) are the attempt's shape, shared with
 * the mark's `perChar`; on this card they hold one entry. Every press on the cell stops
 * propagation so it never reaches the card's own tap (submit / dismiss) or its
 * swipe-attempt handlers — a stroke would otherwise read as a swipe and submit the card.
 */

/**
 * The live writing wiring for the interactive FRONT card. useWritingFlashcard owns all of
 * it, so it survives the face remounting on every wiggle (FlashCardSection re-keys the
 * front card per `shakeNonce`). Absent on every other face, which draws a read-only preview.
 */
export interface WritingCardDrawing {
    canvasRef: RefObject<WritingCanvasHandle | null>;
    /** False while the card animates: the canvas stays mounted but takes no strokes. */
    drawable: boolean;
    /** useLevelGuide outputs. */
    outlineVisible: boolean;
    regionIndex: number;
    /** The level guide's lock, the expired clock, or a check in flight. */
    drawLocked: boolean;
    loading: boolean;
    blocked: boolean;
    onBlockedAttempt: () => boolean;
    onStrokeStart: () => void;
    /** Level 8's running clock (null = not started / not timed). */
    clock: { remainingMs: number; totalMs: number } | null;
    onInkChange: (ink: Ink) => void;
    onClear: () => void;
    onUndo: () => void;
    /** Clear + Undo greyed: no ink, the cell is locked, or a check is running. */
    editDisabled: boolean;
    /** The level's assist key, when it has one (useLevelGuide's label / cooldown / uses). */
    assist: { label: string; disabled: boolean; onPress: () => void } | null;
}
export interface WritingCardFaceProps {
    entry: VocabEntry;
    side: "front" | "back";
    level: number;
    inks: Ink[];
    /** Level 8: characters whose clock already ran (final; not reopenable). */
    locked: boolean[];
    /** Per-character verdicts once graded, else null. */
    results: boolean[] | null;
    /** False for the peeking / flying card — draw only, no taps, no animation. */
    interactive: boolean;
    /** Back face: the look-alike miss to explain (useWritingFlashcard → lookalikeFor), else null. */
    lookalike?: LookalikeMatch | null;
    /**
     * The cell's outline data loading (WritingStage → HanziGuide `onLoadingChange`); only
     * fires when the face draws a guide. The host shows the loading mark for the front
     * card (useWritingFlashcard → `guideLoadingFor`).
     */
    onGuideLoadingChange?: (loading: boolean) => void;
    /** The interactive front card's live canvas (see WritingCardDrawing); absent = preview. */
    drawing?: WritingCardDrawing;
}

export default function WritingCardFace({
    entry, side, level, inks, locked, results, interactive, lookalike = null,
    onGuideLoadingChange, drawing,
}: WritingCardFaceProps) {
    const character = entry.entryKey;
    const spec = WRITING_LEVELS[level - 1];
    const preview = levelPreview(spec.mode);
    const back = side === "back";
    const pronunciation = resolveDisplayPronunciation(entry);
    const iconId = headerIconId(entry);
    // A look-alike notice (back face only) takes the bottom half of the grid area,
    // bottom-aligned; the cell moves up only if it has to.
    const notice = back && lookalike ? lookalike : null;
    const { gridRef, cellPx, areaPx } = useCellSize(notice !== null);
    // The notice's width: the old 2×2 block's (two cells and a gap).
    const noticeWidth = cellPx * 2 + CELL_GAP;
    // Source words mask the character on the FRONT unless the level already previews all
    // of it (levels 1–3), where a ? would hide nothing. The BACK is the reveal (the whole
    // outline sits behind the ink), so it never masks.
    const maskChar = back || previewShowsWholeCharacter(spec.mode) ? undefined : character;

    const result = back && results ? (results[0] ? "correct" : "wrong") : null;
    const ink = inks[0] ?? [];
    // The live canvas: the interactive front card only (the host passes `drawing` there).
    const live = !back && drawing ? drawing : null;
    const behavior = LEVEL_BEHAVIOR[spec.mode];
    // Back face: the whole outline behind the ink, every level (the grading reveal).
    // Live front: the level guide's state. Any other front: the level's first-look preview.
    const showGuide = back || (live ? levelHasGuide(spec.mode) : preview.guide);

    return (
        <Box
            className={`writing-card-face writing-card-face--${side}`}
            sx={{
                position: "absolute",
                inset: 0,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                // The face is card stock: a cream rim round a beige panel (CardFaceSide, rim
                // width `--card-stock-inset` set on the card frame — `cardStockVars`, card/cardStock.ts).
                // Every row is kept inside the panel, a little in from its edge; the px
                // figures are only floors (see `insetPad`).
                px: insetPad(20),
                pt: insetPad(24),
                pb: insetPad(20),
                gap: `${FACE_ROW_GAP}px`,
                boxSizing: "border-box",
                // The whole face is set in the app's Chinese face (975 Maru SC), like the
                // reading flp's card (CardFace → FC_FONT_CJK).
                fontFamily: FC_FONT_CJK,
            }}
        >
            {/* Header: text on the left, the card's icon on the right. */}
            <Box className="writing-card-face__header" sx={{ width: "100%", display: "flex", alignItems: "center", gap: 1.5 }}>
                <Box className="writing-card-face__header-text" sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 0.5 }}>
                    {pronunciation && (
                        <TonedPronunciation
                            pronunciation={pronunciation}
                            className="writing-card-face__pinyin"
                            fontSize={SIZE.heading}
                            fontFamily={FC_FONT_CJK}
                        />
                    )}
                    <Box
                        className="writing-card-face__definition"
                        sx={{
                            fontSize: SIZE.bodyLg,
                            color: COLORS.textSecondary,
                            maxWidth: "100%",
                            display: "-webkit-box",
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: "vertical",
                            overflow: "hidden",
                        }}
                    >
                        <GlossText text={resolveDisplayDefinition(entry)} />
                    </Box>
                </Box>
                {iconId && (
                    <Box
                        component="img"
                        className="writing-card-face__icon"
                        src={iconImageUrl(iconId)}
                        alt=""
                        draggable={false}
                        sx={{ width: ICON_SIZE, height: ICON_SIZE, flexShrink: 0, objectFit: "contain", userSelect: "none", pointerEvents: "none" }}
                    />
                )}
            </Box>

            {/* Clear · Undo on the left (front only); Used in + the assist key on the right. */}
            <FaceToolRow back={back} drawing={live} restingAssistLabel={behavior.button?.label ?? null}>
                {/* Which of the learner's words the character is from (renders nothing when none). */}
                <WritingSourceWords words={entry.writingSourceWords ?? []} maskChar={maskChar} interactive={interactive} />
            </FaceToolRow>

            {/* The grid AREA fills the space under the "Used in" button; the one
                cell inside is as large as it allows (useCellSize), centred. */}
            <Box ref={gridRef} className="writing-card-face__grid-area" sx={{ flex: 1, minHeight: 0, width: "100%", display: "flex", alignItems: "center", justifyContent: "center", py: `${GRID_AREA_PAD_Y}px` }}>
            <Box
                className="writing-card-face__block"
                sx={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    // With a notice the block fills the grid area's height: a spacer above
                    // the cell and the notice slot below split the free space equally, so
                    // the cell stays centred in the grid area. The slot also reaches
                    // NOTICE_REACH_PX past the area's bottom (negative margin, offset by an
                    // equal flex-basis so the split stays even), pinning the notice to the
                    // bottom of the card. The slot can't shrink below the notice (flex
                    // min-height: auto), so a tall notice takes its height from the TOP
                    // spacer — the cell moves up only by the overlap, never further.
                    alignSelf: notice ? "stretch" : undefined,
                }}
            >
            {notice && <Box className="writing-card-face__notice-spacer" sx={{ flex: "1 1 0" }} />}
            <CellBox
                px={cellPx}
                className={`writing-card-face__cell${result ? ` writing-card-face__cell--${result}` : ""}${live ? " writing-card-face__cell--live" : ""}`}
                canvas={live !== null}
                // Verdict = the corner ✓ / ✗ icon only; the ground stays white.
                bg={COLORS.white}
            >
                {(px) => (
                    <>
                        {/* The 米字格 practice guide, under the stage (the stage draws no ground of its own). */}
                        <MiGridGuide className="writing-card-face__mi-grid" lineWidth={MI_GRID_LINE_WIDTH} />
                        <Box
                            sx={{
                                position: "absolute",
                                top: 0,
                                left: 0,
                                width: WRITING_FOCUS_SIZE,
                                height: WRITING_FOCUS_SIZE,
                                transform: `scale(${px / WRITING_FOCUS_SIZE})`,
                                transformOrigin: "top left",
                                // The live canvas takes strokes (WritingCanvas maps the scaled
                                // screen px back into the WRITING_FOCUS_SIZE space).
                                pointerEvents: live ? "auto" : "none",
                            }}
                        >
                            {live ? (
                                <WritingStage
                                    ref={live.canvasRef}
                                    // ONE stage for the whole attempt — never keyed on the ink,
                                    // or every stroke would remount the canvas.
                                    key="front-live"
                                    character={character}
                                    size={WRITING_FOCUS_SIZE}
                                    drawable={live.drawable}
                                    showGuide={showGuide}
                                    guideVisible={live.outlineVisible}
                                    loopAnimation={behavior.animation === "loop"}
                                    snap={behavior.snap}
                                    regionClip={behavior.regions ? regionClipPath(behavior.regions, live.regionIndex) : undefined}
                                    guideKey={spec.mode}
                                    {...guideFades(spec.mode)}
                                    drawLocked={live.drawLocked}
                                    loading={live.loading}
                                    blocked={live.blocked}
                                    onBlockedAttempt={live.onBlockedAttempt}
                                    onStrokeStart={live.onStrokeStart}
                                    clock={live.clock}
                                    // Seeds a remount (a wiggle re-keys the front card) with the
                                    // ink so far; the canvas ignores later values.
                                    initialInk={ink}
                                    onInkChange={live.onInkChange}
                                    result="idle"
                                    onGuideLoadingChange={onGuideLoadingChange}
                                />
                            ) : (
                            <WritingStage
                                key={`${side}-${ink.length}`}
                                character={character}
                                size={WRITING_FOCUS_SIZE}
                                drawable={false}
                                showGuide={showGuide}
                                guideVisible={showGuide}
                                // Front: the level's preview loop (Trace). Back: the stroke order
                                // always plays over the reveal outline, behind the learner's ink,
                                // starting once the flip has turned the face toward the learner.
                                loopAnimation={interactive && (back || preview.loop)}
                                loopDelayMs={back ? TOWER_CARD_FLIP_MS : 0}
                                regionClip={back ? undefined : preview.regionClip}
                                snap={preview.snap}
                                initialInk={ink}
                                result="idle"
                                onGuideLoadingChange={onGuideLoadingChange}
                            />
                            )}
                        </Box>
                        {/* The level, in the cell's bottom-right corner (moved out of the header
                            2026-12-21). It ignores pointers, so strokes pass over it. Two PLAIN
                            spaces each side of the dot under `white-space: pre`, never NBSP: the
                            CJK face draws NBSP ~1em wide on WebKit (DEFINITION_LIST_SEPARATOR). */}
                        <Box
                            className="writing-card-face__level"
                            sx={{
                                ...DATA_TYPE,
                                position: "absolute",
                                right: LEVEL_LABEL_INSET,
                                bottom: LEVEL_LABEL_INSET,
                                fontFamily: FC_FONT_CJK,
                                fontSize: SIZE.caption,
                                color: COLORS.textFaint,
                                whiteSpace: "pre",
                                pointerEvents: "none",
                            }}
                        >
                            {`Level ${spec.level}  ·  ${spec.name}`}
                        </Box>
                        {!back && locked[0] && (
                            <Lock className="writing-card-face__cell-locked" sx={{ position: "absolute", top: 6, left: 6, fontSize: 16, color: COLORS.textFaint }} />
                        )}
                        {result && (
                            // Delayed by the flip so the stamp lands on a face the learner can see.
                            <ResultStamp className="writing-card-face__result" result={result} size={24} inset={6} delayMs={TOWER_CARD_FLIP_MS} />
                        )}
                    </>
                )}
            </CellBox>
            {notice && cellPx > 0 && (
                <Box className="writing-card-face__notice-slot" sx={{ flex: `1 1 ${NOTICE_REACH_PX}px`, mb: `${-NOTICE_REACH_PX}px`, width: noticeWidth, display: "flex", flexDirection: "column", justifyContent: "flex-end", pt: `${CELL_GAP}px` }}>
                    <LookalikeNotice match={notice} width={noticeWidth} height={cellPx} tellWidth={Math.round(areaPx * NOTICE_TELL_WIDTH_FRACTION)} delayMs={TOWER_CARD_FLIP_MS} />
                </Box>
            )}
            </Box>
            </Box>
        </Box>
    );
}

/**
 * The row between the header and the cell: Clear · Undo on the left (front only), the
 * "Used in" key and the level's assist key on the right (owner, 2026-12-21: "Clear Undo ←
 * → Used in", the assist key in the same row). Every front face draws the row, so the
 * peeking card's layout matches the front card's and nothing moves when it is promoted;
 * only the live front card's keys are enabled. The back face (graded, nothing to edit)
 * keeps only the Used in key, still right-aligned.
 */
function FaceToolRow({ back, drawing, restingAssistLabel, children }: {
    back: boolean;
    drawing: WritingCardDrawing | null;
    /** The level's assist key label at rest (null = the level has no assist key). */
    restingAssistLabel: string | null;
    children: React.ReactNode;
}) {
    const editDisabled = !drawing || drawing.editDisabled;
    return (
        <Box className="writing-card-face__tools" sx={{ width: "100%", display: "flex", alignItems: "center", gap: 1, minHeight: TOOL_ROW_HEIGHT }}>
            {!back && (
                <Box className="writing-card-face__edit-keys" sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
                    <WritingCardKey className="writing-card-face__clear" ariaLabel="Clear" disabled={editDisabled} onPress={() => drawing?.onClear()}>
                        <DeleteOutline sx={{ fontSize: 16 }} />
                        Clear
                    </WritingCardKey>
                    <WritingCardKey className="writing-card-face__undo" ariaLabel="Undo" disabled={editDisabled} onPress={() => drawing?.onUndo()}>
                        <Undo sx={{ fontSize: 16 }} />
                        Undo
                    </WritingCardKey>
                </Box>
            )}
            <Box className="writing-card-face__info-keys" sx={{ ml: "auto", display: "flex", alignItems: "center", gap: 0.75 }}>
                {children}
                {!back && restingAssistLabel !== null && (
                    <WritingCardKey
                        className="writing-card-face__assist"
                        disabled={!drawing?.assist || drawing.assist.disabled}
                        onPress={() => drawing?.assist?.onPress()}
                    >
                        {/* The peeking card has no live guide: it shows the level's resting label. */}
                        {drawing?.assist?.label ?? restingAssistLabel}
                    </WritingCardKey>
                )}
            </Box>
        </Box>
    );
}

/**
 * The 米字格 guide's line width, in MiGridGuide's 0–100 viewBox units. The guide's default
 * (1) is sized for the notebook's ~90px cells; in this cell (~250px) it read heavy, so the
 * card draws ~1px lines (owner, 2026-12-21: "much thinner").
 */
const MI_GRID_LINE_WIDTH = 0.4;

/** The level label's inset from the cell's bottom-right corner, px (matches the lock and stamp insets). */
const LEVEL_LABEL_INSET = 6;

/** The tool row's height floor, px: a key (26) + its 2px lip, so the row keeps its place with no keys. */
const TOOL_ROW_HEIGHT = 28;

/** Gap between the cell and the look-alike notice, px — also subtracted when sizing the cell beside one. */
const CELL_GAP = 12;
/** Vertical gap between the face's rows (header, "Used in", grid area), px. */
const FACE_ROW_GAP = 8;
/** The grid area's top/bottom padding, px. */
const GRID_AREA_PAD_Y = 8;
/**
 * How far the look-alike notice slot reaches below the grid area, px: through the area's
 * bottom padding, to the bottom of the face's content box, so the notice is bottom-aligned on the card.
 */
const NOTICE_REACH_PX = GRID_AREA_PAD_Y;
/** Gap between the card stock's beige panel edge and the face's content, px. */
const PANEL_CONTENT_GAP = 12;

/**
 * A face padding that clears the card stock's cream rim: the larger of `plainPx` and
 * rim + PANEL_CONTENT_GAP. Without a `--card-stock-inset` in scope (no card-stock frame
 * above the face) it is just `plainPx`.
 */
function insetPad(plainPx: number): string {
    return `max(${plainPx}px, calc(var(--card-stock-inset, 0px) + ${PANEL_CONTENT_GAP}px))`;
}

/** The header icon's box, px. */
const ICON_SIZE = 84;
/** The look-alike tell's text column, as a share of the card's inner width (centred). */
const NOTICE_TELL_WIDTH_FRACTION = 0.6;

/**
 * The icon the header shows: the most prominent icon of a saved custom arrangement
 * (largest scale), else the card's default icon. Null when the card has none.
 */
function headerIconId(entry: VocabEntry): string | null {
    // Through the USE-mode link (migration 210): a linked card's header shows its design's icon.
    const layout = resolveCardLook(entry).iconLayout;
    if (layout && layout.length > 0) {
        return layout.reduce((best, item) => (item.scale > best.scale ? item : best)).iconId;
    }
    return entry.iconId ?? null;
}

/**
 * Measures the grid area and returns the side of the card's one cell: as large as both
 * axes allow. Beside a look-alike notice (`withNotice`, back face only) the cell takes
 * half the height instead — the notice the other half — which is the old 2×2 layout's cell, so the notice
 * keeps the proportions it was designed at (LookalikeNotice sizes its glyphs off it).
 */
function useCellSize(withNotice: boolean) {
    const gridRef = useRef<HTMLDivElement | null>(null);
    const [cellPx, setCellPx] = useState(0);
    // The grid area's content width — the card's inner width. LookalikeNotice sizes its
    // tell text off it (NOTICE_TELL_WIDTH_FRACTION).
    const [areaPx, setAreaPx] = useState(0);
    useEffect(() => {
        const el = gridRef.current;
        if (!el) return;
        const measure = () => {
            const style = getComputedStyle(el);
            const h = el.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
            // Beside a notice: the 2×2 cell on both axes, so the notice (two cells and a
            // gap wide) fits the card's width too.
            const fit = (len: number) => (withNotice ? (len - CELL_GAP) / 2 : len);
            setCellPx(Math.max(0, Math.floor(Math.min(fit(el.clientWidth), fit(h)))));
            setAreaPx(el.clientWidth);
        };
        const ro = new ResizeObserver(measure);
        ro.observe(el);
        measure();
        return () => ro.disconnect();
    }, [withNotice]);
    return { gridRef, cellPx, areaPx };
}

/**
 * One square cell of side `px`. The full-size stage inside is scaled to fit — the stage
 * always captures/replays ink in the WRITING_FOCUS_SIZE space, so a cell and the editor
 * share one coordinate system.
 */
function CellBox({ className, px, canvas, bg, children }: {
    className: string;
    px: number;
    /**
     * The cell holds the live canvas: every press is kept from the card, whose
     * swipe-attempt handlers would read a stroke as a swipe and whose tap would submit.
     * Otherwise the cell is inert and a tap on it is a tap on the card (on the graded back:
     * the dismiss — there is no zoomed inspect view since 2026-12-21).
     */
    canvas: boolean;
    bg: string;
    children: (px: number) => React.ReactNode;
}) {
    const stop = (e: React.SyntheticEvent) => e.stopPropagation();
    return (
        <Box
            {...(canvas ? { onTouchStart: stop, onTouchEnd: stop, onMouseDown: stop, onClick: stop } : {})}
            className={className}
            sx={{
                position: "relative",
                width: px,
                height: px,
                p: 0,
                borderRadius: "14px",
                border: `1px solid ${COLORS.border}`,
                bgcolor: bg,
                cursor: "default",
                overflow: "hidden",
            }}
        >
            {px > 0 && children(px)}
        </Box>
    );
}
