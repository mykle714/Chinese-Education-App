import { useCallback, useState } from "react";
import { designKey, type CommunityDesign } from "../../types";
import type { VoteOrigin } from "./designVote";

/**
 * The Community page's session view of the viewer's design library (migration 210,
 * docs/COMMUNITY_PAGE.md § "Design library & use mode").
 *
 * The feeds carry `inDesigns` / `usingThis` as of the moment a page loaded. A zoom that saves or
 * uses a design must not show the stale value when it is reopened, and USING a design for a word
 * means no OTHER design for that word is in use any more, including designs whose tiles are in
 * other grids. So the page keeps what changed this session, lifted the same way `votedKeys` is:
 *
 *   savedByKey   — designKey → saved (true) / removed (false) this session
 *   usingByEntry — entryKey → ownerUserId of the design the viewer's card now uses, or null
 *                  when this session left the word using none (its design was removed)
 *
 * and every surface reads the effective state through `libraryStatus`.
 *
 *   autoVotedKeys — designKeys whose CURRENT vote an add key cast (designVote.ts → VoteOrigin).
 *                   Any other change to that vote (the viewer un-voting or re-voting by hand)
 *                   drops the mark, so cycling the tile back to Add undoes only the add's own
 *                   vote. Session-only: after a reload every vote counts as the viewer's.
 */
export interface DesignLibraryState {
    savedByKey: Map<string, boolean>;
    usingByEntry: Map<string, string | null>;
    autoVotedKeys: Set<string>;
}

export interface DesignLibraryStatus {
    inDesigns: boolean;
    using: boolean;
}

/** The effective saved/using state of a design: this session's changes over the feed's flags. */
export function libraryStatus(design: CommunityDesign, state?: DesignLibraryState): DesignLibraryStatus {
    const usingOwner = state?.usingByEntry.get(design.entryKey);
    return {
        inDesigns: state?.savedByKey.get(designKey(design)) ?? design.inDesigns,
        using: usingOwner !== undefined ? usingOwner === design.ownerUserId : design.usingThis,
    };
}

/**
 * The store + its one writer, for the page that owns the zoom(s) and tiles. `status` is the
 * design's NEW state: saved, using, or — from the tile's Add key cycling Using → Add — removed
 * (the server's remove also unlinks a card that was using it, so the word then uses none).
 */
export function useDesignLibraryState() {
    const [library, setLibrary] = useState<DesignLibraryState>(() => ({
        savedByKey: new Map(),
        usingByEntry: new Map(),
        autoVotedKeys: new Set(),
    }));
    const onLibraryChange = useCallback((design: CommunityDesign, status: DesignLibraryStatus) => {
        setLibrary((prev) => {
            const savedByKey = new Map(prev.savedByKey);
            savedByKey.set(designKey(design), status.inDesigns);
            const usingByEntry = new Map(prev.usingByEntry);
            if (status.using) usingByEntry.set(design.entryKey, design.ownerUserId);
            else if (libraryStatus(design, prev).using) usingByEntry.set(design.entryKey, null);
            return { ...prev, savedByKey, usingByEntry };
        });
    }, []);
    /** Record a vote change's origin (CommunityPage → `setVote` calls this on every change). */
    const noteVote = useCallback((design: CommunityDesign, voted: boolean, origin: VoteOrigin) => {
        const key = designKey(design);
        setLibrary((prev) => {
            const isAuto = voted && origin === "add";
            if (prev.autoVotedKeys.has(key) === isAuto) return prev;
            const autoVotedKeys = new Set(prev.autoVotedKeys);
            if (isAuto) autoVotedKeys.add(key);
            else autoVotedKeys.delete(key);
            return { ...prev, autoVotedKeys };
        });
    }, []);
    return { library, onLibraryChange, noteVote };
}
