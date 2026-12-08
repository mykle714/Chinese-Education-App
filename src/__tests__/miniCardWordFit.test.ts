import { describe, expect, it } from "vitest";
import { MINI_CARD_DIMENSIONS, miniCardWordFit } from "../components/miniCardFace";

// miniCardFace.ts → miniCardWordFit: the `large` big-preview face and the enlarged-word
// variant acp's multi-card packs use (docs/SORT_CARDS_REQUIREMENTS.md § 4.5).
describe("miniCardWordFit", () => {
    it("sizes the large face two to a row of the 364px cards-page grid", () => {
        expect(2 * MINI_CARD_DIMENSIONS.large.width + 16 + 2 * 28).toBe(364);
    });

    it("sets every word on the large face at sm, fitting four characters on one line", () => {
        for (const word of ["酷", "咖啡", "巧克力", "一模一样"]) {
            const fit = miniCardWordFit(word, "zh", "large");
            expect(fit).toMatchObject({ cpcdSize: "sm", wraps: false, showIcon: true });
        }
    });

    it("wraps 5+ characters on the large face, dropping the icon", () => {
        const fit = miniCardWordFit("中华人民共和国", "zh", "large");
        expect(fit).toMatchObject({ cpcdSize: "sm", wraps: true, showIcon: false });
    });

    it("enlarges a 1–2 character zh word on the regular and compact faces", () => {
        expect(miniCardWordFit("咖啡", "zh", "regular", { enlargedWord: true })).toMatchObject({ cpcdSize: "smd", iconSize: 18 });
        expect(miniCardWordFit("酷", "zh", "compact", { enlargedWord: true })).toMatchObject({ cpcdSize: "sm", iconSize: 16 });
    });

    it("leaves longer words, Spanish, and the un-flagged default alone", () => {
        expect(miniCardWordFit("巧克力", "zh", "regular", { enlargedWord: true }).cpcdSize).toBe("xs");
        expect(miniCardWordFit("sí", "es", "regular", { enlargedWord: true }).cpcdSize).toBe("xs");
        expect(miniCardWordFit("咖啡", "zh", "regular")).toMatchObject({ cpcdSize: "xs", iconSize: 26, keyTop: 46 });
    });
});
