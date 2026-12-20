import type { ReactNode } from "react";
import { Box, Button, Typography } from "@mui/material";
import MinimizablePopup from "../../components/MinimizablePopup";
import LongDefinitionDisplay from "../../components/LongDefinitionDisplay";
import SegmentedSentenceDisplay from "../../components/SegmentedSentenceDisplay";
import { useFlashcardLearnSettings } from "../../hooks/useFlashcardLearnSettings";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { SIZE, WEIGHT } from "../../theme/scale";
import type { LongDefinitionPart } from "../../../server/contracts/wire";
import type { SentenceTilesVerdictView } from "../../../server/contracts/sentenceTiles";
import { topicMultiplier } from "../../../server/contracts/sentenceTiles";
import { TILES_HUE, pillButtonSx } from "./sentenceTilesStyles";

/**
 * SentenceTilesVerdictPopup — the judge's ruling on one line (docs/SENTENCE_TILES_GAME.md § 9 →
 * "The verdict popup").
 *
 * Opens on its own after every line YOU send to the judge (accepted or rejected), and again
 * whenever a judged row of the History sheet is tapped (SentenceTilesHistorySheet → SentenceTilesMoveLog) — your plays and
 * rejections, and your opponent's plays. Top to bottom:
 *   1. the outcome (Accepted +N / Not a sentence) and who laid it, on which turn
 *   2. the line itself as a cpcd row, one segment per TILE (tap a word for its dd)
 *   3. the judge's sentence: a translation, or what is wrong
 *   4. TOPIC — the topic, its 1–5 rating, why, and the sum that gave the score (accepted lines)
 *   5. MORE NATURAL — how a native speaker would say it, with any words. An accepted line is told
 *      it still counts. Hidden when the judge found the line natural already.
 *   6. GRAMMAR TIP — one free particle (了 的 吗 …) the player could always have added.
 * Every Chinese run is inline cpcd, segmented on the server (`*Parts`); a null `*Parts` falls
 * back to the plain string.
 *
 * Built on MinimizablePopup WITHOUT minimizing (owner, 2026-12-02): the only exit is Close, and
 * the History sheet is how a closed verdict comes back.
 *
 * Layer: feature component, presentational. The caller owns which verdict is open.
 */
export default function SentenceTilesVerdictPopup({
    verdict,
    byYou,
    opponentLabel,
    onClose,
}: {
    verdict: SentenceTilesVerdictView;
    /** Whether the caller laid the line (else the opponent did). */
    byYou: boolean;
    /** The opponent's display name, for their lines' byline. */
    opponentLabel: string;
    onClose: () => void;
}) {
    const { settings: { showPinyinColor } } = useFlashcardLearnSettings();
    const playerLabel = byYou ? "You" : opponentLabel;
    const rated = verdict.topicRating;

    return (
        // zIndex 1210: above SheetPanel's scrim/sheet (1200/1201, both on the same frame host), so a
        // verdict opened from the History sheet stacks over it; below CpcdPopup (1300), which a
        // word tap inside the verdict raises.
        <MinimizablePopup classPrefix="sentence-tiles-verdict" zIndex={1210}>
            {/* ── 1. Outcome ── */}
            <Box className="sentence-tiles-verdict__head" sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "2px" }}>
                <Typography
                    className={`sentence-tiles-verdict__outcome sentence-tiles-verdict__outcome--${verdict.legal ? "accepted" : "rejected"}`}
                    sx={{ fontFamily: FONTS.sans, fontSize: SIZE.heading, fontWeight: WEIGHT.bold, color: verdict.legal ? COLORS.successInk : COLORS.dangerInk }}
                >
                    {verdict.legal ? `Accepted · +${verdict.points}` : "Not a sentence"}
                </Typography>
                <Typography className="sentence-tiles-verdict__byline" sx={{ fontFamily: FONTS.sans, fontSize: SIZE.caption, color: COLORS.textSecondary }}>
                    {playerLabel} · turn {verdict.turnNumber}
                </Typography>
            </Box>

            {/* ── 2. The line, one cpcd segment per tile ── */}
            <CpcdParts className="sentence-tiles-verdict__line" parts={verdict.lineParts} fallback={verdict.lineWords.join("")} toneColor={showPinyinColor} />

            {/* ── 3. The judge's sentence ── */}
            {verdict.reason && (
                <LongDefinitionDisplay
                    className="sentence-tiles-verdict__reason"
                    longDefinition={verdict.reason}
                    longDefinitionParts={verdict.reasonParts}
                    showPinyin
                    showPinyinColor={showPinyinColor}
                    sx={proseSx}
                />
            )}

            {/* ── 4. Topic ── */}
            {rated && (
                <Section className="sentence-tiles-verdict__topic" label="Topic">
                    <Typography className="sentence-tiles-verdict__topic-text" sx={{ ...proseSx, fontWeight: WEIGHT.semibold, textAlign: "center" }}>
                        {rated.topic} · {rated.rating}/5
                    </Typography>
                    {rated.reason && (
                        <LongDefinitionDisplay
                            className="sentence-tiles-verdict__topic-reason"
                            longDefinition={rated.reason}
                            longDefinitionParts={rated.reasonParts}
                            showPinyin
                            showPinyinColor={showPinyinColor}
                            sx={proseSx}
                        />
                    )}
                    <Typography className="sentence-tiles-verdict__topic-sum" sx={{ ...proseSx, fontSize: SIZE.caption, color: COLORS.textSecondary, fontVariantNumeric: "tabular-nums" }}>
                        {verdict.basePoints} points × {Math.round(topicMultiplier(rated.rating) * 100)}% = {verdict.points} · {verdict.creditsSpent} credits spent
                    </Typography>
                </Section>
            )}

            {/* ── 5. More natural (any words) ── */}
            {verdict.naturalPhrasing && (
                <Section className="sentence-tiles-verdict__natural" label="More natural">
                    <CpcdParts className="sentence-tiles-verdict__natural-line" parts={verdict.naturalParts} fallback={verdict.naturalPhrasing} toneColor={showPinyinColor} />
                    <Typography className="sentence-tiles-verdict__natural-note" sx={{ ...proseSx, fontSize: SIZE.caption, color: COLORS.textSecondary }}>
                        {verdict.legal
                            ? "Another way to say it. The line still counts."
                            : "How it would usually be said."}
                    </Typography>
                </Section>
            )}

            {/* ── 6. Grammar tip (a free particle — always available) ── */}
            {verdict.grammarTip && (
                <Section className="sentence-tiles-verdict__tip" label="Grammar tip">
                    <LongDefinitionDisplay
                        className="sentence-tiles-verdict__tip-text"
                        longDefinition={verdict.grammarTip}
                        longDefinitionParts={verdict.grammarTipParts}
                        showPinyin
                        showPinyinColor={showPinyinColor}
                        sx={proseSx}
                    />
                </Section>
            )}

            <Button className="sentence-tiles-verdict__close" onClick={onClose} sx={{ ...pillButtonSx(TILES_HUE.mid), alignSelf: "stretch" }}>
                Close
            </Button>
        </MinimizablePopup>
    );
}

// ── Pieces ────────────────────────────────────────────────────────────────────

const proseSx = {
    fontFamily: FONTS.sans,
    fontSize: SIZE.body,
    color: COLORS.onSurface,
    lineHeight: 1.5,
} as const;

/** A titled block under a hairline, the card's section rhythm. */
function Section({ className, label, children }: { className: string; label: string; children: ReactNode }) {
    return (
        <Box className={className} sx={{ alignSelf: "stretch", display: "flex", flexDirection: "column", alignItems: "center", gap: "8px", paddingTop: "14px", borderTop: `1px solid ${COLORS.rowBorder}` }}>
            <Typography
                className={`${className}-label`}
                sx={{ fontFamily: FONTS.sans, fontSize: SIZE.caption, fontWeight: WEIGHT.semibold, letterSpacing: "0.04em", textTransform: "uppercase", color: COLORS.textSecondary }}
            >
                {label}
            </Typography>
            {children}
        </Box>
    );
}

/**
 * A standalone Chinese line at the popup's headline size (`sm`): each foreign part as a cpcd
 * row (tap a segment for its meaning), punctuation parts as plain text between them. Wraps
 * between segments on a narrow card. No parts → the plain string.
 */
function CpcdParts({ className, parts, fallback, toneColor }: { className: string; parts: LongDefinitionPart[] | null; fallback: string; toneColor: boolean }) {
    if (!parts?.length) {
        return <Typography className={className} sx={{ fontSize: SIZE.title, color: COLORS.onSurface }}>{fallback}</Typography>;
    }
    return (
        <Box className={className} sx={{ display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "flex-end", columnGap: "2px" }}>
            {parts.map((part, i) =>
                part.type === "text" ? (
                    <Typography key={i} component="span" sx={{ fontSize: SIZE.title, color: COLORS.onSurface, lineHeight: 1.2 }}>{part.value.trim()}</Typography>
                ) : (
                    <SegmentedSentenceDisplay
                        key={i}
                        size="sm"
                        flexWrap="wrap"
                        justifyContent="center"
                        showPinyin
                        showPinyinColor={toneColor}
                        sentence={{ foreignText: part.foreignText, _segments: part._segments, segmentMetadata: part.segmentMetadata }}
                    />
                ),
            )}
        </Box>
    );
}
