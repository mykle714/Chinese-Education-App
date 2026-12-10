import db from '../../db.js';
const words = process.argv[2].split(',');
const client = await db.getClient();
try {
  const { rows } = await client.query(
    `SELECT word1, "enrichmentLog"->'chinese/backfill-example-sentences' as es_log
     FROM dictionaryentries_zh WHERE language='zh' AND word1 = ANY($1::text[]) ORDER BY word1`,
    [words]
  );
  console.log(JSON.stringify(rows, null, 1));
} finally {
  client.release();
  await db.end?.();
}
