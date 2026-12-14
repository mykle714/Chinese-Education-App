/**
 * Build/deploy validation for authored sort packs (sort_packs, migration 93; sentence
 * columns dropped in migration 95).
 *
 * LAYER: reference-data integrity check (read-only). Run on PPE after authoring a pack
 * (PPE is the source of truth for sort_packs; dev receives it via /data-ppe-to-dev —
 * docs/SORT_PACKS_IMPLEMENTATION.md § 2.1), or in CI. Flags structural problems: empty/oversized packs, non-existent
 * entryIds, entryWords drift, cards with no det.difficulty, and a word of 3+ characters
 * in a multi-card pack, and a word acp never offers (`ACP_EXCLUDED_WORDS` — grammatical
 * words whose dd is jargon; both rules in server/utils/sortPackRules.ts). A pack's level is
 * DERIVED (MAX det.difficulty over its cards, migration 177 — mirrors
 * SortPacksDAL → _packsWithLevelSql), so an unlevelled card silently lowers its pack
 * and an all-unlevelled pack is never served; both are violations here.
 *
 * Usage (dev, from server/):  npx tsx scripts/validate-sort-packs.ts
 * Usage (PPE):  docker exec cow-backend node dist/scripts/validate-sort-packs.js
 * Exit code 0 = all valid; 1 = at least one violation (fails the pipeline).
 */
import dotenv from 'dotenv';
dotenv.config({ path: '.env' });
import db from '../db.js';
import { dictTableForLanguage } from '../dal/shared/dictTable.js';
import { isTooLongForMultiCardPack, MULTI_CARD_PACK_MAX_WORD_CHARS, isExcludedFromAcp, ACP_EXCLUDED_WORDS } from '../utils/sortPackRules.js';

// Mirrored by src/features/discover/AddCardsPage.tsx → MAX_CARDS_PER_PACK (undo depth +
// the compact dock layout, docs/SORT_CARDS_REQUIREMENTS.md §4.5, are sized off it).
const MAX_CARDS_PER_PACK = 4;

interface PackRow {
  id: number;
  language: string;
  packOrder: number;
  entryIds: number[];
  entryWords: string[];
}

async function main(): Promise<void> {
  const client = await db.getClient();
  const violations: string[] = [];

  try {
    const { rows: packs } = await client.query<PackRow>(
      `SELECT id, language, "packOrder", "entryIds", "entryWords"
       FROM sort_packs ORDER BY language, "packOrder", id`
    );
    console.log(`Validating ${packs.length} sort pack(s)…`);

    for (const pack of packs) {
      let where = `pack ${pack.id} (${pack.language} #${pack.packOrder})`;

      // Structural checks.
      if (!pack.entryIds || pack.entryIds.length === 0) {
        violations.push(`${where}: has no entryIds`);
        continue;
      }
      if (pack.entryIds.length > MAX_CARDS_PER_PACK) {
        violations.push(`${where}: ${pack.entryIds.length} cards (max ${MAX_CARDS_PER_PACK})`);
      }

      // Load the referenced cards' headwords from the per-language det table.
      const det = dictTableForLanguage(pack.language);
      const { rows: cards } = await client.query<{ id: number; word1: string; difficulty: number | null }>(
        `SELECT id, word1, difficulty FROM ${det} WHERE id = ANY($1::int[])`,
        [pack.entryIds]
      );
      const byId = new Map(cards.map((c) => [c.id, c.word1]));

      // Derived level = the hardest card's difficulty (same rule as the serve path).
      const levels = cards.map((c) => c.difficulty).filter((d): d is number => d !== null);
      where = `pack ${pack.id} (${pack.language} L${levels.length ? Math.max(...levels) : '?'} #${pack.packOrder})`;
      if (levels.length === 0) {
        violations.push(`${where}: no card has a det.difficulty — the pack has no level and is never served`);
      }
      for (const c of cards) {
        if (c.difficulty === null) {
          violations.push(`${where}: card ${c.id} (${c.word1}) has no det.difficulty — it is ignored when deriving the pack's level`);
        }
      }

      for (const id of pack.entryIds) {
        if (!byId.has(id)) {
          violations.push(`${where}: entryId ${id} not found in ${det}`);
        }
      }

      // A multi-card pack holds short words only (server/utils/sortPackRules.ts). The
      // serve path drops an offending card rather than serving it in the pack, so a
      // violation here means the pack ships with fewer cards than it was authored with.
      if (pack.entryIds.length > 1) {
        for (const c of cards) {
          if (isTooLongForMultiCardPack(c.word1, pack.language)) {
            violations.push(`${where}: card ${c.id} (${c.word1}) has more than ${MULTI_CARD_PACK_MAX_WORD_CHARS} characters — a multi-card pack may not hold it (it is served as a single instead)`);
          }
        }
      }

      // acp never offers these words (ACP_EXCLUDED_WORDS), and the serve path deliberately
      // does NOT filter authored packs — so a listed word in a pack would reach the learner.
      // Authoring must keep them out; this is the check that it did.
      for (const c of cards) {
        if (isExcludedFromAcp(c.word1, pack.language)) {
          violations.push(`${where}: card ${c.id} (${c.word1}) is on the acp exclusion list (dd "${ACP_EXCLUDED_WORDS[pack.language][c.word1]}") — remove it from the pack`);
        }
      }

      // entryWords (migration 96) is trigger-maintained, but check it hasn't drifted
      // (e.g. from a bulk write that bypassed the trigger's UPDATE OF columns).
      const expectedWords = pack.entryIds.map((id) => byId.get(id)).filter((w): w is string => w !== undefined);
      if (JSON.stringify(pack.entryWords) !== JSON.stringify(expectedWords)) {
        violations.push(`${where}: entryWords ${JSON.stringify(pack.entryWords)} out of sync with entryIds (expected ${JSON.stringify(expectedWords)})`);
      }
    }
  } finally {
    client.release();
  }

  if (violations.length > 0) {
    console.error(`\n❌ ${violations.length} sort-pack violation(s):`);
    for (const v of violations) console.error(`   - ${v}`);
    process.exit(1);
  }
  console.log('✅ All sort packs valid.');
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
