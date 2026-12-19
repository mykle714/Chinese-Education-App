import { useEffect, useRef, useState } from "react";
import { useAuth } from "../AuthContext";
import { fetchLanguageSummary } from "./minutePointsSync";

/**
 * useBankedMinutes — the selected language's minute bank (docs/DAILY_MINUTE_BANKING.md § 6):
 * `banked` is the NET balance through the end of yesterday, `today` is today's minutes.
 * The single source for the figure, so the AccountSheet (BankBanner) and the Deck Tower's
 * platform floor (TowerBankPrint) can never disagree. Null until the summary lands.
 *
 * `banked` = `max(0, totalMinutePoints − todayMinutes)`, clamped because the template-author
 * −N tool debits NET without lowering today's `minutesEarned`. It does not move as minutes
 * are earned, only at the 04:00 rollover or on a penalty, so it is read on mount, on a
 * language switch and when the app comes back to the foreground.
 *
 * Layer: client state. Server call via `minutePointsSync`.
 */
export interface BankedMinutes {
    banked: number;
    today: number;
}

export function useBankedMinutes(): BankedMinutes | null {
    const { user, token } = useAuth();
    const userId = user?.id;
    const language = user?.selectedLanguage || "zh";
    const [loaded, setLoaded] = useState<{ key: string; figures: BankedMinutes } | null>(null);
    // Tagged with whose figure it is, so a language switch never shows the old language's.
    const key = `${userId}:${language}`;

    // Token via a ref: a silent refresh must not re-run the load (CLAUDE.md).
    const tokenRef = useRef(token);
    useEffect(() => { tokenRef.current = token; }, [token]);

    useEffect(() => {
        if (!userId) return;
        let cancelled = false;
        // `fetchLanguageSummary` never rejects: a failure is null, which keeps the last figure.
        const load = () => {
            void fetchLanguageSummary(language, tokenRef.current).then((summary) => {
                if (cancelled || !summary) return;
                setLoaded({
                    key,
                    figures: {
                        banked: Math.max(0, summary.totalMinutePoints - summary.todayMinutes),
                        today: summary.todayMinutes,
                    },
                });
            });
        };
        const onVisible = () => {
            if (document.visibilityState === "visible") load();
        };
        load();
        document.addEventListener("visibilitychange", onVisible);
        return () => {
            cancelled = true;
            document.removeEventListener("visibilitychange", onVisible);
        };
    }, [userId, language, key]);

    return loaded?.key === key ? loaded.figures : null;
}
