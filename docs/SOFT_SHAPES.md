# Soft shapes (experiment)

`/soft-shapes` (`src/features/softShapes/SoftShapesPage.tsx`; body in `ShapeStudyPage.tsx`, shared with
[`/thick-outlines`](./THICK_OUTLINES.md)) is a **test page** for much
rounder components with a wide rounded top edge. It draws td's menu row, platform, tower and
deck plate, then the cards page's filter keys and mini cards. A header key flips them all
between **Soft** and **Current**. Reached from the Menu popover's gated rows (testers, admins).

**The live td and cards page do not use it.** Every soft option below is off by default.

| Piece | Soft values | Turned on by |
|---|---|---|
| Menu keys | `TowerMenuRow.tsx` → `SOFT_KEY_RADIUS_PX`, `SOFT_KEY_EDGE_PX` | `soft` |
| Filter keys | `components/softKeycap.ts` → `softKeySx` | `soft` (via `TowerFilterKeys`) |
| Platform, tower card, deck plate | `softShapes.ts` → `SOFT_SHAPES` | `IsoPlatform` `fillet`, `IsoCardStack` `cardShape`, each `rect.r` |
| Mini cards | `softCardStock.ts` → `SOFT_CARD_STOCKS` | `MiniVocabCardGrid` `cardStock` |

Mini cards and filter keys are cut from one slab (`theme/softStock.ts`), whose side is one unbroken
gradient: the box is painted the wall colour, the face is a blurred glow round an inset panel
(`softFaceGlow`), and the side darkens evenly in thin slices to a rounded back edge (`softSide`),
`SOFT_WALL_PX` thick. No hairlines. Pressed, a card keeps a sliver of that shadow, because the rounded back edge overhangs the ground.

A filter key is a two-per-row card on its side: that card's width, corner and thickness at the
proportion 210:146, so the pair lines up with a two-per-row grid. Its wall is the standard `bandMaterial` shade, not the plate's (Learning's is too dark to blur). Latched it sinks 3px of its 5px
side, held 4px; its shadow stays put on the ground.

The menu keys' top edge is `theme/roundedEdge.ts` → `softEdge` in HTML; the scene's is `iso/geometry.ts` →
`filletedPrism` (docs/ISO_ART_FRAMEWORK.md § "The soft edge").

## Before adopting it on td

- **Every card shares one corner.** The study camera lands the tower's top card on the flp
  card, so `FLP_CARD_CORNER_RATIO`, `FLP_CARD_PANEL_RADIUS_RATIO`, `IsoCard` `PANEL_RADIUS`
  and `MINI_CARD_RADIUS_PX` must change together.
- **A bare top card must stay unfilleted** (`printOpacity` 0): the flp card laid over it has no bevel.
- **The corner fixtures.** At platform radius 1.9 the notebook has to move in from the corner,
  and `roam` and the cloud-shade clip must use the flat floor (`fillet.run` in from the edge).
