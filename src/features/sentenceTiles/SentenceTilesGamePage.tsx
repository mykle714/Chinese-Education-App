import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { navigateBackOr } from "../../utils/navigateBack";
import { Box, Button, Typography } from "@mui/material";
import NodePage from "../../components/NodePage";
import { HeaderIconButton } from "../../components/PageHeader";
import ForeignText from "../../components/ForeignText";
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
    SENTENCE_TILES_MAX_REJECTED_PER_TURN,
    SENTENCE_TILES_RACK_SIZE,
} from "../../../server/contracts/sentenceTiles";
import type {
    SentenceTilesBoardTile,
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
import SentenceTilesMoveLog from "./SentenceTilesMoveLog";
import SentenceTilesVerdictPopup from "./SentenceTilesVerdictPopup";
import { useGameHeartbeat } from "./useGameHeartbeat";
import { useDiscardDraftOnLeave } from "./useDiscardDraftOnLeave";
import { TILES_HUE, TILE_RADIUS_PX, mutedTextSx, pillButtonSx, playerName } from "./sentenceTilesStyles";

/**
 * SentenceTilesGamePage — `/sentence-tiles/:gameId`, one game (docs/SENTENCE_TILES_GAME.md § "Pages").
 *
 * A FOOTERLESS node page (NodePage `footerless`: content runs to the screen's bottom edge; the
 * page's scrollbar is hidden). The header carries Pass and the forfeit action (Resign /
 * Decline / Withdraw by state; a second tap confirms). Top to bottom: the two scores centred
 * either side of a divider, a short state line (only when there is a state to name: waiting,
 * challenged, over) and the last move's outcome, the board, the info strip for the tapped
 * word, the rack, Play / Recall / Swap, the move log, and the quota line at the bottom.
 *
 * ── Placing tiles ──
 * DRAG a rack tile onto an empty square (DraggableRackTile, acp's pickup look); the board
 * lights the square under it. A tap still works as a fallback: tap a rack tile to select it,
 * then tap an empty square. The fourth action button, **Grammar**, raises GrammarTray: tap a free
 * grammar word (SENTENCE_TILES_FREE_WORDS) and it lands on the free square nearest the middle of
 * the visible board (spawnFreeTile). Every unsent tile, rack or free, can be DRAGGED to another
 * free square (DraggableBoardTile), or dragged back onto the RACK to take it off the board: a
 * rack tile returns to its slot, a free tile is gone (the slot it would return to is outlined while it is held over the rack).
 * Tapping a tile, unsent or committed, shows its pinyin and meaning. Nothing reaches the server until **Play**: the
 * server rebuilds the line from tile ids + free words and judges it. The line direction is
 * inferred from the placed tiles (see inferDirection).
 *
 * ── The verdict popup ──
 * The judge's ruling on a line you send (accepted or rejected) opens as SentenceTilesVerdictPopup,
 * not a banner. Close dismisses it; tapping a judged row of the move log reopens any verdict —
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

type Banner = { tone: "good" | "bad" | "info"; text: string };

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
    const [banner, setBanner] = useState<Banner | null>(null);
    /** The verdict popup on screen, or null. */
    const [openVerdict, setOpenVerdict] = useState<SentenceTilesVerdictView | null>(null);
    /** The move-log row whose verdict is being fetched. */
    const [loadingVerdictMoveId, setLoadingVerdictMoveId] = useState<number | null>(null);
    /** Verdicts already fetched (or returned by a play), by move id. Immutable, so never refetched. */
    const verdictCache = useRef(new Map<number, SentenceTilesVerdictView>());
    const [busy, setBusy] = useState(false);
    const [confirming, setConfirming] = useState<SentenceTilesSimpleMove | null>(null);
    /** The Grammar button while its tray is open (the tray's anchor), else null. */
    const [grammarAnchor, setGrammarAnchor] = useState<HTMLElement | null>(null);
    const closeGrammar = useCallback(() => setGrammarAnchor(null), []);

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
    useGameHeartbeat(game?.id, game?.version, live, busy, (next) => {
        adopt(next);
        if (next.isYourTurn) setBanner({ tone: "info", text: lastMoveSummary(next) ?? "Your turn." });
    });

    const pendingIds = useMemo(() => new Set(pending.flatMap((p) => (p.tileId === null ? [] : [p.tileId]))), [pending]);
    // The rack keeps every tile's SLOT: a tile placed this turn leaves an empty spot rather than
    // letting its neighbours close up. The server refills slots in place after a play or swap
    // (server/services/sentenceTiles/bag.ts → refillInPlace, from the same POS bag), so kept tiles never move.
    const rack = useMemo(() => game?.rack ?? [], [game]);
    const rackRows = useMemo(() => rackZoneRows(rack, perRow), [rack, perRow]);
    const rackTilePx = rackZoneTilePx(rackRows, rackWidth, RACK_TILE_MAX_PX);
    const lastPlayTurn = useMemo(() => {
        const plays = (game?.moves ?? []).filter((m) => m.kind === "play");
        return plays.length ? plays[plays.length - 1].turnNumber : 0;
    }, [game]);

    const canMove = !!game && live && game.isYourTurn && !busy;

    // Leaving your draft (no opening played) scraps it. Disarmed while a move is in flight.
    useDiscardDraftOnLeave(game && game.status === "draft" && game.youAreChallenger && !busy ? game.id : null);

    const onCellTap = useCallback((row: number, col: number) => {
        if (!game) return;
        // Unsent tiles handle their own taps (DraggableBoardTile → onPendingTap), so a tap here
        // is on a committed tile or an empty square.
        const onBoard = game.board.find((t) => t.row === row && t.col === col);
        if (onBoard) { setInfoWord(onBoard.word); return; }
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
        return true;
    }, [dropTargetAt, clearBoardHover, overRack, setRackSlotHover]);

    /** A tap on an unsent tile shows its word in the info strip, like any other tile. */
    const onPendingTap = useCallback((row: number, col: number) => {
        const tile = dropStateRef.current.pending.find((t) => t.row === row && t.col === col);
        if (tile) setInfoWord(tile.word);
    }, []);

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
        if (!best) { setBanner({ tone: "bad", text: "The board is full." }); return; }
        const cell = best;
        setPending((prev) => [...prev, { tileId: null, word, row: cell.row, col: cell.col }]);
        setInfoWord(word);
    }, []);

    const onRackTap = useCallback((id: number, word: string) => {
        setInfoWord(word);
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
     * Run one move call; adopt its state and show its outcome: a judged play opens the verdict
     * popup (and clears the banner); any other move describes itself in the banner.
     */
    const runMove = useCallback(async (call: () => Promise<SentenceTilesMoveResponse>, describe: (r: SentenceTilesMoveResponse) => Banner | null) => {
        setBusy(true);
        setConfirming(null);
        try {
            const res = await call();
            adopt(res.game);
            setBanner(describe(res));
            if (res.verdict) {
                verdictCache.current.set(res.verdict.moveId, res.verdict);
                setOpenVerdict(res.verdict);
            }
            return res;
        } catch (err) {
            setBanner({ tone: "bad", text: sentenceTilesErrorMessage(err) });
            return null;
        } finally {
            setBusy(false);
        }
    }, [adopt]);

    const onPlay = useCallback(async () => {
        if (!game || pending.length === 0) return;
        const res = await runMove(
            () => playSentenceTiles(
                game.id,
                // A free grammar tile goes as its word (the server checks it against its own list).
                pending.map(({ tileId, word, row, col }) => (tileId === null ? { freeWord: word, row, col } : { tileId, row, col })),
                inferDirection(pending, game.board),
            ),
            // The verdict popup carries the outcome; a banner only if the response somehow lacks one.
            (r) => r.verdict ? null
                : r.outcome === "accepted" ? { tone: "good", text: "Accepted." } : { tone: "bad", text: "Not a sentence." },
        );
        if (res?.outcome === "accepted") setPending([]);
    }, [game, pending, runMove]);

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
            setBanner({ tone: "bad", text: sentenceTilesErrorMessage(err, "Couldn't load that verdict.") });
        } finally {
            setLoadingVerdictMoveId(null);
        }
    }, [game]);

    const onExchange = useCallback(async () => {
        if (!game || exchangeIds.size === 0) return;
        const res = await runMove(
            () => exchangeSentenceTiles(game.id, [...exchangeIds]),
            () => ({ tone: "info", text: `Swapped ${exchangeIds.size} tile${exchangeIds.size === 1 ? "" : "s"}.` }),
        );
        if (res) { setExchanging(false); setExchangeIds(new Set()); }
    }, [game, exchangeIds, runMove]);

    const onSimple = useCallback(async (move: SentenceTilesSimpleMove) => {
        if (!game) return;
        // pass is cheap to undo-by-playing; the rest end the game, so they take a second tap.
        if (move !== "pass" && confirming !== move) { setConfirming(move); return; }
        setPending([]);
        if (move === "cancel" && game.status === "draft") {
            // Withdrawing a draft leaves nothing behind: leaving the page discards it
            // (useDiscardDraftOnLeave), so withdraw is just "leave".
            setConfirming(null);
            goBack();
            return;
        }
        await runMove(() => sentenceTilesSimpleMove(game.id, move), () => ({ tone: "info", text: SIMPLE_MOVE_DONE[move] }));
    }, [game, confirming, runMove, goBack]);

    if (loadError) {
        return <NodePage title="Sentence Tiles" contentClassName="sentence-tiles-game-root" onBack={goBack}><Typography sx={mutedTextSx}>{loadError}</Typography></NodePage>;
    }
    if (!game) {
        return <NodePage title="Sentence Tiles" contentClassName="sentence-tiles-game-root" onBack={goBack}><Typography sx={mutedTextSx}>Loading…</Typography></NodePage>;
    }

    // A free grammar word placed this turn isn't in `game.words` yet (that map covers the rack,
    // the board and the move log), so fall back to its authored entry.
    const info = infoWord ? (game.words[infoWord] ?? SENTENCE_TILES_FREE_WORDS.find((f) => f.word === infoWord) ?? null) : null;
    const status = statusBanner(game);

    const forfeit = forfeitMove(game);
    const canPass = canMove && game.status !== "draft";

    return (
        // Every tile (board, rack, Grammar tray) reads its pinyin from here — TileFace.
        <TilePinyinProvider words={game.words}>
            <NodePage
                title={`vs ${playerName(game.opponent)}`}
                onBack={goBack}
                contentClassName="sentence-tiles-game-root"
                horizontalPan
                footerless
                hideScrollbar
                headerExtraActions={live && (
                    <>
                        {canPass && (
                            <HeaderIconButton className="sentence-tiles-header__pass" icon="skip_next" label="Pass" onClick={() => onSimple("pass")} />
                        )}
                        {forfeit && (
                            <HeaderIconButton
                                className={`sentence-tiles-header__${forfeit.move}`}
                                icon="flag"
                                label={confirming === forfeit.move ? `Tap again to ${forfeit.label.toLowerCase()}` : forfeit.label}
                                // Armed (first tap): the flag fills in, and the banner says what a second tap does.
                                fill={confirming === forfeit.move ? 1 : 0}
                                disabled={busy}
                                onClick={() => onSimple(forfeit.move)}
                            />
                        )}
                    </>
                )}
            >
                {/* ── Scores: two equal columns, each centred, either side of a divider ── */}
                <Box className="sentence-tiles-scores" sx={{ display: "flex", alignItems: "stretch", justifyContent: "center", padding: "6px 16px 12px" }}>
                    <Score label="You" score={game.you.score} />
                    <Box className="sentence-tiles-scores__divider" sx={{ width: "1px", backgroundColor: COLORS.border, margin: "0 12px" }} />
                    <Score label={playerName(game.opponent)} score={game.opponent.score} />
                </Box>

                {/* ── State + last verdict ── */}
                {(status || banner || confirming) && (
                    <Box className="sentence-tiles-banners" sx={{ padding: "0 16px 10px", display: "flex", flexDirection: "column", alignItems: "center", gap: "6px" }}>
                        {status && (
                            <Typography className="sentence-tiles-status" sx={{ fontFamily: FONTS.sans, fontSize: SIZE.body, fontWeight: WEIGHT.semibold, color: COLORS.onSurface, textAlign: "center" }}>
                                {status}
                            </Typography>
                        )}
                        {confirming && confirming !== "pass" && (
                            <Typography className="sentence-tiles-banner sentence-tiles-banner--confirm" sx={bannerSx("bad")}>
                                Tap the flag again to {SIMPLE_MOVE_VERB[confirming]}.
                            </Typography>
                        )}
                        {banner && !confirming && (
                            <Typography className={`sentence-tiles-banner sentence-tiles-banner--${banner.tone}`} sx={bannerSx(banner.tone)}>
                                {banner.text}
                            </Typography>
                        )}
                    </Box>
                )}

                <SentenceTilesBoard
                    ref={boardRef}
                    board={game.board}
                    pending={pending}
                    lastPlayTurn={lastPlayTurn}
                    onCellTap={onCellTap}
                    cellPx={CELL_PX}
                    pendingDraggable={canMove && !exchanging}
                    onPendingTap={onPendingTap}
                    onPendingHover={onPendingHover}
                    onPendingDrop={onPendingDrop}
                />

                {/* ── The tapped word ── */}
                <Box className="sentence-tiles-info" sx={{ minHeight: 52, padding: "10px 16px 0", display: "flex", alignItems: "center", gap: "12px" }}>
                    {infoWord && (
                        <>
                            <ForeignText className="sentence-tiles-info__word" text={infoWord} pronunciation={info?.pinyin || undefined} size="sm" />
                            <Typography sx={{ minWidth: 0, fontFamily: FONTS.sans, fontSize: SIZE.body, color: COLORS.onSurface }}>{info?.definition || "—"}</Typography>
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
                                        // The board's drop-target look exactly (moss MID + ink ring), so "it lands here" reads the same on both.
                                        "&[data-drop-target='on']": { backgroundColor: TILES_HUE.mid, outline: `2px solid ${COLORS.onSurface}`, outlineOffset: "-2px" },
                                    }}
                                />
                            ) : (
                                <DraggableRackTile
                                    key={t.id}
                                    tileId={t.id}
                                    word={t.word}
                                    sizePx={rackTilePx}
                                    face={exchangeIds.has(t.id) ? COLORS.redTint : selectedId === t.id ? TILES_HUE.mid : undefined}
                                    // The moss fill alone marks the selected tile; exchange picks keep the ink ring on their red tint.
                                    selected={exchangeIds.has(t.id)}
                                    draggable={canMove && !exchanging}
                                    onTap={onRackTap}
                                    onHover={onTileHover}
                                    onDrop={onTileDrop}
                                />
                            )}
                        />
                    </Box>
                )}

                {/* ── Actions (Pass and the forfeit live in the header) ── */}
                {live && game.isYourTurn && (
                    <Box className="sentence-tiles-actions" sx={{ display: "flex", justifyContent: "center", flexWrap: "wrap", gap: "8px", padding: "10px 16px" }}>
                        {!exchanging ? (
                            <>
                                <Button className="sentence-tiles-actions__play" disabled={!canMove || pending.length === 0} onClick={onPlay} sx={pillButtonSx(TILES_HUE.mid)}>
                                    {busy ? "Judging…" : "Play"}
                                </Button>
                                <Button className="sentence-tiles-actions__recall" disabled={busy || pending.length === 0} onClick={() => setPending([])} sx={pillButtonSx(COLORS.white)}>Recall</Button>
                                <Button className="sentence-tiles-actions__swap" disabled={!canMove} onClick={() => { setPending([]); setSelectedId(null); setExchanging(true); }} sx={pillButtonSx(COLORS.white)}>Swap</Button>
                                <Button
                                    className="sentence-tiles-actions__grammar"
                                    disabled={!canMove}
                                    aria-haspopup="menu"
                                    aria-expanded={!!grammarAnchor}
                                    onClick={(e) => setGrammarAnchor(grammarAnchor ? null : e.currentTarget)}
                                    sx={pillButtonSx(grammarAnchor ? TILES_HUE.tint : COLORS.white)}
                                >
                                    Grammar
                                </Button>
                            </>
                        ) : (
                            <>
                                <Button className="sentence-tiles-actions__swap-confirm" disabled={!canMove || exchangeIds.size === 0} onClick={onExchange} sx={pillButtonSx(TILES_HUE.mid)}>
                                    Swap {exchangeIds.size || ""}
                                </Button>
                                <Button className="sentence-tiles-actions__swap-cancel" onClick={() => { setExchanging(false); setExchangeIds(new Set()); }} sx={pillButtonSx(COLORS.white)}>Cancel</Button>
                            </>
                        )}
                    </Box>
                )}

                {grammarAnchor && canMove && !exchanging && (
                    <GrammarTray anchor={grammarAnchor} onPick={spawnFreeTile} onClose={closeGrammar} />
                )}

                <SentenceTilesMoveLog game={game} onOpenVerdict={onOpenVerdict} loadingMoveId={loadingVerdictMoveId} />

                {openVerdict && (
                    <SentenceTilesVerdictPopup
                        verdict={openVerdict}
                        byYou={openVerdict.userId === game.you.userId}
                        opponentLabel={playerName(game.opponent)}
                        onClose={() => setOpenVerdict(null)}
                    />
                )}

                {/* ── Quota line: the last thing on the page, down at the screen's bottom edge ── */}
                <Typography
                    className="sentence-tiles-judge-usage"
                    sx={{
                        marginTop: "auto",
                        padding: `16px 16px calc(10px + ${SAFE_BOTTOM})`,
                        textAlign: "center",
                        fontFamily: FONTS.sans,
                        fontSize: SIZE.caption,
                        color: COLORS.textSecondary,
                    }}
                >
                    Turn {Math.min(game.turnNumber, game.turnLimit)} of {game.turnLimit} · New-line checks today {game.judgeUsedToday}/{SENTENCE_TILES_DAILY_JUDGE_LIMIT}
                    {live && game.isYourTurn && ` · rejected ${game.rejectedThisTurn}/${SENTENCE_TILES_MAX_REJECTED_PER_TURN}`}
                </Typography>
            </NodePage>
        </TilePinyinProvider>
    );
}

// ── Pieces ────────────────────────────────────────────────────────────────────

function Score({ label, score }: { label: string; score: number }) {
    // Fixed width so both columns are the same size and the divider sits at the true centre.
    return (
        <Box className="sentence-tiles-scores__side" sx={{ width: 120, display: "flex", flexDirection: "column", alignItems: "center" }}>
            <Typography className="sentence-tiles-scores__name" sx={{ maxWidth: "100%", fontFamily: FONTS.sans, fontSize: SIZE.caption, color: COLORS.textSecondary, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{label}</Typography>
            <Typography className="sentence-tiles-scores__value" sx={{ fontFamily: FONTS.sans, fontSize: SIZE.title, fontWeight: WEIGHT.semibold, color: COLORS.onSurface, fontVariantNumeric: "tabular-nums", lineHeight: 1.1 }}>{score}</Typography>
        </Box>
    );
}

function bannerSx(tone: Banner["tone"]) {
    return {
        alignSelf: "stretch",
        fontFamily: FONTS.sans,
        fontSize: SIZE.body,
        color: tone === "bad" ? COLORS.dangerInk : tone === "good" ? COLORS.successInk : COLORS.onSurface,
        backgroundColor: tone === "bad" ? COLORS.redTint : tone === "good" ? COLORS.grnTint : TILES_HUE.tint,
        border: `1px solid ${COLORS.border}`,
        borderRadius: "10px",
        padding: "8px 12px",
    } as const;
}

/** The header flag's move for this game state (null = nothing to forfeit). */
function forfeitMove(g: SentenceTilesGameView): { move: SentenceTilesSimpleMove; label: string } | null {
    if (g.status === "active") return { move: "resign", label: "Resign" };
    if (g.status === "pending" && !g.youAreChallenger) return { move: "decline", label: "Decline" };
    if ((g.status === "draft" || g.status === "pending") && g.youAreChallenger) return { move: "cancel", label: "Withdraw" };
    return null;
}

const SIMPLE_MOVE_VERB: Record<SentenceTilesSimpleMove, string> = {
    pass: "pass",
    resign: "resign",
    decline: "decline",
    cancel: "withdraw the challenge",
};

const SIMPLE_MOVE_DONE: Record<SentenceTilesSimpleMove, string> = {
    pass: "You passed.",
    resign: "You resigned.",
    decline: "Challenge declined.",
    cancel: "Challenge withdrawn.",
};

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

/**
 * The state line — only when there is a state to NAME; no how-to text (user call 2026-11-22).
 * A draft or an active game has none: the scores' turn dot already says whose move it is.
 */
function statusBanner(g: SentenceTilesGameView): string | null {
    const them = playerName(g.opponent);
    switch (g.status) {
        case "draft": return null;
        case "pending": return g.youAreChallenger ? `Waiting for ${them} to accept.` : `${them} challenged you.`;
        case "active": return null;
        case "declined": return `${them} declined.`;
        case "cancelled": return "This challenge was withdrawn.";
        case "finished":
            if (!g.winnerId) return "Game over — a draw.";
            return g.winnerId === g.you.userId ? "Game over — you won!" : `Game over — ${them} won.`;
    }
}

/** "They played 我 喜欢 你 (+9)." — the opponent's latest move, for the heartbeat banner. */
function lastMoveSummary(g: SentenceTilesGameView): string | null {
    const last = [...g.moves].reverse().find((m) => m.kind !== "rejected");
    if (!last || last.userId === g.you.userId) return null;
    const them = playerName(g.opponent);
    switch (last.kind) {
        case "play": return `${them} played ${(last.lineWords ?? []).join("")} (+${last.points}). Your turn.`;
        case "exchange": return `${them} swapped ${last.tileCount} tiles. Your turn.`;
        case "pass": return `${them} passed. Your turn.`;
        default: return null;
    }
}

export default SentenceTilesGamePage;
