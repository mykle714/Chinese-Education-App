import { useCallback, useEffect, useRef, useState } from "react";
import { fetchDesignsForEntry, removeDesign } from "../designLibraryApi";
import { designLook } from "../cardLook";
import type { CommunityDesign, UsingDesignLook, VocabEntry } from "../../types";

/** The design picked in the use tray: whose design, and its look (null = no longer available). */
export interface UsePick {
    ownerUserId: string;
    look: UsingDesignLook | null;
}

export interface DesignTrayState {
    /** null while the first load is in flight. */
    designs: CommunityDesign[] | null;
    loadError: boolean;
    /** The tray's pick (the design the card previews in use mode); null = none. */
    pick: UsePick | null;
    selectDesign: (design: CommunityDesign) => void;
    /** The design the selected tile's × removes — the pick, if it is in the list. */
    selectedDesign: CommunityDesign | null;
    busy: boolean;
    removeSelected: () => Promise<void>;
    /** Shown as a muted line under the list. */
    actionError: string | null;
    clearActionError: () => void;
}

/**
 * useDesignTray — the card editor's USE-mode tray (migration 210, docs/CARD_ICON_LAYOUT.md
 * § "Use mode"): the learner's saved designs for THIS card's word, a pick that the card
 * previews, and the selected tile's × (remove from the library).
 *
 * Two kinds of change, deliberately different:
 *   - the PICK is part of the edit draft — the card previews it, Save commits it (links the
 *     card), Cancel discards it, exactly like the basic/adv drafts. Tapping the picked tile again
 *     unpicks it (the card previews the plain basic look; Save then saves basic);
 *   - REMOVE changes the library on the server IMMEDIATELY (a library is not a draft), after a
 *     confirm; there is no undo (the owner's call, 2026-12-07). Removing the design the card is
 *     linked to unlinks the card in the same statement, so the host is told through
 *     `onLinkChange` to drop its session override.
 *
 * Loads once per edit session per card (keyed on the entry id, never the auth token — CLAUDE.md
 * "Never reload/reset a page on a silent token refresh"; designLibraryApi reads the token itself).
 *
 * Consumed by useCardIconEditor (which owns the pick, since Save and the preview need it) and
 * rendered by DesignUseTray.
 */
export function useDesignTray({
    entry,
    active,
    pick,
    setPick,
    onLinkChange,
}: {
    /** The card being edited. */
    entry: VocabEntry | null;
    /** Load only while the editor is open in use mode. */
    active: boolean;
    pick: UsePick | null;
    setPick: (pick: UsePick | null) => void;
    /** The card's link changed on the server (a removal) — `null` = unlinked. */
    onLinkChange: (entryId: number, look: UsingDesignLook | null) => void;
}): DesignTrayState {
    const [designs, setDesigns] = useState<CommunityDesign[] | null>(null);
    const [loadError, setLoadError] = useState(false);
    const [busy, setBusy] = useState(false);
    const [actionError, setActionError] = useState<string | null>(null);
    // Which card the list belongs to, so a different card (flp advance) reloads and an
    // unchanged one (mode toggled off and back on) does not.
    const loadedFor = useRef<number | null>(null);

    const entryId = entry?.id ?? null;
    const entryKey = entry?.entryKey ?? null;
    const language = entry?.language ?? null;

    useEffect(() => {
        if (!active || entryId === null || !entryKey || !language) return;
        if (loadedFor.current === entryId) return;
        loadedFor.current = entryId;
        let cancelled = false;
        setDesigns(null);
        setLoadError(false);
        fetchDesignsForEntry(entryKey, language)
            .then((list) => { if (!cancelled) setDesigns(list); })
            .catch(() => { if (!cancelled) { setDesigns([]); setLoadError(true); loadedFor.current = null; } });
        return () => { cancelled = true; };
    }, [active, entryId, entryKey, language]);

    const selectedDesign = designs?.find((d) => d.ownerUserId === pick?.ownerUserId) ?? null;

    const selectDesign = useCallback((design: CommunityDesign) => {
        // Tapping the picked design again UNEQUIPS it: no pick, and the card shows the plain
        // basic look (useCardIconEditor → editingCurrentEntry).
        if (pick?.ownerUserId === design.ownerUserId) {
            setPick(null);
            return;
        }
        // An unavailable design has no look to preview or link, so it cannot be picked; it can
        // still be selected for removal, so it becomes the pick with a null look (Save stays off).
        setPick({ ownerUserId: design.ownerUserId, look: design.available === false ? null : designLook(design) });
    }, [pick, setPick]);

    const removeSelected = useCallback(async () => {
        if (!selectedDesign || !designs || entryId === null || busy) return;
        setBusy(true);
        try {
            const res = await removeDesign({
                ownerUserId: selectedDesign.ownerUserId,
                entryKey: selectedDesign.entryKey,
                language: selectedDesign.language,
            });
            setDesigns((list) => (list ?? []).filter((d) => d !== selectedDesign));
            setPick(null);
            if (res.wasUsing) onLinkChange(entryId, null);
        } catch {
            setActionError("Couldn't remove that design. Please try again.");
        } finally {
            setBusy(false);
        }
    }, [selectedDesign, designs, entryId, busy, setPick, onLinkChange]);

    return {
        designs,
        loadError,
        pick,
        selectDesign,
        selectedDesign,
        busy,
        removeSelected,
        actionError,
        clearActionError: useCallback(() => setActionError(null), []),
    };
}
