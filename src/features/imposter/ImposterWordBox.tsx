import { useEffect, useState } from "react";
import { Box, Button, InputBase, Typography } from "@mui/material";
import Icon from "../../components/Icon";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { SIZE, WEIGHT } from "../../theme/scale";
import {
    IMPOSTER_MAX_WORD_CHARS,
    IMPOSTER_WORD_PROBLEM_TEXT,
    checkEmittedWord,
    checkGuess,
    imposterCharCount,
} from "../../../server/contracts/imposter";
import ImposterQuickDictionary from "./ImposterQuickDictionary";
import { GAME_HUE, keyButtonSx, mutedSx, panelSx } from "./imposterStyles";

/**
 * ImposterWordBox — the 4-character box for an EMITTED WORD on your turn, and for the caught
 * imposter's GUESS (docs/IMPOSTER_GAME.md § 2b, § 2e), with the quick dictionary above it (§ 5).
 *
 *   - The box holds at most IMPOSTER_MAX_WORD_CHARS characters (counted as code points).
 *   - Every change is reported via `onDraft` (emit only): the server emits the box's value, or
 *     its last non-empty value, when the turn times out.
 *   - Submit is checked locally first with the shared rule (contract → checkEmittedWord /
 *     checkGuess) so the reason shows at once; the server re-checks and may still refuse
 *     (`refusal`). An imposter's client has no target, so only the shape rules run locally.
 *   - A dictionary result REPLACES the box's value: the box holds one word.
 *
 * `data-beginner-keyboard="keep"` on the whole block: the Beginner Keyboard dismisses on focus
 * leaving its fields, and the dictionary field and Submit button sit inside this block.
 *
 * Referenced by: src/features/imposter/ImposterPage.tsx.
 */
export interface ImposterWordBoxProps {
    mode: "emit" | "guess";
    /** The crew's target (refuses the target locally); null for an imposter. */
    target: string | null;
    secondsLeft: number | null;
    onDraft?(text: string): void;
    onSubmit(word: string): void;
    /** The server's last refusal for this action. */
    refusal: string | null;
}

function clampChars(text: string): string {
    return [...text].slice(0, IMPOSTER_MAX_WORD_CHARS).join("");
}

export default function ImposterWordBox({ mode, target, secondsLeft, onDraft, onSubmit, refusal }: ImposterWordBoxProps) {
    const [text, setText] = useState("");
    const [problem, setProblem] = useState<string | null>(null);
    const [dictionaryOpen, setDictionaryOpen] = useState(false);

    useEffect(() => {
        if (refusal) setProblem(refusal);
    }, [refusal]);

    const change = (value: string) => {
        const next = clampChars(value);
        setText(next);
        setProblem(null);
        onDraft?.(next);
    };

    const submit = () => {
        const local = mode === "emit" ? checkEmittedWord(text, target) : checkGuess(text);
        if (local) {
            setProblem(IMPOSTER_WORD_PROBLEM_TEXT[local]);
            return;
        }
        onSubmit(text.trim());
    };

    return (
        <Box className="imposter-word-box" data-beginner-keyboard="keep" sx={{ ...panelSx, p: 1.5, display: "flex", flexDirection: "column", gap: 1 }}>
            <Box className="imposter-word-box__header" sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <Typography className="imposter-word-box__title" sx={{ fontFamily: FONTS.sans, fontSize: SIZE.body, fontWeight: WEIGHT.semibold, flex: 1 }}>
                    {mode === "emit" ? "Your turn — give one word" : "Guess the word!"}
                </Typography>
                {secondsLeft !== null && (
                    <Typography className="imposter-word-box__timer" sx={{ ...mutedSx, fontVariantNumeric: "tabular-nums", color: secondsLeft <= 5 ? COLORS.redMk : COLORS.textSecondary }}>
                        {secondsLeft}s
                    </Typography>
                )}
                <Button
                    className="imposter-word-box__dictionary-toggle"
                    onClick={() => setDictionaryOpen((open) => !open)}
                    aria-label="Quick dictionary"
                    sx={{ ...keyButtonSx(dictionaryOpen ? GAME_HUE.tint : COLORS.cardFace), minHeight: 32, px: 1 } as object}
                >
                    <Icon name="menu_book" size={18} />
                </Button>
            </Box>

            {dictionaryOpen && <ImposterQuickDictionary onSelect={change} />}

            <Box className="imposter-word-box__row" sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <InputBase
                    className="imposter-word-box__input"
                    value={text}
                    onChange={(e) => change(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter") {
                            e.preventDefault();
                            submit();
                        }
                    }}
                    placeholder={`≤ ${IMPOSTER_MAX_WORD_CHARS} characters`}
                    inputProps={{ "aria-label": mode === "emit" ? "Your word" : "Your guess", autoComplete: "off" }}
                    sx={{
                        flex: 1,
                        px: 1.5,
                        height: 44,
                        border: `1px solid ${COLORS.border}`,
                        borderRadius: "10px",
                        backgroundColor: COLORS.white,
                        fontFamily: FONTS.cjk,
                        fontSize: SIZE.subtitle,
                        color: COLORS.onSurface,
                    }}
                />
                <Typography className="imposter-word-box__count" sx={{ ...mutedSx, fontSize: SIZE.caption }}>
                    {imposterCharCount(text)}/{IMPOSTER_MAX_WORD_CHARS}
                </Typography>
                <Button className="imposter-word-box__submit" onClick={submit} disabled={!text.trim()} sx={keyButtonSx(GAME_HUE.mid)}>
                    {mode === "emit" ? "Give word" : "Guess"}
                </Button>
            </Box>

            {problem && (
                <Typography className="imposter-word-box__problem" sx={{ fontFamily: FONTS.sans, fontSize: SIZE.caption, color: COLORS.dangerInk }}>
                    {problem}
                </Typography>
            )}
        </Box>
    );
}
