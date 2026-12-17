import { IconButton, useTheme } from "@mui/material";
import Icon from "../../../components/Icon";
import { SPEAKER_BUTTON_SIZE } from "../../../components/SpeakerButton";

/**
 * EipCompareButton — the eip's way into Compare: an icon right after the speaker in the trail
 * row (EipUpperPanel), drawn as the speaker's twin (same box, glyph size and tones). Acts on
 * the word the panel is SHOWING, so a drilled-into word can be compared too.
 *
 * Layer: feature component (src/features/flashcards). Depended on by: InfoCardSection.
 * Docs: docs/WORD_COMPARE_FEATURE.md § Entry point.
 */
const stop = (e: React.SyntheticEvent) => e.stopPropagation();

const EipCompareButton: React.FC<{ onClick: () => void }> = ({ onClick }) => {
    const theme = useTheme();
    return (
        <IconButton
            className="eip-compare-button"
            size="small"
            aria-label="Compare with another word"
            onClick={(e) => { stop(e); onClick(); }}
            onMouseDown={stop}
            onTouchStart={stop}
            onTouchEnd={stop}
            sx={{
                width: SPEAKER_BUTTON_SIZE,
                height: SPEAKER_BUTTON_SIZE,
                color: theme.palette.flashcard.textSecondary,
                "&:hover": { color: theme.palette.flashcard.onSurface },
            }}
        >
            <Icon name="compare_arrows" size={20} />
        </IconButton>
    );
};

export default EipCompareButton;
