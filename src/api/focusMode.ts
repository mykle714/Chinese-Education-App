/**
 * focusMode.ts — the client's calls to `/api/focus` (docs/FOCUS_MODE.md § 6).
 *
 * Takes no `token` (docs/FRONTEND_LAYERING.md § 3.2): src/api/http.ts reads auth at call
 * time. Server counterpart: server/controllers/FocusModeController.ts.
 *
 * Called by: src/features/focusMode/* and src/features/deckTower/useFocusLever.ts.
 */
import { apiGet, apiPost } from './http';
import type { FocusAnotherSetResponse, FocusSetResponse, FocusStatusResponse } from '../../server/contracts/focusMode';
import type { MasteryWorldId } from '../../server/contracts/wire';

/** Every world's focus state. Takes today's snapshot for a focused world that has none. */
export function fetchFocusStatus(): Promise<FocusStatusResponse> {
    return apiGet<FocusStatusResponse>('/api/focus');
}

/**
 * The Deck Tower lever: switch one world's focus mode on or off. Returns the new status
 * plus the faces of the cards the switch moved (`setAside`), printed on the cards the tower
 * sweeps into / launches out of the lever. Quietly retried
 * (`retry: true`, src/api/http.ts): it SETS the world's state — a repeat is a no-op
 * (FocusModeDAL → setWorldOn).
 */
export function setFocusMode(world: MasteryWorldId, on: boolean): Promise<FocusSetResponse> {
    return apiPost<FocusSetResponse>('/api/focus', { world, on }, { retry: true });
}

/**
 * "Do another": add one more set to a focused world whose set is spent (docs/FOCUS_MODE.md
 * § 3a). Returns the faces of the cards now ready in it. Quietly retried: a repeat adds
 * nothing and reads the same cards back (FocusModeService → dealAnotherSet).
 */
export function dealAnotherFocusSet(world: MasteryWorldId): Promise<FocusAnotherSetResponse> {
    return apiPost<FocusAnotherSetResponse>('/api/focus/another', { world }, { retry: true });
}

/** Tell the server these worlds' "focus mode turned off" popups were shown. */
export function acknowledgeFocusNotices(worlds: MasteryWorldId[]): Promise<void> {
    return apiPost<void>('/api/focus/notices/ack', { worlds });
}
