import { useEffect, useState } from "react";
import { Box, Button, Typography } from "@mui/material";
import PersonRow from "./PersonRow";
import { messageSx, mutedTextSx, removeButtonSx } from "./followStyles";
import { followSecondaryLine, followErrorMessage } from "./followLabels";
import { fetchFollowing, type FollowUserSummary } from "../../api/follows";
import { useFollowToggle } from "./useFollowToggle";
import type { FollowActionBodyProps } from "./followView";
import { useAuth } from "../../AuthContext";

/**
 * Following (docs/FOLLOW_FEATURE.md § "The action tiles") — everyone the viewer follows,
 * each row with a red Unfollow box. It replaced RemoveFollowBody (2026-12-14).
 *
 * A BODY, not a page: FollowBody slides it in while the Following tile is selected. The
 * board above it is exactly this list plus the viewer, ranked, so Unfollow lives here
 * rather than on a ranking row where it could be mis-tapped while reading scores.
 *
 * Unfollow is optimistic (useFollowToggle, `removeOnUnfollow`): the row leaves at once and
 * comes back in place if the call fails. It ends nothing else — a game or challenge needs
 * no follow, only the absence of a block.
 */
function FollowingBody({ onChanged }: FollowActionBodyProps) {
    const { isAuthenticated } = useAuth();

    const [following, setFollowing] = useState<FollowUserSummary[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);

    // Keyed on isAuthenticated, never on `token` (CLAUDE.md § token refresh).
    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        fetchFollowing()
            .then((list) => { if (!cancelled) { setFollowing(list); setLoadError(null); } })
            .catch((err: unknown) => { if (!cancelled) setLoadError(followErrorMessage(err, "Could not load who you follow")); })
            .finally(() => { if (!cancelled) setLoading(false); });
        return () => { cancelled = true; };
    }, [isAuthenticated]);

    const { busyId, error: toggleError, toggleFollow } = useFollowToggle(setFollowing, onChanged, true);
    const error = toggleError ?? loadError;

    return (
        <Box className="following-body" sx={{ display: "flex", flexDirection: "column", gap: 1, px: 2, pt: 2 }}>
            {error && (
                <Typography className="following-body__error" sx={messageSx}>{error}</Typography>
            )}

            {loading ? (
                <Typography className="following-body__loading" sx={mutedTextSx}>Loading…</Typography>
            ) : following.length === 0 ? (
                <Typography className="following-body__empty" sx={mutedTextSx}>
                    You're not following anyone yet. Find people with Search.
                </Typography>
            ) : (
                following.map((person) => (
                    <PersonRow
                        key={person.userId}
                        className="following-body__person"
                        name={person.name}
                        username={person.username}
                        avatarIconId={person.avatarIconId}
                        secondary={followSecondaryLine(person)}
                        actions={
                            <Button
                                className="following-body__unfollow-button"
                                disabled={busyId === person.userId}
                                onClick={() => toggleFollow(person)}
                                sx={removeButtonSx}
                            >
                                Unfollow
                            </Button>
                        }
                    />
                ))
            )}
        </Box>
    );
}

export default FollowingBody;
