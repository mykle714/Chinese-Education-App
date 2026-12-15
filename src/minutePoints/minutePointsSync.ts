/**
 * Minute points sync utilities — talks to the server for increment, new-day, and
 * timezone-aware bookkeeping.
 *
 * The server resolves "today" from (timestamp, tz) on every request. We never persist
 * a timezone server-side; the client supplies it on each call.
 */

import { API_BASE_URL } from '../constants';
import { apiPost } from '../api/http';
// Moved to utils/ 2026-08-28: five of its callers are outside this feature, so it
// is a shared util rather than a minute-points one. Imported here, not re-exported,
// so there is exactly one path to it.
import { getBrowserTimezone } from '../utils/browserTimezone';

/** Per-language snapshot powering the home screen + fire badge. */
export interface LanguageMinuteSummary {
  totalMinutePoints: number;   // THIS LANGUAGE's penalty-debited NET balance; the prominent number. Decays on loss.
  lifetimeMinutesEarned: number;  // THIS LANGUAGE's lifetime minutes earned, ignoring penalties; only grows. gross ≥ net. Server-side this is the user_languages."lifetimeMinutesEarned" counter (migration 134), not a sum over the day ledger.
  todayMinutes: number;        // minutes earned today (4 AM-local day) for this language (fire badge)
  yesterdayMinutes: number;    // minutes earned on the previous streak day — sizes the td banking animation (docs/DAILY_MINUTE_BANKING.md)
  bankingPending: boolean;     // today's td banking run is still owed (yesterday > 0, not yet started today; migration 175)
  currentStreak: number;       // THIS LANGUAGE's streak (per-language since migration 130; see docs/PER_LANGUAGE_STREAKS.md)
}

/**
 * Fetch the per-language minute-points summary for the selected language.
 * The server attributes minutes by the user's selectedLanguage; we pass the
 * language explicitly so a just-switched (not-yet-persisted) selection still
 * reads the right bucket, plus tz/timestamp so "today" resolves in local time.
 */
export async function fetchLanguageSummary(
  language: string,
  token?: string | null
): Promise<LanguageMinuteSummary | null> {
  try {
    const params = new URLSearchParams({
      language,
      tz: getBrowserTimezone(),
      timestamp: new Date().toISOString(),
    });
    const response = await fetch(`${API_BASE_URL}/api/users/minutePoints/summary?${params.toString()}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: 'include',
    });
    if (response.ok) {
      return (await response.json()) as LanguageMinuteSummary;
    }
  } catch {
    // Intentionally silent — caller falls back to local storage.
  }
  return null;
}

/**
 * Increment minute points by exactly 1 (server-side rate-limited).
 *
 * `earnedAt` (ISO) is when the minute was earned; it defaults to now. The unsent-minutes
 * retry queue (./pendingMinutes.ts) passes the ORIGINAL earn time so a retried minute
 * lands on the streak day it was earned on.
 */
export async function incrementMinutePoint(
  language: string,
  token?: string | null,
  earnedAt: string = new Date().toISOString()
): Promise<{ success: boolean; message: string }> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/users/minutePoints/increment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      },
      credentials: 'include',
      body: JSON.stringify({
        timestamp: earnedAt,
        tz: getBrowserTimezone(),
        // Attribute the minute to the language this hook accrued for — matches
        // the badge/localStorage the client already incremented optimistically.
        language,
      }),
    });

    if (!response.ok) {
      const result = await response.json().catch(() => ({ error: response.statusText }));
      if (response.status === 400 && result.error?.includes('wait')) {
        return { success: false, message: result.error };
      }
      throw new Error(`Increment failed: ${result.error || response.statusText}`);
    }

    return { success: true, message: 'Minute point incremented' };
  } catch (error) {
    return {
      success: false,
      message: `Failed to increment minute point: ${error instanceof Error ? error.message : 'Unknown error'}`,
    };
  }
}


/**
 * Mark today's td daily banking animation as started for `language`
 * (POST /api/users/minutePoints/bankingSeen — docs/DAILY_MINUTE_BANKING.md § 5). Sent
 * when the run STARTS so a mid-run tab close cannot replay it on another device. The
 * server resolves the streak date from (timestamp, tz).
 *
 * Unlike the two calls above this goes through src/api/http.ts and takes no token
 * (docs/FRONTEND_LAYERING.md § 3.2). Rejects on failure; the caller decides whether
 * that matters.
 */
export function markBankingSeen(language: string): Promise<void> {
  return apiPost<void>('/api/users/minutePoints/bankingSeen', {
    language,
    timestamp: new Date().toISOString(),
    tz: getBrowserTimezone(),
  });
}
