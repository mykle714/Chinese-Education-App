import { expect, it, vi, beforeAll } from 'vitest';
import { randomUUID } from 'node:crypto';
import { FlashcardMarkService } from '../../services/FlashcardMarkService.js';
import { VocabEntryDAL } from '../../dal/implementations/VocabEntryDAL.js';
import { CategoryPromotionDAL } from '../../dal/implementations/CategoryPromotionDAL.js';
import { MarkRequestDAL } from '../../dal/implementations/MarkRequestDAL.js';
import { FLP_MARK_SURFACE } from '../../contracts/wire.js';
import { COOLDOWN_MS_BY_CATEGORY } from '../../contracts/cooldown.js';
import { describeDb, resetBetweenTests, sql } from './harness/db.js';
import { createDetZh, createUser, createVet, isoAgo, readTypedMarkHistory } from './harness/fixtures.js';

/**
 * "Cooldown is a hard next-markable-at" against real SQL
 * (docs/FLASHCARD_REVIEW_HISTORY_IMPLEMENTATION.md § "Cooldown is a hard next-markable-at").
 *
 * flashcardMark.test.ts covers the same policy with hand-stubbed DALs. What only a
 * real database can show is that the WHOLE chain agrees: the FOR UPDATE probe across
 * both physical vet tables, the jsonb round-trip of typedMarkHistory, the write-back,
 * the velocity insert into category_promotions, and the retry-replay row in
 * mark_requests (migration 224) — i.e. that a suppressed mark really leaves the
 * stored row byte-for-byte untouched.
 *
 * Wired exactly as server/dal/setup.ts wires it, with the default transaction runner
 * (DatabaseManager) — so every transaction here is a real BEGIN/COMMIT on cow_test.
 */

const UNFAMILIAR_WINDOW = COOLDOWN_MS_BY_CATEGORY.Unfamiliar; // 5 min

describeDb('FlashcardMarkService.applyMark — cooldown gate (real SQL)', () => {
  resetBetweenTests();
  const service = new FlashcardMarkService(new VocabEntryDAL(), new CategoryPromotionDAL(), new MarkRequestDAL());

  beforeAll(() => {
    // applyMark logs [MarkSuppressed] / [MarkReplayed] by design; keep the run quiet.
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  async function freshCard(word = '好') {
    const user = await createUser();
    await createDetZh({ word1: word });
    const cardId = await createVet({ userId: user.id, entryKey: word });
    return { userId: user.id, cardId };
  }

  it('records the first correct mark and starts the know clock', async () => {
    const { userId, cardId } = await freshCard();
    const res = await service.applyMark({ userId, cardId, isCorrect: true, markType: 'recognition', surface: FLP_MARK_SURFACE });

    expect(res.suppressed).toBe(false);
    expect(res.markTimestamp).toEqual(expect.any(String));
    const history = await readTypedMarkHistory(cardId);
    expect(history.recognition).toHaveLength(1);
    expect(history.recognition![0]).toMatchObject({ isCorrect: true, timestamp: res.markTimestamp });
  });

  it('suppresses a second mark inside the window and leaves the stored row untouched', async () => {
    const { userId, cardId } = await freshCard();
    await service.applyMark({ userId, cardId, isCorrect: true, markType: 'recognition', surface: FLP_MARK_SURFACE });
    const before = await readTypedMarkHistory(cardId);

    // PRODUCTION shares the know clock with recognition (docs/MASTERY_REWORK.md § 6),
    // so a production mark right after a correct recognition mark is still inside it.
    const res = await service.applyMark({ userId, cardId, isCorrect: true, markType: 'production', surface: FLP_MARK_SURFACE });

    expect(res.suppressed).toBe(true);
    expect(res.markTimestamp).toBeNull();
    expect(await readTypedMarkHistory(cardId)).toEqual(before);
  });

  it('suppresses an INCORRECT mark inside the window too (the gate is not correctness-aware)', async () => {
    const { userId, cardId } = await freshCard();
    await service.applyMark({ userId, cardId, isCorrect: true, markType: 'recognition', surface: FLP_MARK_SURFACE });
    const before = await readTypedMarkHistory(cardId);

    const res = await service.applyMark({ userId, cardId, isCorrect: false, markType: 'recognition', surface: FLP_MARK_SURFACE });
    expect(res.suppressed).toBe(true);
    expect(await readTypedMarkHistory(cardId)).toEqual(before);
  });

  it('records again once the window has elapsed', async () => {
    const user = await createUser();
    await createDetZh({ word1: '好' });
    // One correct recognition mark stamped just past the Unfamiliar window.
    const cardId = await createVet({
      userId: user.id,
      entryKey: '好',
      typedMarkHistory: { recognition: [{ timestamp: isoAgo(UNFAMILIAR_WINDOW + 60_000), isCorrect: true }] },
    });

    const res = await service.applyMark({ userId: user.id, cardId, isCorrect: true, markType: 'recognition', surface: FLP_MARK_SURFACE });
    expect(res.suppressed).toBe(false);
    expect((await readTypedMarkHistory(cardId)).recognition).toHaveLength(2);
  });

  it('still suppresses one minute BEFORE the window elapses', async () => {
    const user = await createUser();
    await createDetZh({ word1: '好' });
    const cardId = await createVet({
      userId: user.id,
      entryKey: '好',
      typedMarkHistory: { recognition: [{ timestamp: isoAgo(UNFAMILIAR_WINDOW - 60_000), isCorrect: true }] },
    });

    const res = await service.applyMark({ userId: user.id, cardId, isCorrect: true, markType: 'production', surface: FLP_MARK_SURFACE });
    expect(res.suppressed).toBe(true);
  });

  it('runs the reading bar on its own clock: a reading mark is not blocked by the know clock', async () => {
    const { userId, cardId } = await freshCard();
    await service.applyMark({ userId, cardId, isCorrect: true, markType: 'recognition', surface: FLP_MARK_SURFACE });

    const res = await service.applyMark({ userId, cardId, isCorrect: true, markType: 'reading', surface: 'speed-reading' });
    expect(res.suppressed).toBe(false);
    const history = await readTypedMarkHistory(cardId);
    expect(history.recognition).toHaveLength(1);
    expect(history.reading).toHaveLength(1);
  });

  it('logs exactly one velocity row for a recorded band climb, and none for the suppressed retry', async () => {
    const user = await createUser();
    await createDetZh({ word1: '好' });
    // Two old correct reading marks (reading bar = 2 positives = Unfamiliar). The third
    // correct mark extends a streak of ACCELERATION_STREAK (2), so it is written TWICE
    // (marksToWrite) → 4 positives → Target: a one-band climb (PBH_BAND.TARGET = 3).
    const old = isoAgo(30 * 24 * 3600_000);
    const cardId = await createVet({
      userId: user.id,
      entryKey: '好',
      typedMarkHistory: { reading: [{ timestamp: old, isCorrect: true }, { timestamp: old, isCorrect: true }] },
    });

    const recorded = await service.applyMark({ userId: user.id, cardId, isCorrect: true, markType: 'reading', surface: 'speed-reading' });
    const suppressed = await service.applyMark({ userId: user.id, cardId, isCorrect: true, markType: 'reading', surface: 'speed-reading' });
    expect(recorded.suppressed).toBe(false);
    expect(recorded.markedBarCategoryBefore).toBe('Unfamiliar');
    expect(suppressed.suppressed).toBe(true);

    // The SQL band function must agree with the TS one that decided the climb.
    expect((await readTypedMarkHistory(cardId)).reading).toHaveLength(4);
    expect(await readBarCategory(cardId)).toBe('Target');

    const rows = await sql(
      `SELECT bar, "fromCategory", "toCategory", "bandsClimbed", "markType"
         FROM category_promotions WHERE "vocabEntryId" = $1`,
      [cardId],
    );
    expect(rows).toEqual([
      { bar: 'reading', fromCategory: 'Unfamiliar', toCategory: 'Target', bandsClimbed: 1, markType: 'reading' },
    ]);
  });

  it('replays a retried requestId without writing a second mark (mark_requests, migration 224)', async () => {
    const { userId, cardId } = await freshCard();
    const requestId = randomUUID();

    const first = await service.applyMark({ userId, cardId, isCorrect: true, markType: 'recognition', surface: FLP_MARK_SURFACE, requestId });
    const retry = await service.applyMark({ userId, cardId, isCorrect: true, markType: 'recognition', surface: FLP_MARK_SURFACE, requestId });

    // The retry gets the ORIGINAL response back — not a fresh "suppressed by cooldown".
    expect(first.suppressed).toBe(false);
    expect(retry).toEqual(first);
    expect((await readTypedMarkHistory(cardId)).recognition).toHaveLength(1);
  });

  it('404s on a card id the user does not own (another user\'s card)', async () => {
    const owner = await freshCard();
    const stranger = await createUser();
    await expect(
      service.applyMark({ userId: stranger.id, cardId: owner.cardId, isCorrect: true, markType: 'recognition' }),
    ).rejects.toMatchObject({ code: 'ERR_ENTRY_NOT_FOUND' });
    expect(await readTypedMarkHistory(owner.cardId)).toEqual({});
  });
});

/** The reading bar's band as the DATABASE computes it (compute_type_category, migration 128). */
async function readBarCategory(cardId: number): Promise<string> {
  const [row] = await sql<{ c: string }>(
    `SELECT compute_type_category("typedMarkHistory", 'reading') AS c FROM vocabentries_zh WHERE id = $1`,
    [cardId],
  );
  return row.c;
}
