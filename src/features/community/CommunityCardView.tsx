import { useMemo } from "react";
import { Box } from "@mui/material";
import { CardFaceSide, ChineseBlock, EnglishBlock } from "../flashcards/card/CardFace";
import { cardStockVars } from "../flashcards/card/cardStock";
import { CARD_BASE_HEIGHT, CARD_BASE_WIDTH } from "../flashcards/constants";
import { useFlashcardLearnSettings } from "../../hooks/useFlashcardLearnSettings";
import { CARD_SURFACE } from "../../theme/surfaces";
import type { CommunityDesign } from "../../types";
import { designPreviewEntry } from "../../cardIcons/cardLook";
import { isAdvancedLayout } from "../../cardIcons/cardIconLayout";

/** The card stock, sized off the card's own width (cardStock.ts), as td's card-view hero does. */
const ZOOM_CARD_STOCK_VARS = cardStockVars("100cqw");

/**
 * The zoom's large read-only render of a community design (docs/COMMUNITY_PAGE.md § The zoom).
 * It is the flp's ANSWER FACE, drawn exactly as td's card-view hero draws it
 * (deckTower/cardView/TowerCardView → the `tower-card-view__hero-card` box, owner 2026-12-10):
 * `CardFaceSide` on the Deck Tower card stock (`cardStockVars`, cream rim + inset panel),
 * `CARD_SURFACE`'s radius and shadow, the flp card's aspect (`CARD_BASE_WIDTH` ×
 * `CARD_BASE_HEIGHT`), and the design's full look: icon arrangement, text PLACEMENT
 * (`textLayout`), text colours and the card fill (painted only for an advanced layout, as
 * on a flashcard). Pinyin is always shown and tone-coloured per the learner's flp setting,
 * as on the hero. No speaker and no sense picker: this is a preview.
 *
 * (Until 2026-12-10 it hand-copied the back face's geometry onto a plain 12px-radius box,
 * ignored `textLayout`, and had no card stock.)
 *
 * Layer: feature component. Depends on features/flashcards/card/CardFace (the shared face).
 */
const CommunityCardView: React.FC<{
  design: CommunityDesign;
  /** The card's width, px; the height follows from the flp card's aspect. */
  width: number;
}> = ({ design, width }) => {
  const { settings } = useFlashcardLearnSettings();
  // Adapt to the VocabEntry shape the face's blocks consume.
  const entry = useMemo(() => designPreviewEntry(design), [design]);

  return (
    <Box
      className="community-card-view"
      sx={{
        width,
        aspectRatio: `${CARD_BASE_WIDTH} / ${CARD_BASE_HEIGHT}`,
        flexShrink: 0,
        position: "relative",
        // The cast shadow sits on this wrapper (the face is absolutely positioned inside it).
        borderRadius: CARD_SURFACE.borderRadius,
        boxShadow: CARD_SURFACE.boxShadow,
        containerType: "inline-size",
        ...ZOOM_CARD_STOCK_VARS,
      }}
    >
      <CardFaceSide
        rotated={false}
        contentGap={2}
        contentClassName="community-card-view__face"
        showIcon
        iconLayout={entry.iconLayout}
        textLayout={entry.textLayout}
        isUsingAdvancedLayout={isAdvancedLayout(entry.iconLayout, entry.textLayout)}
        cardColor={entry.cardColor}
        textBlocks={{
          foreign: <ChineseBlock entry={entry} showPinyin showPinyinColor={settings.showPinyinColor} inlineActions />,
          english: <EnglishBlock entry={entry} />,
        }}
      />
    </Box>
  );
};

export default CommunityCardView;
