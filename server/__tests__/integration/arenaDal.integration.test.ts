import { expect, it } from 'vitest';
import { ArenaDAL } from '../../dal/implementations/ArenaDAL.js';
import type { ArenaMemberSeed } from '../../dal/interfaces/IArenaDAL.js';
import { describeDb, resetBetweenTests, sql } from './harness/db.js';
import { createUser } from './harness/fixtures.js';

/**
 * ArenaDAL round-trips against real SQL (migration 146, docs/ARENA_FEATURE.md § 9).
 *
 * The pure suite's arenaDal.test.ts asserts the resolution STATEMENTS; the comment
 * there notes that the constraints themselves "were verified against the dev
 * database when migration 146 was applied" — once, by hand. This file makes that
 * check repeatable: the live-uniqueness index rejects a second live seat, the
 * create is atomic (a rejected member leaves no orphan arena), and resolution
 * frees every seat so the same learner can be seated again next week.
 */

const WEEK = { weekStartsAt: new Date('2026-12-15T04:00:00Z'), closesAt: new Date('2026-12-20T16:00:00Z') };
const ARENA = { division: 3, timezone: 'UTC', geoCellPrefix: null, formationKind: 'batch' as const, ...WEEK };

function bot(i: number): ArenaMemberSeed {
  return { userId: null, language: 'zh', syntheticName: `Bot ${i}`, syntheticSeed: i, syntheticTarget: 100 + i };
}

describeDb('ArenaDAL (real SQL)', () => {
  resetBetweenTests();
  const dal = new ArenaDAL();

  it('creates an arena with its members and finds the learner\'s live arena', async () => {
    const user = await createUser();
    const arena = await dal.createArenaWithMembers(ARENA, [{ userId: user.id, language: 'zh' }, bot(1), bot(2)]);

    expect(await dal.listMembers(arena.id)).toHaveLength(3);
    expect((await dal.findLiveArenaForUser(user.id, 'zh'))?.id).toBe(arena.id);
    expect(await dal.findLiveArenaForUser(user.id, 'es')).toBeNull(); // per (user, language)
  });

  it('rejects a second LIVE seat for the same (user, language), atomically — no orphan arena', async () => {
    const user = await createUser();
    await dal.createArenaWithMembers(ARENA, [{ userId: user.id, language: 'zh' }, bot(1)]);

    await expect(
      dal.createArenaWithMembers(ARENA, [{ userId: user.id, language: 'zh' }, bot(2)]),
    ).rejects.toThrow();
    // The failed create rolled back its arenas INSERT too.
    expect(await sql(`SELECT id FROM arenas`)).toHaveLength(1);
  });

  it('credits minutes only to the live membership', async () => {
    const user = await createUser();
    const arena = await dal.createArenaWithMembers(ARENA, [{ userId: user.id, language: 'zh' }, bot(1)]);
    await dal.addMinutes(user.id, 'zh', 7);
    await dal.addMinutes(user.id, 'zh', 2.6); // rounded

    const human = (await dal.listMembers(arena.id)).find((m) => m.userId === user.id);
    expect(human?.minutesEarned).toBe(10);
  });

  it('resolution stamps once, writes standings, frees EVERY seat, and freezes the board', async () => {
    const user = await createUser();
    const arena = await dal.createArenaWithMembers(ARENA, [{ userId: user.id, language: 'zh' }, bot(1), bot(2)]);
    const members = await dal.listMembers(arena.id);
    const human = members.find((m) => m.userId === user.id)!;

    // Ranks only the human — liveness must still clear for the bots it did not rank.
    expect(await dal.resolveArena(arena.id, [{ memberId: human.id, finalRank: 1, divisionChange: 1 }])).toBe(true);
    expect(await dal.resolveArena(arena.id, [])).toBe(false); // idempotency guard

    const after = await dal.listMembers(arena.id);
    expect(after.every((m) => m.isLive === false)).toBe(true);
    expect(after.find((m) => m.id === human.id)).toMatchObject({ finalRank: 1, divisionChange: 1 });
    expect((await dal.findArenaById(arena.id))?.resolvedAt).toBeInstanceOf(Date);
    expect(await dal.findLiveArenaForUser(user.id, 'zh')).toBeNull();
    expect((await dal.findLastResolvedArenaForUser(user.id, 'zh'))?.id).toBe(arena.id);

    // Minutes after close do not move a finished board…
    await dal.addMinutes(user.id, 'zh', 5);
    expect((await dal.listMembers(arena.id)).find((m) => m.id === human.id)?.minutesEarned).toBe(0);

    // …and the freed seat lets the learner join next week's arena.
    const next = await dal.createArenaWithMembers(ARENA, [{ userId: user.id, language: 'zh' }, bot(3)]);
    expect((await dal.findLiveArenaForUser(user.id, 'zh'))?.id).toBe(next.id);
  });

  it('a straggler takes a bot\'s seat, keeping the arena the same size', async () => {
    const seated = await createUser();
    const straggler = await createUser();
    const arena = await dal.createArenaWithMembers(ARENA, [{ userId: seated.id, language: 'zh' }, bot(1), bot(2)]);

    expect(await dal.replaceSyntheticWithHuman(arena.id, straggler.id, 'zh')).toBe(true);
    const members = await dal.listMembers(arena.id);
    expect(members).toHaveLength(3);
    expect(members.filter((m) => m.userId === null)).toHaveLength(1);
    const taken = members.find((m) => m.userId === straggler.id)!;
    expect(taken).toMatchObject({ syntheticName: null, syntheticSeed: null, syntheticTarget: null, minutesEarned: 0 });
  });

  it('division defaults to 1 for a learner with no user_languages row, and round-trips', async () => {
    const user = await createUser();
    expect(await dal.getDivision(user.id, 'zh')).toBe(1);
    await sql(`INSERT INTO user_languages ("userId", language) VALUES ($1, 'zh')`, [user.id]);
    await dal.setDivision(user.id, 'zh', 5);
    expect(await dal.getDivision(user.id, 'zh')).toBe(5);
  });
});
