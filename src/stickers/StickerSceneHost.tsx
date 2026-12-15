import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../AuthContext";
import { findRoute } from "../routes/routeMeta";
import { fetchPendingStickers, type PendingSticker } from "../api/stickers";
import { installAmbientStickerLocks, isStickerSceneLocked, useIsStickerSceneLocked } from "./stickerSceneLock";
import { peekMonthStickers, peekStickerRehearsalKind, useStickerRehearsalSignal, useStickersOwedSignal } from "./stickerStore";
import { FLAME_TIERS } from "../../server/contracts/stickers";
import { streakDayLabel } from "../minutePoints/streakDay";
import StickerScene from "./StickerScene";

/**
 * StickerSceneHost — decides WHEN the sticker scene plays (docs/CALENDAR_STICKERS.md § 3).
 *
 * LAYER: client feature host (src/stickers). Mounted once, inside the phone frame
 * (src/components/MobileDemoFrame.tsx), so the scene fills the frame like a sheet.
 *
 * It reads the server's owed queue (`owed_stickers`, migration 218 — a sticker waits there,
 * never lapsing, until it is placed):
 *   • on sign-in and on a language switch (a sticker earned before the app closed, or on
 *     another device, is still queued),
 *   • when the app returns to the foreground (`visibilitychange` → visible), and
 *   • whenever the owed signal bumps (the minute clock crossed a bracket floor).
 * A check that comes due while the scene is LOCKED waits, and runs the moment the lock
 * clears (owner, 2026-12-12: "the queue scene plays as soon as the user leaves the locked
 * activity"). A short settle delay after the lock clears lets a closing sheet finish its
 * exit before the scene slides in, and the lock is re-read after it.
 *
 * REHEARSAL (test only): td's feature-tester "🔥 Sticker" chip
 * (src/features/deckTower/StickerTestChip.tsx → stickerStore → requestStickerRehearsal) opens the scene at once for a random flame tier (or, from the 🏆 chip, the arena trophy)
 * on today's cell. If today already holds a flame, it plays the upgrade's erase too. The
 * scene sends nothing to the server, so a rehearsal never changes what is stored or owed.
 *
 * Routes anyone can open signed out (`access: "open"` — login, register) never host the
 * scene (owner, 2026-12-12: the login screen is locked).
 */

/** After the lock clears, wait this long (ms) — a closing sheet's exit — before checking. */
const SETTLE_MS = 450;

export default function StickerSceneHost() {
    const { user } = useAuth();
    const location = useLocation();
    const language = user?.selectedLanguage || "zh";
    const onOpenRoute = findRoute(location.pathname)?.access === "open";

    useEffect(() => installAmbientStickerLocks(), []);

    const locked = useIsStickerSceneLocked() || onOpenRoute || !user?.id;
    const owedSignal = useStickersOwedSignal();

    // A check is due: set on sign-in / language switch / foreground / owed signal, cleared once it runs.
    const [checkDue, setCheckDue] = useState(false);
    const [scene, setScene] = useState<{ pending: PendingSticker[]; language: string; rehearsal: boolean } | null>(null);
    const inFlight = useRef(false);

    useEffect(() => {
        if (user?.id) setCheckDue(true);
    }, [user?.id, language, owedSignal]);

    // Back in the foreground: something may have been earned elsewhere, or a lock that was
    // up when the app was left (e.g. a stuck press) has since cleared.
    useEffect(() => {
        if (!user?.id) return;
        const onVisible = () => {
            if (document.visibilityState === "visible") setCheckDue(true);
        };
        document.addEventListener("visibilitychange", onVisible);
        return () => document.removeEventListener("visibilitychange", onVisible);
    }, [user?.id]);

    useEffect(() => {
        if (!checkDue || locked || scene || inFlight.current) return;
        let cancelled = false;
        const timer = window.setTimeout(() => {
            // Something locked during the settle: the effect re-runs when it clears.
            if (cancelled || isStickerSceneLocked()) return;
            inFlight.current = true;
            setCheckDue(false);
            fetchPendingStickers(language)
                .then((pending) => {
                    // Re-read the lock: the fetch took a moment, and the learner may have
                    // started typing or drawing. Owed stays owed, so just check again later.
                    if (pending.length === 0) return;
                    if (isStickerSceneLocked()) {
                        setCheckDue(true);
                        return;
                    }
                    setScene({ pending, language, rehearsal: false });
                })
                .catch((err) => console.warn("[stickers] pending check failed", err))
                .finally(() => {
                    inFlight.current = false;
                });
        }, SETTLE_MS);
        return () => {
            cancelled = true;
            window.clearTimeout(timer);
        };
    }, [checkDue, locked, scene, language]);

    // Rehearsal: skip the lock and the server check — the tester asked for it right now.
    const rehearsalSignal = useStickerRehearsalSignal();
    const lastRehearsal = useRef(rehearsalSignal);
    useEffect(() => {
        if (rehearsalSignal === lastRehearsal.current) return;
        lastRehearsal.current = rehearsalSignal;
        if (scene) return; // one scene at a time
        const streakDate = streakDayLabel(new Date());
        // The arena trophy (tierless, never an upgrade) or a flame at a random tier.
        if (peekStickerRehearsalKind() === "trophy") {
            setScene({ pending: [{ streakDate, kind: "trophy", tier: null, replacesId: null }], language, rehearsal: true });
            return;
        }
        const existing = (peekMonthStickers(language, streakDate.slice(0, 7)) ?? []).find(
            (s) => s.kind === "flame" && s.streakDate === streakDate
        );
        const tier = FLAME_TIERS[Math.floor(Math.random() * FLAME_TIERS.length)];
        setScene({
            pending: [{ streakDate, kind: "flame", tier, replacesId: existing?.id ?? null }],
            language,
            rehearsal: true,
        });
    }, [rehearsalSignal, scene, language]);

    if (!scene) return null;
    return (
        <StickerScene
            language={scene.language}
            pending={scene.pending}
            rehearsal={scene.rehearsal}
            onDone={() => {
                setScene(null);
                // (After a rehearsal too: a real owed sticker may have waited behind it.)
                // Anything earned while the scene was up (rare: it blocks study) is caught here.
                setCheckDue(true);
            }}
        />
    );
}
