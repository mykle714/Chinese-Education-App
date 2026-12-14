import { forwardRef, memo, useCallback, useRef, type CSSProperties } from "react";
import { Box, Typography } from "@mui/material";
import CollectionSortControl from "../flashcards/CollectionSortControl";
import { useCardLibrary } from "../flashcards/useCardLibrary";
import MiniVocabCardGrid from "../../components/MiniVocabCardGrid";
import SearchField from "../../components/SearchField";
import FloatingCornerPlate, { floatingCornerPlateClearance } from "../../components/FloatingCornerPlate";
import { HUB_HEADER_PAD_TOP_PX, HUB_HEADER_PAD_X_PX, HUB_HEADER_TITLE_PX, HUB_HEADER_TITLE_TRACKING } from "../../components/pageHeaderSizing";
import { SLAB_FOOTER_FACE_TOP } from "../../components/MobileFooter";
import { SAFE_TOP } from "../../theme/safeArea";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { LEADING, WEIGHT } from "../../theme/scale";
import { shadowTone } from "./iso";
import TowerFilterKeys from "./TowerFilterKeys";
import { GROUND_SHADOW_VAR_NAME, TOWER_CARD_STOCKS } from "../../components/miniCardStock";
import { useGridCardSize } from "../../hooks/useGridCardSize";
import GridCardSizeToggle from "../../components/GridCardSizeToggle";
import type { TowerWorldId } from "./towerWorlds";
import type { VocabEntry } from "../../types";

/**
 * TowerCardsPage — the CARDS PAGE under td's platform (docs/DECK_TOWER.md § "The cards
 * page"): the world's whole card library — page 1 of td's pager, one screen under the tower
 * page (towerPager.ts), in its own scroller.
 *
 *   ┌ title row ───────── "Cards"    ○▬○        ┐  sticky: takes over as the page
 *   │ [Learning] [Mastered]  (TowerFilterKeys)         │  header once it reaches the top
 *   │ [ Search your cards…         (sort) ]  [▦]       │  [▦] = card-size toggle
 *   │ ▢ ▢ ▢                                            │  the world's whole library, three
 *   │ ▢ ▢ ▢   …                                  ┌──┐ │  to a row (or two big ones), on the tower's card stock
 *   │                                            │↑↑│ │  [↑↑] = the up plate, stuck to the
 *   └────────────────────────────────────────────┴──┴─┘  bottom-right corner over the footer
 *
 * ── Data ─────────────────────────────────────────────────────────────────────
 * `useCardLibrary(lens)` owns the library fetch, the counts, search, sort and the
 * Learning / Mastered filter, and the filters' toggle contract (press the down key to
 * lift it) is its `toggleCardsFilter`. The library is cached across world pans
 * (cardLibrary.ts), so the next world's page seeds from the last one's.
 *
 * ── Shape ────────────────────────────────────────────────────────────────────
 *   • LENS = THE WORLD. Each world's page reads its own bar (core / reading / writing), the
 *     same rule as its tower: the filter keys' figures and every card's mastery strip answer that
 *     world's question. The host keys this component by world, so a world swipe mounts the
 *     next world's page (search and filter are per visit, not carried across).
 *   • THE CARDS are acp's mini cards: MiniCard printed on the Deck Tower's card stock
 *     drawn as a THICK PANEL (`sortCardStock` → `sortCardStockSx` — cream rim, beige
 *     panel, a 4px wall, a cast shadow on the ground, no outline) WITH the mastery strip, and WITHOUT acp's levitation bob (hundreds of
 *     bobbing cards is motion for its own sake, and a cost per card). The ground is the
 *     world's sky, so the shadow is the iso shadow rule's tone for that sky
 *     (`shadowTone`), passed down as the `--tower-cards-ground-shadow` CSS variable so a
 *     sky that changes every frame (a world pan's blend) never re-renders a card.
 *   • NO SHEET CHROME. It scrolls in its own page scroller (DeckTowerPage →
 *     `cardsScrollerRef`), so no handle, no drag-to-resize, no edge-fade mask; the slab
 *     footer floats over the last rows the way it floats over the tower, and the page pads
 *     its height so the last row clears it.
 *
 * ── The title row ────────────────────────────────────────────────────────────
 * Sticky at the scroller's top. It is laid out as a HUB page header (`HUB_HEADER_*` —
 * the same padding, title size and tracking as td's own header, and the safe-area inset),
 * so when td's header has left with the tower page (towerPager.ts) this row stands exactly
 * where it stood. It is not a `PageHeader`: each of those runs a
 * minute-points tick, and a page mounts exactly one. It has NO fill (decided 2026-11-04):
 * the title floats on the sky, and the cards are seen scrolling up under it and off the
 * screen's top. (Its right slot held the up arrow until 2026-12-13 — see THE UP PLATE.)
 *
 * At the top of the page, the title row's centre carries the world dots (○▬○ above), but
 * they are NOT rendered here: DeckTowerPage puts an empty ANCHOR box in the cards scroller
 * beside this page at this row's height, and the one WorldDots map (in the pager viewport)
 * comes to rest on it — this page slides with a world pan and is keyed by world (WorldDots
 * § ONE MAP, BOTH PAGES). They scroll away with the grid; only the title sticks.
 *
 * Only the title row sticks (decided 2026-11-04): the filter keys and the search bar scroll away
 * with the cards. Scrolling back up to reach them is the same gesture as reading.
 *
 * ── The up plate ─────────────────────────────────────────────────────────────
 * The UP button (owner, 2026-12-13: moved out of the title row's right slot) is the shared
 * FloatingCornerPlate (components/FloatingCornerPlate.tsx — an opaque charcoal floating plate,
 * sticky in the bottom-right corner). It climbs one stop (towerPager → `up`): to the top of
 * the grid, then back to the tower page. Its floor is the slab footer face's top
 * (`SLAB_FOOTER_FACE_TOP`); its right inset is the component's fixed default (it lined up
 * with the card column's edge briefly — owner 2026-12-13 moved it back out). Being sticky INSIDE this page, it rides the page's own slide
 * through a world pan and its fade on a study's dive (the host's `style`).
 *
 * Layer: feature page view (src/features/deckTower). Imports the flashcards feature's
 * library hook and its collection glyphs, and discover's card stock.
 * Docs: docs/DECK_TOWER.md § "The cards page".
 */

/** The title row's gap under its content. */
const TITLE_ROW_GAP_PX = 14;
/**
 * The title row's content height: td's header avatar (DeckTowerAvatar, `sizePx` 40) is the
 * tallest thing in td's header, so the row matches it and the title lands on the same
 * line the old one stood on. Exported: DeckTowerPage centres the world dots' cards anchor
 * on this row (WorldDots § ONE MAP, BOTH PAGES).
 */
export const TITLE_ROW_CONTENT_PX = 40;
/** Where this page's card-size setting is remembered (per device; useGridCardSize). */
const CARD_SIZE_STORAGE_KEY = "deckTower.cardsPage.cardSize";
/** The filter keys' and search field's column width — the card grid's (3 × 92 + 2 × 16 + 2 × 28). */
const GRID_WIDTH_PX = 364;

interface TowerCardsPageProps {
    world: TowerWorldId;
    /** Text and outline ink on the sky (DeckTowerPage `skyInk`). */
    ink: string;
    /** The sky as drawn right now (the pan's blended palette) — the cards' ground (their cast-shadow tone). */
    sky: string;
    /** A card tapped: opens td's card view, zooming out of `element` (the tapped tile). */
    onOpenCard: (entry: VocabEntry, world: TowerWorldId, element: HTMLElement) => void;
    /** Bumped when the card view closes: re-read the library and figures (useCardLibrary). */
    refreshKey?: number;
    /** The up plate: one stop up — the top of the cards page from the grid, else the platform line. */
    onUp: () => void;
    /** Night's share of the hour's light, 0 → 1: deepens the up plate's cast shadow (floatingPlate.ts). */
    nightShare: number;
    /** The host's per-frame styling: the world pan's slide, the study dive's fade. */
    style?: CSSProperties;
}

const TowerCardsPage = forwardRef<HTMLDivElement, TowerCardsPageProps>(function TowerCardsPage(
    { world, ink, sky, onOpenCard, onUp, nightShare, style, refreshKey = 0 },
    ref
) {
    const panel = useCardLibrary(world, refreshKey);
    // 3 regular cards per row, or 2 big-preview cards (per device, survives world swipes).
    const { cardSize, toggleCardSize } = useGridCardSize(CARD_SIZE_STORAGE_KEY);
    const { collections, tileCount, activeCollection, toggleCardsFilter, cardsSearch, setCardsSearch, cardsSortKey, setCardsSortKey, language, goals } = panel;

    // The grid wants a STABLE click handler (its cards are memoized); the host's changes
    // identity every render, so it is read through a ref.
    const onOpenCardRef = useRef(onOpenCard);
    onOpenCardRef.current = onOpenCard;
    const handleCardClick = useCallback((entry: VocabEntry, element: HTMLElement) => onOpenCardRef.current(entry, world, element), [world]);

    return (
        <Box
            ref={ref}
            className={`tower-cards-page tower-cards-page--${world}`}
            style={{ ...style, [GROUND_SHADOW_VAR_NAME]: shadowTone(sky) } as CSSProperties}
            sx={{
                width: "100%",
                flexShrink: 0,
                // Raised over the fog's spill (DeckTowerPage → TowerFogSpill, an absolute
                // sibling at the scroller's top), so the fog veils only the sky behind the
                // title row and the cards, never them.
                position: "relative",
                zIndex: 1,
                // At least a screen tall: the page fills its scroller however few cards there are.
                minHeight: "100%",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                // The slab footer floats over the last row: clear it, plus the up plate's floor
                // gap — FloatingCornerPlate's clearance contract (its dock sits on this
                // padding's top edge). Floor = the slab FACE's visible top (SLAB_FOOTER_FACE_TOP),
                // not SLAB_FOOTER_TOTAL_HEIGHT, which also counts the lip hanging below the face.
                paddingBottom: floatingCornerPlateClearance(SLAB_FOOTER_FACE_TOP),
            }}
        >
            {/* ── The title row — sticky; the page header once it reaches the top. ── */}
            <Box
                className="tower-cards-page__header"
                sx={{
                    position: "sticky",
                    top: 0,
                    zIndex: 2,
                    alignSelf: "stretch",
                    paddingTop: `calc(${HUB_HEADER_PAD_TOP_PX}px + ${SAFE_TOP})`,
                    paddingLeft: `${HUB_HEADER_PAD_X_PX}px`,
                    paddingRight: `${HUB_HEADER_PAD_X_PX}px`,
                    paddingBottom: `${TITLE_ROW_GAP_PX}px`,
                    // Transparent: the cards scroll visibly under the title and off the top.
                }}
            >
                <Box
                    className="tower-cards-page__header-row"
                    sx={{ minHeight: TITLE_ROW_CONTENT_PX, display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}
                >
                    {/* Always "Cards" — a filter never renames the page (2026-11-08; it used to
                        take the latched key's name). The latched key itself names the set on
                        screen, and carries its figure. */}
                    <Typography
                        className="tower-cards-page__title"
                        component="h2"
                        sx={{
                            fontFamily: FONTS.sans,
                            fontWeight: WEIGHT.semibold,
                            fontSize: HUB_HEADER_TITLE_PX,
                            letterSpacing: HUB_HEADER_TITLE_TRACKING,
                            lineHeight: LEADING.tight,
                            color: ink,
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                        }}
                    >
                        Cards
                    </Typography>
                </Box>
            </Box>

            {/* ── Learning / Mastered — the lens's two constants, as FILTERS on the grid
                below: two-state keycaps that stay down while filtering (TowerFilterKeys).
                Same column as the search row and the grid (GRID_WIDTH_PX, 28px sides), so the
                keys' outer edges line up with the search field's and the cards'. The keys'
                diagonal wall + cast shadow overhang the right edge by 9px, into that padding. ── */}
            <Box className="tower-cards-page__filters" sx={{ width: GRID_WIDTH_PX, maxWidth: "100%", px: 3.5, pt: "12px" }}>
                <TowerFilterKeys
                    entries={collections}
                    count={tileCount}
                    activeKey={activeCollection?.key ?? null}
                    onToggle={toggleCardsFilter}
                />
            </Box>

            {/* ── Search + sort, then the card-size toggle, on one row over the grid's width.
                The search field gives up the toggle's width plus a gap (it flexes; the
                toggle does not). The common orderings only (`allowPerSkillBars={false}`):
                each skill bar has its own world. ── */}
            <Box
                className="tower-cards-page__search"
                sx={{ width: GRID_WIDTH_PX, maxWidth: "100%", px: 3.5, pt: "16px", display: "flex", alignItems: "center", gap: "10px" }}
            >
                <Box className="tower-cards-page__search-field-wrapper" sx={{ flex: 1, minWidth: 0 }}>
                    <SearchField
                        className="tower-cards-page__search-input"
                        placeholder="Search your cards..."
                        value={cardsSearch}
                        onChange={setCardsSearch}
                        // Fill and radius on the INPUT root, not the TextField's wrapper: the
                        // outline (`MuiOutlinedInput-notchedOutline`) inherits its radius from
                        // the input root, so the two curves coincide. On the wrapper the 8px
                        // fill shows outside the outline's 4px corner — a doubled corner on td's sky.
                        sx={{ "& .MuiOutlinedInput-root": { backgroundColor: COLORS.background, borderRadius: "8px" } }}
                        endAction={
                            <CollectionSortControl
                                classPrefix="tower-cards-page__cards"
                                sortKey={cardsSortKey}
                                onSortKeyChange={setCardsSortKey}
                                language={language}
                                goals={goals}
                                lens={world}
                                allowPerSkillBars={false}
                            />
                        }
                    />
                </Box>
                {/* The card-size toggle (shared GridCardSizeToggle) — an outlined header button in the sky's ink. */}
                <GridCardSizeToggle className="tower-cards-page__card-size-toggle" cardSize={cardSize} onToggle={toggleCardSize} ink={ink} />
            </Box>

            <MiniVocabCardGrid
                // Remount on a filter change so the entrance cascade replays for every card
                // — a filter shows a different SET, so it should arrive like one; search is
                // narrowing within the set, so it does not remount.
                // A size switch remounts too: every card changes shape, so the set re-arrives.
                key={`${panel.cardsFilter}:${cardSize}`}
                entries={panel.visibleCards}
                lens={world}
                loading={panel.cardsLoading}
                error={panel.cardsError}
                emptyMessage={
                    cardsSearch.trim()
                        ? "No cards match your search."
                        : activeCollection
                          ? `No cards in ${activeCollection.label} yet.`
                          : "No cards yet. Tap Add Cards in the menu to add some."
                }
                onCardClick={handleCardClick}
                cardSize={cardSize}
                cardStock={TOWER_CARD_STOCKS[cardSize]}
                containerClassName="tower-cards-page__grid"
                classPrefix="tower-cards-page__cards"
            />

            {/* ── The up plate (header § THE UP PLATE): last in the page, per the shared
                component's clearance contract. Floor = the slab footer face's top; right
                inset = the component's default. ── */}
            <FloatingCornerPlate
                className="tower-cards-page__up-plate"
                icon="keyboard_double_arrow_up"
                label="Back to the tower"
                onTap={onUp}
                nightShare={nightShare}
                floor={SLAB_FOOTER_FACE_TOP}
            />
        </Box>
    );
});

export default memo(TowerCardsPage);
