# Tower Style Shift (bento → tower)

The app is moving, gradually, from its **bento** look (flat pastel tiles and hairlined
cards on warm paper — [BENTO_SYSTEM.md](./BENTO_SYSTEM.md),
[SHELF_REDESIGN.md](./SHELF_REDESIGN.md)) to the **tower** look: the Deck Tower's
physical-object style, where a control or card reads as a thing in the iso scene
([DECK_TOWER.md](./DECK_TOWER.md), [ISO_ART_FRAMEWORK.md](./ISO_ART_FRAMEWORK.md)).
This doc records which surfaces have moved, the rules that differ between the two styles,
and what is still bento. Update it whenever a surface switches.

The flp exists only inside the Deck Tower (`FlashcardsLearnPage`'s `tower: FlpTowerHost`
prop is required; there is no standalone flp route), so all flp styling is tower styling.

## The two styles

| | Bento (outgoing) | Tower (incoming) |
|---|---|---|
| Card | flat `fc.flashCard` face, 1px `COLORS.border` hairline, `SHADOW.cardRest` | cream rim + beige panel card stock, no hairline, no shadow when lying on the deck |
| Button | outlined pill / tile (CLAUDE.md "Buttons & cards") | a raised plate: face over a wall + contact shadow, presses flush (`towerPlate.ts`) |
| Edge | drawn by an outline | drawn by the object's own wall, rim or shadow |
| Colour source | theme palette (`theme.palette.flashcard`) and `RAMP` hue keys | fixed `COLORS` tokens; light comes from the scene's time-of-day wash, not the theme |

**The outline rule.** The CLAUDE.md "Buttons & cards" outline still applies to bento
surfaces: menu items, popover rows, sheets and lists. Tower objects are exempt because their
edge is physical: card stock, plates and the slab footer. Keep the exemption to things that
belong to the tower world; don't use it to drop outlines from bento surfaces.

## Card stock

Code: `src/features/flashcards/card/CardFace.tsx` → `CardFaceSide`;
`src/features/flashcards/card/cardStock.ts` → `cardStockVars`;
`src/features/flashcards/FlashcardsLearnPage/FlashCardSection.tsx` → `FLP_CARD_STOCK_VARS`;
`src/features/deckTower/cardView/TowerCardView.tsx` → `HERO_CARD_STOCK_VARS` (td's card view; the routed cdp it replaced on 2026-11-23 held the same constant);
`src/features/flashcards/constants.ts` →
`FLP_CARD_STOCK_INSET_RATIO`, `FLP_CARD_PANEL_RADIUS_RATIO`;
`src/features/deckTower/iso/IsoCard.tsx` → `FACE_PAD`, `PANEL_RADIUS`;
`src/cardIcons/CardIconLayer.tsx`, `src/cardIcons/editor/CardIconCanvas.tsx`,
`src/components/miniCardStock.ts` → `sortCardStockSx` (`--card-panel-clip`); `src/cardIcons/cardTextLayout.ts` → `textBlockMaxWidth`.

The tower's card (IsoCard) is a cream top (`COLORS.cardFace`) with an inset beige printed
panel (`COLORS.cardBeige`) and beige / `COLORS.cardWall` walls. Both faces of every vet flashcard use that stock, so the card being studied looks
like the tower's own cards:

- **Rim.** The face fill is `COLORS.cardFace`. The panel sits `FLP_CARD_STOCK_INSET_RATIO`
  of the card's width in from each edge (= `FACE_PAD` 0.34 / `CARD_W` 4.8). Its corner
  (the rim's inner radius) is `FLP_CARD_PANEL_RADIUS_RATIO` (= IsoCard `PANEL_RADIUS` 0.24 /
  `CARD_W`): rounder than concentric with the card's 0.45 corner, which would leave a
  near-square 0.11, and equal to the head band's corner. Both values are set on
  the card frame as `--card-stock-inset` / `--card-panel-radius`, using the container-unit
  width that `--card-radius` already uses, so the rim scales with the card.
- **Panel.** `COLORS.cardBeige`, or the card's custom `cardColor` when the face renders the
  advanced layout. The custom colour fills the panel and the rim stays cream.
- **No hairline** (`CardFaceSide` → `border: "none"`). **No shadow on the flp**
  (`FlashCardSection` → `cardShadow` is `"none"`: the tower's cards lie flush). td's card
  view's hero wrapper keeps the resting `CARD_SURFACE.boxShadow`, since it lies on the sky
  rather than on a deck (as the routed cdp's did on its page ground).
- **Content stops at the panel.** `CardFaceSide`'s inner clip box takes `--card-panel-clip`,
  so icons, text and the sense chip are cut at the panel's edge, and text wraps at its width
  less a content gutter on a basic-layout face (`--card-content-width`; `--card-stock-inset` +
  `--card-content-gutter` padding on the front — see CARD_ICON_LAYOUT.md). The writing flp's face
  pads itself further by the rim plus `PANEL_CONTENT_GAP` (`insetPad`, never less than its
  plain-flp padding), so its rows sit a little in from the edge.
  Stock **mini** cards follow the same rule: `sortCardStockSx` sets `--card-panel-clip` on
  the tile, and `CardIconLayer` clips to it, so an advanced layout's icons on td's cards
  page stop at the panel just as they do on the big face.
- **Not themed.** The tower is one lit scene in every theme. The flp card isn't washed at night either:
  the study layer's SVG wash filter was cut 2026-10-30 (DECK_TOWER.md § Time of day →
  "The wash").

**Every mini card is on this stock too**, drawn as the two-sided thick panel
(`src/components/miniCardStock.ts` → `sortCardStockSx`, `towerCardStockSx`,
`TOWER_CARD_STOCKS`, `STILL_CARD_STOCKS`): a 4px `cardWall` wall stepped along the (1, 1)
diagonal so it shows below and to the right, plus a cast shadow in `shadowTone(<ground>)`.
There is no flat (ring + `SHADOW.raised`) mini card left in a reachable surface: td's cards
page and card view, Community, acp + its skipped sheet, the lent-card grid
(`ProvisionalCardGrid`, the still variant — read-only, no press), the icon editor's design
tray (`DesignUseTray`, `compact`) and the challenge word cards (`ChallengeWordCard`,
`towerCardStockSx`). The cast shadow reads `--tower-cards-ground-shadow`
(`GROUND_SHADOW_VAR_NAME`); the element holding the cards must set it from its ground, or the
browser drops the whole box-shadow (wall included). A scroll container pads right/below by
`CARD_STOCK_OVERHANG_PX` (regular/compact) or `cardStockOverhangPx(size)` so the slab is not clipped.

**Depth scales with the face** (`miniCardStock.ts` → `STOCK_DEPTH`, user report 2026-12-10).
The `large` face is the regular card enlarged (its radius and strip scale by
`LARGE_FACE_SCALE` ≈ 1.59), so its slab is deeper too: wall 6px, shadow reach 6px, blur 3px,
press sink 3px, against regular's 4 / 4 / 2 / 2. At a flat 4px the big preview read as a
thinner card. `compact` keeps the regular depth. Every stock builder (`cardStockShadow`,
`cardStockPressSx`, `cardStockSelectedShadow`, `sortCardStockSx`, `towerCardStockSx`) takes
the size.

Every vet card face is on this stock: `CardFaceSide` always prints it, and each card
FRAME supplies the rim's geometry through `cardStockVars(widthCss)` — the flp's card stack
(`FlashCardSection`) and td's card view's hero card (`TowerCardView`, at `100cqw`). There
is no bento flashcard face any more.

## The play slab

No game panel is in tower style. `GameFrame` (`src/games/shared/GameFrame.tsx`) has no
`tone` prop: its `"tower"` variant (a gold slab in the shades of `platformTone(COLORS.gld)`,
with tower-toned `GameHud` / `GameHudLabel` / `GameHint` / `GameTimer`) was removed after
Match Speed, its only user, went back to the bento panel (MATCH_SPEED_GAME.md).

What remains: `src/theme/towerSlab.ts` → `CREAM_PLATE_TONES` (read by the flp game break's
card, `GameBreakCard`) and `slabRim`. The gold slab tokens and the per-colour night wash
for DOM games are deleted. A future tower-toned game panel must wash colour by colour
(`timeOfDay/wash.ts` → `phaseWash`): an SVG or CSS filter over the DOM is what made the flp
lag at night.

## Surfaces already in tower style

| Surface | Where | Doc |
|---|---|---|
| Deck Tower scene (cards, plates, platform, lever, hatch) | `src/features/deckTower/` | DECK_TOWER.md, ISO_ART_FRAMEWORK.md |
| flp card stock and td's card view's hero card | `CardFaceSide` + `cardStockVars` | § Card stock above |
| flp page button: More Info | `src/theme/towerPlate.ts` → `towerPlateSx` | DECK_TOWER.md § "Studying the tower" → "The buttons" |
| td's card view: its More Info plate and mastery panel (`TowerMasteryPanel`: a raised straight-walled bar + latch keys) on the flp session's white plates (`STUDY_PLATE_TONES`); replaced the routed cdp, whose body below the hero card was bento | `src/features/deckTower/cardView/` | DECK_TOWER.md § "The card view" |
| flp game break's card (card stock, plates, glyph token) | `gameBreak/GameBreakCard.tsx`, `BreakCardLayer.tsx` | FLP_GAME_BREAKS.md § 5 |
| flp study header + audio chip | `TowerStudyHeader.tsx` (outlined icon buttons; `AudioModeChip` `skin="boxed"`) | DECK_TOWER.md § "Studying the tower" → "The audio chip" |
| acp's on-deck cards, its skipped-cards sheet and td's cards page (rim + panel, drawn as one thick panel: a wall — 4px, 6px on the `large` face (`STOCK_DEPTH`) — with a hairline rounded edge (`src/theme/roundedEdge.ts`) and a near-solid cast shadow on the ground, no outline) | `src/components/miniCardStock.ts` → `sortCardStockSx` (re-exported by `src/features/discover/sortCardStock.ts`) | SORT_CARDS_REQUIREMENTS.md § 4.5, § 5.1a |
| td's cards page under the platform (the same stock on `MiniVocabCard` `stock`, with the mastery strip, no levitation; an own-colour card fills the panel via `--mini-card-panel`) | `src/components/miniCardStock.ts` → `TOWER_CARD_STOCKS` (one per face size; used by `TowerCardsPage`, the card view's zoom ghost and the Community page's design grid) | DECK_TOWER.md § "The cards page" |
| Reader keys (`/reader`, `/reader/:id`, and cyoa's story toolbar, which shares them): every button is a raised **half keycap** (2px lip, snap press), replacing flat bento pills; on `/reader` the Documents / Journal Bento tiles and the flat document cards / rows became hued half keycaps too. Keeps the bento outline (as an inset ring) — it drops the flatness and, for the selector, the Bento tile | `src/theme/halfKeycap.ts`; `src/reading/readerStyles.ts` → `readerKeySx`; `src/features/reader/readerDocumentKey.ts` | designGuidelines.md § "The half keycap"; USER_DOCUMENT_FEATURE_SUMMARY.md § Look |
| Slab footer (every footer route since 2026-11-16) | `src/components/MobileFooter.tsx` | DECK_TOWER.md § Footer |
| td's sky as the page ground, with Tier 2 surfaces on it: `/dictionary` (the cdp wore it until its 2026-11-23 removal; td's card view sits on td's sky instead) | `src/features/dictionary/useDictionaryLook.ts` → `useDictionaryLook` | SHELF_REDESIGN.md § 7b |
| The monthly calendar (AccountSheet's General tab, tdp): a **white plate** with a `header` grey title strip (white/grey since 2026-12-12; was cream card stock + beige), on a 10px diagonal wall in solid `grey`, the white keys' edge (`BOARD_WALL_COLOR`, 2026-12-21; the utcm band colours blended round it from 2026-12-18), no outline (dropped 2026-12-21 — the wall draws the edge; a 2.25px ink line ran round the face and the silhouette from 2026-12-18, and before that it was flat with the colours as its outline from 2026-12-12), no cast shadow. Drops the bento hairline frame; no rounded edge (a white rim light would not show on the white face) | `src/components/MonthlyCalendar.tsx` → `BoardWall` | MINUTE_POINTS_SYSTEM.md (UI surfaces) |
| The icon picker (`IconPickerDialog`: fie, avatar, Reader document icon, cyoa story icon): each icon tile is a white **half keycap** (2px `grey` lip, snap press; the current pick rests latched), Remove a red half-keycap pill. Keeps the bento outline (as the key's inset ring) and the flat white dialog card; drops the flat outlined tiles | `src/components/IconPickerDialog.tsx` | CARD_ICON_LAYOUT.md § "Icon picker dialog" |

## Still bento

Everything else: the Menu popover, the rest of acp, the eip/sheets and every game page. When one of them moves, add a row to the table above and
say which bento rule it drops.
