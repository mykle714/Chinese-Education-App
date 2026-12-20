import { describe, expect, it } from "vitest";
import { HAND_MAX_WORDS, chineseRuns, replaceSearch, searchInText, syncTypedWords, textWithoutWord, type HandWord } from "../features/sentenceTiles/sentenceHandSync";

/** The sentence box's tiles follow its text. Docs: docs/SENTENCE_TILES_GAME.md § "Pages". */

const look = (word: string) => ({ word, playable: true, pinyin: "", definition: "", cost: 1, points: 1 });
const NONE = new Set<number>();
const show = (hand: HandWord[]) => hand.map((w) => `${w.word}${w.id}${w.typed ? "t" : ""}`).join(" ");
const sync = (hand: HandWord[], words: string, placed: ReadonlySet<number> = NONE) =>
    syncTypedWords(hand, words.split(" ").filter(Boolean).map(look), placed);

describe("syncTypedWords", () => {
    it("keeps the tiles of words the text still holds, in text order", () => {
        const first = sync([], "我 喜欢");
        expect(show(first)).toBe("我0t 喜欢1t");
        expect(show(sync(first, "我 不 喜欢 猫"))).toBe("我0t 不2t 喜欢1t 猫3t");
    });

    it("swaps a tile when more typing changes the word", () => {
        expect(show(sync(sync([], "我 喜"), "我 喜欢"))).toBe("我0t 喜欢2t");
    });

    it("gives a repeated word one tile each time", () => {
        expect(show(sync([], "我 喜欢 我"))).toBe("我0t 喜欢1t 我2t");
    });

    it("leaves loose words alone, even when the text empties", () => {
        const picked: HandWord[] = [{ ...look("猫"), id: 0 }];
        expect(show(sync(picked, "猫"))).toBe("猫0 猫1t");
        expect(show(sync(sync(picked, "猫"), ""))).toBe("猫0");
    });

    it("never removes a tile that is on the board", () => {
        const hand = sync([], "我 喜欢");
        expect(show(sync(hand, "我", new Set([1])))).toBe("喜欢1 我0t");
        const long = sync([], Array.from({ length: HAND_MAX_WORDS }, () => "好").join(" "));
        const last = long[long.length - 1].id;
        const longer = sync([{ ...look("猫"), id: 99 }, ...long], long.map((w) => w.word).join(" "), new Set([last]));
        expect(longer).toHaveLength(HAND_MAX_WORDS);
        expect(longer.some((w) => w.id === last)).toBe(true);
    });

    it("cuts the end of a sentence too long for the hand", () => {
        const words = Array.from({ length: 15 }, (_, i) => `词${i}`).join(" ");
        const hand = sync([], words);
        expect(hand).toHaveLength(HAND_MAX_WORDS);
        expect(hand[0].word).toBe("词0");
    });
});

describe("textWithoutWord", () => {
    it("removes the chosen occurrence only, past punctuation", () => {
        expect(textWithoutWord("我喜欢猫，我", ["我", "喜欢", "猫", "我"], 3)).toBe("我喜欢猫，");
        expect(textWithoutWord("我喜欢猫", ["我", "喜欢", "猫"], 1)).toBe("我猫");
    });
});

describe("the box as a dictionary", () => {
    it("searches the last English or pinyin stretch, and nothing in plain Chinese", () => {
        expect(searchInText("我想吃面条。")).toBeNull();
        expect(searchInText("我想 12")?.term).toBe("12");
        expect(searchInText("train station ")?.term).toBe("train station");
        expect(searchInText("wo 想吃, noodles!")).toEqual({ term: "noodles", start: 7, end: 14 });
        expect(searchInText("nǐ hǎo")?.term).toBe("nǐ hǎo");
    });

    it("swaps the chosen word in, kept apart from its neighbours", () => {
        const pick = (text: string, word: string) => replaceSearch(text, searchInText(text)!, word);
        expect(pick("我想吃 noodles", "面条")).toBe("我想吃 面条 ");
        expect(pick("我want吃", "想")).toBe("我 想 吃");
        expect(pick("noodles", "面条")).toBe("面条 ");
        expect(pick("我想吃 noodles", "")).toBe("我想吃");
        expect(searchInText(pick("我想吃 noodles", "面条"))).toBeNull();
    });

    it("segments the Chinese alone, keeping the breaks", () => {
        expect(chineseRuns("他说得 很好，good")).toBe("他说得 很好");
        expect(chineseRuns("hello")).toBe("");
    });
});
