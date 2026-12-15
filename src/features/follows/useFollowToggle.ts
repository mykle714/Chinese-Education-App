import { useCallback, useState, type Dispatch, type SetStateAction } from "react";
import { followUser, unfollowUser, type FollowUserSummary } from "../../api/follows";
import { followErrorMessage } from "./followLabels";

/**
 * Follow / unfollow one person on a list the caller owns — shared by SearchUsersBody,
 * FollowingBody and FollowersBody (docs/FOLLOW_FEATURE.md § "Optimistic vs. confirmed").
 *
 * OPTIMISTIC: the row's `viewerFollows` flips at once and flips back if the call fails.
 * Both calls are idempotent PUT/DELETEs, so a lost race is harmless; `busyId` still blocks a
 * double-tap so the button can't fire a follow and an unfollow out of order.
 *
 * `removeOnUnfollow` drops the row instead of flipping it — the Following list, where an
 * account you no longer follow does not belong (restored at its old index on failure).
 *
 * Layer: feature hook (src/features/follows). Data: src/api/follows.ts.
 */
export function useFollowToggle(
    setList: Dispatch<SetStateAction<FollowUserSummary[]>>,
    onChanged?: () => void,
    removeOnUnfollow = false,
) {
    const [busyId, setBusyId] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const toggleFollow = useCallback(async (person: FollowUserSummary) => {
        if (busyId) return;
        const follow = !person.viewerFollows;
        setBusyId(person.userId);
        setError(null);

        // Remember where the row was so a failed unfollow can put it back in place.
        let removedAt = -1;
        setList((prev) => {
            if (!follow && removeOnUnfollow) {
                removedAt = prev.findIndex((p) => p.userId === person.userId);
                return prev.filter((p) => p.userId !== person.userId);
            }
            return prev.map((p) => (p.userId === person.userId ? { ...p, viewerFollows: follow } : p));
        });

        try {
            if (follow) await followUser(person.userId);
            else await unfollowUser(person.userId);
            onChanged?.();
        } catch (err: unknown) {
            setList((prev) => {
                if (!follow && removeOnUnfollow) {
                    const next = [...prev];
                    next.splice(removedAt < 0 ? 0 : removedAt, 0, person);
                    return next;
                }
                return prev.map((p) => (p.userId === person.userId ? { ...p, viewerFollows: person.viewerFollows } : p));
            });
            setError(followErrorMessage(err, follow ? "Could not follow this account" : "Could not unfollow this account"));
        } finally {
            setBusyId(null);
        }
    }, [busyId, setList, onChanged, removeOnUnfollow]);

    return { busyId, error, toggleFollow };
}
