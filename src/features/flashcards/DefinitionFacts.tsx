import { Box, Typography, useTheme } from "@mui/material";
import { CommonalityMeter } from "../../components/ScoreMeters";
import { AiGeneratedBadge } from "../../components/AiGeneratedBadge";
import { aiGeneratedCardSx, aiGeneratedTagPositionSx } from "../../theme/aiGeneratedStyling";
import EipSectionLabel from "./EipSectionLabel";
import { resolveCommonality } from "../../utils/definitionUtils";
import { WEIGHT } from "../../theme/scale";
import type { VocabEntry } from "../../types";
import { useEipColors } from "./FlashcardsLearnPage/useEipPalette";

/**
 * `DefinitionFacts` — the design's `.dfx` (artboards 20 and 20b): the measured facts
 * about a word (parts of speech, commonality), under its definition paragraph.
 *
 * ── Difficulty is hidden (2026-11-21) ─────────────────────────────────────────
 * The det `difficulty` level is no longer shown to anyone: it is an AI estimate that
 * still drives acp's adaptive leveling, game lending and provisional picks, but is not a
 * fact a learner reads. The Difficulty column was removed here; `entry.difficulty` stays
 * on the wire for those uses.
 *
 * ── One component, because there were two identical copies ────────────────────
 * This block existed VERBATIM in two places — the eip's definition tab
 * (`InfoCardTabContent`) and the cdp's Definition box (`VocabCardDetailBody`, since deleted) — at
 * ~90 lines each, down to the same comments. They had to agree, because the eip and
 * the cdp show the same word and a learner moves between them in one breath, and
 * "they happen to be the same" is not agreement. Both now render this.
 *
 * ── What the redesign changed about it ────────────────────────────────────────
 * The old strip was a row of CENTRED chips: `Difficulty` and `Commonality` side by
 * side, `Parts of Speech` on a full-width line below as a comma-joined string. Three
 * problems the design fixes:
 *
 *   • Centred values in a left-aligned reading column read as a caption to the
 *     paragraph rather than as facts of their own. `.dfx` left-aligns everything and
 *     puts each value under a mono overline, like every other section in the app.
 *   • "noun, verb, adjective, complement" as a comma-joined string read as prose.
 *     Split into separate terms delimited by a faint middle dot, each POS reads as a
 *     tag. (Per-POS sense counts used to sit beside each term; dropped
 *     2026-10-10 by request.)
 *   • Commonality (and, until 2026-11-21, difficulty beside it in a two-column row)
 *     is a measure words get COMPARED by, so it sits under its own overline rather
 *     than in a centred huddle.
 *
 * ── Provenance: one grouped AI block ──────────────────────────────────────────
 * Every value here is machine-written, so the block always renders as ONE grouped AI
 * card in the est's AI-card look (ExampleSentenceList, since 2026-11-07): the eip card
 * fill in a single 1px orange ring, no tint, and a single "AI" tag hanging off its
 * bottom-right edge (artboard 20b's grouping) — covering the paragraph too when the host
 * hands it in. Four separate orange boxes stacked inside one panel is noise that stops
 * meaning anything.
 *
 * Until 2026-12-20 a value could be human-approved through the data-validation system
 * (removed; code on the `archive/data-validation` branch), and any approved value split
 * the block back into per-field AI boxes so the approved one read as NOT flagged. With
 * no approvals left there is only the grouped rendering.
 *
 * Referenced by docs/DEFINITION_CLUSTERS.md,
 * docs/DEFINITION_MAPPING.md and docs/SHELF_REDESIGN.md (artboards 20 / 20b).
 */

export interface DefinitionFactsProps {
    entry: VocabEntry;
    /**
     * The sense the host surface is showing (index into `sortedSenseClusters`).
     * Commonality follows it: a polyseme's word-level score contradicts the definition
     * printed right above it. See docs/DEFINITION_CLUSTERS.md.
     */
    selectedSenseIndex?: number;
    /**
     * The definition paragraph, when the host wants it INSIDE this block so the ONE
     * grouped AI treatment covers the paragraph and the facts together (artboard 20b).
     * Omit to render facts only — the host then keeps its own paragraph above. The
     * paragraph must not draw an AI border of its own, or the panel shows two orange
     * boxes and two sparkle badges for one claim.
     */
    paragraph?: React.ReactNode;
    /** Class-name prefix for the emitted class names, per host surface. */
    classPrefix: string;
    className?: string;
}

export const DefinitionFacts: React.FC<DefinitionFactsProps> = ({
    entry,
    selectedSenseIndex,
    paragraph,
    classPrefix,
    className,
}) => {
    const theme = useTheme();
    const fc = theme.palette.flashcard;
    const colors = useEipColors();

    const commonality = resolveCommonality(entry, selectedSenseIndex);
    const posList = entry.partsOfSpeech ?? [];

    const hasPos = posList.length > 0;
    // Held as a local so TypeScript narrows it for the meter below; `hasCommonality`
    // alone does not carry the narrowing across the JSX boundary.
    const commonalityScore = commonality.score;
    const hasCommonality = commonalityScore != null;
    if (!hasPos && !hasCommonality && !paragraph) return null;

    // One neutral hairline between the facts. (The grouped box's rules used to take the
    // AI hue so they wouldn't cut its orange tint in half; the est-style card it became on
    // 2026-11-07 has no tint, so the plain border reads cleanest.)
    const rule = `1px solid ${fc.border}`;

    return (
        <Box
            className={`${classPrefix}__definition-facts ${classPrefix}__definition-facts--ai-generated ${className ?? ""}`}
            sx={{
                marginTop: "13px",
                // The est's AI card (ExampleSentenceList): the eip card fill in a 1px
                // AI-orange ring, no tint, with the corner tag below (2026-11-07).
                ...aiGeneratedCardSx(colors.card),
            }}
        >
            <AiGeneratedBadge
                label="AI"
                className={`${classPrefix}__definition-facts-badge`}
                variant="tag"
                face={colors.card}
                ink={colors.ink}
                sx={aiGeneratedTagPositionSx}
            />

            {/* The paragraph, when the host handed it in — covered by the one badge above. */}
            {paragraph && (
                <Box className={`${classPrefix}__definition-facts-paragraph`} sx={{ marginBottom: "13px" }}>
                    {paragraph}
                </Box>
            )}

            {hasPos && (
                <Box
                    className={`${classPrefix}__definition-facts-pos`}
                    sx={{
                        padding: "10px 0 11px",
                        borderBottom: rule,
                    }}
                >
                    {/* No caption (2026-11-14, by request): the outlined pills read as parts
                        of speech on their own. */}
                    {/* `.pos` (Tower Tier 2, 2026-10-29): each part of speech is an
                        outlined pill — 13px semibold in a 1px ring, 9px radius —
                        replacing the terms-joined-by-a-middle-dot line. Not tappable, so
                        the ring is the eip palette's `line` (its card-outline token, the
                        same ring BreakdownRow / ExampleSentenceList use), not the button
                        outline. NOT `edge`: that is the raised keys' drop lip, which on
                        the dark palette is a near-black #121822 that vanishes on the slate
                        shelf; `line` flips to a light hairline with the rest of the dark ink. */}
                    <Box
                        className={`${classPrefix}__definition-facts-pos-list`}
                        sx={{ display: "flex", flexWrap: "wrap", gap: "6px" }}
                    >
                        {posList.map((pos) => (
                            <Typography
                                component="b"
                                key={pos}
                                className={`${classPrefix}__definition-facts-pos-term`}
                                sx={{
                                    fontSize: 13,
                                    fontWeight: WEIGHT.semibold,
                                    lineHeight: 1.3,
                                    padding: "4px 10px",
                                    borderRadius: "9px",
                                    boxShadow: `inset 0 0 0 1px ${colors.line}`,
                                    color: fc.onSurface,
                                    whiteSpace: "nowrap",
                                }}
                            >
                                {pos}
                            </Typography>
                        ))}
                    </Box>
                </Box>
            )}

            {/* Commonality, the one measure shown (difficulty is hidden, see the header).
                Full width now that its old peer column is gone. */}
            {hasCommonality && (
                <Box
                    className={`${classPrefix}__definition-facts-measures`}
                >
                    <Box
                        className={`${classPrefix}__definition-facts-commonality`}
                        sx={{ padding: "10px 0 2px" }}
                    >
                        {/* The panels' one section-title style (EipSectionLabel, 2026-11-07),
                            shared with "Other Translations" and Synonyms / Related Words. */}
                        <EipSectionLabel className={`${classPrefix}__meta-chip-label`}>Usefulness</EipSectionLabel>
                        <Box sx={{ display: "flex", alignItems: "center", gap: "9px", marginTop: "8px" }}>
                            {/* Filled and empty circles both in ink2 (the old `.dots` look);
                                icons only, no "n/5" readout (2026-11-07). */}
                            <CommonalityMeter
                                className={`${classPrefix}__commonality-meter`}
                                // 12px (≈10px shapes): a notch above the 10px default, since
                                // this is the meters' primary surface and no number rides beside them.
                                unitSize={12}
                                score={commonalityScore}
                                filledColor={colors.ink2}
                                emptyColor={colors.ink2}
                            />
                        </Box>
                    </Box>
                </Box>
            )}
        </Box>
    );
};

export default DefinitionFacts;
