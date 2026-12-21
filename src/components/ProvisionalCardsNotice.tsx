import React from "react";
import { useTheme } from "@mui/material/styles";
import { COLORS, FONTS, SIZE, WEIGHT } from "../theme";
import ProvisionalCardGrid from "./ProvisionalCardGrid";
import { LentCardIcon } from "./LentCardBadge";
import { useProvisionalEntries } from "../hooks/useProvisionalEntries";
import type { Language, VocabEntry } from "../types";
import { SHADOW } from "../theme/shadows";

/**
 * ProvisionalCardsNotice — the pre-round "we lent you some cards" popup.
 *
 * WHY IT EXISTS
 * Games and flp no longer refuse to start when the player's deck is too small; the
 * server quietly lends them cards to reach the surface's baseline
 * (docs/PROVISIONAL_CARDS.md). "Quietly" would be the wrong experience, though — the
 * player would see words they never sorted and assume the app was confused. So any
 * round that uses lent cards says so before it starts.
 *
 * ITEMIZED VS GENERIC
 * Where the played set is fixed and known up front (Speed Reading, Word Search) the
 * notice ITEMIZES the exact cards — the app's real MiniVocabCard
 * thumbnails, two per row — so the player knows what they're about to meet, what it
 * means, and what the card will look like once it is theirs. Where the surface streams cards continuously (Match Speed
 * deals from a rolling buffer, flp refills the working loop as you go) the set isn't
 * known in advance, so the notice just says temporary cards are in play. That policy is shared with the server as `CARD_BASELINE_ITEMIZED` in
 * server/contracts/wire.ts; callers pass `rows` (or `words`), or omit both for the
 * generic form.
 *
 * TWO WAYS TO SUPPLY THE CARDS
 * A caller holding the served vet rows passes `entries={provisionalEntries(cards)}` —
 * no extra request. Word Search holds only the lent words (its payload carries
 * `provisionalWords`, not vet rows), so it passes `words` and the cards are fetched by
 * `useProvisionalEntries`. Until that lands the notice shows its generic copy rather
 * than a half-built grid.
 *
 * This is a NOTICE, not a decision: there is one dismiss button and no way to refuse,
 * because refusing would mean not playing — the exact outcome the baseline rework
 * removed.
 *
 * THE FOOTNOTE TEACHES THE MARK
 * Every surface that shows this notice marks its lent words in-round with the hourglass
 * (`LentCardIcon` / `LentCardBadge`), each in its own place — a card corner, beside a
 * gloss, on the prompt — so the footnote shows the icon and says it marks them, without
 * saying where. A future caller that does NOT mark its lent words must not reuse this
 * footnote as is: it would promise a mark the learner never sees.
 *
 * Referenced by: MatchSpeedStage, SpeedReadingStage, WordSearchStage, MemoryMapStage
 * (its own body sentence, `itemizedBody`). flp has no arrival notice (its out-of-cards card
 * announces lending — ReadyOutCardLayer), nor do Superposition and Writing Grid.
 */
export interface ProvisionalCardsNoticeProps {
    /** Whether the notice is on screen. */
    open: boolean;
    /** Dismiss — the caller starts the round from here. */
    onDismiss: () => void;
    /** The surface's display name, e.g. "Word Search". Used in the copy. */
    surfaceName: string;
    /**
     * The lent cards to preview, when the caller already holds the served vet rows
     * (`provisionalEntries(cards)`). Takes precedence over `words`.
     */
    entries?: VocabEntry[];
    /**
     * The lent words, for a caller that holds only the word list — the cards are
     * fetched from them. Omit both this and `entries` for the generic notice used by the
     * streaming surfaces, which cannot name their set up front.
     */
    words?: string[];
    /** Language of the cards, so they render through ForeignText correctly. */
    language: Language;
    /**
     * Replaces the itemized body sentence, for a surface where "added to your round" is
     * wrong — Memory Map lends to fill the map, not a round. Used only when the notice is
     * itemized; the generic sentence stays as is.
     */
    itemizedBody?: string;
}

const ProvisionalCardsNotice: React.FC<ProvisionalCardsNoticeProps> = ({
    open,
    onDismiss,
    surfaceName,
    entries,
    words,
    language,
    itemizedBody,
}) => {
    // Hooks must run unconditionally, so the fetch is gated by `open` rather than by
    // an early return above it.
    const { entries: previewEntries } = useProvisionalEntries(language, words, entries, open);
    // The surface's UI face (the theme's): FONTS.sans app-wide, 975 Maru SC inside a game
    // (GameFontProvider, src/games/shared/gameFont.tsx), so the notice matches its game.
    const uiFont = useTheme().typography.fontFamily ?? FONTS.sans;

    if (!open) return null;

    const itemized = previewEntries.length > 0;

    return (
        <div
            className="provisional-notice__backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="provisional-notice-title"
            style={{
                position: "fixed",
                inset: 0,
                zIndex: 1400,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: 24,
                background: COLORS.modalScrim,
                // The app shell never scrolls and components default to no touch
                // panning (CLAUDE.md § Touch & Scroll); the card grid opts back in
                // on its own container below.
                touchAction: "none",
            }}
        >
            <div
                className="provisional-notice__card"
                style={{
                    width: "100%",
                    maxWidth: 380,
                    background: COLORS.infoCard,
                    borderRadius: 20,
                    padding: "24px 22px",
                    boxShadow: SHADOW.menu,
                    display: "flex",
                    flexDirection: "column",
                    gap: 14,
                }}
            >
                {/* The mark the learner will meet again on every borrowed word in the
                    round (src/components/LentCardBadge.tsx). Shown large here so the small in-round mark is already familiar —
                    that recognition is the whole reason both sites share one icon. */}
                <div
                    className="provisional-notice__heading"
                    style={{ display: "flex", alignItems: "center", gap: 10 }}
                >
                    <LentCardIcon size={30} className="provisional-notice__lent-icon" />
                    <h2
                        id="provisional-notice-title"
                        className="provisional-notice__title"
                        style={{
                            margin: 0,
                            fontFamily: uiFont,
                            fontSize: SIZE.title,
                            fontWeight: WEIGHT.bold,
                            color: COLORS.onSurface,
                        }}
                    >
                        Borrowed cards
                    </h2>
                </div>

                <p
                    className="provisional-notice__body"
                    style={{
                        margin: 0,
                        fontFamily: uiFont,
                        fontSize: SIZE.bodyLg,
                        lineHeight: 1.45,
                        color: COLORS.textSecondary,
                    }}
                >
                    {itemized
                        ? itemizedBody ?? `You're a few cards short for ${surfaceName}, so we've lent you these:`
                        : `You're a few cards short for ${surfaceName}, so we've lent you some.`}
                </p>

                {itemized && <ProvisionalCardGrid entries={previewEntries} maxHeight={190} ground={COLORS.infoCard} />}

                <p
                    className="provisional-notice__footnote"
                    style={{
                        margin: 0,
                        fontFamily: uiFont,
                        fontSize: SIZE.body,
                        lineHeight: 1.4,
                        color: COLORS.textSecondary,
                    }}
                >
                    The{' '}
                    <LentCardIcon size={15} className="provisional-notice__inline-icon" />{' '}
                    marks them. Keep any you like at the end.
                </p>

                <button
                    type="button"
                    className="provisional-notice__dismiss-button"
                    onClick={onDismiss}
                    style={{
                        marginTop: 4,
                        border: "none",
                        borderRadius: 14,
                        padding: "13px 18px",
                        background: COLORS.successInk,
                        color: COLORS.white,
                        fontFamily: uiFont,
                        fontSize: SIZE.bodyLg,
                        fontWeight: WEIGHT.bold,
                        cursor: "pointer",
                    }}
                >
                    Let's play
                </button>
            </div>
        </div>
    );
};

export default ProvisionalCardsNotice;
