import type { RefObject } from "react";
import { Box, CircularProgress, InputBase, Typography } from "@mui/material";
import { HeaderIconButton } from "../../components/PageHeader";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { SIZE } from "../../theme/scale";
import { SENTENCE_TILES_TEXT_MAX_CHARS } from "../../../server/contracts/sentenceTiles";
import { KEEP_OPEN_VALUE, OPT_OUT_ATTRIBUTE } from "../beginnerKeyboard";

/**
 * SentenceTilesTextField — the sentence box above the hand (docs/SENTENCE_TILES_GAME.md § "Pages" →
 * the sentence box). Type Chinese and its words appear below as hand tiles, updated as you type;
 * type English or pinyin and the page raises dictionary results above (SentenceTilesWordResults).
 *
 * An ordinary field, so the app-wide Beginner Keyboard serves it. One fixed height in every state,
 * so the board above never resizes.
 *
 * Layer: feature component, presentational. State: useSentenceHand.ts.
 */
export default function SentenceTilesTextField({ inputRef, composingRef, value, onChange, segmenting, overflowing, readOnly }: {
    inputRef: RefObject<HTMLInputElement | null>;
    /** Set while the phone's keyboard is mid-word (an IME composition), for the page to read. */
    composingRef: RefObject<boolean>;
    value: string;
    onChange: (text: string) => void;
    /** The text is being split into tiles. */
    segmenting: boolean;
    /** The sentence has more words than the hand can hold. */
    overflowing: boolean;
    readOnly: boolean;
}) {
    return (
        <Box
            className="sentence-tiles-text"
            // `keep`: the Clear key leaves the keyboard up.
            {...{ [OPT_OUT_ATTRIBUTE]: KEEP_OPEN_VALUE }}
            sx={{ flexShrink: 0, display: "flex", alignItems: "center", gap: "8px", height: 42, margin: "8px 16px 0", padding: "0 4px 0 12px", borderRadius: "12px", border: `1px solid ${COLORS.border}`, backgroundColor: COLORS.white }}
        >
            <InputBase
                className="sentence-tiles-text__input"
                inputRef={inputRef}
                onCompositionStart={() => { composingRef.current = true; }}
                onCompositionEnd={() => { composingRef.current = false; }}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                readOnly={readOnly}
                placeholder="Chinese, pinyin or English"
                inputProps={{ "aria-label": "Type a Chinese sentence, or look up a word in pinyin or English", autoComplete: "off", maxLength: SENTENCE_TILES_TEXT_MAX_CHARS }}
                // bodyLg (16px): iOS zooms the page into a smaller field on focus.
                sx={{ flex: 1, minWidth: 0, fontFamily: FONTS.sans, fontSize: SIZE.bodyLg, color: COLORS.onSurface }}
            />
            {overflowing && (
                <Typography className="sentence-tiles-text__full" sx={{ fontFamily: FONTS.sans, fontSize: SIZE.caption, color: COLORS.dangerInk, whiteSpace: "nowrap" }}>No room for more tiles</Typography>
            )}
            {segmenting && <CircularProgress className="sentence-tiles-text__spinner" size={14} />}
            {value && !readOnly && (
                <HeaderIconButton className="sentence-tiles-text__clear" icon="close" label="Clear the sentence" onClick={() => onChange("")} />
            )}
        </Box>
    );
}
