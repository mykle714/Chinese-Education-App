/**
 * ouchLines.ts — the "ouch" dialogue every tappable pawn speaks (docs/HINT_PAWN.md § "Tap
 * reactions", docs/DECK_TOWER.md § "The scene").
 *
 * Layer: feature constants (src/features/deckTower/pawnOuch). Depended on by: usePawnOuch.ts,
 * src/__tests__/hintPawnIdles.test.ts. Moved out of hintPawn/pawnHintLines.ts on 2026-12-14
 * when the Deck Tower's pawns started speaking them too.
 */

/**
 * What a pawn says when it is tapped: a short "ouch" line in its own little bubble, up and to
 * the right of its head (PawnOuchBubble, docs/HINT_PAWN.md § "Tap reactions"). Shared by the
 * flp's hint pawn (HintPawn → `onPawnTap`) and the Deck Tower's pawns (DeckTowerPlatform →
 * `onPawnTap`; owner, 2026-12-14: "share the same dialogue options as the flp pawn"). Not a hint: it says
 * nothing about the card, so it never touches the hint bubble. Said from its own shuffle
 * bag (`takeHintLineIndex(OUCH_LINE_BAG, …)`), so no line repeats back to back.
 * Copy is provisional (drafted 2026-11-08, owner approved drafting). Keep each one a few
 * words: the bubble sizes to its line on one line.
 */
export const OUCH_LINES: readonly string[] = [
    "Ouch!",
    "Hey!",
    "Rude.",
    "Watch it.",
    "Ow ow ow",
    "You're on thin ice.",
    "I'm watching you",
    "Chill.",
    "I hate you.",
    "We're enemies now",
    "Bro..."
];

/** The ouch lines' shuffle-bag key in the td visit store (hintPawnVisit.ts — one bag per key). One bag for every pawn, so the tower and the flp never repeat each other back to back. */
export const OUCH_LINE_BAG = "ouch";
