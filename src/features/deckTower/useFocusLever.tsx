import React, { useEffect, useRef, useState } from "react";
import { dealAnotherFocusSet, setFocusMode } from "../../api/focusMode";
import { useAuth } from "../../AuthContext";
import { forgiveAutoFocusNotice, isAutoFocusNoticeOwed } from "../focusMode/autoFocusNotice";
import { FOCUS_LEVER_THRESHOLD, type FocusCardFace } from "../../../server/contracts/focusMode";
import type { MasteryWorldId } from "../../../server/contracts/wire";
import FocusDialog, { type FocusDialogContent } from "../focusMode/FocusDialog";
import PawnLoader from "../../components/PawnLoader";
import { useNotify } from "../../components/notifications/useNotify";
import { TOWER_MODES, bandTotal } from "./towerModes";
import { useLeverMotion, type LeverMotion } from "./useLeverMotion";

/**
 * useFocusLever — one world's focus lever: when it shows, what tapping it does, and its
 * popup (docs/FOCUS_MODE.md § 5, docs/DECK_TOWER.md § "Focus lever").
 *
 * Layer: page logic (feature module `src/features/deckTower`). DeckTowerPage runs one per
 * world (like its ready counts), hands the world on screen's `lever` to DeckTowerPlatform
 * and renders every world's `dialog`.
 *
 *   Shows      while the world's Learning deck is up AND (focus is on, OR the world holds
 *              FOCUS_LEVER_THRESHOLD off-cooldown cards across all four bands — the same
 *              Mix total the tower stands, read before any focus narrowing).
 *   Tap, off   pulls it and opens "Turn on focus mode?". No → it springs back. Yes → focus
 *              goes on and it STAYS pulled.
 *   Knob       red while focus is off, green while it is on (DeckTowerPlatform → `knob`).
 *   Tap, on    opens "Turn off focus mode?". Yes → it springs back; if the pile is now under
 *              the threshold it then recedes into the platform and the hatch shuts.
 *   Auto-on    focus was switched on for the learner when this world's goal was turned on
 *              (docs/FOCUS_MODE.md § 1a). On the first settled visit with focus on, the
 *              "auto-on" popup explains it; dismissing it forgives the owed notice
 *              (src/features/focusMode/autoFocusNotice.ts).
 *   Do another a spent set with more cards ready offers a further one in the empty tower's
 *              footprint (docs/FOCUS_MODE.md § 3a; IsoCardImprint `another`). Its tap deals
 *              the set (`another.onTap`), and the cards launch back out of the lever.
 *
 * After a flip the world's ready counts are re-read, so the tower stands the new figure.
 * `onRecount` fires just before that re-read: the page holds the tower at its height and,
 * once the new figure lands, shrinks or grows it there (docs/DECK_TOWER.md § "Tower resizes").
 * It carries the faces of the cards the switch moved (`POST /api/focus` → `setAside`), which
 * the sweep / launch print on the cards in flight.
 */

interface ReadyCountsLike {
    counts: Record<string, number>;
    loaded: boolean;
    focusOn: boolean;
    anotherSetSize: number;
    reload: () => void;
}

export interface FocusLever {
    /** `focusOn`: focus mode is on (a just-confirmed flip included) — the ball turns green. */
    lever: LeverMotion & { ariaLabel: string; onTap: () => void; busy: boolean; focusOn: boolean };
    /** The spent set's "do another" offer: how many cards, and its tap. Null for no offer. */
    another: { size: number; onTap: () => void } | null;
    /**
     * Deal another set without touching the tower: the study session's "Do another" button
     * (DeckTowerPage → `dealAnotherInStudy`), where `another.onTap` is refused as busy.
     * Resolves to the cards now ready, or null when it failed (the notice is already up).
     */
    dealAnother: () => Promise<FocusCardFace[] | null>;
    dialog: React.ReactElement;
}

export function useFocusLever({
    world,
    ready,
    busy,
    onRecount,
    onScreen,
    keepUp = false,
}: {
    world: MasteryWorldId;
    ready: ReadyCountsLike;
    /** A pan, tower resize or study is running: taps are ignored. */
    busy: boolean;
    /** Focus has just flipped and the counts are about to be re-read (DeckTowerPage → `useTowerResize` `hold`). */
    onRecount?: (setAside: FocusCardFace[]) => void;
    /** This world is the one on screen (DeckTowerPage → `worldId`). Gates the auto-on popup to a real visit. */
    onScreen: boolean;
    /**
     * Keep a standing lever up whatever the counts say: the world's tower resize is held or
     * playing. Turning focus off launches the cards back OUT of the lever before the sky drop
     * (docs/FOCUS_MODE.md § 5), so it must not sink under them; if the full pile is under the
     * threshold it sinks once the resize is over.
     */
    keepUp?: boolean;
}): FocusLever {
    const [dialog, setDialog] = useState<"turn-on" | "turn-off" | "auto-on" | null>(null);
    const [saving, setSaving] = useState(false);
    // A "do another" tap is saving.
    const [dealing, setDealing] = useState(false);
    // The state just confirmed, held until the re-read counts agree, so the lever does not
    // flick back for the round trip.
    const [confirmedOn, setConfirmedOn] = useState<boolean | null>(null);
    useEffect(() => {
        if (confirmedOn !== null && ready.focusOn === confirmedOn) setConfirmedOn(null);
    }, [confirmedOn, ready.focusOn]);

    const focusOn = confirmedOn ?? ready.focusOn;
    // All four bands: the lever's threshold counts what the learner sees as assigned to them.
    const readyTotal = ready.loaded ? bandTotal(ready.counts, TOWER_MODES.mix.bands) : 0;
    // While focus is on, the counts are narrowed to today's remaining set (≤ FOCUS_DAILY_CARDS[world]: 30, or 15 on writing), so they
    // cannot say whether the full pile still clears the threshold. Hold the lever up until
    // a just-confirmed flip's re-read lands (`confirmedOn` non-null): turning focus off
    // then either leaves it standing — a plain spring back, no sink-and-rise — or, if the
    // full pile is under the threshold, sinks it.
    // `keepUp` only HOLDS a standing lever (`wasVisible`); it never raises one.
    const wasVisible = useRef(false);
    const visible =
        ready.loaded &&
        (focusOn || confirmedOn !== null || readyTotal >= FOCUS_LEVER_THRESHOLD || (keepUp && wasVisible.current));
    wasVisible.current = visible;
    // The hatch rise marks the deck GROWING past the threshold while the learner watches.
    // The page remounts on every return to `/`, so the counts' first landing flips
    // `visible` false → true; that is the lever already being there, not an arrival — it
    // is put up standing, unanimated (docs/FOCUS_MODE.md § 5 → "Appears"). The ref holds
    // the PREVIOUS commit's `loaded`, so it is still false on the render where they land.
    const loadedBefore = useRef(ready.loaded);
    useEffect(() => {
        loadedBefore.current = ready.loaded;
    }, [ready.loaded]);
    const firstLoad = ready.loaded && !loadedBefore.current;
    // Held pulled while its own popup is up, as well as while focus is on.
    const motion = useLeverMotion({
        visible,
        pulled: focusOn || dialog !== null,
        instant: firstLoad,
    });

    // ── Auto-on popup (docs/FOCUS_MODE.md § 1a) ──────────────────────────────────
    // Waits for a SETTLED visit: on screen, no pan / resize / study running (`busy`),
    // counts loaded, no other popup. It also waits for the counts to report focus on: they
    // may be a pre-goal read still being re-fetched (DeckTowerPage reloads a world's counts
    // when its goal turns on). A notice that never meets focus on stays dormant and is
    // forgiven the next time the lever is flipped by hand (`onConfirm`).
    const { user } = useAuth();
    const userId = user?.id;
    const language = user?.selectedLanguage;
    useEffect(() => {
        if (!onScreen || busy || dialog !== null || !ready.loaded || !ready.focusOn) return;
        if (!userId || !language || !isAutoFocusNoticeOwed(userId, language, world)) return;
        setDialog("auto-on");
    }, [onScreen, busy, dialog, ready.loaded, ready.focusOn, userId, language, world]);

    const forgiveAutoNotice = () => {
        if (userId && language) forgiveAutoFocusNotice(userId, language, world);
    };

    const onTap = () => {
        if (busy || saving || dealing || dialog) return;
        setDialog(focusOn ? "turn-off" : "turn-on");
    };

    const { notify } = useNotify();

    const onConfirm = async () => {
        if (!dialog || dialog === "auto-on") return;
        // The learner is now steering focus by hand: an unshown auto-on notice would be stale.
        forgiveAutoNotice();
        const turnOn = dialog === "turn-on";
        setSaving(true);
        try {
            const { setAside } = await setFocusMode(world, turnOn);
            setConfirmedOn(turnOn);
            onRecount?.(setAside ?? []);
            ready.reload();
        } catch (err) {
            // Already retried quietly (setFocusMode → `retry`). The dialog closes as if the
            // switch went through, so this is the one failure that must be SAID: without it
            // the learner believes focus changed (docs/NOTIFICATIONS.md § 3a "Failures"). Not
            // when the shared "No connection" notice is the cause — a network-level failure
            // (fetch rejects with a TypeError) is already covered by that banner.
            console.error("Focus mode switch failed:", err);
            if (!(err instanceof TypeError)) {
                notify({
                    id: "focus-mode-save-error",
                    tone: "error",
                    message: turnOn ? "Couldn't turn focus mode on. Try again." : "Couldn't turn focus mode off. Try again.",
                });
            }
        } finally {
            setSaving(false);
            setDialog(null);
        }
    };

    const dealAnother = async (): Promise<FocusCardFace[] | null> => {
        setDealing(true);
        try {
            const { dealt } = await dealAnotherFocusSet(world);
            return dealt ?? [];
        } catch (err) {
            console.error("Dealing another focus set failed:", err);
            // A network-level failure (TypeError) already has the "No connection" notice.
            if (!(err instanceof TypeError)) {
                notify({ id: "focus-another-set-error", tone: "error", message: "Couldn't get more cards. Try again." });
            }
            return null;
        } finally {
            setDealing(false);
        }
    };
    const onAnotherTap = async () => {
        if (busy || saving || dealing || dialog) return;
        const dealt = await dealAnother();
        if (dealt === null) return;
        // The same hand-off as a focus-off flip: the tower is held, and the grow it
        // resolves to launches these cards out of the lever first.
        onRecount?.(dealt);
        ready.reload();
    };

    const content: FocusDialogContent | null =
        dialog === "turn-on"
            ? { kind: "turn-on", world }
            : dialog === "turn-off"
              ? { kind: "turn-off", world }
              : dialog === "auto-on"
                ? { kind: "auto-on", world }
                : null;

    return {
        lever: {
            ...motion,
            ariaLabel: focusOn
                ? "Focus mode is on. Turn it off"
                : "Turn on focus mode",
            onTap,
            busy: busy || saving || dealing || dialog !== null,
            // Focus actually on, not merely held pulled by its own popup: the ball turns green
            // only once the learner has said Yes (and back to red once they turn it off).
            focusOn,
        },
        another: focusOn && ready.anotherSetSize > 0 ? { size: ready.anotherSetSize, onTap: onAnotherTap } : null,
        dealAnother,
        dialog: (
            <React.Fragment key={`focus-dialog-${world}`}>
            <FocusDialog
                content={content}
                onClose={() => {
                    if (saving) return;
                    if (dialog === "auto-on") forgiveAutoNotice();
                    setDialog(null);
                }}
                onConfirm={onConfirm}
                busy={saving}
            />
            {/* T4 (docs/DECK_TOWER.md § "Loading feedback"): the confirm button only greys
                out while the switch saves, so the loader speaks for a slow save. Above the
                dialog: MUI's modal layer is z 1300, PawnLoader's default. (After the save the
                tower's held recount takes over — DeckTowerPage → `loadingLabel`.) A FAILED save
                closes the dialog and raises the `focus-mode-save-error` notice (onConfirm). */}
            {saving && <PawnLoader label="Saving focus mode" zIndex={1301} />}
            {dealing && <PawnLoader label="Getting more cards" />}
            </React.Fragment>
        ),
    };
}
