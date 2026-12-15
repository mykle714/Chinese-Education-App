/**
 * Calendar stickers — client API (docs/CALENDAR_STICKERS.md § 6b).
 * Server: /api/stickers/* (server/controllers/StickerController.ts). Wire types:
 * server/contracts/stickers.ts.
 */
import { apiGet, apiPost } from "./http";
import type { FlameTier, PendingSticker, PlacedSticker, PlaceStickerRequest, StickerKind } from "../../server/contracts/stickers";

export type { FlameTier, PendingSticker, PlacedSticker, PlaceStickerRequest, StickerKind };

/** One month's placements (YYYY-MM) on `language`'s calendar, oldest placement first. */
export async function fetchMonthStickers(language: string, yearMonth: string): Promise<PlacedSticker[]> {
    const data = await apiGet<PlacedSticker[]>("/api/stickers", { params: { language, yearMonth } });
    return Array.isArray(data) ? data : [];
}

/** The owed queue: stickers earned but not yet placed, oldest day first (server-owned). */
export async function fetchPendingStickers(language: string): Promise<PendingSticker[]> {
    const data = await apiGet<PendingSticker[]>("/api/stickers/pending", { params: { language } });
    return Array.isArray(data) ? data : [];
}

/** Place a queued sticker (dequeues it). Rejects (409) when nothing is queued for that day. */
export function placeSticker(request: PlaceStickerRequest): Promise<PlacedSticker> {
    return apiPost<PlacedSticker>("/api/stickers/place", request);
}
