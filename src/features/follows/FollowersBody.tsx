import { useCallback, useEffect, useRef, useState } from "react";
import { Box, Button, Typography } from "@mui/material";
import PersonRow from "./PersonRow";
import { followBackButtonSx, messageSx, mutedTextSx, removeButtonSx } from "./followStyles";
import { followSecondaryLine, followErrorMessage } from "./followLabels";
import { blockUser, fetchFollowers, type FollowUserSummary } from "../../api/follows";
import { useFollowToggle } from "./useFollowToggle";
import type { FollowActionBodyProps } from "./followView";
import { useAuth } from "../../AuthContext";

/** How long an armed Block button waits for its confirming second tap before disarming. */
const BLOCK_CONFIRM_MS = 3000;

/**
 * Followers (docs/FOLLOW_FEATURE.md § "The action tiles") — everyone who follows the
 * viewer, each row with "Follow back" (only while the viewer doesn't follow them) and a red
 * Block box. It replaced IncomingRequestsBody (2026-12-14): a follow needs no acceptance.
 *
 * BLOCK IS HERE AND ONLY HERE (user, 2026-12-14): the person who has followed you is the
 * case blocking exists for. Unblocking lives in Settings → Blocked accounts.
 *
 * BLOCK TAKES TWO TAPS. The first arms the button ("Confirm"); a second within
 * BLOCK_CONFIRM_MS blocks. A block removes follows in BOTH directions and ends any game
 * between the two, and an unblock does not restore the follows — so a single mis-tap on a
 * row would cost more than a single tap can undo. The block itself waits for the server
 * (not optimistic): a row that vanished on a failed block would claim a safety action
 * happened when it didn't.
 */
function FollowersBody({ onChanged }: FollowActionBodyProps) {
    const { isAuthenticated } = useAuth();

    const [followers, setFollowers] = useState<FollowUserSummary[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    // The row whose Block button is armed, and the block in flight.
    const [armedId, setArmedId] = useState<string | null>(null);
    const [blockingId, setBlockingId] = useState<string | null>(null);
    const disarmTimer = useRef<number | null>(null);

    // Keyed on isAuthenticated, never on `token` (CLAUDE.md § token refresh).
    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        fetchFollowers()
            .then((list) => { if (!cancelled) { setFollowers(list); setError(null); } })
            .catch((err: unknown) => { if (!cancelled) setError(followErrorMessage(err, "Could not load your followers")); })
            .finally(() => { if (!cancelled) setLoading(false); });
        return () => { cancelled = true; };
    }, [isAuthenticated]);

    // Never leave a disarm timer running past unmount.
    useEffect(() => () => { if (disarmTimer.current) window.clearTimeout(disarmTimer.current); }, []);

    const { busyId, error: toggleError, toggleFollow } = useFollowToggle(setFollowers, onChanged);

    const handleBlockTap = useCallback(async (person: FollowUserSummary) => {
        if (blockingId) return;
        if (disarmTimer.current) window.clearTimeout(disarmTimer.current);
        if (armedId !== person.userId) {
            // First tap: arm this row (disarming any other) and wait for the second.
            setArmedId(person.userId);
            disarmTimer.current = window.setTimeout(() => setArmedId(null), BLOCK_CONFIRM_MS);
            return;
        }
        setArmedId(null);
        setBlockingId(person.userId);
        try {
            await blockUser(person.userId);
            setFollowers((prev) => prev.filter((p) => p.userId !== person.userId));
            setError(null);
            // The board drops them too if the viewer followed them.
            onChanged?.();
        } catch (err: unknown) {
            setError(followErrorMessage(err, "Could not block this account"));
        } finally {
            setBlockingId(null);
        }
    }, [armedId, blockingId, onChanged]);

    const shownError = toggleError ?? error;

    return (
        <Box className="followers-body" sx={{ display: "flex", flexDirection: "column", gap: 1, px: 2, pt: 2 }}>
            {shownError && (
                <Typography className="followers-body__error" sx={messageSx}>{shownError}</Typography>
            )}

            {loading ? (
                <Typography className="followers-body__loading" sx={mutedTextSx}>Loading…</Typography>
            ) : followers.length === 0 ? (
                <Typography className="followers-body__empty" sx={mutedTextSx}>
                    No followers yet.
                </Typography>
            ) : (
                followers.map((person) => (
                    <PersonRow
                        key={person.userId}
                        className="followers-body__person"
                        name={person.name}
                        username={person.username}
                        avatarIconId={person.avatarIconId}
                        // Everyone here follows you, so "Follows you" would be noise — the
                        // handle alone.
                        secondary={followSecondaryLine({ ...person, followsViewer: false })}
                        actions={
                            <Box className="followers-body__actions" sx={{ display: "flex", gap: 0.75 }}>
                                {!person.viewerFollows && (
                                    <Button
                                        className="followers-body__follow-back-button"
                                        disabled={busyId === person.userId || blockingId === person.userId}
                                        onClick={() => toggleFollow(person)}
                                        sx={followBackButtonSx}
                                    >
                                        Follow back
                                    </Button>
                                )}
                                <Button
                                    className={`followers-body__block-button${armedId === person.userId ? " followers-body__block-button--armed" : ""}`}
                                    disabled={blockingId === person.userId}
                                    onClick={() => handleBlockTap(person)}
                                    aria-label={armedId === person.userId ? `Confirm blocking ${person.username}` : `Block ${person.username}`}
                                    sx={removeButtonSx}
                                >
                                    {armedId === person.userId ? "Confirm" : "Block"}
                                </Button>
                            </Box>
                        }
                    />
                ))
            )}
        </Box>
    );
}

export default FollowersBody;
