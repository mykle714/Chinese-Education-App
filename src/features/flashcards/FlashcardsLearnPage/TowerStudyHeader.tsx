import React from "react";
import { Box } from "@mui/material";
import PageHeader, { HeaderIconButton } from "../../../components/PageHeader";
import AudioModeChip from "../../../components/AudioModeChip";
import { COLORS } from "../../../theme/colors";
import type { LastMarkUndoSnapshot } from "../types";
import { useTowerSkyFlameKeyline } from "./towerSkyFlameKeyline";

/**
 * TowerStudyHeader — the flp's header. The flp runs only inside the Deck Tower, so this
 * is drawn over the tower's sky (docs/DECK_TOWER.md § "Studying the tower"; FlpTowerHost).
 *
 * Its controls — Customize (the pencil: opens the fie on the front card,
 * docs/CARD_ICON_LAYOUT.md § "Entry point"), undo, the narration chip, and the minute-points flame PageHeader
 * always draws — are in the Deck Tower's own header style: the
 * shelf-redesign PageHeader with no bar, in white so it reads on the sky and on space
 * (`titleColor`), like the tower page's own header. It has NO TITLE (dropped 2026-11-08;
 * it named the world — "Flashcards" / "Reading" / "Writing") and NO BACK ARROW: the way
 * out moved to a floor-plate button in the bottom-right corner (FlashcardsLearnPage →
 * `FloatingCornerPlate`, owner 2026-12-13).
 *
 * Its buttons are td's card view's header buttons (TowerCardView; owner, 2026-12-17): the
 * `outlined` HeaderIconButton, a 36px rounded box ringed in the sky's white. The AUDIO CHIP
 * is the same box with a word in it (AudioModeChip `skin="boxed"`): no fill, the same white in
 * every audio mode — the label carries the state — and sized to the longest label, so it does
 * not resize as it cycles. A filled chip (it was a grey floor plate until 2026-10-26) drew
 * the eye off the card.
 *
 * (The plain-paper FlashcardsLearnHeader it once sat beside was deleted with the
 * standalone flp route on 2026-11-04.)
 *
 * Layer: feature view (src/features/flashcards). Rendered by FlashcardsLearnPage.
 */
interface TowerStudyHeaderProps {
    /**
     * Set from the moment of the swipe (not the mark's reply), so the button lights up at
     * once; a tap mid-fly-out is queued by useWorkingLoop rather than disabled here.
     */
    lastMarkUndoSnapshot: LastMarkUndoSnapshot | null;
    onUndo: () => void;
    /**
     * Open the flashcard icon editor (fie) on the front card. Omitted in the writing world,
     * whose face is not the word layout the editor edits: the pencil is then not drawn.
     */
    onCustomize?: () => void;
    /** The card on top is not a word (break card, out-of-ready-cards card): pencil greyed + inert. */
    customizeDisabled: boolean;
    /** The icon-layout editor is open: undo and the pencil are disabled while it is. */
    editMode: boolean;
    /**
     * A game break's area is up: its own header row (GameBreakChrome) is drawn at these
     * same spots from the first frame of the grow, so this header steps aside — kept in
     * the layout (`visibility`, so nothing under it moves) but invisible and untappable,
     * and WITHOUT its flame: every flame runs its own minute-points accrual tick, and the
     * break's row has the one flame while it is up.
     */
    hidden: boolean;
    /**
     * A game break's card is on the stack (its title card, before Play, or its result card,
     * after the run): the row's buttons — the pencil, undo and the audio chip — are not
     * drawn, since none of them acts on a game card. The flame stays.
     * (FlashcardsLearnPage → `breakUp`; docs/FLP_GAME_BREAKS.md § 5.)
     */
    buttonsHidden?: boolean;
}

/** The header's ink over the sky — the tower page header's (DeckTowerPage `headerTitleColor`). */
const ON_SKY_INK = COLORS.white;

const TowerStudyHeader: React.FC<TowerStudyHeaderProps> = ({
    lastMarkUndoSnapshot,
    onUndo,
    onCustomize,
    customizeDisabled,
    editMode,
    hidden,
    buttonsHidden = false,
}) => {
    // Only by day (towerSkyFlameKeyline.ts); MinutePointsFireBadge narrows it to blue.
    const flameKeyline = useTowerSkyFlameKeyline();
    return (
    // `display: contents` keeps PageHeader the flex child it always was; `visibility`
    // inherits through it.
    <Box className="tower-study-header" sx={{ display: "contents", visibility: hidden ? "hidden" : "visible" }}>
    <PageHeader
        // No back arrow: the way out is the corner plate (FlashcardsLearnPage → FloatingCornerPlate).
        showBack={false}
        showFlame={!hidden}
        size="dense"
        titleColor={ON_SKY_INK}
        // The study header stands on the same sky: ring a blue flame in white by day.
        flameKeyline={flameKeyline}
        // The session's flame is the study gauge from its first frame: this header fades in
        // during the dive, before the session claims the study surface at `studying`, and
        // would otherwise show the off-study full flame and then jump to the partial one.
        flameGauge
        rightContent={buttonsHidden ? undefined : (
            <>
                {/* First in the row, so undo and the chip stand in the same spots in the
                    writing world, where it is absent. */}
                {onCustomize && (
                    <HeaderIconButton
                        className="tower-study-header__customize"
                        icon="edit"
                        label="Customize card"
                        variant="outlined"
                        color={ON_SKY_INK}
                        outlineColor={ON_SKY_INK}
                        onClick={onCustomize}
                        disabled={customizeDisabled || editMode}
                    />
                )}
                <HeaderIconButton
                    className="tower-study-header__undo"
                    icon="undo"
                    label="Undo last mark"
                    variant="outlined"
                    color={ON_SKY_INK}
                    outlineColor={ON_SKY_INK}
                    onClick={onUndo}
                    disabled={!lastMarkUndoSnapshot || editMode}
                />
                <AudioModeChip
                    className="tower-study-header__audio-chip"
                    skin="boxed"
                    ink={ON_SKY_INK}
                />
            </>
        )}
    />
    </Box>
    );
};

export default TowerStudyHeader;
