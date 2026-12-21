import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { Box, Button, Typography } from "@mui/material";
import { COLORS } from "../../theme/colors";
import { GameCentered, GameFrame } from "../shared/GameFrame";
import { GameCountdown } from "../shared/GameCountdown";
import { useGameCountdown } from "../shared/useGameCountdown";
import { GAME_FRAME_EXIT_CLEARANCE_PX } from "../shared/gameFrameExit";
import { useBackgroundPause } from "../runtime/useBackgroundPause";
import { usePersonalBest } from "../shared/usePersonalBest";
import type { PersonalBestVerdict } from "../shared/personalBestVerdict";
import { useReviewWords } from "../shared/useReviewWords";
import DelayedCircularProgress from "../../components/DelayedCircularProgress";
import { loadGlyph } from "../../components/handwriting/GlyphSvg";
import { useAuth } from "../../AuthContext";
import { markFlashcard } from "../../api/flashcards";
import { dealSuperposition, type SuperpositionWord } from "../../api/superposition";
import type { WritingGridDealRequest } from "../../api/writingGrid";
import { useTTS } from "../../hooks/useTTS";
import { formatTimeMs } from "../../utils/timeUtils";
import { WRITING_LEVEL_COUNT } from "../../../server/contracts/writingLevels";
import { buildTiles, dealToTray, lockFinishedStacks, moveTile, pickHintPair, sendToTray, stackKey, type BoardCharacter, type Tile } from "./board";
import SuperpositionBoard from "./SuperpositionBoard";
import SuperpositionExitButton from "./SuperpositionExitButton";
import SuperpositionHintButton from "./SuperpositionHintButton";
import SuperpositionHints from "./SuperpositionHints";
import { GAME_ID, HINT_COOLDOWN_SECONDS, LOOKALIKE_TOLERANCE_UNITS, SPEED_TIERS } from "./constants";
import { FINISHED_RUN_TITLE, gradeSpeed } from "../shared/runTiers";
import type { GameStageFrameProps } from "../types";
import type { FlpBreakResults } from "../flpBreak/types";

export interface SuperpositionStageProps {
    /** The break's chrome: `GameBreakFrame` in the flp (docs/FLP_GAME_BREAKS.md § 6). */
    Frame: ComponentType<GameStageFrameProps>;
    /** What the break's deals add (the seed, the focus rule). */
    dealRequest?: WritingGridDealRequest;
    /** The board prefetched for the break. Null = the Stage deals its own. */
    prefetchedWords?: SuperpositionWord[] | null;
    /** Close the break with no run to report. */
    onDone: () => void;
    /** The destination `onDone` names, for the empty screen's "Back to …". */
    doneLabel: string;
    /** FlpBreakStageProps `onRunEnded` — the run's one ending, the td flp's end card. */
    onRunEnded?: (results: FlpBreakResults) => void;
    /** FlpBreakStageProps `onCardCleared`. */
    onCardCleared?: (cardId: number) => void;
}

/** The gap between Leave's row (arrow, hint button, audio chip) and the word info below it. */
const INFO_GAP_PX = 4;

/** The characters of a board, with their stroke data. Null if any failed to load. */
async function loadCharacters(words: readonly SuperpositionWord[]): Promise<BoardCharacter[] | null> {
    const dealt = words.flatMap((word) => word.characters);
    const chars = dealt.map((character) => character.char);
    // A separate chunk, so the table only loads with the game.
    const [glyphs, { default: strokeParts }] = await Promise.all([Promise.all(chars.map(loadGlyph)), import("./strokeParts.json")]);
    if (glyphs.some((glyph) => !glyph?.medians)) return null;
    const partsOf = strokeParts as Record<string, number[][]>;
    return chars.map((char, index) => ({
        char,
        strokes: glyphs[index]!.strokes,
        medians: glyphs[index]!.medians!,
        parts: partsOf[char],
        // Stored groups, sent only while FEATURE_FLAGS.superpositionStoredGroups is on.
        groups: dealt[index].strokeGroups,
    }));
}

/**
 * Superposition — the strokes of four characters are dealt as mini tiles into a tray under a
 * snapping grid, and the learner drags them up and stacks them back into place (docs/SUPERPOSITION_GAME.md). BREAK-ONLY: the game
 * has no route of its own (src/games/registry.ts), so it runs only as an flp game break
 * (docs/FLP_GAME_BREAKS.md § 6).
 *
 * Flow: loading → (empty) → playing → (inspecting) → ended.
 *
 * A WIN does not end the run on the spot: it enters "inspecting", where the finished board
 * stays on screen, locked, so the learner can look over what they built. The → button in the
 * bottom-right corner (or the break's Leave) moves on to "ended", whose only ending is the
 * Deck Tower flp's end card (`onRunEnded`). There is no end popup. Leaving early skips
 * inspection.
 *
 * Untimed on screen: no clock is drawn and a run cannot be lost. The stopwatch still runs,
 * as ACCUMULATED active time so a backgrounded app is not billed, for the personal best.
 *
 * Each finished stack marks its character's own card, once a run: a stack pulled apart and
 * rebuilt does not mark again. All four finished ends the run.
 */
const SuperpositionStage: React.FC<SuperpositionStageProps> = ({
    Frame,
    dealRequest,
    prefetchedWords = null,
    onDone,
    doneLabel,
    onRunEnded,
    onCardCleared,
}) => {
    const onCardClearedRef = useRef(onCardCleared);
    onCardClearedRef.current = onCardCleared;
    const { isAuthenticated } = useAuth();
    const personalBest = usePersonalBest(GAME_ID, "default");
    const tts = useTTS();

    const [phase, setPhase] = useState<"loading" | "empty" | "playing" | "inspecting" | "ended">("loading");
    const [words, setWords] = useState<SuperpositionWord[]>([]);
    const [characters, setCharacters] = useState<BoardCharacter[]>([]);
    const [tiles, setTiles] = useState<Tile[]>([]);
    // The tile held in a drag. Stacks are judged without it, so finishing happens on the drop.
    const [liftedId, setLiftedId] = useState<number | null>(null);
    const [hintedTileIds, setHintedTileIds] = useState<number[]>([]);
    // The results card's "Worth another look" words.
    const { note: noteReviewWord, list: listReviewWords, reset: resetReviewWords } = useReviewWords();
    const [hintSecondsLeft, setHintSecondsLeft] = useState(0);
    const [finalMs, setFinalMs] = useState(0);
    // Set when the run ended through Leave: how many characters stood finished by then.
    const [leftWith, setLeftWith] = useState<number | null>(null);
    /**
     * The pre-run 3·2·1 is up (src/games/shared/GameCountdown.tsx). Armed once the board
     * has measured itself (`handleMeasured`), so the count runs over the laid-out grid and
     * tray. While it is set the run is not `running`: no stopwatch, no hint.
     */
    const [counting, setCounting] = useState(false);

    // ── Deal ─────────────────────────────────────────────────────────────────────
    // Keyed on isAuthenticated, never the token (CLAUDE.md "Never reload on token refresh").
    useEffect(() => {
        if (!isAuthenticated) return;
        let cancelled = false;
        setPhase("loading");
        const deal = prefetchedWords ? Promise.resolve(prefetchedWords) : dealSuperposition(dealRequest);
        deal
            .then(async (dealt) => {
                const loaded = await loadCharacters(dealt);
                if (cancelled) return;
                const playable = loaded !== null && loaded.length > 0;
                setWords(dealt);
                setCharacters(loaded ?? []);
                // Every tile starts in the tray, in shuffled slots; the grid starts empty.
                setTiles(playable ? dealToTray(buildTiles(loaded, LOOKALIKE_TOLERANCE_UNITS)) : []);
                markedRef.current = new Set();
                resetReviewWords();
                measuredRef.current = false;
                setMeasured(false);
                setLiftedId(null);
                setHintedTileIds([]);
                setHintSecondsLeft(0);
                setLeftWith(null);
                setCounting(false);
                setPhase(playable ? "playing" : "empty");
            })
            .catch((err) => {
                console.error("[Superposition] deal failed", err);
                if (!cancelled) setPhase("empty");
            });
        return () => {
            cancelled = true;
        };
        // The request and the prefetch are fixed for a Stage's life.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isAuthenticated]);

    // ── Measurement ──────────────────────────────────────────────────────────────
    // The countdown waits for the board to lay itself out (grid + tray). Until then the
    // run is not live, so no hint is offered before `measured` either.
    const measuredRef = useRef(false);
    const [measured, setMeasured] = useState(false);
    const handleMeasured = useCallback(() => {
        // Once per deal: a later resize must not restart the countdown.
        if (measuredRef.current) return;
        measuredRef.current = true;
        setMeasured(true);
        setCounting(true);
    }, []);

    // A locked stack moves as one (`moveTile`), on top of the pile. A tray tile moved this
    // way (a drag out, or a tap) leaves the tray for the board.
    const handleMove = useCallback((tileId: number, x: number, y: number) => {
        setTiles((current) => moveTile(current, tileId, x, y));
    }, []);

    // A loose tile dropped over the tray goes home to its slot. `sendToTray` refuses a locked
    // one (the board already puts a locked stack back where it was lifted).
    const handleReturn = useCallback((tileId: number) => {
        setTiles((current) => sendToTray(current, tileId));
    }, []);

    // The drop is the one moment a stack can finish: any loose stack that now holds exactly a
    // character fuses into a locked stack. Both updates are functional, so this runs after the
    // drag's last `handleMove`.
    const handleLift = useCallback((tileId: number | null) => {
        setLiftedId(tileId);
        if (tileId === null) setTiles(lockFinishedStacks);
    }, []);

    // ── Stopwatch: accumulated ACTIVE time ───────────────────────────────────────
    // Live = playing and past the countdown. The background listener covers the countdown
    // too (`phase === "playing"`), so the count holds while the app is away.
    const running = phase === "playing" && !counting;
    const { paused: backgroundPaused } = useBackgroundPause(phase === "playing");
    const accumulatedRef = useRef(0);
    const runningSinceRef = useRef<number | null>(null);
    const holdStopwatch = () => {
        if (runningSinceRef.current !== null) accumulatedRef.current += Date.now() - runningSinceRef.current;
        runningSinceRef.current = null;
    };
    useEffect(() => {
        if (!running) return;
        if (backgroundPaused) holdStopwatch();
        else if (runningSinceRef.current === null) runningSinceRef.current = Date.now();
    }, [backgroundPaused, running]);

    // 3·2·1 over the dealt board; the stopwatch starts on release (`running`). Gated on
    // "playing", so a Leave mid-count takes the dim down with the run.
    const countdownStep = useGameCountdown({
        active: counting && phase === "playing",
        paused: backgroundPaused,
        onRelease: () => setCounting(false),
    });

    // ── Marks and the end ────────────────────────────────────────────────────────
    // A finished character is a locked stack, and a lock never opens, so a finish stands
    // for the rest of the run.
    const finishedChars = useMemo(
        () => new Set(tiles.flatMap((tile) => (tile.lock ? [characters[tile.lock.charIndex]?.char ?? ""] : []))),
        [tiles, characters]
    );
    const markedRef = useRef(new Set<string>());
    const bestVerdictRef = useRef<Promise<PersonalBestVerdict | null>>(Promise.resolve(null));

    // ── Hint ─────────────────────────────────────────────────────────────────────
    // The cooldown counts down one second per commit and holds while the app is backgrounded.
    useEffect(() => {
        if (hintSecondsLeft <= 0 || backgroundPaused) return;
        const timer = window.setTimeout(() => setHintSecondsLeft((seconds) => seconds - 1), 1000);
        return () => window.clearTimeout(timer);
    }, [hintSecondsLeft, backgroundPaused]);

    // The hint reads the board at rest. A drag moves the held tile's x,y on every hover, so a
    // live read would re-judge mid-air: hovering the last tile over its partial stack puts
    // every open tile at one stackKey, `pickHintPair` finds no pair, and the button dims
    // until the drop. While a tile is lifted, the pair from before the lift stands. This uses
    // React's "store info from previous renders" pattern (setState during render, guarded so
    // it settles in one extra pass) rather than an effect, so the button never flashes.
    const liveHintPair = useMemo(
        () => (running && measured && liftedId === null ? pickHintPair(tiles) : null),
        [running, measured, liftedId, tiles]
    );
    const [restingHintPair, setRestingHintPair] = useState<[number, number] | null>(null);
    if (liftedId === null && liveHintPair !== restingHintPair) setRestingHintPair(liveHintPair);
    const hintPair = liftedId === null ? liveHintPair : restingHintPair;

    const showHint = () => {
        if (!hintPair) return;
        setHintedTileIds(hintPair);
        tiles.filter((tile) => hintPair.includes(tile.id)).forEach((tile) => {
            const char = characters[tile.source.charIndex]?.char;
            const word = words.find((w) => w.characters.some((character) => character.char === char));
            if (word) noteReviewWord(word.entryKey, word.pinyin);
        });
        setHintSecondsLeft(HINT_COOLDOWN_SECONDS);
    };

    // The outline stays until the hint is taken: the two tiles dropped together, or either
    // one finished as part of another stack. Moving one elsewhere keeps it, because the
    // learner may still need to find the other.
    useEffect(() => {
        if (hintedTileIds.length === 0 || liftedId !== null) return;
        const hinted = tiles.filter((tile) => hintedTileIds.includes(tile.id));
        const joined = hinted.length === 2 && stackKey(hinted[0]) === stackKey(hinted[1]);
        if (joined || hinted.some((tile) => tile.lock)) setHintedTileIds([]);
    }, [tiles, liftedId, hintedTileIds]);

    const endRun = (leftEarlyWith: number | null) => {
        holdStopwatch();
        setFinalMs(accumulatedRef.current);
        setLeftWith(leftEarlyWith);
        setPhase("ended");
    };

    useEffect(() => {
        if (phase !== "playing") return;
        const boardCharacters = words.flatMap((word) => word.characters);
        boardCharacters
            .filter((character) => finishedChars.has(character.char) && !markedRef.current.has(character.char))
            .forEach((character) => {
                markedRef.current.add(character.char);
                // The top level, so the mark clears the anti-farming gate as a full
                // writing mark; only a character at full mastery (or resting) drops it.
                markFlashcard({
                    cardId: character.cardId,
                    isCorrect: true,
                    type: "writing",
                    surface: GAME_ID,
                    writing: { level: WRITING_LEVEL_COUNT, perChar: [true] },
                })
                    .then((result) => {
                        if (!result.suppressed && character.ownCard && !character.outsideFocus) onCardClearedRef.current?.(character.cardId);
                    })
                    .catch((err) => console.error(`[Superposition] writing mark failed → card ${character.cardId}:`, err));
            });
        if (boardCharacters.length > 0 && boardCharacters.every(({ char }) => finishedChars.has(char))) {
            // Won: stop the clock and record now, then hold the board for inspection.
            holdStopwatch();
            setFinalMs(accumulatedRef.current);
            setLeftWith(null);
            setLiftedId(null);
            setHintedTileIds([]);
            bestVerdictRef.current = personalBest.record(accumulatedRef.current);
            setPhase("inspecting");
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [finishedChars, phase]);

    // Inspection over (the → button): the run reports to the td flp's end card.
    const finishInspecting = () => setPhase("ended");

    // The break's Leave: a live run ends with what stands finished; during inspection
    // it acts as the → button, so a won run is still reported.
    const leaveBreak = () => {
        // `phase`, not `running`: a Leave during the countdown still ends the run (0 built).
        if (phase === "playing") endRun(finishedChars.size);
        else if (phase === "inspecting") finishInspecting();
        else if (phase !== "ended") onDone();
    };

    // The run reports to the flp (there is no end popup). A won run was recorded at
    // the win; a left run has no best.
    useEffect(() => {
        if (phase !== "ended") return;
        const left = leftWith !== null;
        // A left board's unbuilt words join the ones that took a hint.
        words.filter((word) => word.characters.some(({ char }) => !finishedChars.has(char)))
            .forEach((word) => noteReviewWord(word.entryKey, word.pinyin));
        onRunEnded?.({
            title: left ? "Run ended" : FINISHED_RUN_TITLE,
            tiers: left ? null : { speed: gradeSpeed(finalMs, SPEED_TIERS) },
            score: left
                ? `${leftWith} of ${characters.length} built`
                : `All ${characters.length} built in ${formatTimeMs(finalMs)}`,
            details: [],
            reviewWords: listReviewWords(),
            personalBest: bestVerdictRef.current,
        });
        // Once per run.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [phase]);

    const speakWord = (word: SuperpositionWord) => {
        void tts.speakSentence(word.entryKey, word.pinyin ?? undefined);
    };

    return (
        <Frame title="Superposition" onExitRequest={leaveBreak}>
            {phase === "loading" && (
                <GameCentered className="superposition__loading">
                    <DelayedCircularProgress className="superposition__spinner" />
                </GameCentered>
            )}

            {phase === "empty" && (
                <GameCentered className="superposition__empty">
                    <Typography className="superposition__empty-message">
                        No characters to build yet — add some Chinese cards first.
                    </Typography>
                    <Button className="superposition__empty-back" variant="outlined" onClick={onDone} sx={{ textTransform: "none" }}>
                        Back to {doneLabel}
                    </Button>
                </GameCentered>
            )}

            {(phase === "playing" || phase === "inspecting" || phase === "ended") && (
                // The grid is the whole play area, so the panel's inset, corner and line go
                // (the break's frame already drops them; stated here so the board never
                // depends on that). The words sit in their own header band above the board
                // (below Leave's row), parted from it by a hairline, so no tile can cover them.
                <GameFrame
                    className="superposition__frame"
                    sx={{ touchAction: "none", margin: 0, borderRadius: 0, border: "none" }}
                >
                    <Box
                        className="superposition__words-header"
                        sx={{ flexShrink: 0, borderBottom: `1px solid ${COLORS.rowBorder}` }}
                    >
                        <SuperpositionHints
                            words={words}
                            finishedChars={finishedChars}
                            topInsetPx={GAME_FRAME_EXIT_CLEARANCE_PX + INFO_GAP_PX}
                            onSpeak={speakWord}
                        />
                    </Box>
                    <SuperpositionBoard
                        tiles={tiles}
                        hintedTileIds={hintedTileIds}
                        locked={phase !== "playing"}
                        // The hint button sits in the tray's bottom-right corner. Nothing left
                        // to hint once the board is complete.
                        trayCorner={
                            phase === "playing" && (
                                <SuperpositionHintButton
                                    secondsLeft={hintSecondsLeft}
                                    ready={hintSecondsLeft === 0 && hintPair !== null}
                                    onHint={showHint}
                                />
                            )
                        }
                        onMeasured={handleMeasured}
                        onMove={handleMove}
                        onReturn={handleReturn}
                        onLift={handleLift}
                    />
                    {/* Inspection's exit: an "Exit →" pill that inflates in. */}
                    {phase === "inspecting" && <SuperpositionExitButton onClick={finishInspecting} />}
                    <GameCountdown step={countdownStep} classPrefix="superposition" />
                </GameFrame>
            )}
        </Frame>
    );
};

export default SuperpositionStage;
