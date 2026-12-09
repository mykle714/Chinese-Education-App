import type { SentenceTilesGameView } from "../../../server/contracts/sentenceTiles";

/**
 * The game statuses that END a game (finished / declined / cancelled). SentenceTilesGamePage
 * opens SentenceTilesGameOverPopup for any of them. Kept out of the popup's file so that file
 * exports only its component (Vite fast refresh).
 *
 * Depended on by: SentenceTilesGamePage.tsx. Docs: docs/SENTENCE_TILES_GAME.md § "Pages" → the game-over popup.
 */
export const SENTENCE_TILES_ENDED_STATUSES: ReadonlySet<SentenceTilesGameView["status"]> = new Set(["finished", "declined", "cancelled"]);
