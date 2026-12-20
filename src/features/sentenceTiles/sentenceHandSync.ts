import type { SentenceTilesLookupWord } from "../../../server/contracts/sentenceTiles";

/**
 * sentenceHandSync — how the sentence box's text becomes hand tiles and dictionary searches
 * (docs/SENTENCE_TILES_GAME.md § "Pages" → the sentence box). Pure; the state lives in
 * useSentenceHand.ts. Tests: src/__tests__/sentenceHandSync.test.ts.
 *
 * LAYER: client feature helper.
 */

/** Two rows of six, which is what the page reserves. */
export const HAND_MAX_WORDS = 12;

export interface HandWord extends SentenceTilesLookupWord {
    /** Local to this hand: the same word can be in it twice. */
    id: number;
    /** Follows the sentence box's text. Absent = loose: its word left the text while the tile was on the board. */
    typed?: boolean;
}

/**
 * The hand after the text was segmented into `words` (in text order).
 *
 *   - Loose words stay, first.
 *   - A word the text still holds keeps its tile and id, so a tile already on the board (or
 *     mid-drag) is undisturbed while the sentence grows.
 *   - A typed word the text no longer holds goes, UNLESS it is on the board (`placedIds`): then it
 *     becomes a loose word. Typing must never take a tile off the board.
 *   - Past HAND_MAX_WORDS the end of the sentence is left out.
 */
export function syncTypedWords(hand: readonly HandWord[], words: readonly SentenceTilesLookupWord[], placedIds: ReadonlySet<number>): HandWord[] {
    const unused = hand.filter((w) => w.typed);
    let nextId = hand.reduce((max, w) => Math.max(max, w.id), -1) + 1;
    const typed = words.map((word): HandWord => {
        // Of two tiles for one word, the one on the board is matched first, so it stays typed.
        let at = unused.findIndex((w) => w.word === word.word && placedIds.has(w.id));
        if (at < 0) at = unused.findIndex((w) => w.word === word.word);
        const id = at < 0 ? nextId++ : unused.splice(at, 1)[0].id;
        return { ...word, id, typed: true };
    });
    const kept = [
        ...hand.filter((w) => !w.typed),
        ...unused.filter((w) => placedIds.has(w.id)).map((w) => ({ ...w, typed: false })),
    ];
    // The cut must spare placed tiles too, so unplaced words go first, from the end.
    let excess = kept.length + typed.length - HAND_MAX_WORDS;
    for (let i = typed.length - 1; i >= 0 && excess > 0; i--) {
        if (placedIds.has(typed[i].id)) continue;
        typed.splice(i, 1);
        excess--;
    }
    return [...kept, ...typed];
}

/** `text` without the `index`-th of `typedWords` (its typed tiles, in text order). */
export function textWithoutWord(text: string, typedWords: readonly string[], index: number): string {
    let from = 0;
    for (let i = 0; i <= index; i++) {
        const at = text.indexOf(typedWords[i], from);
        if (at < 0) return text; // the text has moved on since these tiles were made
        if (i === index) return text.slice(0, at) + text.slice(at + typedWords[i].length);
        from = at + typedWords[i].length;
    }
    return text;
}

/** The text's Chinese alone, its runs separated by single spaces: what gets segmented. A space is a word boundary. */
export function chineseRuns(text: string): string {
    return (text.match(/\p{Script=Han}+/gu) ?? []).join(" ");
}

/** A stretch of the text that is a dictionary search. `start` / `end` index into the text. */
export interface TextSearch {
    term: string;
    start: number;
    end: number;
}

/**
 * The text's dictionary search: its last non-Chinese stretch holding a letter or digit (English or
 * pinyin, spaces included: "train station"), without the punctuation around it. Null = none.
 */
export function searchInText(text: string): TextSearch | null {
    let found: TextSearch | null = null;
    for (const run of text.matchAll(/[^\p{Script=Han}]+/gu)) {
        const term = /[\p{L}\p{N}](?:.*[\p{L}\p{N}\p{M}])?/su.exec(run[0]);
        if (!term) continue;
        const start = run.index + term.index;
        found = { term: term[0], start, end: start + term[0].length };
    }
    return found;
}

/**
 * The text with its search replaced by the dictionary word chosen for it (`word` "" just drops the
 * search). Spaces around the word keep the segmenter from joining it to its neighbours, so the tile
 * is exactly the word that was tapped, at the price shown.
 */
export function replaceSearch(text: string, search: TextSearch, word: string): string {
    const before = text.slice(0, search.start).trimEnd();
    const after = text.slice(search.end).trimStart();
    if (!word) return [before, after].filter(Boolean).join(" ");
    return `${before ? `${before} ` : ""}${word} ${after}`;
}
