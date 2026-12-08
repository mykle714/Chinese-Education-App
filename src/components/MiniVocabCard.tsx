import { memo } from "react";
import { Box, IconButton, useTheme, type SxProps, type Theme } from "@mui/material";
import MiniCard from "./MiniCard";
import CardIconLayer from "../cardIcons/CardIconLayer";
import { isAdvancedLayout } from "../cardIcons/cardIconLayout";
import { resolveCardLook } from "../cardIcons/cardLook";
import { resolveDisplayDefinition, resolveDisplayPronunciation } from "../utils/definitionUtils";
import { resolveTextColor } from "../utils/cardTextColor";
import { resolveCardColor } from "../utils/cardColor";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import RepeatIcon from "@mui/icons-material/Repeat";
import type { VocabEntry } from "../types";
import { masteryBar, type MasteryWorldId } from "../utils/masteryCompute";
import { SHADOW } from "../theme/shadows";
import { MINI_CARD_RING, type MiniCardSize } from "./miniCardFace";

interface MiniVocabCardProps {
    entry: VocabEntry;
    /**
     * Tap handler. Also receives the card's root element, for a host that animates out of
     * the tapped card (td's card view zooms from it — deckTower/cardView/TowerCardView).
     */
    onClick?: (entry: VocabEntry, element: HTMLElement) => void;
    onDelete?: (entry: VocabEntry) => void;
    onCycle?: (entry: VocabEntry) => void;
    /**
     * Draw the bottom mastery window strip. Default true — every deck/collection surface
     * wants it, because there the card's job is partly to report progress.
     *
     * Set false where the card is a PREVIEW of a word rather than a readout of the
     * learner's standing on it (the provisional lent-card notice and sort offer): a
     * borrowed card's bars are either empty or a half-round's worth of marks, so the
     * strip is noise at best and a discouraging "you know nothing" mark at worst, in a
     * dialog whose only question is "do you want this word?". Suppressing it also drops
     * the strip's reserved height, so the definition sits lower and the card breathes.
     *
     * This prop is now the ONLY mastery switch on the card. It used to leak: the corner
     * utcm letter badge was never gated by it, so a suppressed card still got stamped
     * with a `U`. The badge is gone (frame 17), so "false" now means what it says.
     */
    showMasteryStrip?: boolean;
    /**
     * The surface's mastery LENS.
     *
     * ALWAYS exactly one bar — the card carries a single eight-cell window for the lens
     * it is shown under, and nothing else. Defaults to `core`, so a card on any
     * recognition/production surface (td's main-world cards page, the sort offer)
     * reports recognition and production only; td's reading-world cards page passes
     * `reading` and reports that instead.
     *
     * The strip used to draw one track per goal the account pursued, which put reading
     * and writing progress onto pages that were not asking about them. One surface, one
     * question, one bar.
     */
    lens?: MasteryWorldId;
    // When set, the card plays the shared `cardPopIn` animation on mount, delayed
    // by this many ms. Callers (e.g. MiniVocabCardGrid) pass `index * step`
    // to stagger a freshly-loaded row into a left-to-right cascade. Omit elsewhere
    // (card detail page, flashcard back) to render with no entrance animation.
    animationDelayMs?: number;
    /**
     * A CARD STOCK to print this card on instead of the theme's flat face — today only the
     * Deck Tower's (components/miniCardStock.ts → `TOWER_CARD_STOCKS`: td's cards page,
     * docs/DECK_TOWER.md § "The cards page", and the Community page's design grid). Passed
     * in rather than imported so a card without a stock carries none of its styling.
     *   - `rim` replaces the face fill (the stock's cream rim);
     *   - `sx` is appended last (the stock's panel `::before`, wall and cast shadow), and
     *     MUST carry its own `&:hover` shadow — the face's hover elevation is dropped;
     *   - a card with its OWN colour (advanced layout) hands it to the stock's panel
     *     through `--mini-card-panel`, so the rim stays cream (CardFaceSide's rule).
     * Must be referentially stable: every card in a long grid receives it.
     */
    stock?: { rim: string; sx: SxProps<Theme> };
    /** The face size (MiniCard `size`): `large` on td's cards page in its 2-per-row
     *  setting; `regular` everywhere else. A `stock` must be built for the same size. */
    size?: MiniCardSize;
}

const MiniVocabCardComponent: React.FC<MiniVocabCardProps> = ({ entry, onClick, onDelete, onCycle, animationDelayMs, showMasteryStrip = true, lens = "core", stock, size = "regular" }) => {
    const fc = useTheme().palette.flashcard;
    // The lens bar, or null when the strip is suppressed. Computed here from
    // `typedMarkHistory` rather than read off `entry.category`, because that column is the
    // CORE band by definition and would be the wrong answer under a reading/writing lens.
    // MiniCard draws the strip (docs/MASTERY_REWORK.md § "Mini cards").
    const bar = showMasteryStrip ? masteryBar(entry.typedMarkHistory, lens, entry.writingMastery) : null;
    // Render a custom icon arrangement behind the text only for ADVANCED layouts:
    // multiple icons, OR a single icon that has been moved/resized/rotated off its
    // default placement. Plain default-icon cards keep the single slot icon. Uses the
    // shared isAdvancedLayout() gate (cardIconLayout.ts) rather than a hand-rolled length
    // check so single-icon advanced designs aren't dropped. CardIconLayer is fully
    // percentage-based, so it scales to the 92×132 card. See docs/CARD_ICON_LAYOUT.md.
    // The look to PAINT: a card in USE mode shows its linked design's live look (migration 210,
    // src/cardIcons/cardLook.ts). Only the four look fields are read off `look`; the callbacks
    // below keep handing back the raw `entry`, whose own columns the icon editor seeds from.
    const look = resolveCardLook(entry);
    const hasAdvancedLayout = isAdvancedLayout(look.iconLayout);
    // Per-card background fill (migration 94): tint the thumbnail to match the flashcard's BACK
    // face (which this mini mirrors). Applied ONLY when the card is using an advanced layout —
    // same gate the flashcard face uses, INCLUDING a custom text placement (so pass textLayout
    // too), which is why this is a separate check from the icon-only `hasAdvancedLayout` above.
    // Falls back to the THEME's card face (matches `CardFace`'s `faceBg`).
    const isUsingAdvancedLayout = isAdvancedLayout(look.iconLayout, look.textLayout);
    const ownColor = isUsingAdvancedLayout ? resolveCardColor(look.cardColor) : undefined;
    // On a stock, the face IS the rim and the card's own colour moves onto the panel.
    const faceBg = stock ? stock.rim : ownColor ?? fc.flashCard;
    return (
        <MiniCard
            className="mini-vocab-card"
            onClick={(e: React.MouseEvent<HTMLElement>) => onClick?.(entry, e.currentTarget)}
            language={entry.language}
            entryKey={entry.entryKey}
            // Sense-resolved, matching the dd printed below the word.
            pronunciation={resolveDisplayPronunciation(entry)}
            // dd via the shared resolver so the thumbnail matches the card face's chosen
            // sense (vet.selectedSense) rather than det's definitions[0].
            definition={resolveDisplayDefinition(entry)}
            iconId={entry.iconId}
            iconLayer={hasAdvancedLayout ? <CardIconLayer layout={look.iconLayout!} /> : undefined}
            background={faceBg}
            // Per-card Contrast text-color overrides (migration 89), same as the card face.
            characterColor={resolveTextColor(look.textColors?.foreign)}
            definitionColor={resolveTextColor(look.textColors?.english)}
            hoverLift={!!onClick}
            animationDelayMs={animationDelayMs}
            masteryBar={bar}
            size={size}
            style={stock && ownColor ? ({ "--mini-card-panel": ownColor } as React.CSSProperties) : undefined}
            sx={[
                {
                    cursor: onClick ? 'pointer' : 'default',
                    // The hover state additionally reveals the corner action buttons, which
                    // is this card's alone — the shared face only steps the elevation (not
                    // on a stock, whose wall and cast shadow are its elevation).
                    '&:hover': {
                        ...(onClick && !stock ? { boxShadow: `${MINI_CARD_RING}, ${SHADOW.float}` } : {}),
                        '& .action-buttons': { opacity: 1 },
                    },
                },
                ...(stock ? (Array.isArray(stock.sx) ? stock.sx : [stock.sx]) : []),
            ]}
        >
            {/* Action Buttons - Top Corners */}
            <Box
                className="action-buttons"
                sx={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '4px',
                    opacity: 0,
                    transition: 'opacity 0.2s ease-in-out',
                    zIndex: 2,
                }}
            >
                {/* Cycle Button - Top Left */}
                {onCycle && (
                    <IconButton
                        className="mini-vocab-card__cycle-button"
                        size="small"
                        onClick={(e) => {
                            e.stopPropagation();
                            onCycle(entry);
                        }}
                        sx={{
                            backgroundColor: '#2196f3',
                            color: 'white',
                            width: 28,
                            height: 28,
                            boxShadow: SHADOW.chip,
                            '&:hover': {
                                backgroundColor: '#1976d2',
                                boxShadow: SHADOW.float,
                            },
                        }}
                    >
                        <RepeatIcon className="mini-vocab-card__cycle-icon" sx={{ fontSize: 18, color: 'white' }} />
                    </IconButton>
                )}

                {/* Delete Button - Top Right */}
                {onDelete && (
                    <IconButton
                        className="mini-vocab-card__delete-button"
                        size="small"
                        onClick={(e) => {
                            e.stopPropagation();
                            onDelete(entry);
                        }}
                        sx={{
                            backgroundColor: '#ef5350',
                            color: 'white',
                            width: 28,
                            height: 28,
                            boxShadow: SHADOW.chip,
                            '&:hover': {
                                backgroundColor: '#d32f2f',
                                boxShadow: SHADOW.float,
                            },
                        }}
                    >
                        <DeleteOutlineIcon className="mini-vocab-card__delete-icon" sx={{ fontSize: 18, color: 'white' }} />
                    </IconButton>
                )}
            </Box>
        </MiniCard>
    );
};

// Memoized: td's cards page renders long lists of these, and unrelated
// parent state (e.g. toggling a snackbar) must not re-render every card. Props
// are primitives + a stable `entry`, so referential equality is sufficient.
const MiniVocabCard = memo(MiniVocabCardComponent);

export default MiniVocabCard;
