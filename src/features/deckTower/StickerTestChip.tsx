import React from "react";
import { Box, ButtonBase } from "@mui/material";
import { TESTER_GROUP_SX, TESTER_ROW_SX, testerChipSx } from "./testerChipStyle";
import { useTesterInline } from "./TesterSharedRow";
import { requestStickerRehearsal } from "../../stickers/stickerStore";

/**
 * StickerTestChip — the FEATURE-TESTER action chips "🔥 Sticker" and "🏆 Trophy"
 * (docs/DECK_TOWER.md § "Feature-tester rows"; the rehearsal: docs/CALENDAR_STICKERS.md
 * § 3d). Each tap plays the calendar sticker scene now on today's cell: a random flame tier,
 * or the arena promotion trophy. Nothing is saved: the placement disappears when the scene
 * is closed.
 *
 * Layer: page-private component (feature module `src/features/deckTower`). It calls
 * `requestStickerRehearsal` (src/stickers/stickerStore.ts); StickerSceneHost opens the scene.
 * Mounted only for feature testers, in the "actions" TesterSharedRow. A button, not a
 * toggle: nothing stays selected.
 *
 * Depends on: testerChipStyle.ts, TesterSharedRow.tsx, stickerStore.ts.
 * Depended on by: DeckTowerPage.tsx.
 */
const StickerTestChip: React.FC = () => {
    const inline = useTesterInline();
    return (
        <Box className="deck-tower-page__sticker-actions" role="group" aria-label="Calendar sticker (feature testing)" sx={inline ? TESTER_GROUP_SX : TESTER_ROW_SX}>
            <ButtonBase className="deck-tower-page__sticker-chip deck-tower-page__sticker-chip--rehearse" onClick={() => requestStickerRehearsal("flame")} sx={testerChipSx(false)}>
                🔥 Sticker
            </ButtonBase>
            <ButtonBase className="deck-tower-page__sticker-chip deck-tower-page__sticker-chip--trophy" onClick={() => requestStickerRehearsal("trophy")} sx={testerChipSx(false)}>
                🏆 Trophy
            </ButtonBase>
        </Box>
    );
};

export default StickerTestChip;
