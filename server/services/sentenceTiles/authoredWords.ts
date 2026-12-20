/**
 * Sentence Tiles — words whose tile shows an authored reading and meaning instead of det's
 * (docs/SENTENCE_TILES_GAME.md § 2 "Display facts").
 *
 * det's FIRST sense and default reading are often the wrong ones for function words (被 → "quilt",
 * 跟 → "heel"). The free words author theirs in the contract (SENTENCE_TILES_FREE_WORDS).
 * Pinyin is one space-separated syllable per character (cpcd splits on spaces).
 *
 * LAYER: service helper (static data). Read by SentenceTilesService.wordInfo.
 */
export const AUTHORED_WORDS: ReadonlyMap<string, { pinyin: string; definition: string }> = new Map(Object.entries({
  和: { pinyin: 'hé', definition: 'and (joins nouns)' },
  或者: { pinyin: 'huò zhě', definition: 'or (in statements)' },
  还是: { pinyin: 'hái shi', definition: 'or (in questions)' },
  但是: { pinyin: 'dàn shì', definition: 'but' },
  可是: { pinyin: 'kě shì', definition: 'but' },
  不过: { pinyin: 'bú guò', definition: 'but, however' },
  因为: { pinyin: 'yīn wèi', definition: 'because' },
  所以: { pinyin: 'suǒ yǐ', definition: 'so, therefore' },
  然后: { pinyin: 'rán hòu', definition: 'then, after that' },
  如果: { pinyin: 'rú guǒ', definition: 'if' },
  虽然: { pinyin: 'suī rán', definition: 'although' },
  还有: { pinyin: 'hái yǒu', definition: 'and also' },
  要是: { pinyin: 'yào shi', definition: 'if' },
  不然: { pinyin: 'bù rán', definition: 'otherwise' },
  而且: { pinyin: 'ér qiě', definition: 'and also, moreover' },
  只要: { pinyin: 'zhǐ yào', definition: 'as long as' },
  不但: { pinyin: 'bú dàn', definition: 'not only' },
  跟: { pinyin: 'gēn', definition: 'with' },
  给: { pinyin: 'gěi', definition: 'for, to' },
  从: { pinyin: 'cóng', definition: 'from' },
  往: { pinyin: 'wǎng', definition: 'toward' },
  离: { pinyin: 'lí', definition: 'away from (distance)' },
  比: { pinyin: 'bǐ', definition: 'than (comparison)' },
  把: { pinyin: 'bǎ', definition: 'puts the object before the verb' },
  被: { pinyin: 'bèi', definition: 'by (passive)' },
  除了: { pinyin: 'chú le', definition: 'except, besides' },
  为了: { pinyin: 'wèi le', definition: 'in order to' },
  关于: { pinyin: 'guān yú', definition: 'about, concerning' },
  一: { pinyin: 'yī', definition: 'one' },
  两: { pinyin: 'liǎng', definition: 'two (before a measure word)' },
  三: { pinyin: 'sān', definition: 'three' },
  几: { pinyin: 'jǐ', definition: 'how many; a few' },
  那: { pinyin: 'nà', definition: 'that' },
  那个: { pinyin: 'nà ge', definition: 'that one' },
  这个: { pinyin: 'zhè ge', definition: 'this one' },
}));
