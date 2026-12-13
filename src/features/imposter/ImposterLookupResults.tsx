import { Box, ButtonBase, CircularProgress } from "@mui/material";
import ScrollArrow from "../../components/ScrollArrow";
import { useHorizontalScrollArrows } from "../../hooks/useHorizontalScrollArrows";
import ForeignText from "../../components/ForeignText";
import type { DictionaryEntry } from "../../types";
import { resolveSearchRowView } from "../../utils/definitionUtils";

/**
 * ImposterLookupResults — the quick dictionary's result strip (docs/IMPOSTER_GAME.md § 5).
 *
 * REVIVED from Immersive World's hint tray (`IWLookupResults.tsx` on the
 * `archive/night-market-immersive-world` branch) and moved here, per § 5. Behaviour unchanged:
 *
 *   - A result is the WORD AND ITS PINYIN, no gloss: the player typed the meaning, so the open
 *     question is how the word is written. No gloss also keeps `ddCollisionKey`
 *     (GLOSS_CONFUSABILITY.md) out of scope — nothing here asks a learner to choose between glosses.
 *   - It PAGES: reaching the right edge fires `onReachEnd` and the tray appends the next page,
 *     so nothing already read moves. The shared hook also fires it when the strip does not
 *     overflow at all, so a wide desktop is never stranded on a short first page.
 *   - Arrows are desktop-only (`useHorizontalScrollArrows`); touch swipes the strip.
 *
 * LAYER: presentation. Owns no query/paging state — ImposterQuickDictionary does.
 * Referenced by: src/features/imposter/ImposterQuickDictionary.tsx.
 */
export interface ImposterLookupResultsProps {
    results: DictionaryEntry[];
    loadingMore: boolean;
    onSelect(word: string): void;
    onReachEnd(): void;
}

export default function ImposterLookupResults({ results, loadingMore, onSelect, onReachEnd }: ImposterLookupResultsProps) {
    // `results` is the re-measure trigger: replaced on a new query, extended on every page.
    const { scrollerRef, showArrows, canScrollLeft, canScrollRight, page, onScroll } =
        useHorizontalScrollArrows({ deps: results, onReachEnd });

    const arrow = (direction: -1 | 1) => {
        if (!showArrows) return null;
        return (
            <ScrollArrow
                direction={direction}
                enabled={direction === -1 ? canScrollLeft : canScrollRight}
                onClick={() => page(direction)}
                classBlock="imposter-lookup__result"
                label={direction === -1 ? "Scroll dictionary results left" : "Scroll dictionary results right"}
            />
        );
    };

    return (
        <Box className="imposter-lookup__results" sx={{ display: "flex", alignItems: "center", gap: 0.25 }}>
            {arrow(-1)}
            <Box
                ref={scrollerRef}
                className="imposter-lookup__results-scroller"
                onScroll={onScroll}
                sx={{
                    flex: 1,
                    minWidth: 0,
                    display: "flex",
                    alignItems: "flex-end",
                    gap: 1.25,
                    // The app is otherwise touchAction: none; this strip opts in to horizontal pan.
                    overflowX: "auto",
                    overflowY: "hidden",
                    touchAction: "pan-x",
                    pb: 0.5,
                    scrollbarWidth: "none",
                    "&::-webkit-scrollbar": { display: "none" },
                }}
            >
                {results.map((entry) => (
                    <ButtonBase
                        key={entry.id}
                        className="imposter-lookup__result"
                        onClick={() => onSelect(entry.word1)}
                        sx={{ borderRadius: 1, px: 0.5, py: 0.25, flex: "0 0 auto" }}
                        aria-label={`Use ${entry.word1}`}
                    >
                        <ForeignText
                            text={entry.word1}
                            pronunciation={resolveSearchRowView(entry).pronunciation}
                            language="zh"
                            size="sm"
                            compact
                        />
                    </ButtonBase>
                ))}
                {loadingMore && (
                    <Box className="imposter-lookup__results-more" sx={{ flex: "0 0 auto", display: "flex", alignItems: "center", px: 1 }}>
                        <CircularProgress size={12} />
                    </Box>
                )}
            </Box>
            {arrow(1)}
        </Box>
    );
}
