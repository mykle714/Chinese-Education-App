import { useEffect, useRef } from "react";
import { discardSentenceTilesDraft } from "../../api/sentenceTiles";

/**
 * Scrap the challenger's draft when they leave the game page without playing the opening —
 * like abandoning an empty new doc. A game with no move played is not a legal state
 * (docs/SENTENCE_TILES_GAME.md § "Challenge lifecycle"); the server's list/create sweep
 * (SentenceTilesService → deleteDrafts) is the backstop for when neither trigger below runs.
 *
 * Two triggers:
 *   - the page unmounts (Back arrow, browser back, any in-app navigation away);
 *   - `pagehide` (tab close, reload, navigating off the app), sent with `keepalive` so the
 *     request outlives the page.
 *
 * `draftId` is the game's id while it is the caller's own draft and no play is in flight,
 * else null. It is read through a ref at leave time, so the opening being accepted (status
 * → pending) disarms it without re-running the effect. A play in flight is skipped: if the
 * opening is accepted the game must survive, and if it is rejected the sweep catches it.
 *
 * Used by: SentenceTilesGamePage.
 */
export function useDiscardDraftOnLeave(draftId: string | null): void {
    const draftRef = useRef(draftId);
    draftRef.current = draftId;
    /** False between a cleanup and a remount; see the StrictMode note below. */
    const mountedRef = useRef(false);

    useEffect(() => {
        mountedRef.current = true;
        const discard = (id: string, keepalive: boolean) => {
            discardSentenceTilesDraft(id, { keepalive }).catch((err) => {
                // Not user-facing: the server sweep removes the draft on the next list/create.
                console.warn("useDiscardDraftOnLeave: draft discard failed", err);
            });
        };
        const onPageHide = () => {
            if (draftRef.current) discard(draftRef.current, true);
        };
        window.addEventListener("pagehide", onPageHide);
        return () => {
            mountedRef.current = false;
            window.removeEventListener("pagehide", onPageHide);
            const id = draftRef.current;
            if (!id) return;
            // React StrictMode (dev) runs cleanup + effect once on mount without a real leave.
            // Wait a tick: a remount sets mountedRef back to true before this fires, and only
            // a real unmount leaves it false.
            setTimeout(() => {
                if (!mountedRef.current) discard(id, false);
            }, 0);
        };
    }, []);
}
