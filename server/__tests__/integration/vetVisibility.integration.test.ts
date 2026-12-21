import { beforeAll, expect, it, vi } from 'vitest';
import { VocabEntryDAL } from '../../dal/implementations/VocabEntryDAL.js';
import { SpeedReadingDAL } from '../../dal/implementations/SpeedReadingDAL.js';
import { CategoryPromotionDAL } from '../../dal/implementations/CategoryPromotionDAL.js';
import { MarkRequestDAL } from '../../dal/implementations/MarkRequestDAL.js';
import { FlashcardMarkService } from '../../services/FlashcardMarkService.js';
import { describeDb, resetBetweenTests, sql } from './harness/db.js';
import { createDetZh, createUser, createVet, readTypedMarkHistory } from './harness/fixtures.js';

/**
 * Vet bucket visibility (migration 140/203, docs/PROVISIONAL_CARDS.md) and vet
 * language scoping (identity = (userId, entryKey, language)) against real SQL.
 *
 * The clauses in server/dal/shared/vetTable.ts are string fragments; a unit test can
 * only assert their text. What matters is what the queries that splice them in
 * actually return, so each test seeds one card per bucket and reads through a real
 * DAL method on each side of the line:
 *
 *   SORTED   (vetSortedClause)   — "what is in MY deck?": bulkFindByKeys,
 *                                   findRelatedBySharedCharacters.
 *   PLAYABLE (vetPlayableClause) — supply that is not card selection: Speed
 *                                   Reading's distractor characters.
 *   BY ID    (no bucket filter)  — the mark path: a lent card accepts marks.
 */

describeDb('vet buckets: sorted vs playable reads (real SQL)', () => {
  resetBetweenTests();
  const vet = new VocabEntryDAL();

  beforeAll(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  /** One card per bucket, each a 2-character word sharing 好 so the related-words read can see all four. */
  async function seedOnePerBucket() {
    const user = await createUser();
    const words = { library: '好人', provisional: '好吃', tracked: '好看', skip: '好听' } as const;
    for (const w of Object.values(words)) await createDetZh({ word1: w });
    const ids = {
      library: await createVet({ userId: user.id, entryKey: words.library, bucket: 'library' }),
      provisional: await createVet({ userId: user.id, entryKey: words.provisional, bucket: 'provisional' }),
      tracked: await createVet({ userId: user.id, entryKey: words.tracked, bucket: 'tracked' }),
      skip: await createVet({ userId: user.id, entryKey: words.skip, bucket: 'skip' }),
    };
    return { userId: user.id, words, ids };
  }

  it('a SORTED read (bulkFindByKeys) returns only the library card', async () => {
    const { userId, words } = await seedOnePerBucket();
    const rows = await vet.bulkFindByKeys(userId, Object.values(words), 'zh');
    expect(rows.map((r: any) => r.entryKey)).toEqual([words.library]);
  });

  it('the related-words read ("words you already know") hides lent and tracked rows', async () => {
    const { userId, words } = await seedOnePerBucket();
    // Ask from a word OUTSIDE the deck that shares 好 with all four.
    const related = await vet.findRelatedBySharedCharacters(userId, '好', 'zh', 10);
    expect(related.map((r) => r.entryKey)).toEqual([words.library]);
  });

  it('a PLAYABLE read (Speed Reading distractors) draws on library + provisional + tracked, never skip', async () => {
    const user = await createUser();
    // Distinct characters per bucket, so each bucket's contribution is identifiable.
    await createVet({ userId: user.id, entryKey: '山', bucket: 'library' });
    await createVet({ userId: user.id, entryKey: '水', bucket: 'provisional' });
    await createVet({ userId: user.id, entryKey: '火', bucket: 'tracked' });
    await createVet({ userId: user.id, entryKey: '木', bucket: 'skip' });

    const { chars } = await new SpeedReadingDAL().getLibraryDistractors(user.id, 'zh');
    expect(chars.map((c) => c.char).sort()).toEqual(['山', '水', '火'].sort());
  });

  it('a lent (provisional) card accepts marks by id, and promoting it keeps them', async () => {
    const { userId, ids, words } = await seedOnePerBucket();
    const marks = new FlashcardMarkService(vet, new CategoryPromotionDAL(), new MarkRequestDAL());

    const res = await marks.applyMark({ userId, cardId: ids.provisional, isCorrect: true, markType: 'recognition', surface: 'flp' });
    expect(res.suppressed).toBe(false);
    expect((await readTypedMarkHistory(ids.provisional)).recognition).toHaveLength(1);
    // Still hidden from the deck…
    expect(await vet.bulkFindByKeys(userId, [words.provisional], 'zh')).toEqual([]);

    // …until sorted: promotion is IN PLACE, so the mark earned while lent survives.
    await vet.promoteRowToLibrary(ids.provisional, 'zh');
    const [promoted] = await vet.bulkFindByKeys(userId, [words.provisional], 'zh');
    expect(promoted.id).toBe(ids.provisional);
    expect(promoted.typedMarkHistory?.recognition).toHaveLength(1);
  });

  it('the bucket CHECK constraint rejects an unknown bucket', async () => {
    const user = await createUser();
    await expect(createVet({ userId: user.id, entryKey: '好', bucket: 'lent' as any })).rejects.toThrow(/chk_zh_starter_pack_bucket/);
  });
});

describeDb('vet language scoping: identity is (userId, entryKey, language) (real SQL)', () => {
  resetBetweenTests();
  const vet = new VocabEntryDAL();

  it('a zh read never returns another language\'s row with the same entryKey', async () => {
    const user = await createUser();
    await createDetZh({ word1: '好' });
    const zhId = await createVet({ userId: user.id, entryKey: '好', language: 'zh' });
    // A fixture row in the es table only — no Spanish behaviour is exercised here.
    const esId = await createVet({ userId: user.id, entryKey: '好', language: 'es' });
    expect(zhId).not.toBe(esId); // shared id sequence across the pair

    const zh = await vet.findByUserAndKey(user.id, '好', 'zh');
    expect(zh?.id).toBe(zhId);
    expect(zh?.language).toBe('zh');
    expect((await vet.bulkFindByKeys(user.id, ['好'], 'zh')).map((r) => r.id)).toEqual([zhId]);
  });

  it('a zh read never returns another USER\'s row', async () => {
    const me = await createUser();
    const other = await createUser();
    await createDetZh({ word1: '好' });
    await createVet({ userId: other.id, entryKey: '好' });

    expect(await vet.findByUserAndKey(me.id, '好', 'zh')).toBeNull();
    expect(await vet.bulkFindByKeys(me.id, ['好'], 'zh')).toEqual([]);
  });

  it('ids are globally unique across the two vet tables (one shared sequence)', async () => {
    const user = await createUser();
    const ids = [
      await createVet({ userId: user.id, entryKey: 'a', language: 'zh' }),
      await createVet({ userId: user.id, entryKey: 'a', language: 'es' }),
      await createVet({ userId: user.id, entryKey: 'b', language: 'zh' }),
      await createVet({ userId: user.id, entryKey: 'b', language: 'es' }),
    ];
    expect(new Set(ids).size).toBe(4);
  });

  it('findMarkState probes both tables by id and reports the row\'s own language', async () => {
    const user = await createUser();
    const zhId = await createVet({ userId: user.id, entryKey: '好', language: 'zh' });
    const esId = await createVet({ userId: user.id, entryKey: 'bueno', language: 'es' });

    expect(await vet.findMarkState(user.id, zhId)).toMatchObject({ language: 'zh', entryKey: '好' });
    expect(await vet.findMarkState(user.id, esId)).toMatchObject({ language: 'es', entryKey: 'bueno' });
  });

  it('the (userId, entryKey, language) unique constraint rejects a duplicate card', async () => {
    const user = await createUser();
    await createVet({ userId: user.id, entryKey: '好' });
    await expect(createVet({ userId: user.id, entryKey: '好', bucket: 'provisional' })).rejects.toThrow(/vocabentries_zh_user_key_language_unique/);
  });

  it('KNOWN GAP: nothing in the schema stops a vocabentries_zh row from carrying language = \'es\'', async () => {
    // vetTableForLanguage routes by language, and every vet read ALSO filters on
    // ve.language, so such a row would be invisible to both languages' reads while
    // still occupying its (userId, entryKey, language) slot. No writer produces one
    // today; a CHECK (language = 'zh') would make it impossible. Pinned here so adding
    // that constraint shows up as a deliberate change (flip this to expect a reject).
    const user = await createUser();
    const rows = await sql(
      `INSERT INTO vocabentries_zh ("userId", "entryKey", language, "starterPackBucket") VALUES ($1, 'x', 'es', 'library') RETURNING id`,
      [user.id],
    );
    expect(rows).toHaveLength(1);
  });
});
