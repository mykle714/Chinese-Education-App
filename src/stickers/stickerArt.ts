import { PROGRESS_BRACKETS } from "../../server/contracts/wire";
import type { PlacedSticker } from "../api/stickers";

/**
 * stickerArt — shared sticker drawing facts (docs/CALENDAR_STICKERS.md § 5), kept out of the
 * component files so React Fast Refresh can hot-swap them.
 * Used by: src/stickers/StickerLayer.tsx, src/stickers/StickerScene.tsx.
 */

/** A sticker's entrance or exit, played once (the scene sets these). */
export type StickerAnimation = "place" | "erase";

/** The placement stamp's length, ms. */
export const STICKER_PLACE_MS = 520;
/** The upgrade peel's length, ms. */
export const STICKER_ERASE_MS = 480;

/** The minutes that draw a flame tier: its bracket's floor (`PROGRESS_BRACKETS`). */
export function flameMinutesFor(tier: PlacedSticker["tier"]): number {
    return PROGRESS_BRACKETS.find((b) => b.id === tier)?.minMinutes ?? 0;
}
