import { useEffect, useSyncExternalStore } from "react";

/**
 * stickerSceneLock — whether the sticker scene may start right now
 * (docs/CALENDAR_STICKERS.md § 3).
 *
 * LAYER: shared client state (src/stickers). The scene never interrupts a LOCKED activity;
 * a sticker earned during one waits, and the scene plays the moment the lock clears.
 * The lock gates only the scene's START: once it is up, nothing here takes it down.
 *
 * Two kinds of lock holder:
 *   • HOLDS — a component says "I am a locked activity" with `useLockStickerScene(active)`.
 *     A counter rather than a flag (the `minutePoints/studySurface.ts` pattern), so two
 *     holders, or a StrictMode double-mount, cannot release each other. Holders today:
 *       - flp game breaks            (FlashcardsLearnPage, any break phase but "cards")
 *       - any drawable canvas         (components/handwriting/WritingCanvas)
 *       - every SheetPanel sheet      (components/sheet/SheetPanel — eip, Compare, AccountSheet, …)
 *       - the Menu popover            (components/menuPopover/MenuPopover)
 *       - the td daily banking run    (minutePoints/dailyBanking/DailyBankingContext)
 *       - the td HOME stage           (features/deckTower/DeckTowerPage → `homeUp`; through
 *                                      the descent onto the tower too)
 *       - the Launch page            (features/launchDuel/LaunchDuelPage, the whole page)
 *       - the scene host's own routes (login/register — StickerSceneHost)
 *   • AMBIENT locks — read off the document, installed once by the scene host
 *     (`installAmbientStickerLocks`), because they belong to no one component:
 *       - a keyboard is up: an editable element has focus (the OS keyboard; the Beginner
 *         Keyboard rises on the same focus — BeginnerKeyboardProvider)
 *       - mid-drag: any pointer is pressed (so a drag is never cut off by the scene)
 *       - a MUI modal (Dialog / Drawer / Popover / Menu) is open
 *
 * Depended on by: src/stickers/StickerSceneHost.tsx (reads it) and the holders above.
 */

let holds = 0;
let keyboardUp = false;
let pressedPointers = 0;
let muiModalOpen = false;
const listeners = new Set<() => void>();

function emit(): void {
    for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

/** Imperative read: true while any hold or ambient lock is in force. */
export function isStickerSceneLocked(): boolean {
    return holds > 0 || keyboardUp || pressedPointers > 0 || muiModalOpen;
}

/** Reactive read for the scene host. */
export function useIsStickerSceneLocked(): boolean {
    return useSyncExternalStore(subscribe, isStickerSceneLocked, () => true);
}

/** Hold the lock while `active` is true (released on false or unmount). */
export function useLockStickerScene(active: boolean): void {
    useEffect(() => {
        if (!active) return;
        holds += 1;
        emit();
        return () => {
            holds -= 1;
            emit();
        };
    }, [active]);
}

/**
 * Imperative hold, for a holder that is not a component lifetime (the banking run, which
 * starts and ends inside an async effect). Returns the release; calling it twice is safe.
 */
export function acquireStickerSceneLock(): () => void {
    holds += 1;
    emit();
    let released = false;
    return () => {
        if (released) return;
        released = true;
        holds -= 1;
        emit();
    };
}

/** An element that raises a keyboard when focused. */
function isEditable(el: Element | null): boolean {
    if (!el) return false;
    if (el instanceof HTMLTextAreaElement) return !el.readOnly && !el.disabled;
    if (el instanceof HTMLInputElement) {
        // Only the text-entry types raise a keyboard; a checkbox or a button does not.
        const nonText = ["button", "checkbox", "color", "file", "hidden", "image", "radio", "range", "reset", "submit"];
        return !nonText.includes(el.type) && !el.readOnly && !el.disabled;
    }
    return el instanceof HTMLElement && el.isContentEditable;
}

/**
 * Install the ambient locks (see header). Returns the uninstaller. Called once by the scene
 * host on mount, so the listeners exist only while there is a scene to gate.
 */
export function installAmbientStickerLocks(): () => void {
    const set = (apply: () => boolean) => {
        if (apply()) emit();
    };

    const syncKeyboard = () =>
        set(() => {
            const next = isEditable(document.activeElement);
            const changed = next !== keyboardUp;
            keyboardUp = next;
            return changed;
        });
    // focusout fires before focus lands on the next element, so read activeElement a tick later.
    const onFocusOut = () => window.setTimeout(syncKeyboard, 0);

    // Pressed pointers by id. A pointerup can be MISSED — the app backgrounded mid-touch, a
    // release outside the window — and touch pointer ids are fresh per touch, so a stale id
    // is never released by a later press of the same id. Left alone, that one stale press
    // locks the scene for the rest of the session (and an owed sticker is never offered).
    // Two heals: a PRIMARY pointerdown means no other pointer is down, so it clears the set
    // first; and hiding the page (app switch) clears it outright.
    const pressed = new Set<number>();
    const syncPressed = () =>
        set(() => {
            const changed = pressed.size !== pressedPointers;
            pressedPointers = pressed.size;
            return changed;
        });
    const onDown = (e: PointerEvent) => {
        if (e.isPrimary) pressed.clear();
        pressed.add(e.pointerId);
        syncPressed();
    };
    const onUp = (e: PointerEvent) => {
        pressed.delete(e.pointerId);
        syncPressed();
    };
    const onBlur = () => {
        pressed.clear();
        syncPressed();
    };
    // Mobile browsers and WebViews often skip window `blur` on an app switch; `visibilitychange`
    // to hidden is the reliable signal.
    const onVisibility = () => {
        if (document.visibilityState === "hidden") onBlur();
    };

    // MUI portals its modals to <body>; a closed keepMounted one carries `.MuiModal-hidden`.
    const syncModals = () =>
        set(() => {
            const next = document.querySelector(".MuiModal-root:not(.MuiModal-hidden)") !== null;
            const changed = next !== muiModalOpen;
            muiModalOpen = next;
            return changed;
        });
    // Body's CHILD LIST only (cheap). A keepMounted modal closes by a class change on its
    // root, which this does not see, so while a modal reads as open it is also re-checked
    // once a second; that poll is what releases the lock in that case.
    const observer = new MutationObserver(syncModals);
    observer.observe(document.body, { childList: true });
    const modalPoll = window.setInterval(() => {
        if (muiModalOpen) syncModals();
    }, 1000);

    document.addEventListener("focusin", syncKeyboard, true);
    document.addEventListener("focusout", onFocusOut, true);
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("pointerup", onUp, true);
    document.addEventListener("pointercancel", onUp, true);
    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onVisibility);
    syncKeyboard();
    syncModals();

    return () => {
        observer.disconnect();
        window.clearInterval(modalPoll);
        document.removeEventListener("focusin", syncKeyboard, true);
        document.removeEventListener("focusout", onFocusOut, true);
        document.removeEventListener("pointerdown", onDown, true);
        document.removeEventListener("pointerup", onUp, true);
        document.removeEventListener("pointercancel", onUp, true);
        window.removeEventListener("blur", onBlur);
        document.removeEventListener("visibilitychange", onVisibility);
        keyboardUp = false;
        pressedPointers = 0;
        muiModalOpen = false;
        emit();
    };
}
