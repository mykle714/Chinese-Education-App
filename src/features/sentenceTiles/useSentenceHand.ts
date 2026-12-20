import { useCallback, useEffect, useRef, useState } from "react";
import { segmentSentenceTilesText } from "../../api/sentenceTiles";
import type { SentenceTilesLookupWord } from "../../../server/contracts/sentenceTiles";
import { HAND_MAX_WORDS, chineseRuns, syncTypedWords, textWithoutWord, type HandWord } from "./sentenceHandSync";

/**
 * useSentenceHand — the words a player has gathered for their next line, and the sentence box that
 * fills them in (docs/SENTENCE_TILES_GAME.md § "Pages" → the hand).
 *
 * Every word comes from the sentence box (SentenceTilesTextField), typed in Chinese or chosen from
 * the dictionary results that English or pinyin raises. Its Chinese is segmented on the server
 * (gsa) shortly after each change and the tiles MIRROR it: they come and go with the text
 * (sentenceHandSync.ts has the rules).
 *
 * The hand is a CLIENT-ONLY scratchpad: the server has no idea it exists, and a word costs
 * credits only when a line containing it is accepted. Hand and text are kept per game in
 * localStorage so a player can plan while waiting for the opponent and find them again next visit.
 * A draft's are not stored (`persist` false): leaving a draft deletes the game.
 *
 * LAYER: client feature hook. Used by SentenceTilesGamePage.tsx.
 */

/** Pause after the last keystroke before the text is segmented. */
const SEGMENT_DEBOUNCE_MS = 250;

const handKey = (gameId: string) => `sentenceTiles.hand.${gameId}`;
const textKey = (gameId: string) => `sentenceTiles.text.${gameId}`;

function readStored(gameId: string): { hand: HandWord[]; text: string } {
    try {
        const text = localStorage.getItem(textKey(gameId)) ?? "";
        const parsed: unknown = JSON.parse(localStorage.getItem(handKey(gameId)) ?? "[]");
        if (!Array.isArray(parsed)) return { hand: [], text };
        const hand = parsed
            .filter((w): w is HandWord => !!w && typeof w.word === "string" && typeof w.cost === "number" && typeof w.points === "number")
            .slice(0, HAND_MAX_WORDS)
            .map((w, id) => ({ ...w, id })); // fresh ids, so stored ones can never collide
        return { hand, text };
    } catch {
        return { hand: [], text: "" }; // storage blocked or corrupt: start empty
    }
}

function writeStored(gameId: string, hand: HandWord[], text: string): void {
    try {
        if (hand.length > 0) localStorage.setItem(handKey(gameId), JSON.stringify(hand));
        else localStorage.removeItem(handKey(gameId));
        if (text) localStorage.setItem(textKey(gameId), text);
        else localStorage.removeItem(textKey(gameId));
    } catch {
        // Not persisted this time; the hand still works for this visit.
    }
}

export function useSentenceHand({ gameId, persist, ended, placedIds, onSegmentError }: {
    gameId: string | undefined;
    persist: boolean;
    ended: boolean;
    /** Hand words now on the board as unsent tiles: typing never removes one of these. */
    placedIds: ReadonlySet<number>;
    /** Segmenting failed. The tiles stay as they were; the next edit tries again. Must be stable. */
    onSegmentError: (err: unknown) => void;
}) {
    const [hand, setHand] = useState<HandWord[]>([]);
    const [text, setText] = useState("");
    const [segmenting, setSegmenting] = useState(false);
    /** How many tiles the text asks for, which can be more than the hand has room for. */
    const [textWordCount, setTextWordCount] = useState(0);
    /** The game `hand` was loaded for: nothing is written or segmented until the stored state has been read. */
    const [loadedFor, setLoadedFor] = useState<string | null>(null);
    // Read when a segmentation lands, so placing a tile doesn't re-run the request.
    const placedRef = useRef(placedIds);
    placedRef.current = placedIds;

    useEffect(() => {
        const stored = gameId ? readStored(gameId) : { hand: [], text: "" };
        setHand(stored.hand);
        setText(stored.text);
        setLoadedFor(gameId ?? null);
    }, [gameId]);

    useEffect(() => {
        if (!gameId || loadedFor !== gameId) return;
        if (ended) writeStored(gameId, [], "");
        else if (persist) writeStored(gameId, hand, text);
    }, [gameId, loadedFor, hand, text, persist, ended]);

    // Only the Chinese counts, so typing English or pinyin into the box doesn't re-segment it.
    const chinese = chineseRuns(text);

    // Text → typed tiles. Each edit cancels the previous request, so a slow answer for older text
    // can never overwrite the tiles of newer text.
    useEffect(() => {
        if (!gameId || loadedFor !== gameId) return;
        const apply = (words: SentenceTilesLookupWord[]) => {
            setTextWordCount(words.length);
            setHand((prev) => syncTypedWords(prev, words, placedRef.current));
        };
        if (!chinese) {
            setSegmenting(false);
            apply([]);
            return;
        }
        let cancelled = false;
        setSegmenting(true);
        const timer = window.setTimeout(() => {
            segmentSentenceTilesText(chinese)
                .then((res) => { if (!cancelled) apply(res.words); })
                .catch((err) => { if (!cancelled) onSegmentError(err); })
                .finally(() => { if (!cancelled) setSegmenting(false); });
        }, SEGMENT_DEBOUNCE_MS);
        return () => { cancelled = true; window.clearTimeout(timer); };
    }, [gameId, loadedFor, chinese, onSegmentError]);

    /** Remove one word. A typed one also leaves the text, or the next edit would bring it back. */
    const remove = useCallback((id: number) => {
        const typed = hand.filter((w) => w.typed);
        const index = typed.findIndex((w) => w.id === id);
        if (index >= 0) setText(textWithoutWord(text, typed.map((w) => w.word), index));
        setHand((prev) => prev.filter((w) => w.id !== id));
    }, [hand, text]);

    /**
     * These words were played. If any came from the text, that sentence is done: the box empties,
     * which also clears its leftover tiles (the words that were already on the board).
     */
    const played = useCallback((ids: ReadonlySet<number>) => {
        if (hand.some((w) => w.typed && ids.has(w.id))) setText("");
        setHand((prev) => prev.filter((w) => !ids.has(w.id)));
    }, [hand]);

    /** The text holds more words than the hand has room for. */
    const overflowing = hand.length >= HAND_MAX_WORDS && textWordCount > hand.filter((w) => w.typed).length;

    return { hand, remove, played, text, setText, segmenting, overflowing };
}
