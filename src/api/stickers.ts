/**
 * Calendar stickers — client API (docs/CALENDAR_STICKERS.md § 6b).
 * Server: /api/stickers/* (server/controllers/StickerController.ts). Wire types:
 * server/contracts/stickers.ts.
 */
import { apiGet, apiPost } from "./http";
import { getBrowserTimezone } from "../utils/browserTimezone";
import type { PendingSticker, PlacedSticker, PlaceStickerRequest } from "../../server/contracts/stickers";

export type { PendingSticker, PlacedSticker, PlaceStickerRequest };

/** One month's placements (YYYY-MM) on `language`'s calendar, oldest placement first. */
export async function fetchMonthStickers(language: string, yearMonth: string): Promise<PlacedSticker[]> {
    const data = await apiGet<PlacedSticker[]>("/api/stickers", { params: { language, yearMonth } });
    return Array.isArray(data) ? data : [];
}

/** Stickers earned but not yet placed, oldest day first. The server decides what is owed. */
export async function fetchPendingStickers(language: string): Promise<PendingSticker[]> {
    const data = await apiGet<PendingSticker[]>("/api/stickers/pending", {
        params: { language, tz: getBrowserTimezone() },
    });
    return Array.isArray(data) ? data : [];
}

/** Place an owed sticker. Rejects (409) when nothing is owed for that day. */
export function placeSticker(request: PlaceStickerRequest): Promise<PlacedSticker> {
    return apiPost<PlacedSticker>("/api/stickers/place", { ...request, tz: getBrowserTimezone() });
}
