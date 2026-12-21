import { Box, ButtonBase, Typography } from "@mui/material";
import Icon from "../../components/Icon";
import TonedPronunciation from "../../components/TonedPronunciation";
import { COLORS } from "../../theme/colors";
import { LEADING, SIZE } from "../../theme/scale";
import type { SuperpositionWord } from "../../api/superposition";
import { FINISHED_INK } from "./constants";
import { LentCardIcon } from "../../components/LentCardBadge";

/** A dd's longest run, in lines: four one-character words leave each column under 100px. */
const DEFINITION_MAX_LINES = 3;

interface SuperpositionHintsProps {
    words: SuperpositionWord[];
    /** Characters currently stacked and finished. */
    finishedChars: ReadonlySet<string>;
    /** Clear space above the words, for the hint button and a break's Leave arrow. */
    topInsetPx: number;
    onSpeak: (word: SuperpositionWord) => void;
}

/**
 * What to build, in the game's header band above the board: the words side by side, each a column of
 * colored pinyin, dd and audio button, parted by a hairline divider. A word gets a green check
 * in its top corner once every character is built.
 * A finished stack is locked (board.ts → `lockFinishedStacks`), so a check never goes away.
 *
 * A lent word (`word.lent`, docs/PROVISIONAL_CARDS.md § 5) carries the lent hourglass beside
 * its audio button. The mark goes on the word's column — the question — and never on a tile:
 * a marked tile would say which pieces belong to that word.
 *
 * Only the audio button takes input. The band sits outside the board, so no tile can lie
 * over it.
 */
const SuperpositionHints: React.FC<SuperpositionHintsProps> = ({ words, finishedChars, topInsetPx, onSpeak }) => (
    // `stretch`, so every column (and its divider) runs the height of the tallest word.
    <Box className="superposition-hints" sx={{ display: "flex", alignItems: "stretch", gap: 0.5, px: 0.75, pt: `${topInsetPx}px`, pb: 0.5 }}>
        {words.map((word) => {
            const finished = word.characters.every(({ char }) => finishedChars.has(char));
            return (
                <Box
                    key={word.entryKey}
                    className={`superposition-hints__word${finished ? " superposition-hints__word--finished" : ""}`}
                    sx={{
                        position: "relative",
                        flex: "1 1 0",
                        minWidth: 0,
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: 0.5,
                        px: 0.5,
                        py: 0.5,
                        textAlign: "center",
                        // The divider: a hairline on every column's left but the first, centred in
                        // the row's gap (the tray's own hairline, COLORS.rowBorder).
                        "& + &::before": {
                            content: '""',
                            position: "absolute",
                            left: -2,
                            top: 4,
                            bottom: 4,
                            borderLeft: `1px solid ${COLORS.rowBorder}`,
                        },
                    }}
                >
                    {finished && (
                        // Pinned to the column's corner, so finishing a word does not shift its text.
                        <Icon className="superposition-hints__finished-check" name="check_circle" size={18} color={FINISHED_INK} fill={1} sx={{ position: "absolute", top: 4, right: 0 }} />
                    )}
                    {word.pinyin && (
                        <TonedPronunciation
                            className="superposition-hints__pinyin"
                            pronunciation={word.pinyin}
                            fontSize={SIZE.title}
                            gap={4}
                            justifyContent="center"
                        />
                    )}
                    <Typography
                        className="superposition-hints__definition"
                        sx={{
                            width: "100%",
                            fontSize: SIZE.subtitle,
                            lineHeight: LEADING.tight,
                            color: COLORS.onSurface,
                            overflowWrap: "anywhere",
                            display: "-webkit-box",
                            WebkitBoxOrient: "vertical",
                            WebkitLineClamp: DEFINITION_MAX_LINES,
                            overflow: "hidden",
                        }}
                    >
                        {word.definition}
                    </Typography>
                    <Box className="superposition-hints__actions" sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
                        <ButtonBase
                            className="superposition-hints__audio"
                            aria-label={`Play ${word.entryKey}`}
                            onClick={() => onSpeak(word)}
                            sx={{ width: 36, height: 36, borderRadius: "10px", border: `1px solid ${COLORS.border}` }}
                        >
                            <Icon className="superposition-hints__audio-icon" name="volume_up" size={20} />
                        </ButtonBase>
                        {word.lent && (
                            <LentCardIcon size={16} className="superposition-hints__lent-icon" title="Borrowed card" />
                        )}
                    </Box>
                </Box>
            );
        })}
    </Box>
);

export default SuperpositionHints;
