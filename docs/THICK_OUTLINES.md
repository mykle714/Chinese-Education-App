# Thick outlines (experiment)

`/thick-outlines` (`src/features/thickOutlines/ThickOutlinesPage.tsx`) is a **test page**: today's
td and cards-page assets, unchanged, with a thick outline added round each one. The outline is a
deeper shade of the object's own colour (a blue key's is deep blue, a cream card's is tan), never
one shared ink. **Corners, fills, walls and edges must stay today's**; rounder shapes are a separate
experiment, [`/soft-shapes`](./SOFT_SHAPES.md), whose page body (`ShapeStudyPage.tsx`) this shares.
A header key flips between **Outlined** and **Current**. Reached from the Menu popover's gated rows.

The live td and cards page do not use it. Every option is off by default.

| Piece | Drawn by | Turned on by |
|---|---|---|
| Width, colour rule | `src/theme/thickOutline.ts` → `THICK_OUTLINE_PX`, `thickOutlineColor` | (tune here) |
| Menu keys | `floatingPlate.ts` → `plateShadow` | `TowerMenuRow` `outlined` |
| Filter keys | `towerKeycap.ts` → `towerKeyShadow` | `outlined` (via `TowerFilterKeys`) |
| Platform, deck plate / tower | `iso/IsoSolid.tsx` / `iso/IsoCardStack.tsx` | `IsoScene` `outlinePx` |
| Mini cards | `thickOutlineLook.ts` → `OUTLINED_CARD_STOCKS` | `MiniVocabCardGrid` `cardStock` |

The outline is painted behind the object and outside its box. Only the filter keys' gap widens to
fit it (their walls and shadows would touch otherwise).

## Before adopting it on td

- A 1px outline on the card stock was tried and removed on 2026-11-06
  (`src/components/miniCardStock.ts`, "NO OUTLINE").
- The pawn, weather and `IsoCardRuns` (a collapsing tower) are not drawn by `IsoSolid`, so they
  need outlines of their own.
