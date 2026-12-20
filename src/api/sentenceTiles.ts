/**
 * sentenceTiles.ts — the client's typed calls against /api/sentenceTiles/*
 * (docs/SENTENCE_TILES_GAME.md § "Endpoints").
 *
 * Types come straight from server/contracts/sentenceTiles.ts (one shared contract, no mirror).
 * Per docs/FRONTEND_LAYERING.md § 3.2 none of these take a `token`: they go through
 * src/api/http.ts, which resolves the Authorization header at call time.
 *
 * Every call sends the device's IANA timezone (`tz`) so the server counts AI judge calls
 * against the player's own local day.
 */
import { apiDelete, apiGet, apiPost } from "./http";
import type {
    SentenceTilesChatResponse,
    SentenceTilesDirection,
    SentenceTilesGameView,
    SentenceTilesListResponse,
    SentenceTilesLookupResponse,
    SentenceTilesMatchResponse,
    SentenceTilesMoveResponse,
    SentenceTilesPlacement,
    SentenceTilesSegmentResponse,
    SentenceTilesSuggestResponse,
    SentenceTilesVerdictView,
} from "../../server/contracts/sentenceTiles";

const BASE = "/api/sentenceTiles/games";

/** The device's IANA zone, or undefined when the runtime can't say. */
function deviceTz(): string | undefined {
    try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch {
        return undefined;
    }
}

export function fetchSentenceTilesGames(): Promise<SentenceTilesListResponse> {
    return apiGet<SentenceTilesListResponse>(BASE);
}

export function createSentenceTilesGame(opponentId: string): Promise<SentenceTilesGameView> {
    return apiPost<SentenceTilesGameView>(BASE, { opponentId, tz: deviceTz() });
}

/** "vs Strangers": join an open game at your level, or start one (SentenceTilesService.matchStranger). */
export function matchSentenceTilesStranger(): Promise<SentenceTilesMatchResponse> {
    return apiPost<SentenceTilesMatchResponse>("/api/sentenceTiles/match", { tz: deviceTz() });
}

/** Solo: your game in progress, or a new one (SentenceTilesService.startSolo). */
export function startSentenceTilesSolo(): Promise<SentenceTilesGameView> {
    return apiPost<SentenceTilesGameView>("/api/sentenceTiles/solo", { tz: deviceTz() });
}

/** Solo's AI button: a line both judges already accepted, not played. Takes one daily check. */
export function suggestSentenceTilesLine(gameId: string): Promise<SentenceTilesSuggestResponse> {
    return apiPost<SentenceTilesSuggestResponse>(`${BASE}/${gameId}/suggest`, { tz: deviceTz() });
}

export function fetchSentenceTilesGame(gameId: string): Promise<SentenceTilesGameView> {
    return apiGet<SentenceTilesGameView>(`${BASE}/${gameId}`, { params: { tz: deviceTz() } });
}

/**
 * The heartbeat: has the game moved past `version`, or its chat past message `chatSince`?
 * Resolves to the new state, or null when the server answers 204 (unchanged) — http.ts parses
 * an empty body as null. A chat message does not bump `version` (§ "Chat"), hence the pair.
 */
export function pollSentenceTilesGame(gameId: string, version: number, chatSince: number): Promise<SentenceTilesGameView | null> {
    return apiGet<SentenceTilesGameView | null>(`${BASE}/${gameId}`, { params: { since: version, chatSince, tz: deviceTz() } });
}

/** Post a chat message (§ "Chat"); resolves to the whole thread. */
export function sendSentenceTilesMessage(gameId: string, body: string): Promise<SentenceTilesChatResponse> {
    return apiPost<SentenceTilesChatResponse>(`${BASE}/${gameId}/messages`, { body });
}

export function playSentenceTiles(
    gameId: string,
    placements: SentenceTilesPlacement[],
    direction: SentenceTilesDirection,
): Promise<SentenceTilesMoveResponse> {
    return apiPost<SentenceTilesMoveResponse>(`${BASE}/${gameId}/play`, { placements, direction, tz: deviceTz() });
}

/** The quick dictionary: one page of results for English, pinyin or Chinese, each with its price. */
export function lookupSentenceTilesWords(term: string, page: number): Promise<SentenceTilesLookupResponse> {
    return apiGet<SentenceTilesLookupResponse>("/api/sentenceTiles/words", { params: { term, page } });
}

/** The sentence box: typed text split into tile words (gsa), each with its price. */
export function segmentSentenceTilesText(text: string): Promise<SentenceTilesSegmentResponse> {
    return apiGet<SentenceTilesSegmentResponse>("/api/sentenceTiles/segment", { params: { text } });
}

/** One judged move's verdict popup, reopened from the moves log (plays, and your own rejections). */
export function fetchSentenceTilesMoveVerdict(gameId: string, moveId: number): Promise<SentenceTilesVerdictView> {
    return apiGet<SentenceTilesVerdictView>(`${BASE}/${gameId}/moves/${moveId}/verdict`);
}

/** The body-less moves. `finish` is solo only: call the game done. */
export type SentenceTilesSimpleMove = "pass" | "resign" | "decline" | "cancel" | "finish";

export function sentenceTilesSimpleMove(gameId: string, move: SentenceTilesSimpleMove): Promise<SentenceTilesMoveResponse> {
    return apiPost<SentenceTilesMoveResponse>(`${BASE}/${gameId}/${move}`, { tz: deviceTz() });
}

/**
 * Scrap your draft (a challenge with no opening move): fired blind when the challenger leaves
 * the game page (useDiscardDraftOnLeave). The server answers 204 whether or not anything was
 * deleted, so it is safe to fire twice. `keepalive` lets the pagehide copy outlive the tab.
 */
export function discardSentenceTilesDraft(gameId: string, opts: { keepalive?: boolean } = {}): Promise<void> {
    return apiDelete<void>(`${BASE}/${gameId}`, undefined, { keepalive: opts.keepalive });
}

/** The server's user-facing error message from a failed call, or a generic fallback. */
export function sentenceTilesErrorMessage(err: unknown, fallback = "Something went wrong. Please try again."): string {
    const data = (err as { response?: { data?: { error?: unknown } } })?.response?.data;
    return typeof data?.error === "string" ? data.error : fallback;
}
