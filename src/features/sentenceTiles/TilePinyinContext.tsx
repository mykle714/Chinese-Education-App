import { createContext, useContext, useMemo, type ReactNode } from "react";
import { useFlashcardLearnSettings } from "../../hooks/useFlashcardLearnSettings";
import { SENTENCE_TILES_FREE_WORDS } from "../../../server/contracts/sentenceTiles";
import type { SentenceTilesWordInfo } from "../../../server/contracts/sentenceTiles";

/**
 * TilePinyinContext — hands every TileFace its word's pinyin, and the learner's pinyin-colour
 * setting (`showPinyinColor`, the same toggle the flp and the other games honour), without
 * threading props through
 * the components that draw tiles (board, hand, unsent board tiles). docs/SENTENCE_TILES_GAME.md § "Pages" → Tiles.
 *
 * Source: the game view's `words` map plus the hand's words (server-resolved display pinyin, tone-marked and
 * space-separated, one syllable per character). A free word missing from that map
 * (or a tile drawn with no provider at all) falls back to its authored reading
 * (SENTENCE_TILES_FREE_WORDS).
 *
 * LAYER: client feature (features/sentenceTiles), read-only display state.
 */

const FREE_WORD_PINYIN: ReadonlyMap<string, string> = new Map(SENTENCE_TILES_FREE_WORDS.map((f) => [f.word, f.pinyin]));

interface TilePinyinValue {
    words: Record<string, SentenceTilesWordInfo>;
    /** Tone-colour the pinyin (the learner's `showPinyinColor` setting). */
    toneColor: boolean;
}

const TilePinyinContext = createContext<TilePinyinValue | null>(null);

export function TilePinyinProvider({ words, children }: { words: Record<string, SentenceTilesWordInfo>; children: ReactNode }) {
    const { settings: { showPinyinColor } } = useFlashcardLearnSettings();
    // Memoized so the memo'd hand / board tiles don't re-render on every page render.
    const value = useMemo(() => ({ words, toneColor: showPinyinColor }), [words, showPinyinColor]);
    return <TilePinyinContext.Provider value={value}>{children}</TilePinyinContext.Provider>;
}

/**
 * The pinyin to print on `word`'s tile (null when none is known: the tile then shows the word
 * alone) and whether to tone-colour it. With no provider, colour defaults to on (the setting's
 * own default).
 */
export function useTilePinyin(word: string): { pinyin: string | null; toneColor: boolean } {
    const ctx = useContext(TilePinyinContext);
    return {
        pinyin: ctx?.words[word]?.pinyin || FREE_WORD_PINYIN.get(word) || null,
        toneColor: ctx?.toneColor ?? true,
    };
}
