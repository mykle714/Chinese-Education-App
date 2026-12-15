import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    claimOldestPendingMinute,
    enqueuePendingMinute,
    loadPendingMinutes,
    pruneStaleMinutes,
    restorePendingMinute,
} from '../pendingMinutes';

/**
 * The unsent-minutes retry queue (src/minutePoints/pendingMinutes.ts).
 *
 * Worth a suite because its failure is SILENT: a lost minute only shows up as the fire
 * badge reading higher than the AccountSheet's bank for the rest of the day.
 */

// The suite runs in vitest's `node` environment, which has no localStorage.
function memoryStorage(): Storage {
    const items = new Map<string, string>();
    return {
        get length() { return items.size; },
        clear: () => items.clear(),
        getItem: (key) => items.get(key) ?? null,
        key: (index) => Array.from(items.keys())[index] ?? null,
        removeItem: (key) => { items.delete(key); },
        setItem: (key, value) => { items.set(key, String(value)); },
    };
}

const USER = 'user-1';

beforeEach(() => {
    vi.stubGlobal('localStorage', memoryStorage());
});

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('pending minutes queue', () => {
    it('claims oldest first and keeps the rest', () => {
        enqueuePendingMinute(USER, 'zh', '2026-12-14T20:00:00.000Z');
        enqueuePendingMinute(USER, 'zh', '2026-12-14T20:01:00.000Z');

        expect(claimOldestPendingMinute(USER, 'zh')).toBe('2026-12-14T20:00:00.000Z');
        expect(loadPendingMinutes(USER, 'zh')).toEqual(['2026-12-14T20:01:00.000Z']);
    });

    it('puts a failed claim back at the front', () => {
        enqueuePendingMinute(USER, 'zh', 'a');
        enqueuePendingMinute(USER, 'zh', 'b');
        const claimed = claimOldestPendingMinute(USER, 'zh');
        restorePendingMinute(USER, 'zh', claimed!);

        expect(loadPendingMinutes(USER, 'zh')).toEqual(['a', 'b']);
    });

    it('returns null when empty', () => {
        expect(claimOldestPendingMinute(USER, 'zh')).toBeNull();
    });

    it('keeps languages apart', () => {
        enqueuePendingMinute(USER, 'zh', 'zh-minute');
        expect(loadPendingMinutes(USER, 'es')).toEqual([]);
    });

    it('drops minutes from an earlier streak day', () => {
        const now = new Date();
        const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString();
        enqueuePendingMinute(USER, 'zh', twoDaysAgo);
        enqueuePendingMinute(USER, 'zh', now.toISOString());

        expect(pruneStaleMinutes(USER, 'zh', now)).toEqual([now.toISOString()]);
        expect(loadPendingMinutes(USER, 'zh')).toEqual([now.toISOString()]);
    });

    it('reads malformed storage as empty', () => {
        localStorage.setItem(`minutePointsPending_${USER}_zh`, '{not json');
        expect(loadPendingMinutes(USER, 'zh')).toEqual([]);
    });
});
