import { useCallback, useEffect, useState } from "react";
import type { SentenceTilesChatMessageView } from "../../../server/contracts/sentenceTiles";

/**
 * useChatUnread — whether a game's chat holds an opponent message this device hasn't seen
 * (docs/SENTENCE_TILES_GAME.md § "Chat" → unread dot).
 *
 * Per DEVICE by the owner's choice (2026-12-12): the last-read message id lives in
 * localStorage under `sentenceTiles.chatRead.<gameId>`, so the server keeps no read state.
 * A message read on one device still shows as unread on another.
 *
 * While `open` (the chat sheet is up), every message that arrives is read at once, so the
 * dot never lights under an open sheet.
 *
 * Layer: feature hook (src/features/sentenceTiles). Depended on by: SentenceTilesGamePage.tsx.
 */
const keyFor = (gameId: string) => `sentenceTiles.chatRead.${gameId}`;

function readStored(gameId: string): number {
    try {
        const raw = localStorage.getItem(keyFor(gameId));
        const n = raw === null ? 0 : Number(raw);
        return Number.isFinite(n) ? n : 0;
    } catch {
        // Storage can throw (private mode, quota); treat as nothing read.
        return 0;
    }
}

export function useChatUnread(
    gameId: string | undefined,
    chat: SentenceTilesChatMessageView[] | undefined,
    yourUserId: string | undefined,
    open: boolean,
): boolean {
    const [readId, setReadId] = useState(0);
    // Re-read the stored marker whenever the page switches games.
    useEffect(() => { setReadId(gameId ? readStored(gameId) : 0); }, [gameId]);

    const latestId = chat && chat.length > 0 ? chat[chat.length - 1].id : 0;

    const markRead = useCallback((id: number) => {
        if (!gameId) return;
        setReadId(id);
        try {
            localStorage.setItem(keyFor(gameId), String(id));
        } catch {
            // Not persisted this time; the in-memory marker still hides the dot for this visit.
        }
    }, [gameId]);

    // An open sheet reads everything in it, including messages that arrive while it is up.
    useEffect(() => {
        if (open && latestId > readId) markRead(latestId);
    }, [open, latestId, readId, markRead]);

    // Only the opponent's messages count: your own are read by definition.
    return !open && !!chat?.some((m) => m.id > readId && m.userId !== yourUserId);
}
