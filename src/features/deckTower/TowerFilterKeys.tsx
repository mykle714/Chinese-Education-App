import { memo, useCallback, useMemo } from "react";
import FilterKeycaps, { type FilterKeycapEntry } from "../../components/FilterKeycaps";
import { shadeHex } from "../../theme/shadeHex";
import { bandMaterial } from "./iso";
import { TOWER_DECKS, type TowerDeck } from "./towerDecks";
import { collectionGlyph } from "../flashcards/collectionGlyph";
import type { BuiltinCollectionEntry } from "../flashcards/builtinCollections";

/**
 * TowerFilterKeys — the Learning / Mastered filters on td's cards page
 * (docs/DECK_TOWER.md § "The cards page" → "Controls"): TWO-STATE KEYCAPS, keys that
 * once pressed STAY DOWN until pressed again. The keycap itself (diagonal wall, latch
 * heights, tile, press) is the shared components/FilterKeycaps.tsx since 2026-12-07; this
 * adapter maps the lens's built-in
 * collections onto it and picks their colours.
 *
 * ── The COLOUR is the tower's floor plates' ──
 * A pastel `surface` tier washes out on the sky (the reason the plates moved to `mid` —
 * towerDecks.ts → `TowerDeck.band`), so each key is painted exactly like the plate of the
 * same deck: face = `TOWER_DECKS[deck].band` (`yelM` Learning, `bluM` Mastered — blue in
 * EVERY world, like the plate, even where the world's own Mastered hue is green or purple),
 * wall = the plate's right (front) wall (`plateWallSteps.right`, else `bandMaterial`'s),
 * the same face + wall pair the HTML plates draw (theme/towerPlate.ts). Unlike the
 * plates, the keys are not washed for the time of day (the cards page is HTML, like the
 * flp session).
 *
 * Contract: at most one key down; pressing the down key lifts it (filter back to
 * `"all"`), pressing the other moves the latch across. That is
 * `useCardLibrary` → `toggleCardsFilter`; this file only draws it.
 *
 * Layer: feature page view (src/features/deckTower). Rendered by TowerCardsPage.
 */

/** The key's wall: a face shaded like its plate's right wall (`IsoFloorLabel` `wallSteps`). */
const plateWall = (deck: TowerDeck, face: string) =>
    deck.plateWallSteps ? shadeHex(face, deck.plateWallSteps.right) : bandMaterial(face).right;

interface TowerFilterKeysProps {
    /** The lens's two built-in collections, in display order (`useCardLibrary` → `collections`). */
    entries: BuiltinCollectionEntry[];
    /** Figure for one key; undefined until its count has loaded, and after a failed load (useCardLibrary → `tileCount`). */
    count: (entry: BuiltinCollectionEntry) => number | undefined;
    /** `key` of the latched entry (the one filtering the grid), or null. */
    activeKey: string | null;
    /** Latch a key, or lift it when it is the latched one (`toggleCardsFilter`). */
    onToggle: (entry: BuiltinCollectionEntry) => void;
    /** FilterKeycaps `soft` (the `/soft-shapes` test page). */
    soft?: boolean;
    /** FilterKeycaps `outlined` (the `/thick-outlines` test page). */
    outlined?: boolean;
}

const TowerFilterKeys = memo(function TowerFilterKeys({ entries, count, activeKey, onToggle, soft, outlined }: TowerFilterKeysProps) {
    const keys = useMemo<FilterKeycapEntry[]>(
        () =>
            entries.map((entry) => {
                // The plate of the same deck (see the header). One colour in both states.
                const deck = TOWER_DECKS[entry.ref.kind === "mastered" ? "mastered" : "learn-now"];
                return {
                    key: entry.key,
                    label: entry.label,
                    glyph: collectionGlyph(entry.ref),
                    face: deck.band,
                    // Learning's plate wall is far darker than the standard one; blurred into a soft side it reads as dirt.
                    wall: soft ? bandMaterial(deck.band).right : plateWall(deck, deck.band),
                    figure: { value: count(entry) },
                };
            }),
        [entries, count, soft]
    );
    const handleToggle = useCallback(
        (key: FilterKeycapEntry) => {
            const entry = entries.find((e) => e.key === key.key);
            if (entry) onToggle(entry);
        },
        [entries, onToggle]
    );
    return <FilterKeycaps entries={keys} activeKey={activeKey} onToggle={handleToggle} ariaLabel="Filter cards" classPrefix="tower-filter-keys" soft={soft} outlined={outlined} />;
});

export default TowerFilterKeys;
