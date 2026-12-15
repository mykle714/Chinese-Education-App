import { useCallback, useEffect, useState } from "react";
import { Box, Button, Typography } from "@mui/material";
import PersonRow from "./PersonRow";
import { messageSx, mutedTextSx, unblockButtonSx } from "./followStyles";
import { followErrorMessage } from "./followLabels";
import { fetchBlocked, unblockUser, type BlockedUserSummary } from "../../api/follows";
import { useAuth } from "../../AuthContext";
import { SettingsSection } from "../../components/primitives";

/**
 * Blocked accounts (docs/FOLLOW_FEATURE.md § "Blocking") — the viewer's block list, each
 * row with a blue Unblock pill. The ONLY place a block is lifted (user, 2026-12-14: Block
 * lives on Followers rows, its undo in Settings).
 *
 * A BODY with no page shell: SettingsBody slides it in IN PLACE of its own list when the
 * Blocked accounts row is tapped — the same in-place drill-in as Account & security
 * (AccountSecurityBody), so inside the AccountSheet it arrives under the tabs.
 *
 * Unblock waits for the server (not optimistic) and does NOT restore the follows the block
 * removed — the row says so, since that is the one surprise in it.
 *
 * Layer: feature view (src/features/follows). Data: src/api/follows.ts.
 */
function BlockedAccountsBody() {
    const { isAuthenticated } = useAuth();

    const [blocked, setBlocked] = useState<BlockedUserSummary[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [busyId, setBusyId] = useState<string | null>(null);

    // Keyed on isAuthenticated, never on `token` (CLAUDE.md § token refresh).
    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        fetchBlocked()
            .then((list) => { if (!cancelled) { setBlocked(list); setError(null); } })
            .catch((err: unknown) => { if (!cancelled) setError(followErrorMessage(err, "Could not load your blocked accounts")); })
            .finally(() => { if (!cancelled) setLoading(false); });
        return () => { cancelled = true; };
    }, [isAuthenticated]);

    const handleUnblock = useCallback(async (person: BlockedUserSummary) => {
        if (busyId) return;
        setBusyId(person.userId);
        try {
            await unblockUser(person.userId);
            setBlocked((prev) => prev.filter((p) => p.userId !== person.userId));
            setError(null);
        } catch (err: unknown) {
            setError(followErrorMessage(err, "Could not unblock this account"));
        } finally {
            setBusyId(null);
        }
    }, [busyId]);

    return (
        // One `.set` card, like each section of Account & security (AccountSecurityBody):
        // the heading says what the list is, the description says what a block does and the
        // one surprise in undoing it, and the rows sit inside.
        <SettingsSection
            className="blocked-accounts-body"
            icon="block"
            title="Blocked accounts"
            description="Blocked accounts can't follow you, find you in Search, see your profile, or start games with you. Unblocking doesn't restore earlier follows."
        >
            <Box className="blocked-accounts-body__list" sx={{ display: "flex", flexDirection: "column", gap: 1, mt: 1.5 }}>
                {error && (
                    <Typography className="blocked-accounts-body__error" sx={messageSx}>{error}</Typography>
                )}
                {loading ? (
                    <Typography className="blocked-accounts-body__loading" sx={{ ...mutedTextSx, py: 1.5 }}>Loading…</Typography>
                ) : blocked.length === 0 ? (
                    <Typography className="blocked-accounts-body__empty" sx={{ ...mutedTextSx, py: 1.5 }}>
                        You haven't blocked anyone.
                    </Typography>
                ) : (
                    blocked.map((person) => (
                        <PersonRow
                            key={person.userId}
                            className="blocked-accounts-body__person"
                            name={person.name}
                            username={person.username}
                            avatarIconId={person.avatarIconId}
                            secondary={`@${person.username}`}
                            actions={
                                <Button
                                    className="blocked-accounts-body__unblock-button"
                                    disabled={busyId === person.userId}
                                    onClick={() => handleUnblock(person)}
                                    sx={unblockButtonSx}
                                >
                                    Unblock
                                </Button>
                            }
                        />
                    ))
                )}
            </Box>
        </SettingsSection>
    );
}

export default BlockedAccountsBody;
