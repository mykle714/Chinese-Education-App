import { createContext, createElement, useContext, useEffect, useLayoutEffect, useCallback, useRef, useReducer } from 'react';
import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import {
  saveMinutePointsData,
  clearMinutePointsData,
  calculatePointsFromMilliseconds,
  loadMinutePointsDataSync,
  type MinutePointsStorage
} from './minutePointsStorage';
import { MINUTE_POINTS_CONFIG, STREAK_CONFIG } from '../constants';
import { isMinutePointsEligiblePath } from './eligibility';
import { useIsStudySurfaceClaimed } from './studySurface';
import { useActivityDetection } from '../hooks/useActivityDetection';
import { incrementMinutePoint, fetchLanguageSummary } from './minutePointsSync';
import { isSameStreakDay } from './streakDay';
import {
  claimOldestPendingMinute,
  enqueuePendingMinute,
  pruneStaleMinutes,
  restorePendingMinute,
  loadPendingMinutes
} from './pendingMinutes';
import { getMinutePointsPaused } from './minutePointsPause';
import { isMinutePointsActivitySuppressed } from './activitySuppression';
import { progressBracketFor } from '../../server/contracts/wire';
import { noteStickersMaybeOwed } from '../stickers/stickerStore';

/**
 * Unsent-minutes retry queue cadence (./pendingMinutes.ts, docs/MINUTE_POINTS_SYSTEM.md
 * § Client → "Unsent-minutes retry queue").
 *
 * The server mints at most one minute per 59 s (`MINUTE_POINT_COOLDOWN_SECONDS`), and a
 * studying learner's live clock already sends one every 60 s, so a retry fired DURING study
 * would take the live minute's cooldown slot and push that minute into the queue in its
 * place — a wash. A retry is therefore sent only once no increment (live or retry) has been
 * attempted for RETRY_GAP_MS, i.e. after the learner pauses; the queue then drains at one
 * minute per gap. 65 s, not 60, so a retry can never tie with the next live tick.
 */
const RETRY_GAP_MS = 65_000;
/** How often the drain checks whether a retry is due. Cheap: one localStorage read. */
const RETRY_CHECK_INTERVAL_MS = 15_000;

export interface UseMinutePointsReturn {
  currentPoints: number;
  /** THIS LANGUAGE's penalty-debited NET balance — the prominent "current balance" number; decays on loss. Per-language since migration 130 (user_languages). */
  accumulativeMinutePoints: number;
  /** THIS LANGUAGE's lifetime minutes earned, ignoring penalties; only grows. gross ≥ net. Shown as the secondary "total earned" figure. */
  lifetimeMinutesEarned: number;
  todaysMinutePointsMilli: number;
  liveSeconds: number;
  isActive: boolean;
  isAnimating: boolean;
  isEligiblePage: boolean;
  isSyncing: boolean;
  recordActivity: () => void;
  resetPoints: () => void;
  currentStreak: number;
  streakGoalProgress: number;
  hasMetStreakGoalToday: boolean;
  progressToNextPoint: number;
}

interface MinutePointsState {
  todaysMinutePointsMilli: number;
  todaysMinutePointsMinutes: number;
  accumulativeMinutePoints: number; // NET for the selected language
  lifetimeMinutesEarned: number;       // GROSS lifetime earned for this language — monotonic, penalties never lower it
  lastActivity: Date | null;
  isActive: boolean;
  isAnimating: boolean;
  currentStreak: number;
  isSyncing: boolean;
}

type MinutePointsAction =
  | { type: 'LOAD_DATA'; payload: Omit<MinutePointsState, 'isActive' | 'isAnimating' | 'isSyncing'> }
  | { type: 'TICK'; payload: { newMilliseconds: number; newMinutes: number; newAccumulativePoints: number; newLifetimeMinutes: number } }
  | { type: 'REFRESH_ACTIVE'; payload: { now: Date } }
  | { type: 'START_ANIMATION' }
  | { type: 'STOP_ANIMATION' }
  | { type: 'SET_ACTIVE'; payload: boolean }
  | { type: 'SET_SYNCING'; payload: boolean }
  | { type: 'SET_STREAK'; payload: number }
  | { type: 'RESET' };

const minutePointsReducer = (state: MinutePointsState, action: MinutePointsAction): MinutePointsState => {
  switch (action.type) {
    case 'LOAD_DATA':
      return { ...state, ...action.payload };
    case 'TICK':
      return {
        ...state,
        todaysMinutePointsMilli: action.payload.newMilliseconds,
        todaysMinutePointsMinutes: action.payload.newMinutes,
        accumulativeMinutePoints: action.payload.newAccumulativePoints,
        lifetimeMinutesEarned: action.payload.newLifetimeMinutes
      };
    case 'REFRESH_ACTIVE':
      return { ...state, lastActivity: action.payload.now, isActive: true };
    case 'START_ANIMATION':
      return { ...state, isAnimating: true };
    case 'STOP_ANIMATION':
      return { ...state, isAnimating: false };
    case 'SET_ACTIVE':
      return { ...state, isActive: action.payload };
    case 'SET_SYNCING':
      return { ...state, isSyncing: action.payload };
    case 'SET_STREAK':
      return { ...state, currentStreak: action.payload };
    case 'RESET':
      return {
        ...state,
        todaysMinutePointsMilli: 0,
        todaysMinutePointsMinutes: 0,
        lastActivity: null,
        isActive: false,
        isAnimating: false
      };
    default:
      return state;
  }
};

/**
 * The clock's FIRST state, read synchronously from localStorage instead of starting at 0, so
 * the badge never paints an empty gauge, a "0" count and the grey under-goal flame for the
 * frames before the async server summary lands (user, 2026-12-12). The loader re-seeds from
 * the same store the moment a user signs in, then the server summary corrects it.
 * Same same-streak-day rule as the loader: a stored figure from an earlier streak day is 0.
 */
function initialMinutePointsState(userId: string | undefined, language: string): MinutePointsState {
  const empty: MinutePointsState = {
    todaysMinutePointsMilli: 0,
    todaysMinutePointsMinutes: 0,
    accumulativeMinutePoints: 0,
    lifetimeMinutesEarned: 0,
    lastActivity: null,
    isActive: false,
    isAnimating: false,
    currentStreak: 0,
    isSyncing: false
  };
  if (!userId) return empty;
  const stored = loadMinutePointsDataSync(userId, language);
  const todaysMinutePointsMilli = isSameStreakDay(stored.lastActivity, new Date()) ? stored.todaysMinutePointsMilli : 0;
  return {
    ...empty,
    todaysMinutePointsMilli,
    todaysMinutePointsMinutes: calculatePointsFromMilliseconds(todaysMinutePointsMilli),
    accumulativeMinutePoints: stored.totalMinutePoints,
    // Gross is not cached locally; net is its floor (the loader's offline fallback too).
    lifetimeMinutesEarned: stored.totalMinutePoints,
  };
}

/**
 * THE minute clock — ONE per app (`MinutePointsProvider`). It used to run once per
 * `useMinutePoints()` caller: every mounted fire badge kept its own 1-second tick, its own
 * activity listeners and its own increment requests (the server's 59 s cooldown rejected
 * the duplicates), so surfaces went out of their way never to mount a second badge.
 * Since 2026-12-12 the clock runs once in the provider and every reader shares it; the
 * sticker scene's bracket-crossing signal depends on that (one crossing, one signal).
 */
function useMinutePointsClock(): UseMinutePointsReturn {
  const { user, token } = useAuth();
  const location = useLocation();

  // Minutes are tracked per language; everything below is scoped to the user's
  // currently selected language (default 'zh' for legacy accounts).
  const language: string = user?.selectedLanguage || 'zh';

  // Seeded from localStorage (see initialMinutePointsState) so a newly mounted badge paints
  // today's real figure on its first frame rather than 0.
  const [state, dispatch] = useReducer(
    minutePointsReducer,
    undefined,
    () => initialMinutePointsState(user?.id, language)
  );

  // The three route lists, resolved in `./eligibility` so the rule is testable on its own —
  // OR a non-study route hosting a study surface (the Deck Tower's in-place flp session,
  // `./studySurface`), which counts exactly like being on an eligible route.
  const studySurfaceClaimed: boolean = useIsStudySurfaceClaimed();
  const isEligiblePage: boolean = isMinutePointsEligiblePath(location.pathname) || studySurfaceClaimed;

  const liveSeconds: number = Math.floor((state.todaysMinutePointsMilli % 60000) / 1000);
  const progressToNextPoint: number = (state.todaysMinutePointsMilli % MINUTE_POINTS_CONFIG.MILLISECONDS_PER_POINT) /
                                       MINUTE_POINTS_CONFIG.MILLISECONDS_PER_POINT * 100;
  const streakGoalProgress: number = Math.min(state.todaysMinutePointsMinutes / STREAK_CONFIG.RETENTION_MINUTES, 1);
  const hasMetStreakGoalToday: boolean = state.todaysMinutePointsMinutes >= STREAK_CONFIG.RETENTION_MINUTES;

  const activityTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const animationTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const tickIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Mirror volatile values into refs so the tick interval (registered once on mount)
  // always reads the latest value without being re-registered every render.
  const stateRef = useRef(state);
  const userIdRef = useRef(user?.id);
  const isEligiblePageRef = useRef(isEligiblePage);
  const tokenRef = useRef(token);
  const languageRef = useRef(language);

  useEffect(() => { stateRef.current = state; }, [state]);
  useEffect(() => { userIdRef.current = user?.id; }, [user?.id]);
  useEffect(() => { isEligiblePageRef.current = isEligiblePage; }, [isEligiblePage]);
  useEffect(() => { tokenRef.current = token; }, [token]);
  useEffect(() => { languageRef.current = language; }, [language]);

  // When the last increment request (live or retry) was SENT, ms since epoch. Gates the
  // retry drain (RETRY_GAP_MS) so retries never compete with live minutes for the
  // server's 59 s cooldown.
  const lastIncrementAttemptRef = useRef(0);
  // One retry in flight at a time per tab.
  const drainingRef = useRef(false);

  /**
   * Send the OLDEST unsent minute, if one is queued and a retry is due. On failure it goes
   * back to the front of the queue for the next check. On success the server is one minute
   * closer to the on-screen count; nothing on screen changes (that minute was already
   * counted when it was earned). Reads only refs, so it is stable across renders.
   */
  const drainPendingMinutes = useCallback(() => {
    const userId = userIdRef.current;
    const drainLanguage = languageRef.current;
    if (!userId || drainingRef.current) return;
    if (Date.now() - lastIncrementAttemptRef.current < RETRY_GAP_MS) return;
    if (pruneStaleMinutes(userId, drainLanguage).length === 0) return;

    const earnedAt = claimOldestPendingMinute(userId, drainLanguage);
    if (earnedAt === null) return;

    drainingRef.current = true;
    lastIncrementAttemptRef.current = Date.now();
    // `incrementMinutePoint` never rejects (it folds every error into success: false).
    incrementMinutePoint(drainLanguage, tokenRef.current, earnedAt)
      .then((result) => {
        if (!result.success) {
          restorePendingMinute(userId, drainLanguage, earnedAt);
          return;
        }
        // The server's own count just moved, so it may have crossed a progress bracket
        // (a flame sticker owed) or the streak threshold that the live minute, sent while
        // the server was behind, could not. Both checks are cheap and idempotent; the
        // streak re-read waits until the queue is empty so a long drain makes one GET.
        noteStickersMaybeOwed();
        if (loadPendingMinutes(userId, drainLanguage).length === 0) {
          fetchLanguageSummary(drainLanguage, tokenRef.current).then((data) => {
            if (data && languageRef.current === drainLanguage) {
              dispatch({ type: 'SET_STREAK', payload: data.currentStreak });
            }
          });
        }
      })
      .finally(() => {
        drainingRef.current = false;
      });
  }, []);

  // Drain the queue in the background whenever a user is signed in — on study pages and
  // off them, active or idle — checking every RETRY_CHECK_INTERVAL_MS. Keyed on `user?.id`,
  // never on `token` (CLAUDE.md "never reload on a silent token refresh"). The first check
  // runs at once, so a minute left over from an earlier visit goes out on app open.
  useEffect(() => {
    if (!user?.id) return;
    drainPendingMinutes();
    const interval = setInterval(drainPendingMinutes, RETRY_CHECK_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [user?.id, drainPendingMinutes]);

  useEffect(() => {
    if (!user?.id) {
      dispatch({
        type: 'LOAD_DATA',
        payload: {
          todaysMinutePointsMilli: 0,
          todaysMinutePointsMinutes: 0,
          accumulativeMinutePoints: 0,
          lifetimeMinutesEarned: 0,
          lastActivity: null,
          currentStreak: 0
        }
      });
      return;
    }

    // Paint the stored figure at once (see initialMinutePointsState); the server corrects it.
    {
      const seed = initialMinutePointsState(user.id, language);
      dispatch({
        type: 'LOAD_DATA',
        payload: {
          todaysMinutePointsMilli: seed.todaysMinutePointsMilli,
          todaysMinutePointsMinutes: seed.todaysMinutePointsMinutes,
          accumulativeMinutePoints: seed.accumulativeMinutePoints,
          lifetimeMinutesEarned: seed.lifetimeMinutesEarned,
          lastActivity: stateRef.current.lastActivity,
          currentStreak: stateRef.current.currentStreak,
        },
      });
    }

    const loadData = async () => {
      const stored = loadMinutePointsDataSync(user.id, language);

      // Stale local sub-minute progress only counts if it belongs to the SAME
      // streak day as now. We must use the server's 4 AM-bounded streak day
      // (isSameStreakDay) — NOT a midnight toDateString() comparison: a session
      // run between midnight and 4 AM belongs to the previous streak day, so on a
      // fresh login later that same calendar day the server correctly reports 0
      // for today. A midnight comparison would mark that pre-4 AM progress as
      // "same day" and Math.max() below would resurrect it, making the fire badge
      // show yesterday's minutes on the first login of the new streak day.
      const sameDay = isSameStreakDay(stored.lastActivity, new Date());

      // Server is authoritative per language: lifetime total, today's minutes
      // (cross-device), and the global streak. Fall back to local storage offline.
      // Read the token from the stable ref (kept current above), NOT the `token`
      // dep — so a silent refresh doesn't re-run this loader and re-dispatch a
      // full LOAD_DATA. See CLAUDE.md "Never reload on token refresh".
      const serverData = await fetchLanguageSummary(language, tokenRef.current);

      const accumulativePoints = serverData?.totalMinutePoints ?? stored.totalMinutePoints;
      // Gross ≥ net always; when offline (no serverData) we only have the cached net, so
      // fall back to it (gross == net until the next successful summary fetch corrects it).
      const lifetimeMinutesEarned = serverData?.lifetimeMinutesEarned ?? accumulativePoints;
      const currentStreak = serverData?.currentStreak ?? 0;

      // Seed today's milliseconds from the server's whole-minute count, but keep
      // any same-day local sub-minute progress that the server hasn't seen yet.
      //
      // SUB-MINUTE PROGRESS IS NEVER REPORTED. `incrementMinutePoint` only fires when a
      // whole minute lands, so `todayMinutes` is by construction a floor: the server can
      // never know about the 59 seconds a learner banked before closing the tab. Those
      // seconds live only in localStorage (written by the 1s tick, the inactivity
      // timeout, `beforeunload`, and the leaving-an-eligible-page effect), and this is
      // where they are handed back.
      //
      // A plain `Math.max` was not enough. It keeps the remainder in the common case
      // (local is ahead, because it holds the same minutes PLUS loose seconds), but drops
      // it the moment the server is ahead — i.e. whenever another device has studied
      // since this one last synced. The remainder is then re-attached to the server's
      // figure instead: it is real study time on this device that no server round-trip
      // could have carried, so the only alternative is to discard it. The worst case is
      // crediting under a minute of stale local remainder on top of another device's
      // total, which is bounded and errs in the learner's favour.
      const serverTodayMilli =
        serverData ? serverData.todayMinutes * MINUTE_POINTS_CONFIG.MILLISECONDS_PER_POINT : 0;
      const localTodayMilli = sameDay ? stored.todaysMinutePointsMilli : 0;
      const localRemainderMilli = localTodayMilli % MINUTE_POINTS_CONFIG.MILLISECONDS_PER_POINT;
      const todaysMinutePointsMilli = Math.max(
        localTodayMilli,
        serverTodayMilli + localRemainderMilli
      );

      const freshStorage: MinutePointsStorage = {
        todaysMinutePointsMilli,
        totalMinutePoints: accumulativePoints,
        lastActivity: new Date().toISOString()
      };
      saveMinutePointsData(user.id, language, freshStorage);

      dispatch({
        type: 'LOAD_DATA',
        payload: {
          todaysMinutePointsMilli,
          todaysMinutePointsMinutes: calculatePointsFromMilliseconds(todaysMinutePointsMilli),
          accumulativeMinutePoints: accumulativePoints,
          lifetimeMinutesEarned,
          lastActivity: new Date(),
          currentStreak
        }
      });
    };

    loadData();
  }, [user?.id, language]);

  // 1-second accumulation timer
  useEffect(() => {
    if (tickIntervalRef.current) {
      clearInterval(tickIntervalRef.current);
      tickIntervalRef.current = null;
    }

    if (!state.isActive || !isEligiblePage || !user?.id) {
      return;
    }

    tickIntervalRef.current = setInterval(() => {
      const currentState = stateRef.current;
      const currentUserId = userIdRef.current;
      const currentIsEligible = isEligiblePageRef.current;

      if (!currentState.isActive || !currentIsEligible || !currentUserId) {
        return;
      }

      // Paused (e.g. flp icon-layout editor): hold accumulation — don't count this
      // second as study time. The interval keeps running so it resumes on unpause.
      if (getMinutePointsPaused()) {
        return;
      }

      const newTotal: number = currentState.todaysMinutePointsMilli + 1000;
      const oldPoints: number = currentState.todaysMinutePointsMinutes;
      const newPoints: number = calculatePointsFromMilliseconds(newTotal);
      const pointsEarned: number = newPoints - oldPoints;
      // Earning a minute raises BOTH the net balance and the gross lifetime total equally
      // (a penalty is the only thing that pulls net below gross, and that happens via the
      // author button / cron, not the study tick).
      const newAccumulativePoints: number = currentState.accumulativeMinutePoints + pointsEarned;
      const newLifetimeMinutes: number = currentState.lifetimeMinutesEarned + pointsEarned;

      dispatch({
        type: 'TICK',
        payload: {
          newMilliseconds: newTotal,
          newMinutes: newPoints,
          newAccumulativePoints,
          newLifetimeMinutes
        }
      });

      stateRef.current = {
        ...currentState,
        todaysMinutePointsMilli: newTotal,
        todaysMinutePointsMinutes: newPoints,
        accumulativeMinutePoints: newAccumulativePoints,
        lifetimeMinutesEarned: newLifetimeMinutes
      };

      if (pointsEarned > 0) {
        dispatch({ type: 'START_ANIMATION' });
        if (animationTimeoutRef.current) {
          clearTimeout(animationTimeoutRef.current);
        }
        animationTimeoutRef.current = setTimeout(() => {
          dispatch({ type: 'STOP_ANIMATION' });
        }, MINUTE_POINTS_CONFIG.ANIMATION_DURATION_MS);

        // Tell the server. If we just crossed the threshold, refetch the streak.
        const wasAtThreshold = oldPoints < STREAK_CONFIG.RETENTION_MINUTES && newPoints >= STREAK_CONFIG.RETENTION_MINUTES;
        // Crossed into a new progress bracket (3 / 10 / 20 m): a flame sticker may now be
        // owed (docs/CALENDAR_STICKERS.md § 3c). Signalled only AFTER the server has the
        // minute, since that same request is what queues the flame (owed_stickers, § 3b).
        const crossedBracket = progressBracketFor(newPoints) !== progressBracketFor(oldPoints);

        // A failed send is QUEUED, not dropped (./pendingMinutes.ts): the minute is already
        // on screen, so losing it would leave the badge ahead of the server all day.
        const earnedLanguage = languageRef.current;
        const earnedAt = new Date().toISOString();
        lastIncrementAttemptRef.current = Date.now();
        incrementMinutePoint(earnedLanguage, tokenRef.current, earnedAt).then((result) => {
          if (!result.success) {
            enqueuePendingMinute(currentUserId, earnedLanguage, earnedAt);
            return;
          }
          if (crossedBracket) noteStickersMaybeOwed();
          if (wasAtThreshold) {
            // The streak is per-language (migration 130); the summary returns this
            // language's streak, which is the one the badge shows.
            fetchLanguageSummary(languageRef.current, tokenRef.current).then((data) => {
              if (data) {
                dispatch({ type: 'SET_STREAK', payload: data.currentStreak });
              }
            });
          }
        }).catch(() => {});
      }

      const storageData: MinutePointsStorage = {
        todaysMinutePointsMilli: newTotal,
        totalMinutePoints: newAccumulativePoints,
        lastActivity: new Date().toISOString()
      };
      saveMinutePointsData(currentUserId, languageRef.current, storageData);
    }, 1000);

    return () => {
      if (tickIntervalRef.current) {
        clearInterval(tickIntervalRef.current);
        tickIntervalRef.current = null;
      }
    };
  }, [state.isActive, isEligiblePage, user?.id]);

  const recordActivity = useCallback(() => {
    const currentUserId = userIdRef.current;
    const currentIsEligiblePage = isEligiblePageRef.current;

    if (!currentUserId || !currentIsEligiblePage) return;

    const now = new Date();
    dispatch({ type: 'REFRESH_ACTIVE', payload: { now } });

    stateRef.current = { ...stateRef.current, lastActivity: now, isActive: true };

    if (activityTimeoutRef.current) {
      clearTimeout(activityTimeoutRef.current);
    }

    activityTimeoutRef.current = setTimeout(() => {
      const currentState = stateRef.current;
      const userId = userIdRef.current;

      if (userId) {
        const storageData: MinutePointsStorage = {
          todaysMinutePointsMilli: currentState.todaysMinutePointsMilli,
          totalMinutePoints: currentState.accumulativeMinutePoints,
          lastActivity: new Date().toISOString()
        };
        saveMinutePointsData(userId, languageRef.current, storageData);
      }

      dispatch({ type: 'SET_ACTIVE', payload: false });
    }, MINUTE_POINTS_CONFIG.ACTIVITY_TIMEOUT_MS);
  }, []);

  const recordActivityRef = useRef(recordActivity);
  recordActivityRef.current = recordActivity;

  // Start ACTIVE on entering any earning surface (user, 2026-12-12: "when entering flp we
  // should start the session as active … same goes for any legal page we enter") — an
  // eligible route, or a claimed study surface (td's flp session and card view,
  // ./studySurface). Time counts from arrival instead of from the first tap; the usual
  // 15s idle timeout still stops an untouched page after one window.
  // Fires on each ENTRY: eligibility turning true, or a move between two eligible routes
  // (pathname). Keyed on those + user id — all stable identities — so a silent token
  // refresh does not re-trigger it (CLAUDE.md "Never reload on token refresh").
  // A LAYOUT effect, so the active state lands before the browser paints: as a passive
  // effect, one frame painted the "eligible but idle" faint flame first, and the badge's
  // 0.3s colour transition stretched that frame into a visible blink on every entry.
  // Layout effects run before the passive ref syncs above, so the two refs recordActivity()
  // reads (it no-ops off eligible pages or signed out) are brought up to date here first.
  useLayoutEffect(() => {
    isEligiblePageRef.current = isEligiblePage;
    userIdRef.current = user?.id;
    if (isEligiblePage && user?.id) {
      recordActivityRef.current();
    }
  }, [isEligiblePage, location.pathname, user?.id]);

  const resetPoints = useCallback(() => {
    if (!user?.id) return;

    dispatch({ type: 'RESET' });
    clearMinutePointsData(user.id, language);

    if (activityTimeoutRef.current) clearTimeout(activityTimeoutRef.current);
    if (animationTimeoutRef.current) clearTimeout(animationTimeoutRef.current);
  }, [user?.id, language]);

  // Save state on browser close
  useEffect(() => {
    const handleBeforeUnload = () => {
      const currentState = stateRef.current;
      const userId = userIdRef.current;

      if (userId) {
        const storageData: MinutePointsStorage = {
          todaysMinutePointsMilli: currentState.todaysMinutePointsMilli,
          totalMinutePoints: currentState.accumulativeMinutePoints,
          lastActivity: new Date().toISOString()
        };
        saveMinutePointsData(userId, languageRef.current, storageData);
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      if (activityTimeoutRef.current) clearTimeout(activityTimeoutRef.current);
      if (animationTimeoutRef.current) clearTimeout(animationTimeoutRef.current);
      if (tickIntervalRef.current) clearInterval(tickIntervalRef.current);
    };
  }, []);

  // Save and deactivate when leaving eligible pages
  useEffect(() => {
    if (!isEligiblePage) {
      const currentState = stateRef.current;
      const userId = userIdRef.current;

      if (currentState.isActive && userId) {
        const storageData: MinutePointsStorage = {
          todaysMinutePointsMilli: currentState.todaysMinutePointsMilli,
          totalMinutePoints: currentState.accumulativeMinutePoints,
          lastActivity: new Date().toISOString()
        };
        saveMinutePointsData(userId, languageRef.current, storageData);
      }

      dispatch({ type: 'SET_ACTIVE', payload: false });
      if (activityTimeoutRef.current) clearTimeout(activityTimeoutRef.current);
    }
  }, [isEligiblePage, location.pathname]);

  useActivityDetection({
    // A suppressed interaction (e.g. typing on abc in the cyoa editors, ./activitySuppression)
    // does not refresh the activity window; a running clock drains its idle timeout as usual.
    onActivity: () => {
      if (isMinutePointsActivitySuppressed()) return;
      recordActivityRef.current();
    },
    isEnabled: isEligiblePage && !!user?.id
  });

  return {
    currentPoints: state.todaysMinutePointsMinutes,
    accumulativeMinutePoints: state.accumulativeMinutePoints,
    lifetimeMinutesEarned: state.lifetimeMinutesEarned,
    todaysMinutePointsMilli: state.todaysMinutePointsMilli,
    liveSeconds,
    isActive: state.isActive,
    isAnimating: state.isAnimating,
    isEligiblePage,
    isSyncing: state.isSyncing,
    recordActivity,
    resetPoints,
    currentStreak: state.currentStreak,
    streakGoalProgress,
    hasMetStreakGoalToday,
    progressToNextPoint
  };
}

const MinutePointsContext = createContext<UseMinutePointsReturn | null>(null);

/**
 * Runs the app's one minute clock (see `useMinutePointsClock`). Mounted in src/App.tsx
 * inside AuthProvider (it reads the user) and the router (it reads the route).
 */
export function MinutePointsProvider({ children }: { children: ReactNode }) {
  const value = useMinutePointsClock();
  return createElement(MinutePointsContext.Provider, { value }, children);
}

/** The shared minute clock. Must be under `MinutePointsProvider`. */
export const useMinutePoints = (): UseMinutePointsReturn => {
  const value = useContext(MinutePointsContext);
  if (!value) throw new Error('useMinutePoints must be used under <MinutePointsProvider> (src/App.tsx)');
  return value;
};

