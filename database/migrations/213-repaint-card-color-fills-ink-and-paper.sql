-- Migration 213: remap stored per-card fills onto the "ink & paper" palette.
--
-- Context: the fie card-fill swatch row (src/utils/cardColor.ts → CARD_COLOR_OPTIONS) and
-- the server's allow-list (server/contracts/wire.ts → CARD_COLOR_VALUES) were repainted
-- 2026-12-10 from generic UI hues to the materials of a Chinese writing desk. See
-- docs/CARD_ICON_LAYOUT.md § "Card background fill".
--
-- Why a data migration (same reasoning as migration 153): vet."cardColor" stores the raw
-- hex and the client's resolveCardColor() returns `undefined` for any value not in the
-- offered palette, so an un-remapped old hex would silently drop the card back to the
-- theme default with no error anywhere.
--
-- Mapping (old → new), one per swatch, position for position:
--   white  #FFFFFF → paper    #F9F7F1
--   beige  #F5EBE0 → wheat    #F3E6D2
--   grey   #E7E7EA → stone    #DFDAD4
--   black  #000000 → ink      #21242A
--   red    #FFF2F2 → cinnabar #FED7CF
--   green  #F0FAF0 → celadon  #CCEEDF
--   blue   #EEF8FF → indigo   #CBE1F8
--   yellow #FFF5EA → gamboge  #F9EBBE
--   purple #F8F4FF → lotus    #F3D6E8
--
-- Applies to both vet tables (the only two carrying the column; the design library and
-- `usingDesign` read the owner's vet row, so they follow automatically). Idempotent: the
-- new hexes are disjoint from the old ones, so a second run matches nothing.
--
-- Expand-only and order-independent: old code renders the new hexes as raw CSS (it never
-- re-validates on read), so this may run before or after the rebuild. The one window to
-- know about: between this migration and the rebuild, OLD code's resolveCardColor drops
-- the new hexes to the theme default; once the new client loads they render. Run it with
-- the normal /deploy.

UPDATE vocabentries_zh SET "cardColor" = m.new
FROM (VALUES
  ('#FFFFFF', '#F9F7F1'),
  ('#F5EBE0', '#F3E6D2'),
  ('#E7E7EA', '#DFDAD4'),
  ('#000000', '#21242A'),
  ('#FFF2F2', '#FED7CF'),
  ('#F0FAF0', '#CCEEDF'),
  ('#EEF8FF', '#CBE1F8'),
  ('#FFF5EA', '#F9EBBE'),
  ('#F8F4FF', '#F3D6E8')
) AS m(old, new)
WHERE vocabentries_zh."cardColor" = m.old;

UPDATE vocabentries_es SET "cardColor" = m.new
FROM (VALUES
  ('#FFFFFF', '#F9F7F1'),
  ('#F5EBE0', '#F3E6D2'),
  ('#E7E7EA', '#DFDAD4'),
  ('#000000', '#21242A'),
  ('#FFF2F2', '#FED7CF'),
  ('#F0FAF0', '#CCEEDF'),
  ('#EEF8FF', '#CBE1F8'),
  ('#FFF5EA', '#F9EBBE'),
  ('#F8F4FF', '#F3D6E8')
) AS m(old, new)
WHERE vocabentries_es."cardColor" = m.old;
