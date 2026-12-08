import { useMemo } from "react";
import { Box, useTheme } from "@mui/material";
import CardIconLayer from "../../cardIcons/CardIconLayer";
import { ChineseBlock, EnglishBlock } from "../../features/flashcards/FlashcardsLearnPage/FlashCardSection";
import type { CommunityDesign } from "../../types";
import { SHADOW } from "../../theme/shadows";
import { designPreviewEntry } from "../../cardIcons/cardLook";
import { isAdvancedLayout } from "../../cardIcons/cardIconLayout";
import { resolveCardColor } from "../../utils/cardColor";

/**
 * Large read-only render of a community design used by the zoom (docs/COMMUNITY_PAGE.md). Lays
 * out the information EXACTLY like the flp flashcard's second side (back face): the saved icon
 * arrangement fills the face behind the content, and the lower third holds the cpcd word
 * (`ChineseBlock`) above the English definition (`EnglishBlock`) — the same components and
 * geometry (`top: 66.67%`, padding `clamp(16px,7%,72px) 30px`) as `CardFaceSide` in
 * FlashCardSection.tsx. The interactive audio button is omitted (no `onSpeak`) since this
 * is a preview.
 *
 * The face is filled with the design's own card colour (`cardColor`, migration 94) by the same
 * rule as its mini preview (MiniVocabCard → `ownColor`) and the flashcard face (CardFace →
 * `customBg`): painted when the design is an advanced layout, else the theme's card face.
 * Text colours ride on the entry into the blocks. ⚠️ The design's text PLACEMENT
 * (`textLayout`) is not honoured here — the blocks sit at the default spot.
 */
const CommunityCardView: React.FC<{
  design: CommunityDesign;
  width: number;
  height: number;
}> = ({ design, width, height }) => {
  const fc = useTheme().palette.flashcard;

  // Adapt to the VocabEntry shape the back-face blocks consume.
  const entry = useMemo(
    () => designPreviewEntry(design),
    [design],
  );

  const hasIcons = !!design.iconLayout && design.iconLayout.length > 0;
  // The design's card fill, or the theme's face (the mini preview's rule — see the header).
  const ownColor = isAdvancedLayout(design.iconLayout, design.textLayout) ? resolveCardColor(design.cardColor) : undefined;

  return (
    <Box
      className="community-card-view"
      sx={{
        width,
        height,
        flexShrink: 0,
        position: "relative",
        backgroundColor: ownColor ?? fc.flashCard,
        borderRadius: "12px",
        overflow: "hidden",
        boxShadow: SHADOW.lifted,
      }}
    >
      {/* Icon arrangement behind the content (same layer the flashcard uses). */}
      {hasIcons && <CardIconLayer layout={design.iconLayout!} />}

      {/* Content padded + positioned in the lower third, mirroring CardFaceSide/CardContent. */}
      <Box
        sx={{
          width: "100%",
          height: "100%",
          padding: "clamp(16px, 7%, 72px) 30px",
          boxSizing: "border-box",
          position: "relative",
          zIndex: 1,
        }}
      >
        <Box sx={{ position: "relative", height: "100%", width: "100%", minHeight: 0 }}>
          <Box
            sx={{
              position: "absolute",
              top: "66.67%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              width: "100%",
              display: "flex",
              flexDirection: "column",
              gap: 1.5,
              alignItems: "center",
              boxSizing: "border-box",
            }}
          >
            <ChineseBlock entry={entry} showPinyin showPinyinColor />
            <EnglishBlock entry={entry} />
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

export default CommunityCardView;
