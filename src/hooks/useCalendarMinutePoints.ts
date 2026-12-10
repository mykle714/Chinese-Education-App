import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../AuthContext';
import { API_BASE_URL } from '../constants';
import { authHeader } from '../utils/authHeader';
import { streakDayLabel } from '../minutePoints/streakDay';

// Calendar data types
export interface CalendarDayData {
  date: string;             // YYYY-MM-DD streak day label
  minutesEarned: number;
  penaltyMinutes: number;
  streakMaintained: boolean;
  isToday: boolean;
  hasData: boolean;         // Whether the user had started tracking by this date
}

export interface CalendarDataResponse {
  yearMonth: string;        // YYYY-MM
  days: CalendarDayData[];
  userFirstActivityDate: string | null;
}

export interface UseCalendarMinutePointsReturn {
  calendarData: CalendarDataResponse | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  fetchMonth: (yearMonth: string) => Promise<void>;
}

interface ServerCalendarDay {
  date: string;
  minutesEarned: number;
  penaltyMinutes: number;
  streakMaintained: boolean;
}

interface ServerCalendarResponse {
  yearMonth: string;
  days: ServerCalendarDay[];
  userFirstActivityDate: string | null;
}

export const useCalendarMinutePoints = (initialYearMonth?: string): UseCalendarMinutePointsReturn => {
  const { user } = useAuth();
  // Calendar is scoped to the user's selected language (matches the per-language
  // minute-points tracking). Default 'zh' for legacy accounts.
  const language: string = user?.selectedLanguage || 'zh';
  const [calendarData, setCalendarData] = useState<CalendarDataResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The current month of the 04:00-bounded STREAK DAY (minutePoints/streakDay.ts), not the
  // midnight calendar: at 01:00 on the 1st it is still last month's last day.
  const getCurrentYearMonth = useCallback(() => streakDayLabel(new Date()).slice(0, 7), []);

  const fetchCalendarData = useCallback(async (yearMonth: string) => {
    if (!user?.id) {
      setError('User not authenticated');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/api/users/minutePoints/calendar/${yearMonth}?language=${encodeURIComponent(language)}`, {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...authHeader(),
        },
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }

      const data: ServerCalendarResponse = await response.json();

      // Compute "today" / "isFuture" / "hasData" client-side in the browser's zone, on the
      // app's 04:00-bounded streak day — the day the server files minutes under — so between
      // midnight and 04:00 the new date is still in the future (no data, no penalty).
      const todayStr = streakDayLabel(new Date());
      const firstActivity = data.userFirstActivityDate;

      const updatedDays: CalendarDayData[] = data.days.map(day => {
        const isFutureDate = day.date > todayStr;
        const hasData = firstActivity ? day.date >= firstActivity && day.date <= todayStr : false;

        return {
          date: day.date,
          minutesEarned: day.minutesEarned,
          // Drop penalty display on future dates (client tz interpretation).
          penaltyMinutes: isFutureDate || !hasData ? 0 : day.penaltyMinutes,
          streakMaintained: day.streakMaintained,
          isToday: day.date === todayStr,
          hasData
        };
      });

      setCalendarData({
        yearMonth: data.yearMonth,
        days: updatedDays,
        userFirstActivityDate: firstActivity
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      console.error(`[CALENDAR-HOOK] ❌ Error fetching calendar data:`, errorMessage);
      setError(errorMessage);
      setCalendarData(null);
    } finally {
      setIsLoading(false);
    }
    // `token` is intentionally NOT a dep — authHeader() reads the live token, so
    // a silent refresh doesn't recreate this fetcher and re-fire the load effect
    // below. See CLAUDE.md "Never reload on token refresh".
  }, [user?.id, language]);

  useEffect(() => {
    if (user?.id) {
      const target = initialYearMonth || getCurrentYearMonth();
      fetchCalendarData(target);
    }
  }, [user?.id, initialYearMonth, getCurrentYearMonth, fetchCalendarData]);

  const refetch = useCallback(async () => {
    if (calendarData?.yearMonth) {
      await fetchCalendarData(calendarData.yearMonth);
    } else {
      await fetchCalendarData(getCurrentYearMonth());
    }
  }, [calendarData?.yearMonth, fetchCalendarData, getCurrentYearMonth]);

  const fetchMonth = useCallback(async (yearMonth: string) => {
    await fetchCalendarData(yearMonth);
  }, [fetchCalendarData]);

  return {
    calendarData,
    isLoading,
    error,
    refetch,
    fetchMonth
  };
};
