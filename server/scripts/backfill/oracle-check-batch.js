// Throwaway verification helper for oracle rounds — NOT part of any manifest.
// Usage: run-ppe.sh scripts/backfill/oracle-check-batch.js word1,word2,...
// NOTE: the word list is POSITIONAL (argv[2]) — it does NOT accept --words=. Passing
// --words=a,b silently drops the first word (it parses as the literal "--words=a").
import db from '../../db.js';

const words = process.argv[2].split(',');
const client = await db.getClient();
try {
  const { rows } = await client.query(
    `SELECT id, word1, pronunciation, "partsOfSpeech", "frequencyScore",
            jsonb_array_length(COALESCE("definitionClusters",'[]'::jsonb)) as nclusters,
            ("exampleSentences" IS NOT NULL AND "exampleSentences" != '[]'::jsonb) as has_es,
            jsonb_array_length(COALESCE("exampleSentences",'[]'::jsonb)) as nsent
     FROM dictionaryentries_zh WHERE language='zh' AND word1 = ANY($1::text[]) ORDER BY word1`,
    [words]
  );
  console.log(JSON.stringify(rows, null, 1));
} finally {
  client.release();
  await db.end?.();
}
