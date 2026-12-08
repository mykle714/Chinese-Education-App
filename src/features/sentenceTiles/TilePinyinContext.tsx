import { createContext, useContext, useMemo, type ReactNode } from "react";
import { useFlashcardLearnSettings } from "../../hooks/useFlashcardLearnSettings";
import { SENTENCE_TILES_FREE_WORDS } from "../../../server/contracts/sentenceTiles";
import type { SentenceTilesWordInfo } from "../../../server/contracts/sentenceTiles";

/**
 * TilePinyinContext — hands every TileFace its word's pinyin, and the learner's pinyin-colour
 * setting (`showPinyinColor`, the same toggle the flp and the other games honour), without
 * threading props through
 * the four components that draw tiles (board, rack, unsent board tiles,
 * Grammar tray). docs/SENTENCE_TILES_GAME.md § "Pages" → Tiles.
 *
 * Source: the game view's `words` map (server-resolved display pinyin, tone-marked and
 * space-separated, one syllable per character). A free grammar word placed this turn is not in
 * that map yet, so its authored particle reading (SENTENCE_TILES_FREE_WORDS) is the fallback —
 * also used with no provider at all.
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
    // Memoized so the memo'd rack / board tiles don't re-render on every page render.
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
