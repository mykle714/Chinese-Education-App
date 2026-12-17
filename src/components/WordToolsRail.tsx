import { Box } from "@mui/material";
import type { SxProps, Theme } from "@mui/material/styles";
import PracticeWritingButton from "./handwriting/PracticeWritingButton";
import { CARD_BASE_WIDTH } from "../features/flashcards/constants";
import type { VocabEntry } from "../types";

/**
 * `WordToolsRail` — the design's `.wtl` row of word tools. It holds one pill, `Write it` (the
 * practice-writing popup, docs/PRACTICE_WRITING.md), at the bottom of the eip's DEFINITION tab
 * on the reference hosts (EipSheet `showWordTools` → InfoCardPanelBody `definitionFooter`:
 * the Dictionary page, the Reader).
 *
 * The other word tools live where they act: Compare is the icon beside the eip's speaker
 * (EipCompareButton, docs/WORD_COMPARE_FEATURE.md) and Customize the pencil in the flp's and
 * the card view's headers (docs/CARD_ICON_LAYOUT.md § "Entry point").
 *
 * Writing is Chinese-only and capped at four characters (the button owns that gate); for any
 * other word the rail renders nothing rather than an empty strip.
 *
 * Layer: shared component. Depended on by: EipSheet.
 */
export interface WordToolsRailProps {
    entry: VocabEntry;
    className?: string;
    sx?: SxProps<Theme>;
}

export const WordToolsRail: React.FC<WordToolsRailProps> = ({ entry, className, sx }) => {
    // Re-checked here purely to decide whether the CONTAINER is worth rendering;
    // PracticeWritingButton owns the real gate and returns null on its own.
    if (entry.language !== "zh" || [...entry.entryKey].length > 4) return null;

    return (
        <Box
            className={className ? `word-tools-rail ${className}` : "word-tools-rail"}
            sx={[
                {
                    display: "flex",
                    justifyContent: "center",
                    maxWidth: CARD_BASE_WIDTH,
                    width: "100%",
                    // `Write it` is wrapped in a star Badge, so the flex child is the Badge
                    // rather than the pill — push the stretch down onto the pill itself.
                    "& .MuiBadge-root": { display: "flex", flex: 1, minWidth: 0 },
                    "& .MuiBadge-root > *": { width: "100%" },
                },
                ...(Array.isArray(sx) ? sx : [sx]),
            ]}
            onPointerDown={(e) => e.stopPropagation()}
        >
            <PracticeWritingButton
                character={entry.entryKey}
                language={entry.language}
                // `|| undefined` so a dictionary-only entry (no vet row) records no
                // writing mark rather than posting one against card 0.
                vocabEntryId={entry.id || undefined}
                appearance="rail"
            />
        </Box>
    );
};

export default WordToolsRail;
