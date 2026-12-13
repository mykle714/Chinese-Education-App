import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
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
    exchangeSentenceTiles,
    fetchSentenceTilesGame,
    fetchSentenceTilesMoveVerdict,
    playSentenceTiles,
    sentenceTilesErrorMessage,
    sentenceTilesSimpleMove,
    type SentenceTilesSimpleMove,
} from "../../api/sentenceTiles";
import { ApiError } from "../../api/http";
import {
    SENTENCE_TILES_BOARD_SIZE,
    SENTENCE_TILES_DAILY_JUDGE_LIMIT,
    SENTENCE_TILES_FREE_WORDS,
    SENTENCE_TILES_RACK_SIZE,
} from "../../../server/contracts/sentenceTiles";
import type {
    SentenceTilesBoardTile,
    SentenceTilesChatMessageView,
    SentenceTilesDirection,
    SentenceTilesGameView,
    SentenceTilesMoveResponse,
    SentenceTilesMoveView,
    SentenceTilesVerdictView,
} from "../../../server/contracts/sentenceTiles";
import SentenceTilesBoard, { type BoardCell, type PendingTile, type SentenceTilesBoardHandle } from "./SentenceTilesBoard";
import DraggableRackTile from "./DraggableRackTile";
import RackZones from "./RackZones";
import { rackZoneRows, rackZoneTilePx } from "./rackZoneLayout";
import GrammarTray from "./GrammarTray";
import { TilePinyinProvider } from "./TilePinyinContext";
import SentenceTilesHistorySheet from "./SentenceTilesHistorySheet";
import SentenceTilesChatSheet from "./SentenceTilesChatSheet";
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
import { PILL_BUTTON_HEIGHT_PX, PLAYER_HUE, SWAP_PICK_FACE, TILES_HUE, UNSENT_FACE, playWavePassMs, TILE_RADIUS_PX, mutedTextSx, pillButtonSx, playerName } from "./sentenceTilesStyles";

/**
 * SentenceTilesGamePage — `/sentence-tiles/:gameId`, one game (docs/SENTENCE_TILES_GAME.md § "Pages").
 *
 * A FOOTERLESS, NON-SCROLLING node page (NodePage `footerless scrollable={false}`): the page
 * itself never scrolls. The play area (the board) takes every pixel left over (`flex: 1`), so
 * the info strip, rack and action buttons stay pinned to the screen's bottom edge on any
 * screen height; only the board pans, inside its own scroller. The header has NO TITLE: in its place, right of the back arrow,
 * sit the two SCORES (HeaderScores: yours left, theirs right, unlabelled, split by a hairline;
 * moved up from the page 2026-12-08). Its right slot carries History (raises
 * SentenceTilesHistorySheet, the move log), the AI judge counter
 * (SentenceTilesJudgeCounter: today's checks; a tap flies SentenceTilesJudgeLimitPopup out of
 * it), Pass, and the forfeit flag (Resign / Decline / Withdraw by state), which opens
 * SentenceTilesForfeitPopup to confirm (owner, 2026-12-09; it was a tap-twice armed flag). Top to bottom: the board, the info strip for the
 * tapped word, the rack, and Play / Recall / Swap. The turn counter is a small "N/20" fraction
 * floating over the board's top-right corner (moved off the page's bottom line 2026-12-08). The move log is NOT on the page (2026-12-08):
 * it lives in the History sheet.
 *
 * ── No banners (2026-12-08) ──
 * Nothing sits between the header and the board: the old state line ("Waiting for … to
 * accept") and move-outcome banners ("Your turn.", "Swapped 3 tiles.") were removed to give
 * the board the space. What survives elsewhere: a FAILED move or verdict fetch raises an error
 * toast (useNotify, id `sentence-tiles-error`, so a retry replaces it in place); an ENDED game
 * (finished / declined / cancelled) opens SentenceTilesGameOverPopup once per visit; a judged
 * line still opens the verdict popup. The one state text left is the WAITING line in the action
 * row (below).
 *
 * ── The action row is always reserved (owner, 2026-12-09) ──
 * The Play / Recall / Swap / Free row is always laid out at one pill's height, in every game
 * state, so the rack and board never jump when the turn passes. When you can't play, the row
 * holds a status line instead (`waitingMessage`): "Waiting for X to play…", "Waiting for X to
 * accept…", or "Game over".
 *
 * ── Placing tiles ──
 * DRAG a rack tile onto an empty square (DraggableRackTile, acp's pickup look); the board
 * lights the square under it. A tap still works as a fallback: tap a rack tile to select it,
 * then tap an empty square. The fourth action button, **Free** (the free grammar tiles), raises GrammarTray: tap a free
 * grammar word (SENTENCE_TILES_FREE_WORDS) and it lands on the free square nearest the middle of
 * the visible board (spawnFreeTile) — or DRAG one straight out of the tray onto a square
 * (onFreeDragHover / onFreeDragDrop; GrammarTray § DRAG OUT). Every unsent tile, rack or free, can be DRAGGED to another
 * free square (DraggableBoardTile), or dragged back onto the RACK to take it off the board: a
 * rack tile returns to its slot, a free tile is gone (the slot it would return to is outlined while it is held over the rack).
 * Tapping a tile, unsent or committed, shows its pinyin and meaning. Nothing reaches the server until **Play**: the
 * server rebuilds the line from tile ids + free words and judges it. The line direction is
 * inferred from the placed tiles (see inferDirection).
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
/** Largest rack tile, px; narrower screens shrink it so the rack always fits RACK_ROWS rows. */
const RACK_TILE_MAX_PX = 50;
const RACK_ROWS = 2;

/*
 * SWAP_ANIM — the motion around a swap (owner, 2026-12-09; docs/SENTENCE_TILES_GAME.md § "Pages" → Swap):
 *   - the action row: each mode (Play / Recall / Swap / Free ↔ Swap N / Cancel) is its own keyed
 *     group, so switching remounts it and its buttons rise in one after another (actionGroupSx);
 *   - leaving: the picked tiles sink and shrink out of their slots, staggered in rack order
 *     (onExchange), leaving the band's empty slot showing;
 *   - arriving: every tile that is new to the rack pops up into its slot (the arrival effect).
 *     This also plays for the refill after a play, so fresh draws always arrive the same way.
 * Under prefers-reduced-motion none of it plays and the swap is instant.
 */
/** How often the last play's tiles hop again (LAST PLAY WAVE). */
const LAST_PLAY_WAVE_MS = 30_000;
const SWAP_LEAVE_MS = 220;
const SWAP_ARRIVE_MS = 320;
/** Delay between neighbouring tiles (and buttons) in one batch. */
const SWAP_STAGGER_MS = 45;
const ACTION_IN_MS = 200;
const EMPTY_IDS: ReadonlySet<number> = new Set();

/** The wrapper around each rack tile: carries the leave / arrive animation, sits like the tile otherwise. */
const rackSlotMotionSx = {
    display: "flex",
    flexShrink: 0,
    "&.sentence-tiles-rack__slot--leaving": {
        // `both` holds the end frame: the tile stays gone until the new rack replaces it.
        animation: `sentenceTilesTileLeave ${SWAP_LEAVE_MS}ms cubic-bezier(0.55, 0, 1, 0.45) both`,
        pointerEvents: "none",
    },
    "&.sentence-tiles-rack__slot--arriving": {
        // `backwards` holds the start frame through the stagger delay; no fill after, so the
        // wrapper ends with no transform (a lingering one would trap the tile's drag z-index).
        animation: `sentenceTilesTileArrive ${SWAP_ARRIVE_MS}ms cubic-bezier(0.34, 1.56, 0.64, 1) backwards`,
    },
    "@keyframes sentenceTilesTileLeave": {
        from: { opacity: 1, transform: "none" },
        to: { opacity: 0, transform: "translateY(10px) scale(0.4)" },
    },
    "@keyframes sentenceTilesTileArrive": {
        from: { opacity: 0, transform: "translateY(10px) scale(0.4)" },
        to: { opacity: 1, transform: "none" },
    },
} as const;

/** One mode's buttons in the action row; they rise in, staggered, whenever the mode changes. */
function actionGroupSx(reduceMotion: boolean) {
    return {
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexWrap: "wrap",
        gap: "8px",
        ...(reduceMotion ? {} : {
            "& > *": { animation: `sentenceTilesActionIn ${ACTION_IN_MS}ms cubic-bezier(0.22, 1, 0.36, 1) backwards` },
            ...Object.fromEntries([2, 3, 4].map((n) => [`& > *:nth-of-type(${n})`, { animationDelay: `${SWAP_STAGGER_MS * (n - 1)}ms` }])),
            "@keyframes sentenceTilesActionIn": {
                from: { opacity: 0, transform: "translateY(8px) scale(0.92)" },
                to: { opacity: 1, transform: "none" },
            },
        }),
    } as const;
}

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
    const [exchanging, setExchanging] = useState(false);
    /** The tapped word's eip (More Info in the info strip), in the Dictionary page's configuration. */
    const wordEip = useWordEip("zh");
    /** A play is out for judging: drives the board's PLAY WAVE. */
    const [playing, setPlaying] = useState(false);
    const [exchangeIds, setExchangeIds] = useState<Set<number>>(new Set());

    // Rack tile size from the rack's live width: a full rack (SENTENCE_TILES_RACK_SIZE) must
    // fit in RACK_ROWS rows of coloured POS bands (RackZones), so the per-row count is fixed and
    // the tile shrinks to fit it. A callback ref, because the rack mounts only once the game is live.
    const [measureRack, rackSize] = useElementSize<HTMLDivElement>("client");
    const rackWidth = rackSize?.w ?? 0;
    /** The rack's element: the drop target for returning an unsent tile (see onPendingDrop). */
    const rackElRef = useRef<HTMLDivElement | null>(null);
    const rackRef = useCallback((el: HTMLDivElement | null) => {
        rackElRef.current = el;
        measureRack(el);
    }, [measureRack]);
    const perRow = Math.ceil(SENTENCE_TILES_RACK_SIZE / RACK_ROWS);
    const [infoWord, setInfoWord] = useState<string | null>(null);
    /**
     * The tapped BOARD tile's square (committed or unsent), ringed like a selected rack tile.
     * One selection at a time: tapping a board tile clears the rack selection and vice versa.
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
    /** The Grammar button while its tray is open (the tray's anchor), else null. */
    const [grammarAnchor, setGrammarAnchor] = useState<HTMLElement | null>(null);
    const closeGrammar = useCallback(() => setGrammarAnchor(null), []);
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
        const rackIds = new Set(next.rack.map((t) => t.id));
        const taken = new Set(next.board.map((t) => `${t.row},${t.col}`));
        // A free grammar tile (tileId null) belongs to no rack, so only a taken square drops it.
        setPending((prev) => (next.isYourTurn
            ? prev.filter((p) => (p.tileId === null || rackIds.has(p.tileId)) && !taken.has(`${p.row},${p.col}`))
            : []));
        setSelectedId((id) => (id !== null && rackIds.has(id) ? id : null));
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
    // The rack keeps every tile's SLOT: a tile placed this turn leaves an empty spot rather than
    // letting its neighbours close up. The server refills slots in place after a play or swap
    // (server/services/sentenceTiles/bag.ts → refillInPlace, from the same POS bag), so kept tiles never move.
    const rack = useMemo(() => game?.rack ?? [], [game]);
    const rackRows = useMemo(() => rackZoneRows(rack, perRow), [rack, perRow]);
    const rackTilePx = rackZoneTilePx(rackRows, rackWidth, RACK_TILE_MAX_PX);

    // ── Rack tile motion (SWAP_ANIM): swapped tiles shrink away, fresh draws pop in ──
    const reduceMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
    /** Tiles on their way out of a swap: hidden by the leave animation while the call runs. */
    const [leavingIds, setLeavingIds] = useState<ReadonlySet<number>>(EMPTY_IDS);
    /** Tiles that just entered the rack (any refill: swap or play), playing the arrive animation. */
    const [arrivingIds, setArrivingIds] = useState<ReadonlySet<number>>(EMPTY_IDS);
    /** The rack's ids as last rendered; null until the first rack, so the initial deal doesn't animate. */
    const prevRackIdsRef = useRef<Set<number> | null>(null);
    // A layout effect so a new tile's first painted frame is already the animation's start
    // (a plain effect would flash it fully drawn for one frame before it pops in).
    useLayoutEffect(() => {
        const ids = new Set(rack.map((t) => t.id));
        const prev = prevRackIdsRef.current;
        prevRackIdsRef.current = ids;
        if (!prev || reduceMotion) return;
        const fresh = rack.filter((t) => !prev.has(t.id)).map((t) => t.id);
        if (fresh.length === 0) return;
        setArrivingIds(new Set(fresh));
        // Clear once the last staggered tile has landed, so a later re-render never replays it.
        const timer = window.setTimeout(() => setArrivingIds(EMPTY_IDS), SWAP_ARRIVE_MS + SWAP_STAGGER_MS * fresh.length);
        return () => window.clearTimeout(timer);
    }, [rack, reduceMotion]);
    /** Each animating tile's place in its batch (rack order), for the stagger. */
    const motionOrder = useMemo(() => {
        const order = new Map<number, number>();
        let leave = 0, arrive = 0;
        for (const t of rack) {
            if (leavingIds.has(t.id)) order.set(t.id, leave++);
            else if (arrivingIds.has(t.id)) order.set(t.id, arrive++);
        }
        return order;
    }, [rack, leavingIds, arrivingIds]);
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
        // An empty square: drops any board selection, then places the selected rack tile if there is one.
        setSelectedCell(null);
        if (!canMove || exchanging || selectedId === null) return;
        const tile = game.rack.find((t) => t.id === selectedId);
        if (!tile) return;
        setPending((prev) => [...prev, { tileId: tile.id, word: tile.word, row, col }]);
        setSelectedId(null);
    }, [game, canMove, exchanging, selectedId]);

    // ── Drag and drop ──
    // The drag callbacks must stay referentially stable for the whole gesture (DraggableRackTile
    // is memoized so a mid-drag page re-render can't disturb it), so they read the live game
    // state through a ref instead of closing over it.
    const boardRef = useRef<SentenceTilesBoardHandle>(null);
    // The header's judge counter, and whether its limit popup is open (the popup flies out of the counter).
    const judgeCounterRef = useRef<HTMLButtonElement>(null);
    const [judgeLimitOpen, setJudgeLimitOpen] = useState(false);
    const dropStateRef = useRef({ game, pending, canMove, exchanging });
    dropStateRef.current = { game, pending, canMove, exchanging };

    const clearBoardHover = useCallback(() => boardRef.current?.setHover(null), []);

    /** Is a viewport point over the rack? Only while a move is allowed (the rack then accepts a returned tile). */
    const overRack = useCallback((clientX: number, clientY: number): boolean => {
        const { canMove: can, exchanging: ex } = dropStateRef.current;
        const r = rackElRef.current?.getBoundingClientRect();
        if (!r || !can || ex) return false;
        return clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom;
    }, []);

    /**
     * Outline the empty rack slot a returning tile would drop into (null clears it). Only a rack
     * tile has a slot; a free grammar tile has none, so nothing lights for it (dropping it on the
     * rack still removes it). Set straight on the DOM node (a data attribute the slot's sx styles),
     * not through state, so a held tile never re-renders the page mid-gesture — the same reason
     * the board keeps its hover in its own state (SentenceTilesBoard → setHover).
     */
    const setRackSlotHover = useCallback((tileId: number | null) => {
        const rackEl = rackElRef.current;
        if (!rackEl) return;
        rackEl.querySelectorAll<HTMLElement>("[data-drop-target]").forEach((el) => { if (el.dataset.slotId !== String(tileId)) delete el.dataset.dropTarget; });
        if (tileId === null) return;
        const slot = rackEl.querySelector<HTMLElement>(`[data-slot-id="${tileId}"]`);
        if (slot) slot.dataset.dropTarget = "on";
    }, []);

    /** The free square under a viewport point, if a tile may be dropped there now. */
    const dropTargetAt = useCallback((clientX: number, clientY: number): BoardCell | null => {
        const { game: g, pending: p, canMove: can, exchanging: ex } = dropStateRef.current;
        if (!g || !can || ex) return null;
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
        const tile = dropStateRef.current.game?.rack.find((t) => t.id === tileId);
        if (!cell || !tile) return false;
        setPending((prev) => [...prev, { tileId, word: tile.word, row: cell.row, col: cell.col }]);
        setSelectedId((id) => (id === tileId ? null : id));
        return true;
    }, [dropTargetAt]);

    // ── Unsent tiles on the board: drag to another square, or back onto the rack ──

    /**
     * An unsent tile at (row, col) held: over the rack, outline the slot it would return to;
     * otherwise light the free square under it. The whole rack box is the drop zone — only the
     * outline is narrowed to the slot.
     */
    const onPendingHover = useCallback((row: number, col: number, clientX: number, clientY: number) => {
        const toRack = overRack(clientX, clientY);
        const tile = dropStateRef.current.pending.find((p) => p.row === row && p.col === col);
        setRackSlotHover(toRack ? tile?.tileId ?? null : null);
        boardRef.current?.setHover(toRack ? null : dropTargetAt(clientX, clientY));
    }, [overRack, setRackSlotHover, dropTargetAt]);

    /**
     * Release an unsent tile at (row, col). Over the rack it leaves the board: a rack tile's slot
     * shows it again (the rack hides only ids in `pending`), a free grammar tile is simply gone.
     * Over a free square it moves there. Anywhere else (its own square included, which counts as
     * taken) it springs home.
     */
    const onPendingDrop = useCallback((row: number, col: number, clientX: number, clientY: number): boolean => {
        clearBoardHover();
        setRackSlotHover(null);
        if (overRack(clientX, clientY)) {
            setPending((prev) => prev.filter((p) => !(p.row === row && p.col === col)));
            return true;
        }
        const cell = dropTargetAt(clientX, clientY);
        if (!cell) return false;
        setPending((prev) => prev.map((p) => (p.row === row && p.col === col ? { ...p, row: cell.row, col: cell.col } : p)));
        // A selected tile stays selected as it moves.
        setSelectedCell((cur) => (cur?.row === row && cur?.col === col ? cell : cur));
        return true;
    }, [dropTargetAt, clearBoardHover, overRack, setRackSlotHover]);

    /** A tap on an unsent tile shows its word in the info strip and selects it, like any other board tile. */
    const onPendingTap = useCallback((row: number, col: number) => {
        const tile = dropStateRef.current.pending.find((t) => t.row === row && t.col === col);
        if (!tile) return;
        setInfoWord(tile.word);
        setSelectedId(null);
        setSelectedCell((cur) => (cur?.row === row && cur?.col === col ? null : { row, col }));
    }, []);

    // A selection whose square has emptied (an unsent tile recalled, dragged back to the rack,
    // or dropped by a newer game state) is stale: clear it, so a tile placed there later does
    // not arrive already selected.
    useEffect(() => {
        if (!selectedCell || !game) return;
        const at = (t: { row: number; col: number }) => t.row === selectedCell.row && t.col === selectedCell.col;
        if (!game.board.some(at) && !pending.some(at)) setSelectedCell(null);
    }, [selectedCell, game, pending]);

    /**
     * Drop a free grammar word on the free square nearest the middle of the visible board
     * window (nearest by steps, ties by straight-line distance), where the player then drags
     * it into place. Falls back to the centre square when the board can't report its window.
     */
    const spawnFreeTile = useCallback((word: string) => {
        setGrammarAnchor(null);
        const { game: g, pending: p, canMove: can, exchanging: ex } = dropStateRef.current;
        if (!g || !can || ex) return;
        const centre = boardRef.current?.visibleCentre() ?? { row: Math.floor(SENTENCE_TILES_BOARD_SIZE / 2), col: Math.floor(SENTENCE_TILES_BOARD_SIZE / 2) };
        const taken = new Set([...g.board, ...p].map((t) => `${t.row},${t.col}`));
        let best: { row: number; col: number; steps: number; dist: number } | null = null;
        for (let row = 0; row < SENTENCE_TILES_BOARD_SIZE; row++) {
            for (let col = 0; col < SENTENCE_TILES_BOARD_SIZE; col++) {
                if (taken.has(`${row},${col}`)) continue;
                const dr = row - centre.row;
                const dc = col - centre.col;
                const steps = Math.abs(dr) + Math.abs(dc);
                const dist = dr * dr + dc * dc;
                if (!best || steps < best.steps || (steps === best.steps && dist < best.dist)) best = { row, col, steps, dist };
            }
        }
        if (!best) { notifyError("The board is full."); return; }
        const cell = best;
        setPending((prev) => [...prev, { tileId: null, word, row: cell.row, col: cell.col }]);
        setInfoWord(word);
    }, [notifyError]);

    // ── Free tiles dragged straight out of the Grammar tray (GrammarTray § DRAG OUT) ──
    const onFreeDragHover = useCallback((clientX: number, clientY: number) => {
        boardRef.current?.setHover(dropTargetAt(clientX, clientY));
    }, [dropTargetAt]);

    /** Place a dragged free word on the free square under the pointer; off the board, nothing. */
    const onFreeDragDrop = useCallback((word: string, clientX: number, clientY: number) => {
        boardRef.current?.setHover(null);
        const cell = dropTargetAt(clientX, clientY);
        if (!cell) return;
        setPending((prev) => [...prev, { tileId: null, word, row: cell.row, col: cell.col }]);
        setInfoWord(word);
    }, [dropTargetAt]);

    const onRackTap = useCallback((id: number, word: string) => {
        setInfoWord(word);
        setSelectedCell(null);
        if (exchanging) {
            setExchangeIds((prev) => {
                const next = new Set(prev);
                if (next.has(id)) next.delete(id); else next.add(id);
                return next;
            });
            return;
        }
        setSelectedId((cur) => (cur === id ? null : id));
    }, [exchanging]);

    /**
     * Run one move call and adopt its state. A judged play opens the verdict popup; a move that
     * ends the game opens the game-over popup (via the game's status); a failure raises the
     * error toast. Other outcomes show nothing — the board, rack and move log already change.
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
                        // A free grammar tile goes as its word (the server checks it against its own list).
                        pending.map(({ tileId, word, row, col }) => (tileId === null ? { freeWord: word, row, col } : { tileId, row, col })),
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
            }
        } finally {
            setPlaying(false);
        }
    }, [game, pending, runMove, reduceMotion]);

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

    /**
     * Swap (SWAP_ANIM): the picked tiles start leaving the moment Swap is tapped, while the call
     * runs, and the new rack is held back until the leave has played out (Promise.all with a
     * SWAP_LEAVE_MS wait), so a fast server never cuts it short. The fresh draws then pop in via
     * the arrival effect above. On a failure the tiles pop back in instead.
     */
    const onExchange = useCallback(async () => {
        if (!game || exchangeIds.size === 0) return;
        const ids = [...exchangeIds];
        const leaveMs = reduceMotion ? 0 : SWAP_LEAVE_MS + SWAP_STAGGER_MS * (ids.length - 1);
        if (!reduceMotion) setLeavingIds(new Set(ids));
        const res = await runMove(async () => {
            const [moved] = await Promise.all([
                exchangeSentenceTiles(game.id, ids),
                new Promise<void>((resolve) => window.setTimeout(resolve, leaveMs)),
            ]);
            return moved;
        });
        setLeavingIds(EMPTY_IDS);
        if (res) { setExchanging(false); setExchangeIds(new Set()); }
        else if (!reduceMotion) setArrivingIds(new Set(ids));
    }, [game, exchangeIds, runMove, reduceMotion]);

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

    // A free grammar word placed this turn isn't in `game.words` yet (that map covers the rack,
    // the board and the move log), so fall back to its authored entry.
    const info = infoWord ? (game.words[infoWord] ?? SENTENCE_TILES_FREE_WORDS.find((f) => f.word === infoWord) ?? null) : null;
    // Ended games say so in a popup; it waits for any open verdict (the final play's ruling) to close first.
    const showGameOver = SENTENCE_TILES_ENDED_STATUSES.has(game.status) && !gameOverClosed && !openVerdict;

    const forfeit = forfeitMove(game);
    const canPass = canMove && game.status !== "draft";

    return (
        // Every tile (board, rack, Grammar tray) reads its pinyin from here — TileFace.
        <TilePinyinProvider words={game.words}>
            <NodePage
                // No title (owner, 2026-12-08): the scores stand in its place.
                title=""
                headerLeadingContent={<HeaderScores you={game.you.score} opponent={game.opponent.score} />}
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
                        <ChatButton unread={chatUnread} onClick={() => setChatOpen(true)} />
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
                {/* The board, with the turn counter floating over its top-right corner. The board's
                    edges are masked to a fade, so the fraction sits on paper, not on a tile. */}
                <Box className="sentence-tiles-play-area" sx={{ position: "relative", flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
                    <SentenceTilesBoard
                        ref={boardRef}
                        board={game.board}
                        pending={pending}
                        committedFace={committedFace}
                        pendingFace={UNSENT_FACE}
                        selectedCell={selectedCell}
                        onCellTap={onCellTap}
                        cellPx={CELL_PX}
                        pendingDraggable={canMove && !exchanging}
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
                            {/* The Reader's More Info key (owner, 2026-12-09): the word's full eip, at the strip's right edge. */}
                            <ReaderMoreInfoKey size="compact" onClick={() => { void wordEip.openWord(infoWord); }} />
                        </>
                    )}
                </Box>

                {/* ── Rack: RACK_ROWS rows of slots on coloured POS bands (RackZones) ── */}
                {live && (
                    <Box ref={rackRef} className="sentence-tiles-rack" sx={{ margin: "10px 12px 4px" }}>
                        <RackZones
                            rows={rackRows}
                            renderSlot={(t) => pendingIds.has(t.id) ? (
                                <Box
                                    key={t.id}
                                    className="sentence-tiles-rack__empty-slot"
                                    // setRackSlotHover finds the slot by this id while its tile is dragged back.
                                    data-slot-id={t.id}
                                    sx={{
                                        width: rackTilePx,
                                        height: rackTilePx,
                                        flexShrink: 0,
                                        borderRadius: `${TILE_RADIUS_PX}px`,
                                        // The board's drop-target look exactly (the ink ring alone, no fill), so "it lands here" reads the same on both.
                                        "&[data-drop-target='on']": { outline: `2px solid ${COLORS.onSurface}`, outlineOffset: "-2px" },
                                    }}
                                />
                            ) : (
                                <Box
                                    key={t.id}
                                    className={`sentence-tiles-rack__slot${leavingIds.has(t.id) ? " sentence-tiles-rack__slot--leaving" : arrivingIds.has(t.id) ? " sentence-tiles-rack__slot--arriving" : ""}`}
                                    style={motionOrder.has(t.id) ? { animationDelay: `${SWAP_STAGGER_MS * (motionOrder.get(t.id) ?? 0)}ms` } : undefined}
                                    sx={rackSlotMotionSx}
                                >
                                <DraggableRackTile
                                    tileId={t.id}
                                    word={t.word}
                                    sizePx={rackTilePx}
                                    // Rack tiles are unsent tiles: your hue's strongest shade; a swap pick turns red.
                                    face={exchangeIds.has(t.id) ? SWAP_PICK_FACE : UNSENT_FACE}
                                    // Selection is the ring alone (the design tray's pick ring), never a fill change.
                                    selected={selectedId === t.id || exchangeIds.has(t.id)}
                                    draggable={canMove && !exchanging}
                                    onTap={onRackTap}
                                    onHover={onTileHover}
                                    onDrop={onTileDrop}
                                />
                                </Box>
                            )}
                        />
                    </Box>
                )}

                {/* ── Actions (Pass and the forfeit live in the header). Always reserved: when you
                    can't play, the same row holds the waiting status instead (owner, 2026-12-09). ── */}
                <Box
                    className="sentence-tiles-actions"
                    sx={{ flexShrink: 0, minHeight: PILL_BUTTON_HEIGHT_PX, display: "flex", alignItems: "center", justifyContent: "center", flexWrap: "wrap", gap: "8px", padding: "10px 16px" }}
                >
                    {!(live && game.isYourTurn) ? (
                        <Typography className="sentence-tiles-actions__status" sx={{ ...mutedTextSx, padding: 0, textAlign: "center" }}>
                            {waitingMessage(game)}
                        </Typography>
                    ) : !exchanging ? (
                        // Keyed per mode so each switch remounts the group and replays its entrance (SWAP_ANIM).
                        <Box key="actions-normal" className="sentence-tiles-actions__group sentence-tiles-actions__group--normal" sx={actionGroupSx(reduceMotion)}>
                            <Button
                                className="sentence-tiles-actions__play"
                                disabled={!canMove || pending.length === 0}
                                onClick={onPlay}
                                aria-label={busy ? "Judging…" : "Play"}
                                sx={{ ...pillButtonSx(TILES_HUE.mid), position: "relative" }}
                            >
                                {/* While judging, "Play" stays in the layout (hidden) so the button keeps its
                                    width — the longer "Judging…" grew it and wrapped the row — and a
                                    spinner sits over it instead. */}
                                <Box component="span" sx={{ visibility: busy ? "hidden" : "visible" }}>Play</Box>
                                {busy && (
                                    <CircularProgress
                                        className="sentence-tiles-actions__play-spinner"
                                        size={16}
                                        thickness={5}
                                        sx={{ position: "absolute", color: COLORS.onSurface }}
                                    />
                                )}
                            </Button>
                            <Button className="sentence-tiles-actions__recall" disabled={busy || pending.length === 0} onClick={() => setPending([])} sx={pillButtonSx(COLORS.white)}>Recall</Button>
                            {/* One FREE swap per turn (it doesn't use the turn); greyed once used. The
                                "1/1" → "0/1" count tells the player it's a per-turn allowance. */}
                            <Button
                                className="sentence-tiles-actions__swap"
                                disabled={!canMove || game.freeSwapUsed}
                                onClick={() => { setPending([]); setSelectedId(null); setExchanging(true); }}
                                // Compact: the count adds width, so the pill's side padding drops from 16px to 12px.
                                sx={{ ...pillButtonSx(COLORS.white), px: "12px" }}
                            >
                                {/* The allowance reads before the label: micro-sized grey numbers, tightly
                                    tracked, 2px from the label. */}
                                <Box
                                    component="span"
                                    className="sentence-tiles-actions__swap-count"
                                    sx={{ fontSize: SIZE.micro, fontWeight: WEIGHT.semibold, color: COLORS.textSecondary, fontVariantNumeric: "tabular-nums", letterSpacing: "-0.04em", marginRight: "2px" }}
                                >
                                    {game.freeSwapUsed ? 0 : 1}/1
                                </Box>
                                Swap
                            </Button>
                            <Button
                                className="sentence-tiles-actions__grammar"
                                disabled={!canMove}
                                aria-haspopup="menu"
                                aria-expanded={!!grammarAnchor}
                                onClick={(e) => setGrammarAnchor(grammarAnchor ? null : e.currentTarget)}
                                sx={pillButtonSx(grammarAnchor ? TILES_HUE.tint : COLORS.white)}
                            >
                                Free
                            </Button>
                        </Box>
                    ) : (
                        <Box key="actions-swap" className="sentence-tiles-actions__group sentence-tiles-actions__group--swap" sx={actionGroupSx(reduceMotion)}>
                            <Button className="sentence-tiles-actions__swap-confirm" disabled={!canMove || exchangeIds.size === 0} onClick={onExchange} sx={pillButtonSx(TILES_HUE.mid)}>
                                Swap {exchangeIds.size || ""}
                            </Button>
                            <Button className="sentence-tiles-actions__swap-cancel" onClick={() => { setExchanging(false); setExchangeIds(new Set()); }} sx={pillButtonSx(COLORS.white)}>Cancel</Button>
                        </Box>
                    )}
                </Box>

                {grammarAnchor && canMove && !exchanging && (
                    <GrammarTray
                        anchor={grammarAnchor}
                        onPick={spawnFreeTile}
                        onClose={closeGrammar}
                        onDragHover={onFreeDragHover}
                        onDragDrop={onFreeDragDrop}
                        dragSizePx={CELL_PX}
                        dragFace={UNSENT_FACE}
                    />
                )}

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
/**
 * The header's Chat button (§ "Chat"): the bare chat glyph, with a dot in the opponent's hue
 * while their newest message is unread on this device (useChatUnread).
 */
function ChatButton({ unread, onClick }: { unread: boolean; onClick: () => void }) {
    return (
        <Box className="sentence-tiles-header__chat-wrap" sx={{ position: "relative", display: "flex" }}>
            <HeaderIconButton
                className="sentence-tiles-header__chat"
                icon="chat_bubble"
                label={unread ? "Chat, new message" : "Chat"}
                onClick={onClick}
            />
            {unread && (
                <Box
                    className="sentence-tiles-header__chat-dot"
                    aria-hidden
                    sx={{
                        position: "absolute",
                        top: -2,
                        right: -3,
                        width: 9,
                        height: 9,
                        borderRadius: "50%",
                        backgroundColor: PLAYER_HUE.opponent.mark,
                        boxShadow: `0 0 0 1.5px ${COLORS.background}`,
                        pointerEvents: "none",
                    }}
                />
            )}
        </Box>
    );
}

function HeaderScores({ you, opponent }: { you: number; opponent: number }) {
    return (
        <Box className="sentence-tiles-scores" aria-label={`Score: you ${you}, opponent ${opponent}`} sx={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <ScorePill className="sentence-tiles-scores__value--you" score={you} tint={PLAYER_HUE.you.tint} />
            <Box className="sentence-tiles-scores__divider" sx={{ width: "1px", alignSelf: "stretch", minHeight: 22, backgroundColor: COLORS.border }} />
            <ScorePill className="sentence-tiles-scores__value--opponent" score={opponent} tint={PLAYER_HUE.opponent.tint} />
        </Box>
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
                fontSize: SIZE.title,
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
    const name = playerName(g.opponent);
    if (g.status === "pending" && g.youAreChallenger) return `Waiting for ${name} to accept…`;
    return `Waiting for ${name} to play…`;
}

/** The header flag's move for this game state (null = nothing to forfeit). */
function forfeitMove(g: SentenceTilesGameView): { move: Exclude<SentenceTilesSimpleMove, "pass">; label: string } | null {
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
