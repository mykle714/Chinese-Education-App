import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { navigateBackOr } from "../../utils/navigateBack";
import { Box, Button, CircularProgress, Typography, useMediaQuery } from "@mui/material";
import NodePage from "../../components/NodePage";
import { HeaderIconButton } from "../../components/PageHeader";
import ForeignText from "../../components/ForeignText";
import ReaderMoreInfoKey from "../../reading/ReaderMoreInfoKey";
import EipSheet from "../flashcards/FlashcardsLearnPage/EipSheet";
import { useWordEip } from "../../hooks/useWordEip";
import { useAuth } from "../../AuthContext";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useBlockEdgeSwipe } from "../../hooks/useBlockEdgeSwipe";
import { useElementSize } from "../../hooks/useElementSize";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { SIZE, WEIGHT } from "../../theme/scale";
import { SAFE_BOTTOM } from "../../theme/safeArea";
import {
    fetchSentenceTilesGame,
    fetchSentenceTilesMoveVerdict,
    playSentenceTiles,
    sentenceTilesErrorMessage,
    sentenceTilesSimpleMove,
    suggestSentenceTilesLine,
    type SentenceTilesSimpleMove,
} from "../../api/sentenceTiles";
import { ApiError } from "../../api/http";
import {
    SENTENCE_TILES_DAILY_JUDGE_LIMIT,
} from "../../../server/contracts/sentenceTiles";
import type {
    SentenceTilesBoardTile,
    SentenceTilesChatMessageView,
    SentenceTilesDirection,
    SentenceTilesGameView,
    SentenceTilesLookupWord,
    SentenceTilesMoveResponse,
    SentenceTilesMoveView,
    SentenceTilesVerdictView,
    SentenceTilesWordInfo,
} from "../../../server/contracts/sentenceTiles";
import SentenceTilesBoard, { type BoardCell, type PendingTile, type SentenceTilesBoardHandle } from "./SentenceTilesBoard";
import DraggableHandTile from "./DraggableHandTile";
import SentenceTilesTurnBar from "./SentenceTilesTurnBar";
import SentenceTilesWordResults from "./SentenceTilesWordResults";
import WordPrice from "./WordPrice";
import { useSentenceHand } from "./useSentenceHand";
import { HAND_MAX_WORDS, replaceSearch, searchInText } from "./sentenceHandSync";
import SentenceTilesTextField from "./SentenceTilesTextField";
import { KEEP_OPEN_VALUE, OPT_OUT_ATTRIBUTE, transitionForInset, useKeyboardInset } from "../beginnerKeyboard";
import { TilePinyinProvider } from "./TilePinyinContext";
import SentenceTilesHistorySheet from "./SentenceTilesHistorySheet";
import SentenceTilesChatSheet from "./SentenceTilesChatSheet";
import HeaderDotButton from "./HeaderDotButton";
import { useChatUnread } from "./useChatUnread";
import SentenceTilesVerdictPopup from "./SentenceTilesVerdictPopup";
import SentenceTilesJudgeCounter from "./SentenceTilesJudgeCounter";
import SentenceTilesJudgeLimitPopup from "./SentenceTilesJudgeLimitPopup";
import SentenceTilesGameOverPopup from "./SentenceTilesGameOverPopup";
import SentenceTilesForfeitPopup from "./SentenceTilesForfeitPopup";
import { SENTENCE_TILES_ENDED_STATUSES } from "./sentenceTilesStatus";
import { useNotify } from "../../components/notifications/useNotify";
import { useGameHeartbeat } from "./useGameHeartbeat";
import { useDiscardDraftOnLeave } from "./useDiscardDraftOnLeave";
import { PILL_BUTTON_HEIGHT_PX, PLAYER_HUE, TILES_HUE, UNSENT_FACE, playWavePassMs, TILE_RADIUS_PX, TILE_WALL_ALLOWANCE_PX, mutedTextSx, pillButtonSx, playerName } from "./sentenceTilesStyles";

/**
 * SentenceTilesGamePage — `/sentence-tiles/:gameId`, one game (docs/SENTENCE_TILES_GAME.md § "Pages").
 *
 * A FOOTERLESS, NON-SCROLLING node page (NodePage `footerless scrollable={false}`): the page
 * itself never scrolls. The play area (the board) takes every pixel left over (`flex: 1`), so
 * the info strip, hand and action buttons stay pinned to the screen's bottom edge on any
 * screen height; only the board pans, inside its own scroller. The header has NO TITLE: in its place, right of the back arrow,
 * sit the two SCORES (HeaderScores: yours left, theirs right, unlabelled, split by a hairline;
 * moved up from the page 2026-12-08). Its right slot carries History (raises
 * SentenceTilesHistorySheet, the move log), the AI judge counter
 * (SentenceTilesJudgeCounter: today's checks; a tap flies SentenceTilesJudgeLimitPopup out of
 * it), Pass, and the forfeit flag (Resign / Decline / Withdraw by state), which opens
 * SentenceTilesForfeitPopup to confirm (owner, 2026-12-09; it was a tap-twice armed flag). Top to bottom: the board, the info strip for the
 * tapped word, the turn bar (topic + credits), the sentence box, the hand, and Play / Recall (and AI, in solo). The turn counter is a small "N/20" fraction
 * floating over the board's top-right corner (moved off the page's bottom line 2026-12-08). The move log is NOT on the page (2026-12-08):
 * it lives in the History sheet.
 *
 * ── No banners (2026-12-08) ──
 * Nothing sits between the header and the board: the old state line ("Waiting for … to
 * accept") and move-outcome banners ("Your turn.") were removed to give
 * the board the space. What survives elsewhere: a FAILED move or verdict fetch raises an error
 * toast (useNotify, id `sentence-tiles-error`, so a retry replaces it in place); an ENDED game
 * (finished / declined / cancelled) opens SentenceTilesGameOverPopup once per visit; a judged
 * line still opens the verdict popup. The one state text left is the WAITING line in the action
 * row (below).
 *
 * ── The action row is always reserved (owner, 2026-12-09) ──
 * The Play / Recall row is always laid out at one pill's height, in every game
 * state, so the hand and board never jump when the turn passes. When you can't play, the row
 * holds a status line (`waitingMessage`).
 *
 * ── The hand, and placing tiles (owner, 2026-12-19) ──
 * There is no dealt rack, only the SENTENCE BOX (SentenceTilesTextField; owner, 2026-12-20). Its
 * Chinese appears in the HAND as tiles, following every edit (useSentenceHand: client-only, up to
 * HAND_MAX_WORDS, kept between visits). English or pinyin in it raises the dictionary
 * (SentenceTilesWordResults) over the board; tapping a result swaps the Chinese word into the text.
 * Both work on either player's turn. On your turn, DRAG a hand word onto an empty square (DraggableHandTile,
 * acp's pickup look), or tap it and then a square. Every unsent tile can be dragged to another square, or back onto the
 * HAND: it returns to its slot (outlined while held over). A selected
 * hand word can be dropped from the hand with the info strip's Remove key.
 * Credits are spent only when a line is accepted; the turn bar shows what the tiles on the board
 * would cost, and Play is off while that is more than you have. Nothing reaches the server until
 * **Play**: it prices every word itself and has the line judged. The line direction is inferred
 * from the placed tiles (see inferDirection).
 *
 * ── Solo (owner, 2026-12-19) ──
 * One player, every turn yours (`game.isSolo`). The header shows your score and your best, the Chat
 * button is gone, and the flag means Finish: call the game done. The action row gains **AI**, which
 * asks the server for a line (POST …/suggest) and lays it as unsent tiles for you to play, move or
 * recall. Those tiles never belonged to the hand, so dragged onto it they are simply gone.
 *
 * ── The verdict popup ──
 * The judge's ruling on a line you send (accepted or rejected) opens as SentenceTilesVerdictPopup,
 * not a banner. Close dismisses it; tapping a judged row of the History sheet reopens any verdict —
 * yours, or your opponent's plays — fetched once per move and kept in `verdictCache` (a verdict
 * never changes).
 *
 * ── Updates ──
 * The game loads once, then useGameHeartbeat asks every 10 s (visible tab only) whether it
 * changed; the server answers 204 when not. A move's own response carries the new state.
 *
 * Load effect keys on `user?.id` + the game id, never `token` (CLAUDE.md ⛔ rule).
 *
 * Layer: feature page. Data: src/api/sentenceTiles.ts → /api/sentenceTiles/games/:id/*.
 */

const CELL_PX = 48;
/** The hand: HAND_ROWS rows, always reserved; a tile is as large as fits a row, up to HAND_TILE_MAX_PX. */
const HAND_TILE_MAX_PX = 50;
const HAND_ROWS = 2;
const HAND_PER_ROW = HAND_MAX_WORDS / HAND_ROWS;
/** Between neighbouring tiles, beyond the left one's wall. */
const HAND_GAP_PX = 6;

/** How often the last play's tiles hop again (LAST PLAY WAVE). */
const LAST_PLAY_WAVE_MS = 30_000;

function SentenceTilesGamePage() {
    const navigate = useNavigate();
    // Back returns to the games list (or wherever the game was opened from); a game opened as
    // the first history entry (a deep link) falls back to the list. docs/BACK_NAVIGATION.md.
    const goBack = useCallback(() => navigateBackOr(navigate, "/sentence-tiles"), [navigate]);
    usePageTitle("Sentence Tiles");
    useBlockEdgeSwipe(true);
    const { gameId } = useParams<{ gameId: string }>();
    const { user } = useAuth();

    const [game, setGame] = useState<SentenceTilesGameView | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [pending, setPending] = useState<PendingTile[]>([]);
    const [selectedId, setSelectedId] = useState<number | null>(null);
    /** The tapped word's eip (More Info in the info strip), in the Dictionary page's configuration. */
    const wordEip = useWordEip("zh");
    /** A play is out for judging: drives the board's PLAY WAVE. */
    const [playing, setPlaying] = useState(false);
    /** Solo's AI button is looking for a line. */
    const [finding, setFinding] = useState(false);
    /** Facts and prices of the words the AI laid: they are in neither the hand nor the game yet. */
    const [suggestedWords, setSuggestedWords] = useState<Record<string, SentenceTilesWordInfo>>({});

    // Hand tile size from its live width. A callback ref, because the hand mounts only once the game is live.
    const [measureHand, handSize] = useElementSize<HTMLDivElement>("client");
    /** The hand's element: the drop target for returning an unsent tile (see onPendingDrop). */
    const handElRef = useRef<HTMLDivElement | null>(null);
    const handRef = useCallback((el: HTMLDivElement | null) => {
        handElRef.current = el;
        measureHand(el);
    }, [measureHand]);
    const handTilePx = Math.max(1, Math.min(HAND_TILE_MAX_PX, Math.floor(((handSize?.w ?? 0) - (HAND_PER_ROW - 1) * HAND_GAP_PX) / HAND_PER_ROW) - TILE_WALL_ALLOWANCE_PX));
    const [infoWord, setInfoWord] = useState<string | null>(null);
    /**
     * The tapped BOARD tile's square (committed or unsent), ringed like a selected hand word.
     * One selection at a time: tapping a board tile clears the hand selection and vice versa.
     * A second tap on the same tile deselects it.
     */
    const [selectedCell, setSelectedCell] = useState<BoardCell | null>(null);
    const { notify } = useNotify();
    /** One error toast for the page; re-notifying the same id replaces it rather than stacking. */
    const notifyError = useCallback((text: string) => { notify({ id: "sentence-tiles-error", tone: "error", message: text }); }, [notify]);
    /**
     * A failed server call's toast. A network failure (fetch rejects with a TypeError) is skipped:
     * the app-wide connection notice already covers it (docs/NOTIFICATIONS.md § 3a).
     */
    const notifyCallError = useCallback((err: unknown, fallback?: string) => {
        if (err instanceof TypeError) return;
        notifyError(sentenceTilesErrorMessage(err, fallback));
    }, [notifyError]);
    /** The game-over popup was closed this visit (it opens for an ended game until then). */
    const [gameOverClosed, setGameOverClosed] = useState(false);
    /** The verdict popup on screen, or null. */
    const [openVerdict, setOpenVerdict] = useState<SentenceTilesVerdictView | null>(null);
    /** The move-log row whose verdict is being fetched. */
    const [loadingVerdictMoveId, setLoadingVerdictMoveId] = useState<number | null>(null);
    /** Verdicts already fetched (or returned by a play), by move id. Immutable, so never refetched. */
    const verdictCache = useRef(new Map<number, SentenceTilesVerdictView>());
    const [busy, setBusy] = useState(false);
    /** The forfeit awaiting confirmation in SentenceTilesForfeitPopup (the header flag), or null. */
    const [confirming, setConfirming] = useState<Exclude<SentenceTilesSimpleMove, "pass"> | null>(null);
    /** The History sheet (the move log) is mounted; it unmounts itself after its dismiss animation. */
    const [historyOpen, setHistoryOpen] = useState(false);
    const closeHistory = useCallback(() => setHistoryOpen(false), []);
    // The Chat sheet (§ "Chat"): the players' thread, raised by the header's Chat button.
    const [chatOpen, setChatOpen] = useState(false);
    const closeChat = useCallback(() => setChatOpen(false), []);

    useEffect(() => {
        if (!user?.id || !gameId) return;
        let cancelled = false;
        fetchSentenceTilesGame(gameId)
            .then((g) => { if (!cancelled) { setGame(g); setLoadError(null); } })
            .catch((err) => {
                if (cancelled) return;
                // A draft left behind is scrapped (useDiscardDraftOnLeave — a reload's pagehide
                // included), so a 404 here is usually your own discarded draft: go to the list.
                if (err instanceof ApiError && err.status === 404) {
                    navigate("/sentence-tiles", { replace: true });
                    return;
                }
                console.error("SentenceTilesGamePage: failed to load game", err);
                setLoadError(sentenceTilesErrorMessage(err, "Couldn't load this game."));
            });
        return () => { cancelled = true; };
        // Keyed on the stable auth identity, not `token` (CLAUDE.md ⛔ rule).
    }, [user?.id, gameId, navigate]);

    /** Adopt a newer game state, dropping any unsent placement it invalidates. */
    const adopt = useCallback((next: SentenceTilesGameView) => {
        setGame(next);
        const taken = new Set(next.board.map((t) => `${t.row},${t.col}`));
        // A dropped hand word goes back to its slot: the hand hides only ids in `pending`.
        setPending((prev) => (next.isYourTurn ? prev.filter((p) => !taken.has(`${p.row},${p.col}`)) : []));
    }, []);

    const live = game ? ["draft", "pending", "active"].includes(game.status) : false;
    const latestChatId = game && game.chat.length > 0 ? game.chat[game.chat.length - 1].id : 0;
    useGameHeartbeat(game?.id, game?.version, latestChatId, live, busy, adopt);
    // A send answers with the thread alone: swap it in without touching the rest of the game.
    const adoptChat = useCallback((chat: SentenceTilesChatMessageView[]) => {
        setGame((g) => (g ? { ...g, chat } : g));
    }, []);
    const chatUnread = useChatUnread(game?.id, game?.chat, user?.id, chatOpen);

    const pendingIds = useMemo(() => new Set(pending.flatMap((p) => (p.tileId === null ? [] : [p.tileId]))), [pending]);
    const { hand, remove: removeFromHand, played: removePlayed, text, setText, segmenting, overflowing } = useSentenceHand({
        gameId: game?.id,
        persist: !!game && game.status !== "draft",
        ended: !!game && SENTENCE_TILES_ENDED_STATUSES.has(game.status),
        placedIds: pendingIds,
        onSegmentError: notifyCallError,
    });
    /** English or pinyin in the sentence box: a dictionary search, its results over the board. */
    const search = useMemo(() => searchInText(text), [text]);
    const textInputRef = useRef<HTMLInputElement>(null);
    const textComposingRef = useRef(false);
    /** Swap the searched text for `word` ("" = just drop it) and keep typing. */
    const resolveSearch = (word: string) => {
        if (!search) return;
        // Mid-composition the phone's keyboard still owns those letters and would type them again
        // over the new text. Dropping focus makes it let go first.
        if (textComposingRef.current) {
            textInputRef.current?.blur();
            textInputRef.current?.focus();
        }
        setText(replaceSearch(text, search, word));
    };
    const onPickWord = (word: SentenceTilesLookupWord) => resolveSearch(word.word);
    const onCloseSearch = () => resolveSearch("");
    // The sentence box is near the bottom edge, so the page gives up the keyboard's height and the
    // board shrinks. Not under a sheet: those make room for the keyboard themselves.
    const keyboardInset = useKeyboardInset();
    const keyboardLift = chatOpen ? 0 : keyboardInset;
    /** Pinyin, meaning and price of every word on screen: the game's own, the hand's, and the AI's. */
    const words = useMemo<Record<string, SentenceTilesWordInfo>>(
        () => ({ ...game?.words, ...suggestedWords, ...Object.fromEntries(hand.map((w) => [w.word, w])) }),
        [game?.words, suggestedWords, hand],
    );
    /** What the unsent tiles on the board would cost, and score before the topic rating. */
    const line = useMemo(() => pending.reduce(
        (sum, p) => ({ cost: sum.cost + (words[p.word]?.cost ?? 0), points: sum.points + (words[p.word]?.points ?? 0) }),
        { cost: 0, points: 0 },
    ), [pending, words]);

    const reduceMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
    /**
     * A committed board tile's face: the PLAYER hue (PLAYER_HUE) of whoever played it — its
     * `turn` matched to that turn's play in the move log — at `tint`. A tile whose play isn't in
     * the log (none expected) falls back to the cream face. The most recent play is no longer a
     * stronger shade (owner, 2026-12-09): it hops instead (LAST PLAY WAVE, below).
     */
    const { committedFace, lastPlayTurn } = useMemo(() => {
        const plays = (game?.moves ?? []).filter((m) => m.kind === "play");
        const playerByTurn = new Map(plays.map((m) => [m.turnNumber, m.userId]));
        const youId = game?.you.userId;
        return {
            committedFace: (tile: SentenceTilesBoardTile): string => {
                const by = playerByTurn.get(tile.turn);
                if (!by) return COLORS.cardFace;
                return (by === youId ? PLAYER_HUE.you : PLAYER_HUE.opponent).tint;
            },
            lastPlayTurn: plays.length ? plays[plays.length - 1].turnNumber : 0,
        };
    }, [game]);

    /*
     * LAST PLAY WAVE (owner, 2026-12-09): the most recent play's tiles hop once in reading order
     * (usePlayWave) when the page opens, when a new play lands, and every
     * LAST_PLAY_WAVE_MS after that. Bumping `lastPlayWave` is what replays it. Your own play
     * that was just accepted is skipped on landing: its tiles have just done the judging wave.
     */
    const [lastPlayWave, setLastPlayWave] = useState(0);
    const justPlayedRef = useRef(false);
    useEffect(() => {
        if (!lastPlayTurn || reduceMotion) return;
        if (justPlayedRef.current) justPlayedRef.current = false;
        else setLastPlayWave((k) => k + 1);
        const timer = window.setInterval(() => setLastPlayWave((k) => k + 1), LAST_PLAY_WAVE_MS);
        return () => window.clearInterval(timer);
    }, [lastPlayTurn, reduceMotion]);

    const canMove = !!game && live && game.isYourTurn && !busy;

    // Leaving your draft (no opening played) scraps it. Disarmed while a move is in flight.
    useDiscardDraftOnLeave(game && game.status === "draft" && game.youAreChallenger && !busy ? game.id : null);

    const onCellTap = useCallback((row: number, col: number) => {
        if (!game) return;
        // Unsent tiles handle their own taps (DraggableBoardTile → onPendingTap), so a tap here
        // is on a committed tile or an empty square.
        const onBoard = game.board.find((t) => t.row === row && t.col === col);
        if (onBoard) {
            setInfoWord(onBoard.word);
            setSelectedId(null);
            setSelectedCell((cur) => (cur?.row === row && cur?.col === col ? null : { row, col }));
            return;
        }
        // An empty square: drops any board selection, then places the selected hand word if there is one.
        setSelectedCell(null);
        if (!canMove || selectedId === null) return;
        const tile = hand.find((t) => t.id === selectedId);
        if (!tile) return;
        setPending((prev) => [...prev, { tileId: tile.id, word: tile.word, row, col }]);
        setSelectedId(null);
    }, [game, canMove, hand, selectedId]);

    // ── Drag and drop ──
    // The drag callbacks must stay referentially stable for the whole gesture (DraggableHandTile
    // is memoized so a mid-drag page re-render can't disturb it), so they read the live game
    // state through a ref instead of closing over it.
    const boardRef = useRef<SentenceTilesBoardHandle>(null);
    // The header's judge counter, and whether its limit popup is open (the popup flies out of the counter).
    const judgeCounterRef = useRef<HTMLButtonElement>(null);
    const [judgeLimitOpen, setJudgeLimitOpen] = useState(false);
    const dropStateRef = useRef({ game, pending, canMove, hand });
    dropStateRef.current = { game, pending, canMove, hand };

    const clearBoardHover = useCallback(() => boardRef.current?.setHover(null), []);

    /** Is a viewport point over the hand? Only while a move is allowed (it then accepts a returned tile). */
    const overHand = useCallback((clientX: number, clientY: number): boolean => {
        const { canMove: can } = dropStateRef.current;
        const r = handElRef.current?.getBoundingClientRect();
        if (!r || !can) return false;
        return clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom;
    }, []);

    /**
     * Outline the empty hand slot a returning tile would drop into (null clears it). Only a hand
     * word has a slot; a tile the AI laid has none, so nothing lights for it (dropping it on the
     * hand still removes it). Set straight on the DOM node (a data attribute the slot's sx styles),
     * not through state, so a held tile never re-renders the page mid-gesture — the same reason
     * the board keeps its hover in its own state (SentenceTilesBoard → setHover).
     */
    const setHandSlotHover = useCallback((tileId: number | null) => {
        const handEl = handElRef.current;
        if (!handEl) return;
        handEl.querySelectorAll<HTMLElement>("[data-drop-target]").forEach((el) => { if (el.dataset.slotId !== String(tileId)) delete el.dataset.dropTarget; });
        if (tileId === null) return;
        const slot = handEl.querySelector<HTMLElement>(`[data-slot-id="${tileId}"]`);
        if (slot) slot.dataset.dropTarget = "on";
    }, []);

    /** The free square under a viewport point, if a tile may be dropped there now. */
    const dropTargetAt = useCallback((clientX: number, clientY: number): BoardCell | null => {
        const { game: g, pending: p, canMove: can } = dropStateRef.current;
        if (!g || !can) return null;
        const cell = boardRef.current?.cellAt(clientX, clientY) ?? null;
        if (!cell) return null;
        const taken = g.board.some((t) => t.row === cell.row && t.col === cell.col) || p.some((t) => t.row === cell.row && t.col === cell.col);
        return taken ? null : cell;
    }, []);

    const onTileHover = useCallback((clientX: number, clientY: number) => {
        boardRef.current?.setHover(dropTargetAt(clientX, clientY));
    }, [dropTargetAt]);

    const onTileDrop = useCallback((tileId: number, clientX: number, clientY: number): boolean => {
        boardRef.current?.setHover(null);
        const cell = dropTargetAt(clientX, clientY);
        const tile = dropStateRef.current.hand.find((t) => t.id === tileId);
        if (!cell || !tile) return false;
        setPending((prev) => [...prev, { tileId, word: tile.word, row: cell.row, col: cell.col }]);
        setSelectedId((id) => (id === tileId ? null : id));
        return true;
    }, [dropTargetAt]);

    // ── Unsent tiles on the board: drag to another square, or back onto the hand ──

    /**
     * An unsent tile at (row, col) held: over the hand, outline the slot it would return to;
     * otherwise light the free square under it. The whole hand box is the drop zone — only the
     * outline is narrowed to the slot.
     */
    const onPendingHover = useCallback((row: number, col: number, clientX: number, clientY: number) => {
        const toHand = overHand(clientX, clientY);
        const tile = dropStateRef.current.pending.find((p) => p.row === row && p.col === col);
        setHandSlotHover(toHand ? tile?.tileId ?? null : null);
        boardRef.current?.setHover(toHand ? null : dropTargetAt(clientX, clientY));
    }, [overHand, setHandSlotHover, dropTargetAt]);

    /**
     * Release an unsent tile at (row, col). Over the hand it leaves the board: a hand word's slot
     * shows it again (the hand hides only ids in `pending`), a tile the AI laid is simply gone.
     * Over a free square it moves there. Anywhere else (its own square included, which counts as
     * taken) it springs home.
     */
    const onPendingDrop = useCallback((row: number, col: number, clientX: number, clientY: number): boolean => {
        clearBoardHover();
        setHandSlotHover(null);
        if (overHand(clientX, clientY)) {
            setPending((prev) => prev.filter((p) => !(p.row === row && p.col === col)));
            return true;
        }
        const cell = dropTargetAt(clientX, clientY);
        if (!cell) return false;
        setPending((prev) => prev.map((p) => (p.row === row && p.col === col ? { ...p, row: cell.row, col: cell.col } : p)));
        // A selected tile stays selected as it moves.
        setSelectedCell((cur) => (cur?.row === row && cur?.col === col ? cell : cur));
        return true;
    }, [dropTargetAt, clearBoardHover, overHand, setHandSlotHover]);

    /** A tap on an unsent tile shows its word in the info strip and selects it, like any other board tile. */
    const onPendingTap = useCallback((row: number, col: number) => {
        const tile = dropStateRef.current.pending.find((t) => t.row === row && t.col === col);
        if (!tile) return;
        setInfoWord(tile.word);
        setSelectedId(null);
        setSelectedCell((cur) => (cur?.row === row && cur?.col === col ? null : { row, col }));
    }, []);

    // A selection whose square has emptied (an unsent tile recalled, dragged back to the hand,
    // or dropped by a newer game state) is stale: clear it, so a tile placed there later does
    // not arrive already selected.
    useEffect(() => {
        if (!selectedCell || !game) return;
        const at = (t: { row: number; col: number }) => t.row === selectedCell.row && t.col === selectedCell.col;
        if (!game.board.some(at) && !pending.some(at)) setSelectedCell(null);
    }, [selectedCell, game, pending]);

    const onHandTap = useCallback((id: number, word: string) => {
        setInfoWord(word);
        setSelectedCell(null);
        setSelectedId((cur) => (cur === id ? null : id));
    }, []);

    /** The info strip's Remove key: take the selected word out of the hand. */
    const onRemoveSelected = useCallback(() => {
        if (selectedId === null) return;
        removeFromHand(selectedId);
        setSelectedId(null);
        setInfoWord(null);
    }, [selectedId, removeFromHand]);

    /**
     * Run one move call and adopt its state. A judged play opens the verdict popup; a move that
     * ends the game opens the game-over popup (via the game's status); a failure raises the
     * error toast. Other outcomes show nothing — the board and move log already change.
     */
    const runMove = useCallback(async (call: () => Promise<SentenceTilesMoveResponse>) => {
        setBusy(true);
        setConfirming(null);
        try {
            const res = await call();
            adopt(res.game);
            if (res.verdict) {
                verdictCache.current.set(res.verdict.moveId, res.verdict);
                setOpenVerdict(res.verdict);
            }
            return res;
        } catch (err) {
            notifyCallError(err);
            return null;
        } finally {
            setBusy(false);
        }
    }, [adopt, notifyCallError]);

    /**
     * Play: the placed tiles hop in turn ONCE (PLAY WAVE, `playing`) as the play is sent, and the
     * result waits for that pass to finish, so even a cached verdict shows which tiles went.
     */
    const onPlay = useCallback(async () => {
        if (!game || pending.length === 0) return;
        const minMs = reduceMotion ? 0 : playWavePassMs(pending.length);
        if (!reduceMotion) setPlaying(true);
        try {
            const res = await runMove(async () => {
                const [moved] = await Promise.all([
                    playSentenceTiles(
                        game.id,
                        pending.map(({ word, row, col }) => ({ word, row, col })),
                        inferDirection(pending, game.board),
                    ),
                    new Promise<void>((resolve) => window.setTimeout(resolve, minMs)),
                ]);
                return moved;
            });
            if (res?.outcome === "accepted") {
                // Its tiles just did the judging wave; don't hop them again as the new last play.
                justPlayedRef.current = true;
                setPending([]);
                removePlayed(pendingIds);
            }
        } finally {
            setPlaying(false);
        }
    }, [game, pending, pendingIds, removePlayed, runMove, reduceMotion]);

    /** Solo's AI button: swap any unsent tiles for the line the server found. Nothing is played. */
    const onFindLine = useCallback(async () => {
        if (!game) return;
        setBusy(true);
        setFinding(true);
        setPending([]);
        try {
            const found = await suggestSentenceTilesLine(game.id);
            setSuggestedWords((prev) => ({ ...prev, ...found.words }));
            setPending(found.placements.map((p) => ({ tileId: null, ...p })));
            setGame((g) => (g ? { ...g, judgeUsedToday: found.judgeUsedToday } : g));
        } catch (err) {
            notifyCallError(err, "The AI couldn't find a line. Please try again.");
        } finally {
            setFinding(false);
            setBusy(false);
        }
    }, [game, notifyCallError]);

    /** A judged move-log row: show its verdict, from the cache or fetched once. */
    const onOpenVerdict = useCallback(async (move: SentenceTilesMoveView) => {
        if (!game) return;
        const cached = verdictCache.current.get(move.id);
        if (cached) { setOpenVerdict(cached); return; }
        setLoadingVerdictMoveId(move.id);
        try {
            const verdict = await fetchSentenceTilesMoveVerdict(game.id, move.id);
            verdictCache.current.set(move.id, verdict);
            setOpenVerdict(verdict);
        } catch (err) {
            notifyCallError(err, "Couldn't load that verdict.");
        } finally {
            setLoadingVerdictMoveId(null);
        }
    }, [game, notifyCallError]);

    const onSimple = useCallback(async (move: SentenceTilesSimpleMove) => {
        if (!game) return;
        // Pass runs at once; the forfeits reach here only from SentenceTilesForfeitPopup's confirm.
        setPending([]);
        if (move === "cancel" && game.status === "draft") {
            // Withdrawing a draft leaves nothing behind: leaving the page discards it
            // (useDiscardDraftOnLeave), so withdraw is just "leave".
            setConfirming(null);
            goBack();
            return;
        }
        await runMove(() => sentenceTilesSimpleMove(game.id, move));
    }, [game, runMove, goBack]);

    if (loadError) {
        return <NodePage title="" contentClassName="sentence-tiles-game-root" onBack={goBack}><Typography sx={mutedTextSx}>{loadError}</Typography></NodePage>;
    }
    if (!game) {
        return <NodePage title="" contentClassName="sentence-tiles-game-root" onBack={goBack}><Typography sx={mutedTextSx}>Loading…</Typography></NodePage>;
    }

    const info = infoWord ? (words[infoWord] ?? null) : null;
    // A committed tile is free to run through, so showing its price there would mislead.
    const infoPrice = infoWord && !(selectedCell && game.board.some((t) => t.row === selectedCell.row && t.col === selectedCell.col))
        ? (words[infoWord] ?? { cost: 0, points: 0 }) : null;
    const overBudget = line.cost > game.credits;
    // Ended games say so in a popup; it waits for any open verdict (the final play's ruling) to close first.
    const showGameOver = SENTENCE_TILES_ENDED_STATUSES.has(game.status) && !gameOverClosed && !openVerdict;

    const forfeit = forfeitMove(game);
    const canPass = canMove && game.status !== "draft";

    return (
        // Every tile (board, hand) reads its pinyin from here — TileFace.
        <TilePinyinProvider words={words}>
            <NodePage
                // No title (owner, 2026-12-08): the scores stand in its place.
                title=""
                headerLeadingContent={game.isSolo ? <SoloScores score={game.you.score} best={game.soloBest} /> : <HeaderScores you={game.you.score} opponent={game.opponent.score} />}
                onBack={goBack}
                contentClassName="sentence-tiles-game-root"
                horizontalPan
                footerless
                // The page never scrolls: the board absorbs the free height (play area below).
                scrollable={false}
                headerExtraActions={(
                    <>
                        <HeaderIconButton className="sentence-tiles-header__history" icon="history" label="History" onClick={() => setHistoryOpen(true)} />
                        {/* Shown in every state: a draft's messages reach the opponent with the challenge. */}
                        {!game.isSolo && (
                            <HeaderDotButton
                                className="sentence-tiles-header__chat"
                                icon="chat_bubble"
                                label="Chat"
                                dot={chatUnread}
                                dotLabel="Chat, new message"
                                dotColor={PLAYER_HUE.opponent.mark}
                                onClick={() => setChatOpen(true)}
                            />
                        )}
                        <SentenceTilesJudgeCounter
                            ref={judgeCounterRef}
                            used={game.judgeUsedToday}
                            limit={SENTENCE_TILES_DAILY_JUDGE_LIMIT}
                            onClick={() => setJudgeLimitOpen((o) => !o)}
                        />
                        {canPass && (
                            <HeaderIconButton className="sentence-tiles-header__pass" icon="skip_next" label="Pass" onClick={() => onSimple("pass")} />
                        )}
                        {forfeit && (
                            <HeaderIconButton
                                className={`sentence-tiles-header__${forfeit.move}`}
                                icon="flag"
                                label={forfeit.label}
                                disabled={busy}
                                // Opens the confirmation; only its red button forfeits.
                                onClick={() => setConfirming(forfeit.move)}
                            />
                        )}
                    </>
                )}
            >
                {/* Everything above the sentence box. The dictionary results cover exactly this area. */}
                <Box className="sentence-tiles-upper" sx={{ position: "relative", flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
                {/* The board, with the turn counter floating over its top-right corner. The board's
                    edges are masked to a fade, so the fraction sits on paper, not on a tile. */}
                <Box className="sentence-tiles-play-area" sx={{ position: "relative", flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
                    <SentenceTilesBoard
                        ref={boardRef}
                        size={game.boardSize}
                        board={game.board}
                        pending={pending}
                        committedFace={committedFace}
                        pendingFace={UNSENT_FACE}
                        selectedCell={selectedCell}
                        onCellTap={onCellTap}
                        cellPx={CELL_PX}
                        pendingDraggable={canMove}
                        playWave={playing}
                        lastPlayTurn={lastPlayTurn}
                        lastPlayWave={lastPlayWave}
                        onPendingTap={onPendingTap}
                        onPendingHover={onPendingHover}
                        onPendingDrop={onPendingDrop}
                    />
                    <Typography
                        className="sentence-tiles-turn-counter"
                        aria-label={`Turn ${Math.min(game.turnNumber, game.turnLimit)} of ${game.turnLimit}`}
                        sx={{
                            position: "absolute",
                            top: 6,
                            right: 12,
                            // Never blocks a tap or a drop on the square beneath it.
                            pointerEvents: "none",
                            fontFamily: FONTS.sans,
                            fontSize: SIZE.caption,
                            fontWeight: WEIGHT.semibold,
                            color: COLORS.textSecondary,
                            fontVariantNumeric: "tabular-nums",
                            lineHeight: 1,
                        }}
                    >
                        {Math.min(game.turnNumber, game.turnLimit)}/{game.turnLimit}
                    </Typography>
                </Box>

                {/* ── The tapped word ── */}
                <Box className="sentence-tiles-info" sx={{ minHeight: 52, padding: "10px 16px 0", display: "flex", alignItems: "center", gap: "12px" }}>
                    {infoWord && (
                        <>
                            <ForeignText className="sentence-tiles-info__word" text={infoWord} pronunciation={info?.pinyin || undefined} size="sm" />
                            <Typography sx={{ flex: 1, minWidth: 0, fontFamily: FONTS.sans, fontSize: SIZE.body, color: COLORS.onSurface }}>{info?.definition || "—"}</Typography>
                            {infoPrice && <WordPrice cost={infoPrice.cost} points={infoPrice.points} />}
                            {selectedId !== null && (
                                <HeaderIconButton className="sentence-tiles-info__remove" icon="delete" label={`Remove ${infoWord} from your words`} onClick={onRemoveSelected} />
                            )}
                            {/* The Reader's More Info key (owner, 2026-12-09): the word's full eip, at the strip's right edge. */}
                            <ReaderMoreInfoKey size="compact" onClick={() => { void wordEip.openWord(infoWord); }} />
                        </>
                    )}
                </Box>

                {live && (
                    <SentenceTilesTurnBar topic={game.topic} yourTurn={game.isYourTurn} credits={game.credits} lineCost={line.cost} linePoints={line.points} />
                )}

                {live && search && !busy && (
                    <SentenceTilesWordResults
                        term={search.term}
                        creditsLeft={game.credits - hand.reduce((sum, w) => sum + w.cost, 0)}
                        handFull={hand.length >= HAND_MAX_WORDS}
                        onPick={onPickWord}
                        onClose={onCloseSearch}
                    />
                )}
                </Box>

                {live && (
                    <SentenceTilesTextField inputRef={textInputRef} composingRef={textComposingRef} value={text} onChange={setText} segmenting={segmenting} overflowing={overflowing} readOnly={busy} />
                )}

                {/* ── The hand: the words you typed. Both rows are always reserved, so the board
                    doesn't shrink as words arrive. ── */}
                {live && (
                    <Box
                        ref={handRef}
                        className="sentence-tiles-hand"
                        // Touching a tile keeps the keyboard up and the box focused: closing it would
                        // move the hand out from under a drag that has just started.
                        {...{ [OPT_OUT_ATTRIBUTE]: KEEP_OPEN_VALUE }}
                        onMouseDown={(e) => e.preventDefault()}
                        sx={{
                            flexShrink: 0,
                            margin: "10px 16px 4px",
                            minHeight: HAND_ROWS * (handTilePx + TILE_WALL_ALLOWANCE_PX) + (HAND_ROWS - 1) * HAND_GAP_PX,
                            display: "flex", flexWrap: "wrap", alignContent: "flex-start", gap: `${HAND_GAP_PX}px`,
                        }}
                    >
                        {hand.length === 0 && (
                            <Typography className="sentence-tiles-hand__empty" sx={{ ...mutedTextSx, width: "100%", alignSelf: "center", textAlign: "center" }}>
                                Type a sentence above. English or pinyin looks words up.
                            </Typography>
                        )}
                        {hand.map((w) => (
                            <Box
                                key={w.id}
                                className={`sentence-tiles-hand__slot${pendingIds.has(w.id) ? " sentence-tiles-hand__slot--empty" : ""}`}
                                // setHandSlotHover finds the slot by this id while its tile is dragged back.
                                data-slot-id={w.id}
                                sx={{
                                    width: handTilePx,
                                    height: handTilePx,
                                    marginRight: `${TILE_WALL_ALLOWANCE_PX}px`,
                                    marginBottom: `${TILE_WALL_ALLOWANCE_PX}px`,
                                    flexShrink: 0,
                                    borderRadius: `${TILE_RADIUS_PX}px`,
                                    // The board's drop-target look exactly (the ink ring alone, no fill), so "it lands here" reads the same on both.
                                    "&[data-drop-target='on']": { outline: `2px solid ${COLORS.onSurface}`, outlineOffset: "-2px" },
                                }}
                            >
                                {!pendingIds.has(w.id) && (
                                    <DraggableHandTile
                                        tileId={w.id}
                                        word={w.word}
                                        sizePx={handTilePx}
                                        face={UNSENT_FACE}
                                        // Selection is the ring alone (the design tray's pick ring), never a fill change.
                                        selected={selectedId === w.id}
                                        draggable={canMove}
                                        onTap={onHandTap}
                                        onHover={onTileHover}
                                        onDrop={onTileDrop}
                                    />
                                )}
                            </Box>
                        ))}
                    </Box>
                )}

                {/* ── Actions (Pass and the forfeit live in the header). Always reserved: when you
                    can't play, the same row holds the waiting status instead (owner, 2026-12-09). ── */}
                <Box
                    className="sentence-tiles-actions"
                    sx={{ flexShrink: 0, minHeight: PILL_BUTTON_HEIGHT_PX, display: "flex", alignItems: "center", justifyContent: "center", flexWrap: "wrap", gap: "8px", padding: "10px 16px" }}
                >
                    {live && game.isYourTurn ? (
                        <>
                            <Button
                                className="sentence-tiles-actions__play"
                                disabled={!canMove || pending.length === 0 || overBudget}
                                onClick={onPlay}
                                aria-label={busy && !finding ? "Judging…" : "Play"}
                                sx={{ ...pillButtonSx(TILES_HUE.mid), position: "relative" }}
                            >
                                <SpinnerLabel label="Play" spinning={busy && !finding} />
                            </Button>
                            <Button className="sentence-tiles-actions__recall" disabled={busy || pending.length === 0} onClick={() => setPending([])} sx={pillButtonSx(COLORS.white)}>Recall</Button>
                        </>
                    ) : (
                        <Typography className="sentence-tiles-actions__status" sx={{ ...mutedTextSx, padding: 0, textAlign: "center" }}>
                            {waitingMessage(game)}
                        </Typography>
                    )}
                    {live && game.isSolo && (
                        <Button
                            className="sentence-tiles-actions__find"
                            disabled={!canMove}
                            onClick={onFindLine}
                            aria-label={finding ? "Finding a line…" : "Let the AI find a line"}
                            sx={{ ...pillButtonSx(COLORS.white), position: "relative" }}
                        >
                            <SpinnerLabel label="AI" spinning={finding} />
                        </Button>
                    )}
                </Box>

                <Box className="sentence-tiles-keyboard-space" sx={{ flexShrink: 0, height: keyboardLift, transition: transitionForInset(keyboardLift, "height") }} />

                {chatOpen && <SentenceTilesChatSheet game={game} onChat={adoptChat} onClose={closeChat} />}
                {historyOpen && (
                    <SentenceTilesHistorySheet game={game} onOpenVerdict={onOpenVerdict} loadingMoveId={loadingVerdictMoveId} onClose={closeHistory} />
                )}

                {openVerdict && (
                    <SentenceTilesVerdictPopup
                        verdict={openVerdict}
                        byYou={openVerdict.userId === game.you.userId}
                        opponentLabel={playerName(game.opponent)}
                        onClose={() => setOpenVerdict(null)}
                    />
                )}

                <EipSheet
                    eip={wordEip.eip}
                    open={wordEip.open}
                    onClose={wordEip.close}
                    onSpeak={wordEip.tts.speak}
                    onSpeakSentence={wordEip.tts.speakSentence}
                    speakingKey={wordEip.tts.speakingKey}
                    showSynonymsRelated
                    showWordTools
                    showLearning
                    sharedLearning={wordEip.sharedLearning}
                />
                {showGameOver && <SentenceTilesGameOverPopup game={game} onClose={() => setGameOverClosed(true)} />}
                {confirming && forfeit?.move === confirming && (
                    <SentenceTilesForfeitPopup
                        game={game}
                        move={confirming}
                        busy={busy}
                        onConfirm={() => onSimple(confirming)}
                        onCancel={() => setConfirming(null)}
                    />
                )}

                <SentenceTilesJudgeLimitPopup
                    open={judgeLimitOpen}
                    onClose={() => setJudgeLimitOpen(false)}
                    originRef={judgeCounterRef}
                    used={game.judgeUsedToday}
                    limit={SENTENCE_TILES_DAILY_JUDGE_LIMIT}
                />

                {/* The page is footerless, so its last row clears the home indicator here (the job
                    the old bottom turn line's padding used to do). */}
                <Box className="sentence-tiles-bottom-inset" sx={{ flexShrink: 0, height: `calc(10px + ${SAFE_BOTTOM})` }} />
            </NodePage>
        </TilePinyinProvider>
    );
}

// ── Pieces ────────────────────────────────────────────────────────────────────

/**
 * The header's scores: yours on the left, the opponent's on the right, split by a vertical
 * hairline. No names (owner, 2026-12-08) — each number sits on a pill in its PLAYER hue's tint
 * (the History rows' colours), ink on top so it stays readable. Tabular figures so a score
 * changing width doesn't jiggle the divider.
 */
function HeaderScores({ you, opponent }: { you: number; opponent: number }) {
    return (
        <Box className="sentence-tiles-scores" aria-label={`Score: you ${you}, opponent ${opponent}`} sx={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <ScorePill className="sentence-tiles-scores__value--you" score={you} tint={PLAYER_HUE.you.tint} />
            <Box className="sentence-tiles-scores__divider" sx={{ width: "1px", alignSelf: "stretch", minHeight: 22, backgroundColor: COLORS.border }} />
            <ScorePill className="sentence-tiles-scores__value--opponent" score={opponent} tint={PLAYER_HUE.opponent.tint} />
        </Box>
    );
}

/** Solo: your score on its pill, with your best from earlier games beside it once there is one. */
function SoloScores({ score, best }: { score: number; best: number | null }) {
    return (
        <Box className="sentence-tiles-scores sentence-tiles-scores--solo" aria-label={`Score: ${score}${best === null ? "" : `, best ${best}`}`} sx={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <ScorePill className="sentence-tiles-scores__value--you" score={score} tint={PLAYER_HUE.you.tint} />
            {best !== null && (
                <Typography className="sentence-tiles-scores__best" sx={{ fontFamily: FONTS.sans, fontSize: SIZE.caption, color: COLORS.textSecondary, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
                    Best {best}
                </Typography>
            )}
        </Box>
    );
}

/** A pill button's label that keeps its width (hidden, not removed) while a spinner sits over it. The button must be `position: relative`. */
function SpinnerLabel({ label, spinning }: { label: string; spinning: boolean }) {
    return (
        <>
            <Box component="span" className="sentence-tiles-actions__label" sx={{ visibility: spinning ? "hidden" : "visible" }}>{label}</Box>
            {spinning && (
                <CircularProgress className="sentence-tiles-actions__spinner" size={16} thickness={5} sx={{ position: "absolute", color: COLORS.onSurface }} />
            )}
        </>
    );
}

function ScorePill({ score, tint, className }: { score: number; tint: string; className: string }) {
    return (
        <Typography
            className={`sentence-tiles-scores__value ${className}`}
            sx={{
                padding: "5px 10px",
                borderRadius: "999px",
                backgroundColor: tint,
                fontFamily: FONTS.sans,
                // Scores reach four digits; a smaller size then keeps the header's buttons on screen.
                fontSize: score >= 1000 ? SIZE.body : SIZE.title,
                fontWeight: WEIGHT.semibold,
                color: COLORS.onSurface,
                fontVariantNumeric: "tabular-nums",
                lineHeight: 1,
            }}
        >
            {score}
        </Typography>
    );
}

/**
 * The action row's status line when it isn't your turn to play (see "The action row is always
 * reserved"). A pending challenge YOU received is your turn (your first move accepts it), so it
 * never reaches here.
 */
function waitingMessage(g: SentenceTilesGameView): string {
    if (SENTENCE_TILES_ENDED_STATUSES.has(g.status)) return "Game over";
    if (g.status === "pending" && !g.opponent.userId) return "Waiting for someone to join…";
    const name = playerName(g.opponent);
    if (g.status === "pending" && g.youAreChallenger) return `Waiting for ${name} to accept…`;
    return `Waiting for ${name} to play…`;
}

/** The header flag's move for this game state (null = nothing to forfeit). */
function forfeitMove(g: SentenceTilesGameView): { move: Exclude<SentenceTilesSimpleMove, "pass">; label: string } | null {
    if (g.isSolo && g.status === "active") return { move: "finish", label: "Finish game" };
    if (g.status === "active") return { move: "resign", label: "Resign" };
    if (g.status === "pending" && !g.youAreChallenger) return { move: "decline", label: "Decline" };
    if ((g.status === "draft" || g.status === "pending") && g.youAreChallenger) return { move: "cancel", label: "Withdraw" };
    return null;
}

// ── Pure helpers ──────────────────────────────────────────────────────────────

/**
 * Which way the unsent tiles read. Two or more tiles in one row → across, one column → down.
 * A single tile reads toward its board neighbours: left/right → across, above/below → down
 * (across when it has both or neither). The server re-validates; a wrong guess is a 400.
 */
export function inferDirection(pending: PendingTile[], board: SentenceTilesBoardTile[]): SentenceTilesDirection {
    if (pending.length >= 2) return pending.every((p) => p.row === pending[0].row) ? "across" : "down";
    const p = pending[0];
    const has = (r: number, c: number) => board.some((t) => t.row === r && t.col === c);
    const horizontal = has(p.row, p.col - 1) || has(p.row, p.col + 1);
    const vertical = has(p.row - 1, p.col) || has(p.row + 1, p.col);
    return vertical && !horizontal ? "down" : "across";
}

export default SentenceTilesGamePage;
