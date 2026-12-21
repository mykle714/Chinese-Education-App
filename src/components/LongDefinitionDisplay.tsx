import { Box, Typography, type SxProps, type Theme } from "@mui/material";
import { stripParentheses, stripParenthesesKeepEdges } from "../utils/definitionUtils";

// Presentation-layer text prep shared by both render paths: strip parenthetical
// asides (mirrors the flp gloss treatment). Blank lines are intentionally left
// intact — a definition may carry a `\n\n` between its meaning paragraph and its
// cultural-context paragraph, and with the hosts' `whiteSpace: pre-line` that paints
// as a real blank line between them, which is what we want.
//
// NOTE: this component is handed ONE sense's text (the host resolves which sense via
// resolveLongDefinitionForSense — see docs/DEFINITION_CLUSTERS.md); it never renders
// the multi-sense join.
function prepareText(text: string): string {
  return stripParentheses(text);
}

// The parts-path variant: same parenthetical strip, but the edges are NOT trimmed.
// Each text part is a fragment of one paragraph, so its edge whitespace is content —
// the `"\n\n"` separator and `"noun: "` label spliced in by
// resolveLongDefinitionForSense, and the spaces around embedded Chinese runs.
function prepareTextPart(text: string): string {
  return stripParenthesesKeepEdges(text);
}
import type { LongDefinitionPart } from "../types";
import SegmentedSentenceDisplay from "./SegmentedSentenceDisplay";
import { aiGeneratedSurfaceSx } from "../theme/aiGeneratedStyling";
import { AiGeneratedBadge } from "./AiGeneratedBadge";

interface LongDefinitionDisplayProps {
  // Raw long-definition string — used for the plain-text fallback when parts are absent.
  longDefinition?: string | null;
  // Server-computed split of longDefinition into English-prose parts and embedded-Chinese
  // parts. When present, Chinese parts render as inline cpcd with the segment popup.
  longDefinitionParts?: LongDefinitionPart[] | null;
  className?: string;
  // Forwarded to the inline cpcd for embedded Chinese (mirrors the example-sentence display).
  showPinyin?: boolean;
  showPinyinColor?: boolean;
  // When provided, the embedded-Chinese segment popup becomes tappable: it shows a
  // drill-in chevron and calls this with the tapped segment's headword so the host can
  // open the eip for that word (same gesture as the example-sentence popups). Omit to
  // keep the popup a passive tooltip (e.g. the cdp, which has no eip).
  onSegmentOpen?: (segment: string) => void;
  // Typography styling (font/color/size) for the prose, supplied by the host surface
  // so this stays presentation-agnostic.
  sx?: SxProps<Theme>;
  // Wraps the text in the shared AI-generated treatment (orange border/tint + inline "AI"
  // badge). Compare's comparison paragraph (CompareShelfBody) passes it. The eip
  // Definition tab does NOT: its paragraph sits inside DefinitionFacts' one grouped AI
  // card, which already carries the badge.
  aiGenerated?: boolean;
}

/**
 * Renders a dictionary entry's long definition. When the server has split it into
 * `longDefinitionParts`, embedded Chinese runs render inline as cpcd (tone-colored
 * characters with pinyin below) carrying the same hover/tap definition popup used by
 * example sentences, while the surrounding English prose flows around them and wraps
 * naturally. Falls back to plain text when parts are unavailable (old payloads / non-zh).
 *
 * Layer: presentational component. The intelligence (segmentation + per-segment
 * definitions) lives server-side in enrichLongDefinitionMetadataBatch; this only renders.
 */
const LongDefinitionDisplay: React.FC<LongDefinitionDisplayProps> = ({
  longDefinition,
  longDefinitionParts,
  className,
  showPinyin,
  showPinyinColor,
  onSegmentOpen,
  sx,
  aiGenerated = false,
}) => {
  // Adds the AI-generated wrapper only when asked, so every other caller renders the
  // bare text with no extra DOM wrapper.
  const finalize = (content: React.ReactNode): React.ReactElement =>
    aiGenerated ? wrapAiGenerated(content) : <>{content}</>;

  // Fallback: no parts (e.g. enrichment didn't run, or pure-English definition that the
  // server still left unsplit) → render the original plain, parenthetical-stripped text.
  if (!longDefinitionParts?.length) {
    if (!longDefinition) return null;
    // `whiteSpace: pre-line` preserves the newlines carried in the text — a `\n\n`
    // renders as a blank line between the definition's two paragraphs, and single `\n`s
    // as line breaks — without it the DOM would collapse them and the lines/blocks would
    // run together.
    const text = (
      <Typography className={className} sx={[...(Array.isArray(sx) ? sx : [sx]), { whiteSpace: "pre-line" }]}>
        {prepareText(longDefinition)}
      </Typography>
    );
    return finalize(text);
  }

  // Parts path: a block paragraph whose inline children flow together. Chinese runs are
  // inline-flex cpcd; text runs are inline spans.
  //
  // Line rhythm: an xs cpcd contributes ~31px to its line box (39px intrinsic height
  // minus the wrapper's -4px vertical margins below), taller than a plain prose line at
  // the hosts' 14px/1.6 (~22px). Rather than letting cpcd-bearing lines stand out taller,
  // we pin EVERY line to the cpcd height with a px lineHeight so the whole paragraph has
  // one uniform rhythm. Only applied when a cpcd run is actually present — an all-text
  // parts array keeps the host's own lineHeight.
  const hasForeignPart = longDefinitionParts.some((part) => part.type !== "text");
  const parts = (
    <Typography
      component="div"
      className={className}
      // pre-line preserves the newlines carried inside the text parts — a `\n\n`
      // renders as a blank line between the definition's paragraphs — same reason as
      // the plain-text fallback above.
      sx={[
        ...(Array.isArray(sx) ? sx : [sx]),
        { whiteSpace: "pre-line", ...(hasForeignPart && { lineHeight: "31px" }) },
      ]}
    >
      {longDefinitionParts.map((part, index) => {
        if (part.type === "text") {
          // prepareTextPart (stripParenthesesKeepEdges) is applied per text part; whitespace and
          // newlines around embedded Chinese are preserved so words don't run together
          // across part boundaries.
          return <span key={index}>{prepareTextPart(part.value)}</span>;
        }
        return (
          <Box
            key={index}
            component="span"
            className="mobile-demo-long-definition-foreign"
            // inline-block wrapper keeps the cpcd run as a single inline unit within the
            // prose; verticalAlign middle centers it on the surrounding text line.
            // The symmetric NEGATIVE vertical margins shrink the cpcd's line-box
            // footprint (it's ~15px taller than a prose line at xs: char + pinyin row +
            // padding) so the char/pinyin overhang into the surrounding half-leading
            // instead of pushing the line open. -4px per side eats the cpcd's 2px
            // internal padding plus ~2px of slack; the glyphs still paint (no clipping).
            sx={{ display: "inline-block", verticalAlign: "middle", mx: "1px", my: "-4px" }}
          >
            <SegmentedSentenceDisplay
              display="inline"
              size="xs"
              flexWrap="nowrap"
              showPinyin={showPinyin}
              showPinyinColor={showPinyinColor}
              // A translated run behaves as ONE unit: tapping it highlights the whole
              // Chinese phrase and shows its English translation, rather than glossing the
              // tapped word. Only runs the dictionary has NO entry for are translated
              // (clauses, sentences) — a run that is itself a headword, and any run not yet
              // backfilled, arrives without `translation` and keeps the per-segment popup,
              // which is also the only mode that can drill into the eip.
              // See docs/DEFINITION_MAPPING.md form #5b.
              runTranslation={part.translation}
              onSegmentOpen={onSegmentOpen}
              sentence={{
                foreignText: part.foreignText,
                _segments: part._segments,
                segmentMetadata: part.segmentMetadata,
              }}
            />
          </Box>
        );
      })}
    </Typography>
  );
  return finalize(parts);
};

// Wraps the rendered definition in the shared tinted AI-generated surface with an inline
// badge on top. A dedicated helper so the two render branches above stay visually
// identical.
function wrapAiGenerated(content: React.ReactNode): React.ReactElement {
  return (
    <Box
      className="long-definition-display--ai-generated"
      sx={{ ...aiGeneratedSurfaceSx, borderRadius: "10px", padding: "10px 12px", display: "flex", flexDirection: "column", gap: "6px", position: "relative" }}
    >
      <AiGeneratedBadge className="long-definition-ai-badge" label="AI" />
      {content}
    </Box>
  );
}

export default LongDefinitionDisplay;
