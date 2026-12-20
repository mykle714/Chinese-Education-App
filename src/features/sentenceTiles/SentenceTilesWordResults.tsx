import { useEffect, useRef } from "react";
import { Box, ButtonBase, CircularProgress, Typography } from "@mui/material";
import ForeignText from "../../components/ForeignText";
import { HeaderIconButton } from "../../components/PageHeader";
import { lookupSentenceTilesWords } from "../../api/sentenceTiles";
import { useFlashcardLearnSettings } from "../../hooks/useFlashcardLearnSettings";
import { usePagedLookup } from "../../hooks/usePagedLookup";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { roundedEdgeRimLight } from "../../theme/roundedEdge";
import { LEADING, SIZE, WEIGHT } from "../../theme/scale";
import { SHADOW } from "../../theme/shadows";
import type { SentenceTilesLookupWord } from "../../../server/contracts/sentenceTiles";
import { SENTENCE_TILES_MAX_WORD_CHARS } from "../../../server/contracts/sentenceTiles";
import { KEEP_OPEN_VALUE, OPT_OUT_ATTRIBUTE } from "../beginnerKeyboard";
import WordPrice from "./WordPrice";
import { HAND_MAX_WORDS } from "./sentenceHandSync";
import { mutedTextSx } from "./sentenceTilesStyles";

/**
 * SentenceTilesWordResults — the dictionary half of the sentence box
 * (docs/SENTENCE_TILES_GAME.md § "Pages" → the sentence box).
 *
 * English or pinyin in the box raises this card over everything above it (the board, info strip and
 * turn bar), so the box and hand stay in view. Each result shows the word, its meaning, what it
 * costs and what it is worth. A tap hands the word to the page, which swaps it into the text; the
 * search is then gone from the text, so the card closes. Close drops the search without choosing.
 *
 * Any dictionary word is listed, the free words (SENTENCE_TILES_FREE_WORDS) included. One too long
 * for a tile is shown but can't be picked.
 *
 * Touching the card keeps the keyboard up and the box focused, so typing can carry on.
 *
 * Layer: feature component. Paging: usePagedLookup. Mounted only while the box holds a search.
 */

const LIP_PX = 4;
/** Over the board's tiles, held ones included. */
const Z_INDEX = 20;

const fetchPage = (term: string, page: number) =>
    lookupSentenceTilesWords(term, page).then((r) => ({ items: r.words, totalPages: r.totalPages }));
const keyOf = (w: SentenceTilesLookupWord) => w.word;

export default function SentenceTilesWordResults({ term, creditsLeft, handFull, onPick, onClose }: {
    term: string;
    /** What the hand leaves unspent. Negative = already over budget. */
    creditsLeft: number;
    handFull: boolean;
    onPick: (word: SentenceTilesLookupWord) => void;
    onClose: () => void;
}) {
    const { settings: { showPinyinColor } } = useFlashcardLearnSettings();
    const { setQuery, results, looking, loadingMore, loadMore, searchedTerm } = usePagedLookup(fetchPage, keyOf);
    useEffect(() => { setQuery(term); }, [term, setQuery]);

    const scrollRef = useRef<HTMLDivElement | null>(null);
    // A new search starts from its best match, not from where the last list was scrolled to.
    useEffect(() => { scrollRef.current?.scrollTo({ top: 0 }); }, [searchedTerm]);

    // The next page loads when the list's end comes into view. Re-observed after each page, so a
    // page too short to push the end out of view still leads to the next one.
    const endRef = useRef<HTMLDivElement | null>(null);
    useEffect(() => {
        const end = endRef.current;
        if (!end || results.length === 0) return;
        const observer = new IntersectionObserver((seen) => { if (seen.some((e) => e.isIntersecting)) loadMore(); }, { root: scrollRef.current, rootMargin: "120px" });
        observer.observe(end);
        return () => observer.disconnect();
    }, [results, loadMore]);

    return (
        <Box
            className="sentence-tiles-word-results"
            {...{ [OPT_OUT_ATTRIBUTE]: KEEP_OPEN_VALUE }}
            onMouseDown={(e) => e.preventDefault()}
            sx={{
                position: "absolute", inset: `4px 12px ${LIP_PX}px`, zIndex: Z_INDEX, boxSizing: "border-box",
                display: "flex", flexDirection: "column", overflow: "hidden",
                backgroundColor: COLORS.cardFace, border: `1px solid ${COLORS.border}`, borderRadius: "14px",
                boxShadow: `${roundedEdgeRimLight(COLORS.cardFace)}, 0 ${LIP_PX}px 0 ${COLORS.cardWall}, ${SHADOW.float}`,
            }}
        >
            <Box className="sentence-tiles-word-results__head" sx={{ flexShrink: 0, display: "flex", alignItems: "center", gap: "8px", padding: "2px 4px 2px 14px", borderBottom: `1px solid ${COLORS.rowBorder}` }}>
                <Typography
                    className="sentence-tiles-word-results__budget"
                    sx={{ flex: 1, minWidth: 0, fontFamily: FONTS.sans, fontSize: SIZE.caption, color: creditsLeft < 0 ? COLORS.dangerInk : COLORS.textSecondary, fontVariantNumeric: "tabular-nums" }}
                >
                    {handFull
                        ? `You can hold ${HAND_MAX_WORDS} words. Remove one to add another.`
                        : creditsLeft < 0
                            ? `Your words cost ${-creditsLeft} credits more than you have.`
                            : `${creditsLeft} credits left after your words`}
                </Typography>
                {looking && <CircularProgress className="sentence-tiles-word-results__spinner" size={14} />}
                <HeaderIconButton className="sentence-tiles-word-results__close" icon="close" label="Close the search" onClick={onClose} />
            </Box>

            <Box
                ref={scrollRef}
                className="sentence-tiles-word-results__list"
                sx={{ flex: 1, minHeight: 0, overflow: "auto", touchAction: "pan-y", overscrollBehavior: "contain" }}
            >
                {results.length === 0 && !looking && searchedTerm && (
                    <Typography className="sentence-tiles-word-results__empty" sx={mutedTextSx}>No words found for “{searchedTerm}”.</Typography>
                )}
                {results.map((w) => (
                    <ButtonBase
                        key={w.word}
                        className="sentence-tiles-word-results__row"
                        disabled={!w.playable || handFull}
                        onClick={() => onPick(w)}
                        aria-label={`Add ${w.word}, ${w.definition}. ${w.cost} credits, ${w.points} points`}
                        sx={{
                            width: "100%", display: "flex", alignItems: "center", justifyContent: "flex-start", gap: "12px", padding: "8px 14px", textAlign: "left",
                            borderBottom: `1px solid ${COLORS.rowBorder}`,
                            // The list scrolls by dragging a row.
                            touchAction: "pan-y",
                            "&.Mui-disabled": { opacity: 0.45 },
                        }}
                    >
                        <ForeignText className="sentence-tiles-word-results__word" text={w.word} pronunciation={w.pinyin || undefined} language="zh" size="sm" compact useToneColor={showPinyinColor} />
                        <Box className="sentence-tiles-word-results__meaning" sx={{ flex: 1, minWidth: 0 }}>
                            <Typography sx={{ fontFamily: FONTS.sans, fontSize: SIZE.body, lineHeight: LEADING.tight, color: COLORS.onSurface, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                                {w.definition || "—"}
                            </Typography>
                            {!w.playable && (
                                <Typography className="sentence-tiles-word-results__note" sx={{ fontFamily: FONTS.sans, fontSize: SIZE.caption, fontWeight: WEIGHT.semibold, color: COLORS.textSecondary }}>
                                    Tiles hold up to {SENTENCE_TILES_MAX_WORD_CHARS} characters
                                </Typography>
                            )}
                        </Box>
                        <WordPrice cost={w.cost} points={w.points} tooDear={w.cost > creditsLeft} />
                    </ButtonBase>
                ))}
                <Box ref={endRef} className="sentence-tiles-word-results__end" sx={{ height: 1 }} />
                {loadingMore && <Box className="sentence-tiles-word-results__more" sx={{ display: "flex", justifyContent: "center", padding: "12px" }}><CircularProgress size={16} /></Box>}
            </Box>
        </Box>
    );
}
