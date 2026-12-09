-- Imposter object list, step 1: every discoverable zh noun of ≤ 4 characters (docs/IMPOSTER_GAME.md § 4a).
-- Proper names are dropped up front (first gloss starts with a capital) so the AI classifier never pays for them.
-- Columns: id, word1, difficulty, first three glosses joined by " | ".
\copy (select id, word1, difficulty, array_to_string(array(select jsonb_array_elements_text(definitions) limit 3), ' | ') from dictionaryentries_zh where discoverable and language='zh' and difficulty is not null and char_length(word1) <= 4 and "partsOfSpeech" ? 'noun' and definitions->>0 !~ '^[A-Z]' order by difficulty, id) to stdout with (format csv, delimiter E'\t')
