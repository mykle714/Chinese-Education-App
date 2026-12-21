import { describe, expect, it } from 'vitest';
import { FlashcardMarkService } from '../services/FlashcardMarkService.js';
import { DALError } from '../types/dal.js';
import type { IVocabEntryDAL, VetMarkState, MasteredAtWrite, CharacterMarkState } from '../dal/interfaces/IVocabEntryDAL.js';
import type { ICategoryPromotionDAL } from '../dal/interfaces/ICategoryPromotionDAL.js';
import type { IMarkRequestDAL } from '../dal/interfaces/IMarkRequestDAL.js';
import type { ReviewMark, TypedMarkHistory } from '../types/index.js';

/**
 * Tests for FlashcardMarkService — the mark/undo policy layer
 * (docs/MASTERY_REWORK.md, docs/FLASHCARD_REVIEW_HISTORY_IMPLEMENTATION.md).
 *
 * This logic was untestable until it left the Express handler it used to live in:
 * every rule below could only be exercised by booting a router against a live
 * database. Each one also fails SILENTLY in PPE if it regresses —
 *   • a lost row lock drops one of Word Search's two parallel marks;
 *   • a missed cooldown gate records a mark the design says must not count;
 *   • a wrong displaced mark makes undo restore the wrong review;
 *   • a mastery stamp on the wrong bar back-dates a learner's progress;
 *   • a velocity failure that propagated would fail the review write itself.
 * The DALs are hand-stubbed and the transaction runner is a fake, so no connection
 * is ever opened (docs/BACKEND_LAYERING.md § 3 — the reason the runner is injected).
 */

const USER = '11111111-1111-4111-8111-111111111111';
const CARD = 4242;

/** A stand-in PoolClient. Nothing under test calls it — only identity is asserted. */
const FAKE_CLIENT = { __fake: 'client' } as any;

/**
 * A TransactionRunner that runs the operation inline and records whether it
 * committed. Real commit/rollback semantics don't matter here: what the tests need
 * is (a) the callback receives a client, and (b) a throw propagates.
 */
function makeTxRunner() {
    const state = { began: 0, rolledBack: 0 };
    return {
        state,
        runner: {
            async executeInTransaction<T>(op: (tx: any) => Promise<T>): Promise<T> {
                state.began += 1;
                try {
                    return await op({ getClient: () => FAKE_CLIENT, isActive: true, commit: async () => {}, rollback: async () => {} });
                } catch (err) {
                    state.rolledBack += 1;
                    throw err;
                }
            },
        },
    };
}

interface VetStub {
    dal: IVocabEntryDAL;
    findCalls: Array<{ opts: any }>;
    writes: Array<{ cardId?: number; history: TypedMarkHistory; masteredAt: MasteredAtWrite | null | undefined; client: any }>;
}

/** A vet DAL exposing exactly the methods the service uses. */
/** Test rows may omit `entryKey` (the writing path is the only reader); default '好'. */
type StateInput = Omit<VetMarkState, 'entryKey'> & { entryKey?: string };

function makeVetDAL(input: StateInput | null, characterRows: CharacterMarkState[] = []): VetStub {
    const state: VetMarkState | null = input ? { entryKey: '好', ...input } : null;
    const findCalls: VetStub['findCalls'] = [];
    const writes: VetStub['writes'] = [];
    const dal = {
        async findMarkState(_userId: string, _cardId: number, opts: any = {}) {
            findCalls.push({ opts });
            return state;
        },
        async updateMarkHistory(
            _userId: string, _cardId: number, _language: string,
            history: TypedMarkHistory, masteredAt?: MasteredAtWrite | null, client?: any
        ) {
            writes.push({ cardId: _cardId, history, masteredAt, client });
            // Stateful for the main card, so a SECOND applyMark on the same service sees
            // the first one's write (the retry-replay tests depend on it).
            if (state && _cardId === CARD) state.typedMarkHistory = history;
            return true;
        },
        async ensureCharacterMarkStates() {
            return characterRows;
        },
    } as unknown as IVocabEntryDAL;
    return { dal, findCalls, writes };
}

function makePromotionDAL(overrides: Partial<ICategoryPromotionDAL> = {}) {
    const recorded: any[] = [];
    const deleted: any[] = [];
    const dal = {
        async recordPromotion(input: any) { recorded.push(input); return input; },
        async deleteForMark(cardId: number, markTimestamp: string, client?: any) {
            deleted.push({ cardId, markTimestamp, client });
            return 1;
        },
        ...overrides,
    } as unknown as ICategoryPromotionDAL;
    return { dal, recorded, deleted };
}

/** An in-memory `mark_requests`: first response per (user, requestId). */
function makeMarkRequestDAL() {
    const rows = new Map<string, { vocabEntryId: number; response: unknown }>();
    const saves: Array<{ requestId: string; retentionHours: number; client: any }> = [];
    const dal: IMarkRequestDAL = {
        async findResponse<T>(userId: string, requestId: string) {
            const row = rows.get(`${userId}:${requestId}`);
            // Round-trip through JSON like the jsonb column does.
            return row ? { vocabEntryId: row.vocabEntryId, response: JSON.parse(JSON.stringify(row.response)) as T } : null;
        },
        async saveResponse(userId, requestId, vocabEntryId, response, retentionHours, client) {
            saves.push({ requestId, retentionHours, client });
            const key = `${userId}:${requestId}`;
            if (!rows.has(key)) rows.set(key, { vocabEntryId, response });
        },
    };
    return { dal, rows, saves };
}

function mark(timestamp: string, isCorrect = true): ReviewMark {
    return { timestamp, isCorrect };
}

/** N correct marks, all long enough ago that no cooldown window is still running. */
function oldCorrectMarks(n: number): ReviewMark[] {
    // 2020 — older than the longest window (Mastered, 180 days) by years.
    return Array.from({ length: n }, (_, i) => mark(`2020-01-${String(i + 1).padStart(2, '0')}T00:00:00.000Z`));
}

function makeService(
    state: StateInput | null,
    promotionOverrides: Partial<ICategoryPromotionDAL> = {},
    characterRows: CharacterMarkState[] = []
) {
    const vet = makeVetDAL(state, characterRows);
    const promotions = makePromotionDAL(promotionOverrides);
    const tx = makeTxRunner();
    const requests = makeMarkRequestDAL();
    const service = new FlashcardMarkService(vet.dal, promotions.dal, requests.dal, tx.runner);
    return { service, vet, promotions, tx, requests };
}

describe('FlashcardMarkService.applyMark', () => {
    it('records a mark on a card with no history and reports the new band', async () => {
        const { service, vet } = makeService({ language: 'zh', typedMarkHistory: {}, masteredAt: null });

        const result = await service.applyMark({ userId: USER, cardId: CARD, isCorrect: true, markType: 'recognition' });

        expect(result.suppressed).toBe(false);
        expect(result.language).toBe('zh');
        expect(result.markTimestamp).toBeTruthy();
        expect(result.displacedMark).toBeNull();
        // One correct recognition mark is pbh 1 — still Unfamiliar, and unchanged
        // from before, so this also pins that the two bands are computed separately.
        expect(result.categoryBeforeMark).toBe('Unfamiliar');
        expect(result.category).toBe('Unfamiliar');
        expect(vet.writes).toHaveLength(1);
        expect(vet.writes[0].history.recognition).toHaveLength(1);
        expect(vet.writes[0].masteredAt).toBeNull();
    });

    it('reads the row FOR UPDATE inside the transaction, and writes on the same client', async () => {
        // The concurrency fix. Word Search fires reading + production marks in the
        // same tick without awaiting, and typedMarkHistory is a read-modify-write of
        // one jsonb column: without the lock the second UPDATE erases the first.
        const { service, vet, tx } = makeService({ language: 'zh', typedMarkHistory: {}, masteredAt: null });

        await service.applyMark({ userId: USER, cardId: CARD, isCorrect: true, markType: 'production' });

        expect(tx.state.began).toBe(1);
        expect(vet.findCalls[0].opts.forUpdate).toBe(true);
        expect(vet.findCalls[0].opts.client).toBe(FAKE_CLIENT);
        expect(vet.writes[0].client).toBe(FAKE_CLIENT);
    });

    it('SUPPRESSES a mark whose track is still cooling, and writes nothing', async () => {
        // One correct mark just now leaves the track Unfamiliar → a 5-minute window.
        const history: TypedMarkHistory = { recognition: [mark(new Date().toISOString())] };
        const { service, vet, promotions } = makeService({ language: 'zh', typedMarkHistory: history, masteredAt: null });

        const result = await service.applyMark({ userId: USER, cardId: CARD, isCorrect: true, markType: 'recognition', surface: 'hydra-bubbles' });

        expect(result.suppressed).toBe(true);
        // Null timestamp is the contract the client keys on: nothing to undo.
        expect(result.markTimestamp).toBeNull();
        expect(result.displacedMark).toBeNull();
        expect(vet.writes).toHaveLength(0);
        expect(promotions.recorded).toHaveLength(0);
    });

    it('rests recognition AND production on one know clock — a correct mark on either blocks both', async () => {
        // docs/MASTERY_REWORK.md § 6: recognition answered just now starts the know
        // clock (core pbh 1 → Unfamiliar, 5 min), so a production mark inside that
        // window is dropped exactly like a second recognition mark would be.
        const history: TypedMarkHistory = { recognition: [mark(new Date().toISOString())] };
        const { service, vet } = makeService({ language: 'zh', typedMarkHistory: history, masteredAt: null });

        const result = await service.applyMark({ userId: USER, cardId: CARD, isCorrect: true, markType: 'production', surface: 'flp' });

        expect(result.suppressed).toBe(true);
        expect(vet.writes).toHaveLength(0);
    });

    it('keeps reading on its own clock — a just-answered know track does not rest it', async () => {
        const history: TypedMarkHistory = { recognition: [mark(new Date().toISOString())] };
        const { service, vet } = makeService({ language: 'zh', typedMarkHistory: history, masteredAt: null });

        const result = await service.applyMark({ userId: USER, cardId: CARD, isCorrect: true, markType: 'reading' });

        expect(result.suppressed).toBe(false);
        expect(vet.writes).toHaveLength(1);
    });

    describe('flp-only above core pbh 6', () => {
        // Recognition 6/8 (all rested) → core pbh 6 → Comfortable: the line.
        const atTheLine = (): TypedMarkHistory => ({ recognition: oldCorrectMarks(6) });

        it('drops a game\'s know mark — correct or not', async () => {
            for (const isCorrect of [true, false]) {
                const { service, vet } = makeService({ language: 'zh', typedMarkHistory: atTheLine(), masteredAt: null });
                const result = await service.applyMark({ userId: USER, cardId: CARD, isCorrect, markType: 'production', surface: 'word-search' });
                expect(result.suppressed).toBe(true);
                expect(vet.writes).toHaveLength(0);
            }
        });

        it('drops a know mark with no surface at all (fails closed, not open)', async () => {
            const { service, vet } = makeService({ language: 'zh', typedMarkHistory: atTheLine(), masteredAt: null });
            const result = await service.applyMark({ userId: USER, cardId: CARD, isCorrect: true, markType: 'recognition' });
            expect(result.suppressed).toBe(true);
            expect(vet.writes).toHaveLength(0);
        });

        it('records the flp\'s know mark', async () => {
            const { service, vet } = makeService({ language: 'zh', typedMarkHistory: atTheLine(), masteredAt: null });
            const result = await service.applyMark({ userId: USER, cardId: CARD, isCorrect: true, markType: 'production', surface: 'flp' });
            expect(result.suppressed).toBe(false);
            expect(vet.writes).toHaveLength(1);
        });

        it('never touches reading or writing, which are outside the know bar', async () => {
            const { service, vet } = makeService({ language: 'zh', typedMarkHistory: atTheLine(), masteredAt: null });
            const result = await service.applyMark({ userId: USER, cardId: CARD, isCorrect: true, markType: 'reading', surface: 'speed-reading' });
            expect(result.suppressed).toBe(false);
            expect(vet.writes).toHaveLength(1);
        });

        it('reopens to games once an incorrect flp mark drops core pbh under 6', async () => {
            // Recognition 5 correct + 1 incorrect → pbh 5 (Target): back under the line,
            // with no stored flag to clear — the gate reads the history as it stands.
            const history: TypedMarkHistory = {
                recognition: [...oldCorrectMarks(5), mark('2020-02-01T00:00:00.000Z', false)],
            };
            const { service, vet } = makeService({ language: 'zh', typedMarkHistory: history, masteredAt: null });
            const result = await service.applyMark({ userId: USER, cardId: CARD, isCorrect: true, markType: 'recognition', surface: 'bubble-match' });
            expect(result.suppressed).toBe(false);
            expect(vet.writes).toHaveLength(1);
        });
    });

    it('returns the mark displaced from a full 8-slot window', async () => {
        const track = oldCorrectMarks(8);
        const { service, vet } = makeService({ language: 'es', typedMarkHistory: { recognition: track }, masteredAt: null });

        // An flp mark: recognition 8/8 is core pbh 6, where only the flp's know marks count.
        const result = await service.applyMark({ userId: USER, cardId: CARD, isCorrect: false, markType: 'recognition', surface: 'flp' });

        expect(result.displacedMark).toEqual(track[0]);
        // The window stays at 8 — the new mark took the evicted slot, not a ninth.
        expect(vet.writes[0].history.recognition).toHaveLength(8);
        expect(result.language).toBe('es');
    });

    it('stamps masteredAt on the crossing bar and logs the band step', async () => {
        // 7 old correct reading marks = pbh 7 = Comfortable; the 8th crosses to Mastered.
        const { service, vet, promotions } = makeService({
            language: 'zh',
            typedMarkHistory: { reading: oldCorrectMarks(7) },
            masteredAt: null,
        });

        const result = await service.applyMark({ userId: USER, cardId: CARD, isCorrect: true, markType: 'reading' });

        expect(vet.writes[0].masteredAt).toEqual({ world: 'reading', stamp: result.markTimestamp });
        expect(promotions.recorded).toHaveLength(1);
        expect(promotions.recorded[0]).toMatchObject({
            bar: 'reading',
            fromCategory: 'Comfortable',
            toCategory: 'Mastered',
            bandsClimbed: 1,
            markType: 'reading',
            markTimestamp: result.markTimestamp,
        });
        // The CORE bar is untouched by a reading mark, which is what the returned
        // categories describe — they are the card's overall band, not the reading bar's.
        expect(result.category).toBe('Unfamiliar');
    });

    it('does not stamp masteredAt again for a bar already mastered', async () => {
        const { service, vet, promotions } = makeService({
            language: 'zh',
            typedMarkHistory: { reading: oldCorrectMarks(8) },
            masteredAt: { reading: '2020-01-08T00:00:00.000Z' },
        });

        await service.applyMark({ userId: USER, cardId: CARD, isCorrect: true, markType: 'reading' });

        // No transition fired, so no stamp and no band step.
        expect(vet.writes[0].masteredAt).toBeNull();
        expect(promotions.recorded).toHaveLength(0);
    });

    it('still commits the mark when the velocity log throws', async () => {
        // Best-effort by design: losing a stat must never fail a learner's review.
        const { service, vet } = makeService(
            { language: 'zh', typedMarkHistory: { reading: oldCorrectMarks(7) }, masteredAt: null },
            { recordPromotion: async () => { throw new Error('velocity table is down'); } }
        );

        const result = await service.applyMark({ userId: USER, cardId: CARD, isCorrect: true, markType: 'reading' });

        expect(result.suppressed).toBe(false);
        expect(result.markTimestamp).toBeTruthy();
        expect(vet.writes).toHaveLength(1);
    });

    it('404s on a card the caller does not own', async () => {
        const { service, tx } = makeService(null);

        await expect(
            service.applyMark({ userId: USER, cardId: CARD, isCorrect: true, markType: 'recognition' })
        ).rejects.toMatchObject({ code: 'ERR_ENTRY_NOT_FOUND', statusCode: 404 });
        expect(tx.state.rolledBack).toBe(1);
    });
});

describe('FlashcardMarkService.applyMark — silent acceleration', () => {
    // docs/MASTERY_REWORK.md § 6 "Silent acceleration": a correct review on a track
    // whose newest ACCELERATION_STREAK (2) marks are correct is written twice.

    it('writes TWO identical marks when the track ends in 3 correct marks', async () => {
        const { service, vet, promotions } = makeService({
            language: 'zh', typedMarkHistory: { reading: oldCorrectMarks(3) }, masteredAt: null,
        });

        const result = await service.applyMark({ userId: USER, cardId: CARD, isCorrect: true, markType: 'reading' });

        const track = vet.writes[0].history.reading!;
        expect(track).toHaveLength(5);
        expect(track[3]).toEqual(track[4]);
        expect(track[4].timestamp).toBe(result.markTimestamp);
        // 3 → 5 positives stays inside Target (3..5), so no velocity row.
        expect(result.displacedMarks).toEqual([]);
        expect(promotions.recorded).toHaveLength(0);
    });

    it('writes TWO marks once the track ends in exactly 2 correct marks', async () => {
        const reading = [mark('2020-02-01T00:00:00.000Z', false), ...oldCorrectMarks(2)];
        const { service, vet } = makeService({ language: 'zh', typedMarkHistory: { reading }, masteredAt: null });
        await service.applyMark({ userId: USER, cardId: CARD, isCorrect: true, markType: 'reading' });
        expect(vet.writes[0].history.reading).toHaveLength(reading.length + 2);
    });

    it('writes ONE mark when the streak is shorter than 2 or broken', async () => {
        for (const reading of [
            oldCorrectMarks(1),
            [...oldCorrectMarks(4), mark('2020-02-01T00:00:00.000Z', false), ...oldCorrectMarks(1)],
        ]) {
            const { service, vet } = makeService({ language: 'zh', typedMarkHistory: { reading }, masteredAt: null });
            await service.applyMark({ userId: USER, cardId: CARD, isCorrect: true, markType: 'reading' });
            expect(vet.writes[0].history.reading).toHaveLength(reading.length + 1);
        }
    });

    it('never doubles an INCORRECT mark, even after a streak', async () => {
        const { service, vet } = makeService({
            language: 'zh', typedMarkHistory: { reading: oldCorrectMarks(5) }, masteredAt: null,
        });
        await service.applyMark({ userId: USER, cardId: CARD, isCorrect: false, markType: 'reading' });
        expect(vet.writes[0].history.reading).toHaveLength(6);
    });

    it('reads the streak per TRACK — a recognition streak does not double a production mark', async () => {
        const { service, vet } = makeService({
            language: 'zh', typedMarkHistory: { recognition: oldCorrectMarks(2), production: oldCorrectMarks(1) }, masteredAt: null,
        });
        await service.applyMark({ userId: USER, cardId: CARD, isCorrect: true, markType: 'production', surface: 'flp' });
        expect(vet.writes[0].history.production).toHaveLength(2);
    });

    it('returns BOTH displaced marks when a full window takes a doubled review', async () => {
        const reading = oldCorrectMarks(8);
        const { service, vet } = makeService({ language: 'zh', typedMarkHistory: { reading }, masteredAt: null });

        const result = await service.applyMark({ userId: USER, cardId: CARD, isCorrect: true, markType: 'reading' });

        expect(result.displacedMarks).toEqual([reading[0], reading[1]]);
        expect(result.displacedMark).toEqual(reading[0]);
        expect(vet.writes[0].history.reading).toHaveLength(8);
    });

    it('logs a multi-band climb as one velocity row when the doubled pair crosses a band', async () => {
        // 5 correct = pbh 5 (Target); +2 = pbh 7 (Comfortable).
        const { service, promotions } = makeService({
            language: 'zh', typedMarkHistory: { reading: oldCorrectMarks(5) }, masteredAt: null,
        });
        await service.applyMark({ userId: USER, cardId: CARD, isCorrect: true, markType: 'reading' });
        expect(promotions.recorded).toHaveLength(1);
        expect(promotions.recorded[0]).toMatchObject({ fromCategory: 'Target', toCategory: 'Comfortable' });
    });
});

describe('FlashcardMarkService.applyMark — retry replay (requestId)', () => {
    // docs/FLASHCARD_REVIEW_HISTORY_IMPLEMENTATION.md § "Retried marks are idempotent";
    // the TLC model these mirror is docs/formal/MarkUndo.tla.
    const REQUEST = '22222222-2222-4222-8222-222222222222';

    it('a retried WRONG mark is not written twice', async () => {
        const { service, vet } = makeService({ language: 'zh', typedMarkHistory: {}, masteredAt: null });
        const input = { userId: USER, cardId: CARD, isCorrect: false, markType: 'recognition' as const, requestId: REQUEST };

        const first = await service.applyMark(input);
        const retry = await service.applyMark(input);

        expect(vet.writes).toHaveLength(1);
        expect(retry).toEqual(first);
    });

    it('a retried CORRECT mark replays the original instead of coming back suppressed', async () => {
        const { service } = makeService({ language: 'zh', typedMarkHistory: {}, masteredAt: null });
        const input = { userId: USER, cardId: CARD, isCorrect: true, markType: 'recognition' as const, requestId: REQUEST };

        const first = await service.applyMark(input);
        const retry = await service.applyMark(input);

        // Without the replay the retry hits the cooldown the first mark started, and
        // the client's undo becomes local-only while the server keeps the mark.
        expect(first.suppressed).toBe(false);
        expect(retry.suppressed).toBe(false);
        expect(retry.markTimestamp).toBe(first.markTimestamp);
    });

    it('replays the DISPLACED marks too, so undo after a retry still restores them', async () => {
        // The case the naive fix (replay the stored mark) gets wrong: by the retry, the
        // two marks a doubled review pushed out are gone from the history.
        const reading = oldCorrectMarks(8);
        const { service } = makeService({ language: 'zh', typedMarkHistory: { reading }, masteredAt: null });
        const input = { userId: USER, cardId: CARD, isCorrect: true, markType: 'reading' as const, requestId: REQUEST };

        await service.applyMark(input);
        const retry = await service.applyMark(input);

        expect(retry.displacedMarks).toEqual([reading[0], reading[1]]);
    });

    it('logs velocity once, on the original only', async () => {
        const { service, promotions } = makeService({
            language: 'zh', typedMarkHistory: { reading: oldCorrectMarks(5) }, masteredAt: null,
        });
        const input = { userId: USER, cardId: CARD, isCorrect: true, markType: 'reading' as const, requestId: REQUEST };
        await service.applyMark(input);
        await service.applyMark(input);
        expect(promotions.recorded).toHaveLength(1);
    });

    it('stores the response inside the mark transaction, suppressed ones included', async () => {
        const { service, requests } = makeService({
            language: 'zh', typedMarkHistory: { recognition: [mark(new Date().toISOString())] }, masteredAt: null,
        });
        const result = await service.applyMark({
            userId: USER, cardId: CARD, isCorrect: true, markType: 'recognition', requestId: REQUEST,
        });
        expect(result.suppressed).toBe(true);
        expect(requests.saves).toEqual([{ requestId: REQUEST, retentionHours: 24, client: FAKE_CLIENT }]);
    });

    it('refuses a requestId reused on another card', async () => {
        const { service, requests } = makeService({ language: 'zh', typedMarkHistory: {}, masteredAt: null });
        requests.rows.set(`${USER}:${REQUEST}`, { vocabEntryId: CARD + 1, response: {} });
        await expect(
            service.applyMark({ userId: USER, cardId: CARD, isCorrect: true, markType: 'recognition', requestId: REQUEST })
        ).rejects.toMatchObject({ code: 'ERR_MARK_REQUEST_MISMATCH' });
    });

    it('rejects a malformed requestId and ignores an absent one', async () => {
        const { service, requests } = makeService({ language: 'zh', typedMarkHistory: {}, masteredAt: null });
        await expect(
            service.applyMark({ userId: USER, cardId: CARD, isCorrect: true, markType: 'recognition', requestId: 'nope' })
        ).rejects.toThrow('requestId must be a UUID');
        await service.applyMark({ userId: USER, cardId: CARD, isCorrect: false, markType: 'recognition' });
        expect(requests.saves).toHaveLength(0);
    });
});

describe('FlashcardMarkService.undoMark', () => {
    const LAST = '2026-08-28T12:00:00.000Z';

    it('drops the newest mark and restores the one it displaced', async () => {
        const track = [...oldCorrectMarks(7), mark(LAST)];
        const displaced = mark('2019-12-31T00:00:00.000Z');
        const { service, vet, promotions } = makeService({
            language: 'zh', typedMarkHistory: { recognition: track }, masteredAt: null,
        });

        const result = await service.undoMark({
            userId: USER, cardId: CARD, markTimestamp: LAST, markType: 'recognition', displacedMarks: [displaced],
        });

        const reverted = vet.writes[0].history.recognition!;
        expect(reverted[0]).toEqual(displaced);
        expect(reverted).toHaveLength(8);
        expect(reverted.some((m) => m.timestamp === LAST)).toBe(false);
        expect(result.category).toBeTruthy();
        // The velocity row is deleted IN the undo transaction — unlike the write path
        // this is not best-effort, or an undone review would keep crediting velocity.
        expect(promotions.deleted[0]).toMatchObject({ cardId: CARD, markTimestamp: LAST, client: FAKE_CLIENT });
    });

    it('undoes an ACCELERATED review as one — both marks go, both displaced marks return', async () => {
        const track = [...oldCorrectMarks(6), mark(LAST), mark(LAST)];
        const displaced = [mark('2019-12-30T00:00:00.000Z'), mark('2019-12-31T00:00:00.000Z', false)];
        const { service, vet } = makeService({
            language: 'zh', typedMarkHistory: { reading: track }, masteredAt: null,
        });

        await service.undoMark({
            userId: USER, cardId: CARD, markTimestamp: LAST, markType: 'reading', displacedMarks: displaced,
        });

        const reverted = vet.writes[0].history.reading!;
        expect(reverted).toEqual([...displaced, ...oldCorrectMarks(6)]);
    });

    it('retracts the mastery stamp that this exact mark created', async () => {
        const { service, vet } = makeService({
            language: 'zh',
            typedMarkHistory: { reading: [...oldCorrectMarks(7), mark(LAST)] },
            masteredAt: { reading: LAST },
        });

        await service.undoMark({ userId: USER, cardId: CARD, markTimestamp: LAST, markType: 'reading' });

        expect(vet.writes[0].masteredAt).toEqual({ world: 'reading', stamp: null });
    });

    it('leaves a mastery stamp created by some OTHER mark alone', async () => {
        const { service, vet } = makeService({
            language: 'zh',
            typedMarkHistory: { reading: [...oldCorrectMarks(7), mark(LAST)] },
            masteredAt: { reading: '2020-01-05T00:00:00.000Z' },
        });

        await service.undoMark({ userId: USER, cardId: CARD, markTimestamp: LAST, markType: 'reading' });

        expect(vet.writes[0].masteredAt).toBeNull();
    });

    it('refuses an undo that does not target the newest mark', async () => {
        const { service, vet } = makeService({
            language: 'zh', typedMarkHistory: { recognition: oldCorrectMarks(3) }, masteredAt: null,
        });

        await expect(
            service.undoMark({ userId: USER, cardId: CARD, markTimestamp: LAST, markType: 'recognition' })
        ).rejects.toMatchObject({ code: 'ERR_UNDO_TARGET_MISMATCH', statusCode: 409 });
        expect(vet.writes).toHaveLength(0);
    });

    it('refuses an undo on a track with no marks', async () => {
        const { service } = makeService({ language: 'zh', typedMarkHistory: {}, masteredAt: null });

        await expect(
            service.undoMark({ userId: USER, cardId: CARD, markTimestamp: LAST, markType: 'writing' })
        ).rejects.toBeInstanceOf(DALError);
    });

    it('takes the row lock, so an undo cannot race a concurrent mark', async () => {
        const { service, vet } = makeService({
            language: 'zh', typedMarkHistory: { recognition: [mark(LAST)] }, masteredAt: null,
        });

        await service.undoMark({ userId: USER, cardId: CARD, markTimestamp: LAST, markType: 'recognition' });

        expect(vet.findCalls[0].opts.forUpdate).toBe(true);
        expect(vet.findCalls[0].opts.client).toBe(FAKE_CLIENT);
    });
});

// ── Writing: per-character mastery (docs/WRITING_PRACTICE_REWORK.md § 3a) ────────
describe('FlashcardMarkService.applyMark — writing', () => {
    const WORD = 77;
    const charRow = (id: number, ch: string, writing: ReviewMark[] = []): CharacterMarkState => ({
        id, entryKey: ch, typedMarkHistory: { writing }, masteredAt: null,
    });

    it('rejects a writing mark without a level / per-character result', async () => {
        const { service } = makeService({ language: 'zh', typedMarkHistory: {}, masteredAt: null });
        await expect(
            service.applyMark({ userId: USER, cardId: CARD, isCorrect: true, markType: 'writing' })
        ).rejects.toThrow(/writing mark needs/);
    });

    it('rejects a writing mark on a word longer than WRITING_MAX_CHARS, writing nothing', async () => {
        const { service, vet } = makeService({ language: 'zh', entryKey: '一举两得了', typedMarkHistory: {}, masteredAt: null });
        await expect(
            service.applyMark({
                userId: USER, cardId: WORD, isCorrect: true, markType: 'writing',
                writing: { level: 1, perChar: [true, true, true, true, true] },
            })
        ).rejects.toThrow(/only accepted for words of 1–4 characters/);
        expect(vet.writes).toHaveLength(0);
    });

    it('single character: marks the card itself when level > mastery', async () => {
        const { service, vet } = makeService({ language: 'zh', entryKey: '好', typedMarkHistory: {}, masteredAt: null });
        const result = await service.applyMark({
            userId: USER, cardId: CARD, isCorrect: true, markType: 'writing', writing: { level: 1, perChar: [true] },
        });
        expect(result.suppressed).toBe(false);
        expect(vet.writes).toHaveLength(1);
        expect(vet.writes[0].history.writing).toHaveLength(1);
        expect(vet.writes[0].history.writing![0].viaWord).toBeUndefined();
    });

    it('single character: the farming gate drops a mark at a level ≤ mastery', async () => {
        const { service, vet } = makeService({
            language: 'zh', entryKey: '好', typedMarkHistory: { writing: oldCorrectMarks(3) }, masteredAt: null,
        });
        const result = await service.applyMark({
            userId: USER, cardId: CARD, isCorrect: true, markType: 'writing', writing: { level: 3, perChar: [true] },
        });
        expect(result.suppressed).toBe(true);
        expect(result.writing?.characters[0].reason).toBe('farming');
        expect(vet.writes).toHaveLength(0);
    });

    it('word: fans out viaWord marks per character and a clock-only mark on the word', async () => {
        const { service, vet } = makeService(
            { language: 'zh', entryKey: '你好', typedMarkHistory: {}, masteredAt: null },
            {},
            [charRow(1, '你'), charRow(2, '好', oldCorrectMarks(4))]
        );
        const result = await service.applyMark({
            userId: USER, cardId: WORD, isCorrect: true, markType: 'writing', writing: { level: 3, perChar: [true, true] },
        });
        expect(result.suppressed).toBe(false);
        // 你 (mastery 0 < 3) counts; 好 (mastery 4 ≥ 3) is farming-gated.
        expect(result.writing?.characters).toEqual([
            { char: '你', isCorrect: true, counted: true },
            { char: '好', isCorrect: true, counted: false, reason: 'farming' },
        ]);
        const charWrite = vet.writes.find((w) => w.cardId === 1)!;
        expect(charWrite.history.writing).toEqual([expect.objectContaining({ isCorrect: true, viaWord: true })]);
        const wordWrite = vet.writes.find((w) => w.cardId === WORD)!;
        expect(wordWrite.history.writing).toEqual([expect.objectContaining({ isCorrect: true, clockOnly: true })]);
        expect(vet.writes.some((w) => w.cardId === 2)).toBe(false);
    });

    it('word: the clock-only mark is correct only when every character was', async () => {
        const { service, vet } = makeService(
            { language: 'zh', entryKey: '你好', typedMarkHistory: {}, masteredAt: null }, {},
            [charRow(1, '你'), charRow(2, '好')]
        );
        await service.applyMark({
            userId: USER, cardId: WORD, isCorrect: false, markType: 'writing', writing: { level: 8, perChar: [true, false] },
        });
        const wordWrite = vet.writes.find((w) => w.cardId === WORD)!;
        expect(wordWrite.history.writing![0]).toMatchObject({ isCorrect: false, clockOnly: true });
        expect(vet.writes.find((w) => w.cardId === 2)!.history.writing![0]).toMatchObject({ isCorrect: false, viaWord: true });
    });

    it('word: a word on its own writing cooldown writes nothing', async () => {
        const fresh = new Date().toISOString();
        const { service, vet } = makeService(
            { language: 'zh', entryKey: '你好', typedMarkHistory: { writing: [{ timestamp: fresh, isCorrect: true, clockOnly: true }] }, masteredAt: null },
            {}, [charRow(1, '你'), charRow(2, '好')]
        );
        const result = await service.applyMark({
            userId: USER, cardId: WORD, isCorrect: true, markType: 'writing', writing: { level: 8, perChar: [true, true] },
        });
        expect(result.suppressed).toBe(true);
        expect(vet.writes).toHaveLength(0);
    });

    it('refuses to undo a writing mark', async () => {
        const { service } = makeService({ language: 'zh', typedMarkHistory: {}, masteredAt: null });
        await expect(
            service.undoMark({ userId: USER, cardId: CARD, markTimestamp: 'x', markType: 'writing' })
        ).rejects.toThrow(/cannot be undone/);
    });
});
