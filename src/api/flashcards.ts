/**
 * flashcards.ts — the client's typed calls against `/api/flashcards/*`.
 *
 * WHY THIS MODULE EXISTS
 *
 * `POST /api/flashcards/mark` is the app's most consequential write: it appends to
 * a card's `typedMarkHistory`, which is the input to the whole utcm mastery
 * computation (docs/MASTERY_REWORK.md). It was hand-rolled at FIVE independent call
 * sites — the flp working loop, Bubble Match, Match Speed, Word Search, and the
 * Practice Writing button — each rebuilding the base URL, the Authorization header,
 * the credentials flag, and the request body from scratch.
 *
 * Five copies meant five chances to drift, and they HAD drifted: three sent an
 * `x-user-timezone` header and two did not. (That particular divergence turned out
 * to be harmless — no server code reads that header; see the note on
 * `markFlashcard` below.) The next divergence would not necessarily be harmless,
 * because a wrong `type` writes a mark into the wrong mastery track and there is no
 * validation that would catch it.
 *
 * Per docs/FRONTEND_LAYERING.md §3.2 these functions take NO `token`: they go
 * through src/api/http.ts, which reads the Authorization header at call time via
 * authHeader(). That keeps a caller's function identity stable across the ~15-minute
 * silent token refresh — the rule in CLAUDE.md.
 *
 * See docs/CORRECTNESS_AND_PERFORMANCE_REVIEW.md finding 3.
 */
import { apiGet, apiPost } from './http';
import type { MarkType, ReviewMark, VocabEntry } from '../types';
import type { CardsSeenToday, FLP_MARK_SURFACE } from '../../server/contracts/wire';
import { getBrowserTimezone } from '../utils/browserTimezone';
import type { FlpWorld } from '../../server/contracts/studyMode';

/**
 * Every surface that may record a mark. Add a case here when a new game starts
 * writing marks — the compiler then forces the call site to use a value the
 * `[MarkSuppressed]` log analysis already groups on.
 */
export type MarkSurface =
    | typeof FLP_MARK_SURFACE
    | "match-speed"
    | "memory-map"
    | "speed-reading"
    | "word-search"
    | "practice-writing"
    // The Reading Center's word swipe grid — deleted 2026-11-04 with the Centers; no
    // client sends it now, but rows already logged under it keep the value meaningful.
    | "reading-center"
    // The Writing Grid game, now played only as an flp game break
    // (docs/WRITING_PRACTICE_REWORK.md § 2).
    | "writing-grid"
    // Superposition (docs/SUPERPOSITION_GAME.md).
    | "superposition";

/** A single review mark. `mode` is flp-only — it caps the replacement card's category. */
export interface MarkFlashcardRequest {
    cardId: number;
    isCorrect: boolean;
    /** Which mastery track this mark lands in. See docs/MASTERY_REWORK.md. */
    type: MarkType;
    /**
     * Cards the caller already holds, so the server's replacement pick can avoid
     * them. The games pass `[]` — they don't use the returned replacement at all.
     */
    excludeIds?: number[];
    /**
     * flp working-loop only: the session's flp bar (server/contracts/studyMode.ts). A
     * reading session sends `reading` so its replacement card is chosen by the reading
     * bar, the bar its queue is built on. Omitted = core.
     */
    world?: FlpWorld;
    /**
     * flp working-loop only: the session's LEND SWITCH. True once the learner has run out
     * of off-cooldown cards and swiped past the flp's "new words next" card; the
     * replacement may then be a lent card. Omitted = no lending
     * (docs/DECK_TOWER.md § "Running out of ready cards").
     */
    lend?: boolean;
    /**
     * Which surface produced this mark.
     *
     * ONE server rule branches on it: once a card's core pbh reaches 6, know
     * (recognition/production) marks are recorded only from `"flp"`
     * (`FLP_MARK_SURFACE`, docs/MASTERY_REWORK.md § 6) — so a know-writing surface
     * that omits it has its marks dropped above the line. Otherwise diagnostic: the
     * suppressed-mark log (docs/FLASHCARD_REVIEW_HISTORY_IMPLEMENTATION.md § "Known consequence: cooled-tier marks") uses it to tell apart the
     * reasons a mark gets dropped: a card served by fill tier 4 (cooled cards on an
     * ordinary run — the collision we do NOT want and are measuring), versus a
     * round that deliberately ignores cooldown (§ 6.3 — intended).
     * Without it the log is one undifferentiated count and answers nothing.
     *
     * A UNION, not a free string: a typo in a
     * free-text field silently opens a new bucket in the log and the analysis quietly
     * under-counts the surface it was meant to measure. Nothing would ever fail.
     */
    surface?: MarkSurface;
    /**
     * REQUIRED for `type: "writing"` (docs/WRITING_PRACTICE_REWORK.md § 3a): the level
     * the word was written at and each character's result. The server fans the result
     * out onto the characters' own cards behind the anti-farming gate; `isCorrect`
     * should be every(perChar).
     */
    writing?: { level: number; perChar: boolean[] };
    /**
     * flp working-loop only: ask for the learner's unique cards seen today
     * (`cardsSeenToday` on the response, docs/DECK_TOWER.md § "Cards seen today"). The
     * browser's zone is sent, since the day turns at 04:00 local. The games leave it off,
     * so their marks skip the server's extra count query.
     */
    wantCardsSeenToday?: boolean;
    /**
     * Names this ONE review; send the same value on every retry of it (`newRequestId`,
     * src/utils/requestId.ts). The server then answers a retry whose original already
     * committed with the original response instead of writing a second mark
     * (docs/FLASHCARD_REVIEW_HISTORY_IMPLEMENTATION.md § "Retried marks are idempotent").
     * Only a caller that retries needs it; today that is the flp's `markCard`.
     */
    requestId?: string;
}

export interface MarkFlashcardResponse {
    /** The replacement card, or null when the caller sent no `mode`/none is available. */
    newCard: VocabEntry | null;
    /**
     * The server DECLINED to record this mark because the card's track had not
     * finished cooling down (docs/FLASHCARD_REVIEW_HISTORY_IMPLEMENTATION.md § "Cooldown is a hard next-markable-at" — cooldown is a hard
     * "next markable at"). Not an error: the review happened, it just did not
     * change any history, so `markTimestamp` is null and there is nothing to undo.
     *
     * Callers that only fire-and-forget (every game) can ignore this. Callers that
     * offer UNDO must check it — an undo keyed on a mark that was never written
     * would be rejected by the server and read to the user as a failure.
     */
    suppressed: boolean;
    /**
     * Server-assigned timestamp of the mark just written — the undo key. NULL when
     * `suppressed`, which is the only case where no mark exists to undo.
     */
    markTimestamp: string | null;
    /** Echoed back so undo reverts the same typed stream. */
    markType: MarkType;
    /**
     * Every mark this review pushed out of the 8-slot window, oldest first, so undo can
     * restore them. Up to two: a silently ACCELERATED review (2 correct in a row on the
     * track, then another correct) writes two marks — docs/MASTERY_REWORK.md § 6.
     */
    displacedMarks: ReviewMark[];
    /**
     * The learner's unique cards seen today, this mark included. Null unless the request
     * set `wantCardsSeenToday`, when the mark was suppressed (nothing changed), or when
     * the server's count failed (it never fails the mark).
     */
    cardsSeenToday: CardsSeenToday | null;
}

/**
 * Record one review mark.
 *
 * Note on `x-user-timezone`: three of the five original call sites sent this header
 * and two did not. It is NOT sent here, because no server code reads it — a grep for
 * the name across `server/` returns zero hits outside these client files. It was
 * dropped rather than standardized so the header does not read as load-bearing. The tz
 * that IS load-bearing travels in the body as `tz`, sent only with `wantCardsSeenToday`
 * (the day the cards-seen count belongs to turns at 04:00 local).
 */
export async function markFlashcard(
    request: MarkFlashcardRequest
): Promise<MarkFlashcardResponse> {
    const data = await apiPost<Partial<MarkFlashcardResponse>>('/api/flashcards/mark', {
        cardId: request.cardId,
        isCorrect: request.isCorrect,
        type: request.type,
        excludeIds: request.excludeIds ?? [],
        world: request.world,
        lend: request.lend,
        surface: request.surface,
        writing: request.writing,
        tz: request.wantCardsSeenToday ? getBrowserTimezone() : undefined,
        requestId: request.requestId,
    });

    // A SUPPRESSED mark is a legitimate success with no timestamp (see the field's
    // docs), so it is checked before the durability guard below — otherwise the
    // cooldown rule would surface to the user as "failed to save progress".
    const suppressed = data?.suppressed === true;

    // The mark is only durable if the server assigned it a timestamp; without one
    // there is nothing to undo against. The working loop treats this as a retryable
    // failure, so it must throw rather than return a half-formed result.
    if (!suppressed && !data?.markTimestamp) {
        throw new Error('Mark response missing mark timestamp');
    }

    return {
        newCard: data.newCard ?? null,
        suppressed,
        markTimestamp: data.markTimestamp ?? null,
        // Prefer the server's echo; fall back to what we asked for.
        markType: data.markType ?? request.type,
        displacedMarks: Array.isArray(data.displacedMarks) ? data.displacedMarks : [],
        cardsSeenToday: parseCardsSeenToday(data.cardsSeenToday),
    };
}

/** A well-formed `CardsSeenToday`, or null: the celebration must never fire on junk. */
function parseCardsSeenToday(raw: unknown): CardsSeenToday | null {
    if (!raw || typeof raw !== 'object') return null;
    const { day, count } = raw as Partial<CardsSeenToday>;
    return typeof day === 'string' && typeof count === 'number' && Number.isFinite(count)
        ? { day, count }
        : null;
}

/**
 * The learner's unique cards seen today in `language` (docs/DECK_TOWER.md § "Cards seen
 * today"): every card marked today from any surface. The flp reads it when a game break's
 * results card lands, since the game's own marks don't carry the count. Null on a
 * malformed reply.
 */
export async function fetchCardsSeenToday(language: string): Promise<CardsSeenToday | null> {
    const data = await apiGet<unknown>('/api/flashcards/cardsSeenToday', {
        params: { language, tz: getBrowserTimezone() },
    });
    return parseCardsSeenToday(data);
}

/** Payload for reverting the most recent mark on a card. */
export interface UndoMarkRequest {
    cardId: number;
    markTimestamp: string;
    markType: MarkType;
    /** The marks displaced when this review was written, oldest first. */
    displacedMarks?: ReviewMark[];
}

/**
 * Revert the most recent mark on a card. The server rejects the call unless
 * `markTimestamp` matches the latest mark on that typed track, so this is safe to
 * retry but not to replay out of order.
 */
export async function undoFlashcardMark(request: UndoMarkRequest): Promise<void> {
    await apiPost('/api/flashcards/undoLastMark', {
        cardId: request.cardId,
        markTimestamp: request.markTimestamp,
        markType: request.markType,
        displacedMarks: request.displacedMarks ?? [],
    });
}
