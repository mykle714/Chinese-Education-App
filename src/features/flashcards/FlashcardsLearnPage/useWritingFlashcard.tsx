import { useCallback, useEffect, useRef, useState } from "react";
import { Box } from "@mui/material";
import { TouchApp } from "@mui/icons-material";
import { WRITING_FOCUS_SIZE } from "../../../components/handwriting/levelBehavior";
import { recognizeHandwriting } from "../../../components/handwriting/recognize";
import { findLookalike, type LookalikeMatch } from "../../../components/handwriting/lookalikes";
import type { Ink, WritingAttempt, WritingCanvasHandle } from "../../../components/handwriting/types";
import { useLevelGuide } from "../../../components/handwriting/useLevelGuide";
import { useStrokeClock } from "../../../components/handwriting/useStrokeClock";
import { modeOfLevel, writingLevelForMastery } from "../../../../server/contracts/writingLevels";
import type { VocabEntry } from "../../../types";
import { swallowNextClick } from "../../../utils/swallowNextClick";
import { resolveDisplayPronunciation } from "../../../utils/definitionUtils";
import { COLORS } from "../../../theme";
import { SIZE } from "../../../theme/scale";
import { TOWER_STUDY_FONT } from "../../../theme/towerPlate";
import PawnLoader from "../../../components/PawnLoader";
import WritingCardFace, { type WritingCardDrawing } from "./WritingCardFace";
import type { WritingFaceRenderer } from "./FlashCardSection";

/**
 * useWritingFlashcard — the writing flp's per-card attempt (`?world=writing`,
 * docs/WRITING_PRACTICE_REWORK.md § 3). The card is the ordinary flp card; this hook
 * owns what is drawn ON it, the live writing state of the front card's cell, and the
 * overlays it opens.
 *
 *   inks / locked / results / checking — the attempt on the FRONT card, reset whenever
 *       the front card changes. `recognized` keeps each cell's top-1 alongside its
 *       verdict, so the back face can explain a look-alike miss (`lookalikeFor`).
 *   outgoing — a frozen copy of the attempt just dismissed, so the card flying out keeps
 *       showing its graded back face while the new front card starts clean.
 *
 * Flow: the learner writes straight into the front card's cell at the card's level
 * (`writingLevelForMastery(entry.writingMastery)`) — there is no pop-up editor since
 * 2026-12-21. The cell's level guide (`useLevelGuide`, entered once per front card),
 * Level 8's clock (`useStrokeClock`) and the canvas handle all live HERE, not in the face,
 * because FlashCardSection remounts the front face on every wiggle; the ink is copied into
 * `attempt.inks` on every stroke (`handleInkChange`), so a remount reseeds the canvas.
 * Clear / Undo / the assist key sit in the face's tool row (`drawing`). There is no
 * Submit button: a tap on
 * the card body (`handleCardClick`, wired to FlashCardSection.onCardClick) submits the
 * front — grading every character (top-1) and asking the page to `flip` — but only once
 * EVERY cell is filled; otherwise it bumps `shakeNonce` and the card wiggles (the same
 * `cardShake` the core flp plays) while the line under the card reads "Write the
 * character in the white space" (`prompt`). "Tap the card to submit" is NOT shown up
 * front: it fades in only after the learner has sat SUBMIT_HINT_IDLE_MS on a filled,
 * unsubmitted front (`idleHint`). On the back, a tap anywhere (the cell included — the
 * zoomed inspect view was removed 2026-12-21) dismisses the card — right only when every
 * character is correct. The learner never steers the card: a swipe ATTEMPT
 * (`swipeHandlers`) is read as the tap on whichever face is showing — on the front it
 * submits and flips (or wiggles while a cell is empty), on the graded back it dismisses,
 * the card going right/left by its grade, never by the swipe's direction — and
 * FlashCardSection plays its "grab and throw" fly-out (`WRITING_THROW_KEYFRAMES`).
 *
 * Level 8: the clock starts on the first stroke; when it runs out the cell is final
 * (`locked`): no more strokes, no Clear / Undo. A locked cell counts as FILLED for the
 * submit gate even with no ink — it can never be written again, so requiring ink there
 * would strand the card on its front face. The clock is reset only by a card change.
 *
 * Layer: flp page hook (client). Recognition goes through components/handwriting's
 * `recognizeHandwriting`; marks are written by the page's `dismiss` (useWorkingLoop's
 * handleCardDismiss), which fans the attempt out per character on the server.
 */
interface Attempt {
    entryId: number | null;
    inks: Ink[];
    locked: boolean[];
    results: boolean[] | null;
    /** Per-cell recognizer top-1 from the same grading pass as `results` (null = no read). */
    recognized: (string | null)[] | null;
}

/**
 * The look-alike notice for a graded attempt: the FIRST wrong cell (reading order) whose
 * ink was read as a listed look-alike of its character (lookalikes.ts). Null for an
 * ungraded attempt or no such cell. (The writing flp deals single characters since
 * 2026-11-22, so there is one cell; the loop stays general, as the attempt's arrays do.)
 *
 * The TARGET's pinyin is the card's own syllable for that character, not the table's:
 * lookalikes.ts holds one standalone reading per character, which is wrong for a
 * polyphone read in context (了 in 了解 is liǎo, not le; 处 in 处理 is chǔ, not chù).
 * The card's reading is the one the face header already shows (resolveDisplayPronunciation),
 * split positionally — the app's one-space-separated-syllable-per-character convention.
 * When the syllable count disagrees with the character count (erhua, a malformed row),
 * the table's reading stands. The RECOGNIZED character has no context, so it keeps the
 * table's reading.
 */
function lookalikeFor(entry: VocabEntry, state: Attempt): LookalikeMatch | null {
    const chars = [...entry.entryKey];
    if (!state.results || !state.recognized) return null;
    for (let i = 0; i < chars.length; i++) {
        if (state.results[i]) continue;
        const match = findLookalike(chars[i], state.recognized[i]);
        if (!match) continue;
        const syllables = (resolveDisplayPronunciation(entry) ?? "").split(/\s+/).filter(Boolean);
        const syllable = syllables.length === chars.length ? syllables[i] : null;
        return syllable ? { ...match, target: { ...match.target, pinyin: syllable } } : match;
    }
    return null;
}

/**
 * How long (ms) a filled, unsubmitted front sits untouched before "Tap the card to submit"
 * fades in under it. Any change to the attempt (an edit, the editor opening) restarts it.
 * A playtest tunable.
 */
const SUBMIT_HINT_IDLE_MS = 5000;
/** Fade-in (s) of each new line under the card (`prompt`). */
const PROMPT_FADE_S = 0.6;

/** Pointer travel (px) past which a press is a swipe attempt, not a tap — useCardDrag's tap slop. */
const SWIPE_ATTEMPT_PX = 10;

const blankAttempt = (entry: VocabEntry | null): Attempt => {
    const n = entry ? [...entry.entryKey].length : 0;
    return {
        entryId: entry?.id ?? null,
        inks: Array.from({ length: n }, () => []),
        locked: Array.from({ length: n }, () => false),
        results: null,
        recognized: null,
    };
};

export function useWritingFlashcard({ enabled, entry, isFlipped, isAnimating, flip, dismiss, loaderAllowed }: {
    /** False on every bar but writing — the hook then renders nothing. */
    enabled: boolean;
    /** The ACTIVE FRONT card. */
    entry: VocabEntry | null;
    isFlipped: boolean;
    isAnimating: boolean;
    /** Turn the front card to its back face (useCardDrag's setIsFlipped(true)). */
    flip: () => void;
    /** Send the front card off and write the marks (useWorkingLoop.handleCardDismiss). */
    dismiss: (direction: "left" | "right", attempt: WritingAttempt) => void;
    /**
     * Whether a PawnLoader may show (the page's `!parked && !tower.cardsCovered`): it
     * portals out of a parked session's clip and would otherwise show over the tower.
     */
    loaderAllowed: boolean;
}) {
    const [attempt, setAttempt] = useState<Attempt>(() => blankAttempt(entry));
    const [outgoing, setOutgoing] = useState<Attempt | null>(null);
    const [checking, setChecking] = useState(false);
    // The last submit's check could not run (after its quiet retries) — the line
    // under the card
    // then reads "Couldn't check · tap to try again" instead of the plain submit prompt
    // (docs/NOTIFICATIONS.md § 3a "Failures": said in place, not as a banner). Cleared by the
    // next submit, an edited cell, and every card change.
    const [checkFailed, setCheckFailed] = useState(false);
    // Bumped on a tap that tries to submit an incompletely-written front. Fed to
    // FlashCardSection's `shakeNonce` in place of useCardDrag's (the writing card is never
    // dragged, so that one never moves); reset per card, like useCardDrag's, so a stale
    // nonce does not replay the wiggle on the newly promoted front card.
    const [shakeNonce, setShakeNonce] = useState(0);
    // The card (vet id) whose cell outline is still downloading (HanziGuide's stroke data:
    // a per-character bundled chunk, the CDN for a character outside it), null when none.
    // Keyed by card, not a bare flag, because every card in the stack draws its cell —
    // the peeking card loads behind the front one, and the front card can change while its
    // own load is in flight. The loader shows only when the FRONT card's id is the one
    // loading. A failed load settles too (the cell just stays blank — the silent failure
    // is out of scope here), so the loader cannot spin forever.
    const [guideLoadingFor, setGuideLoadingFor] = useState<number | null>(null);

    // Wipes the front card's attempt back to blank cells. Run on every card change, and
    // exposed for the page when the SAME card must start over — a Deck Tower visit ending
    // (FlpTowerHost `parked`) turns a graded-but-unmarked card back to its front, and the
    // next visit must not open on last visit's graded ink.
    const level = entry ? writingLevelForMastery(entry.writingMastery ?? 0) : 1;
    // The front cell's live writing state (see the header): the level's guide machine and
    // Level 8's clock. Both are per card — `resetAttempt` re-enters / resets them.
    const guide = useLevelGuide(modeOfLevel(level));
    const canvasRef = useRef<WritingCanvasHandle | null>(null);
    const clock = useStrokeClock(entry ? [...entry.entryKey] : [], {
        enabled: enabled && guide.behavior.timed,
        // Time's up: the cell is final (no strokes, no Clear / Undo) and counts as filled.
        onExpire: (index) => setAttempt((prev) => ({ ...prev, locked: prev.locked.map((v, i) => v || i === index) })),
    });
    // Leaving the writing flp (unmount) stops the guide's timers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => guide.leave, []);

    const resetAttempt = () => {
        setAttempt(blankAttempt(entry));
        setChecking(false);
        setCheckFailed(false);
        setShakeNonce(0);
        // The cell's level is entered afresh: its on-entry guide (Memorize's study phase,
        // Step-through's flash), a re-armed assist key, and a stopped Level 8 clock.
        clock.reset();
        if (enabled && entry) guide.enter();
        else guide.leave();
    };

    // A new front card starts a clean attempt (a dismiss, an undo-free refill, a refetch).
    const entryId = entry?.id ?? null;
    // The live front card's id, for an async check settling after renders it did not see
    // (handleSubmit's closure holds the card it was submitted on).
    const entryIdRef = useRef(entryId);
    entryIdRef.current = entryId;
    useEffect(() => {
        resetAttempt();
        // Keyed on the id: the page's entry object can change identity every render.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [entryId]);

    // The state belongs to the card it was made on — ignore it for one render after a
    // card change, before the reset effect has run.
    const live = attempt.entryId === entryId ? attempt : blankAttempt(entry);

    // Every stroke / Clear / Undo on the front cell: keep the attempt's ink current (the
    // submit gate, the idle hint, and a remount's reseed all read it). Stable, and it checks
    // the card, so a late callback from a card that just left cannot write onto the next.
    const handleInkChange = useCallback((ink: Ink) => {
        const forCard = entryIdRef.current;
        setCheckFailed(false); // new ink: the old failure no longer describes this attempt
        setAttempt((prev) => (prev.entryId === forCard ? { ...prev, inks: prev.inks.map((old, i) => (i === 0 ? ink : old)) } : prev));
    }, []);

    // Every cell is written (or locked by its level-8 clock — see the header).
    const allFilled = live.inks.length > 0 && live.inks.every((ink, i) => ink.length > 0 || live.locked[i]);

    // "Tap the card to submit" is a hint for a learner who has stalled, not a standing
    // instruction: it shows only after SUBMIT_HINT_IDLE_MS on a filled front with no check
    // running. Every stroke replaces `attempt.inks`, so writing restarts the clock. Every dep below is learner activity (or a state where the
    // hint has no place), so each change hides it and restarts the clock.
    const [idleHint, setIdleHint] = useState(false);
    const idleEligible = enabled && entryId !== null && !isFlipped && !checking && !checkFailed && allFilled;
    useEffect(() => {
        setIdleHint(false);
        if (!idleEligible) return;
        const timer = window.setTimeout(() => setIdleHint(true), SUBMIT_HINT_IDLE_MS);
        return () => window.clearTimeout(timer);
    }, [idleEligible, entryId, attempt.inks]);

    const handleSubmit = async () => {
        if (!entry || checking || !allFilled) return;
        const chars = [...entry.entryKey];
        const submittedFor = entry.id;
        setChecking(true);
        setCheckFailed(false);
        let graded: { correct: boolean; top1: string | null }[];
        try {
            graded = await Promise.all(
                chars.map(async (ch, i): Promise<{ correct: boolean; top1: string | null }> => {
                    const ink = live.inks[i] ?? [];
                    // An empty cell here can only be a level-8 locked one (allFilled): its
                    // clock ran out unwritten, which IS a wrong answer, not a failed check.
                    if (ink.length === 0) return { correct: false, top1: null };
                    const { top1 } = await recognizeHandwriting(ink, WRITING_FOCUS_SIZE, WRITING_FOCUS_SIZE);
                    return { correct: top1 === ch, top1 };
                }),
            );
        } catch (err) {
            // The check could not run (network error, recognizer down → HTTP 502). That
            // says nothing about the learner's writing, so it must not grade the card:
            // no flip, no verdict, and therefore no mark (marks are only written by
            // `sendOff` from a graded back face). The card stays on its front with the
            // ink kept, and the line under the card turns from "Checking…" to "Couldn't check ·
            // tap to try again" (`checkFailed`) — the existing submit tap IS the retry.
            // It only gets here after recognizeHandwriting's quiet retries
            // (src/api/http.ts `retry`). (Before 2026-11-23 a failed check graded the
            // character wrong and the dismiss saved a wrong mark.)
            console.warn("[WritingFlp] verify failed; card left ungraded for a retry", err);
            // A card change already cleared `checking` (resetAttempt), and the new card
            // may have its own check running — leave it alone then.
            if (entryIdRef.current === submittedFor) {
                setChecking(false);
                setCheckFailed(true);
            }
            return;
        }
        // The card changed under the request (e.g. a refetch, a parked visit's reset) —
        // drop the stale verdict AND the flip: flipping would turn the NEW front card,
        // ungraded, to an empty back face (renderFace draws no back without results).
        // `checking` is left too: resetAttempt cleared it, and the new card may be
        // mid-check. Read from the ref: this closure's `entry` is the submitted card.
        if (entryIdRef.current !== submittedFor) return;
        setChecking(false);
        const results = graded.map((g) => g.correct);
        const recognized = graded.map((g) => g.top1);
        setAttempt((prev) => (prev.entryId === submittedFor ? { ...prev, results, recognized } : prev));
        flip();
    };

    // Send the graded front card off — right only when every character is correct.
    // Shared by the dismiss tap and a swipe attempt. Returns false when there is nothing
    // to send (front face, ungraded, or a fly-out already running).
    const sendOff = (): boolean => {
        if (!enabled || isAnimating || !isFlipped || !live.results) return false;
        const direction = live.results.every(Boolean) ? "right" : "left";
        setOutgoing(live);
        // Reset the wiggle nonce in the SAME batch as the dismiss: the front wrapper is
        // keyed `front-${shakeNonce}`, so a reset left to the per-card effect would re-key
        // (remount) the promoted card a frame later and restart its grow-in animation.
        setShakeNonce(0);
        dismiss(direction, { level, perChar: live.results });
        return true;
    };

    // Front face: submit (grade + flip) when every cell is filled, else wiggle the card.
    // Shared by the front tap and a swipe attempt. Returns false when the press should
    // be ignored (back face, a fly-out running, or a submit already being checked).
    const submitOrNudge = (): boolean => {
        if (!enabled || isAnimating || isFlipped || checking) return false;
        if (allFilled) void handleSubmit();
        else setShakeNonce((n) => n + 1);
        return true;
    };

    /**
     * A tap on the card body (cells stop their own taps). Front: submit when every cell
     * is filled, else wiggle the card. Back (graded): send the card off.
     */
    const handleCardClick = () => {
        if (isFlipped) sendOff();
        else submitOrNudge();
    };

    /**
     * Swipe-attempt detection, in place of useCardDrag's handlers. The card never follows
     * the finger; a press that travels past SWIPE_ATTEMPT_PX acts exactly as a tap on the
     * card body — a submit/flip on the front, a dismiss on the graded back. Only
     * start/end matter, so no move listener.
     *
     * The tap that would otherwise follow is swallowed so it cannot act twice (a second
     * submit before `checking` re-renders, a double dismiss): touch via preventDefault on touchend (React's touchend
     * listener is not passive), mouse via a one-shot capture-phase click blocker —
     * a mouse click fires after mouseup however far the pointer moved.
     */
    const pressStart = useRef<{ x: number; y: number } | null>(null);
    const travelled = (x: number, y: number) =>
        !!pressStart.current && Math.hypot(x - pressStart.current.x, y - pressStart.current.y) >= SWIPE_ATTEMPT_PX;
    // The face-appropriate tap action for a swipe; false when it was ignored.
    const swipeAction = () => (isFlipped ? sendOff() : submitOrNudge());
    /** Drop the press in progress with no verdict: another gesture took it (useCardsPullDown). */
    const cancelPress = () => { pressStart.current = null; };
    const swipeHandlers = {
        onTouchStart: (e: React.TouchEvent) => {
            const t = e.touches[0];
            pressStart.current = t ? { x: t.clientX, y: t.clientY } : null;
        },
        onTouchEnd: (e: React.TouchEvent) => {
            const t = e.changedTouches[0];
            const swiped = !!t && travelled(t.clientX, t.clientY);
            pressStart.current = null;
            if (swiped && swipeAction()) e.preventDefault();
        },
        onMouseDown: (e: React.MouseEvent) => {
            pressStart.current = { x: e.clientX, y: e.clientY };
            // mouseup on the document: the release may land off the card.
            const onUp = (up: MouseEvent) => {
                const swiped = travelled(up.clientX, up.clientY);
                pressStart.current = null;
                if (swiped && swipeAction()) swallowNextClick();
            };
            document.addEventListener("mouseup", onUp, { once: true });
        },
    };

    // The live cell wiring for the front card's front face (WritingCardFace → `drawing`).
    const cellLocked = live.locked[0] ?? false;
    const hasInk = (live.inks[0]?.length ?? 0) > 0;
    const button = guide.behavior.button;
    const frontDrawing: WritingCardDrawing = {
        canvasRef,
        drawable: enabled && !isAnimating && !isFlipped,
        outlineVisible: guide.outlineVisible,
        regionIndex: guide.regionIndex,
        drawLocked: guide.drawLocked || cellLocked || checking,
        loading: guide.loading,
        blocked: guide.blocked,
        onBlockedAttempt: guide.blockedAttempt,
        onStrokeStart: () => clock.start(0),
        clock: guide.behavior.timed ? clock.clockFor(0) : null,
        onInkChange: handleInkChange,
        onClear: () => canvasRef.current?.clear(),
        onUndo: () => canvasRef.current?.undo(),
        editDisabled: !hasInk || cellLocked || checking || isAnimating,
        assist: button
            ? { label: guide.assistLabel ?? button.label, disabled: guide.assistDisabled || cellLocked || checking || isAnimating, onPress: guide.press }
            : null,
    };

    const renderFace: WritingFaceRenderer = (cardEntry, side, role) => {
        const state =
            role === "front" ? live
                : role === "flying" && outgoing?.entryId === cardEntry.id ? outgoing
                    : blankAttempt(cardEntry);
        // The back face is only ever SEEN once graded; skip drawing it before then.
        if (side === "back" && !state.results) return null;
        return (
            <WritingCardFace
                entry={cardEntry}
                side={side}
                level={writingLevelForMastery(cardEntry.writingMastery ?? 0)}
                inks={state.inks}
                locked={state.locked}
                results={state.results}
                interactive={role === "front" && !isAnimating}
                drawing={role === "front" && side === "front" ? frontDrawing : undefined}
                lookalike={side === "back" ? lookalikeFor(cardEntry, state) : null}
                // Every role reports (see guideLoadingFor): a peeking card still loading
                // when it is promoted shows the loader as the new front.
                onGuideLoadingChange={(loading) =>
                    setGuideLoadingFor((prev) => (loading ? cardEntry.id : prev === cardEntry.id ? null : prev))
                }
            />
        );
    };

    // The line under the card (FlashCardSection `belowCard`), or nothing. On the front it
    // speaks only when there is something to say: a check running or failed, a submit tap
    // on an empty cell (until the cell is written), or the idle submit hint.
    const promptLine: { text: string; tapIcon: boolean } | null =
        !enabled || !entry ? null
            : isFlipped ? { text: "Tap the card to continue", tapIcon: true }
                : checking ? { text: "Checking…", tapIcon: false }
                    : checkFailed ? { text: "Couldn't check · tap to try again", tapIcon: true }
                        : shakeNonce > 0 && !allFilled ? { text: "Write the character in the white space", tapIcon: false }
                            : idleHint ? { text: "Tap the card to submit", tapIcon: true }
                                : null;
    // White, the study header's ink on the sky (TowerStudyHeader → ON_SKY_INK). Keyed by
    // its text so each NEW line fades in; a repeat of the same line (another empty-cell
    // tap) does not replay the fade.
    const prompt = promptLine ? (
        <Box
            key={promptLine.text}
            className="writing-flashcard__prompt"
            sx={{
                display: "flex", alignItems: "center", gap: 0.5, fontFamily: TOWER_STUDY_FONT, fontSize: SIZE.body, lineHeight: 1.2, color: COLORS.white, whiteSpace: "nowrap",
                animation: `writingPromptFadeIn ${PROMPT_FADE_S}s ease-out both`,
                "@keyframes writingPromptFadeIn": { from: { opacity: 0 }, to: { opacity: 1 } },
            }}
        >
            {promptLine.text}
            {promptLine.tapIcon && <TouchApp className="writing-flashcard__prompt-icon" sx={{ fontSize: 16 }} />}
        </Box>
    ) : null;

    const overlays = enabled ? (
        <>
            {/* The front card's outline still downloading: its cell is blank on a level that
                previews the outline. Screen-centred like every flp wait — the card is the
                screen's centre anyway — and after PawnLoader's usual delay, so the normal
                bundled-chunk load (well under it) never flashes it. */}
            {loaderAllowed && entryId !== null && guideLoadingFor === entryId && (
                <PawnLoader label="Loading the character" />
            )}
        </>
    ) : null;

    return { renderFace, handleCardClick, swipeHandlers, cancelPress, shakeNonce, prompt, overlays, resetAttempt };
}
