import { useCallback, useEffect, useMemo, useState } from "react";
import { Box, Button, TextField, Typography } from "@mui/material";
import PersonRow from "./PersonRow";
import FollowExpandedDetail from "./FollowExpandedDetail";
import { useFollowProfiles } from "./useFollowProfiles";
import { SectionCard } from "../../components/primitives";
import { followBackButtonSx, followButtonSx, followingButtonSx, messageSx, mutedTextSx, sectionHeadingSx } from "./followStyles";
import { followSecondaryLine, followErrorMessage } from "./followLabels";
import { searchUsers, type FollowUserSummary } from "../../api/follows";
import { useFollowToggle } from "./useFollowToggle";
import type { FollowActionBodyProps } from "./followView";
import { COLORS } from "../../theme/colors";
import { DATA_TYPE } from "../../theme/fonts";
import { SIZE } from "../../theme/scale";

/** Wait this long after the last keystroke before searching: one request per pause, not per key. */
const SEARCH_DEBOUNCE_MS = 250;
/** The server answers [] below this, so the client doesn't ask (mirrors USER_SEARCH_MIN_CHARS). */
const SEARCH_MIN_CHARS = 2;

/**
 * Search (docs/FOLLOW_FEATURE.md § "The action tiles") — the Follow tab's way to find
 * someone: a live prefix search over usernames and display names, each result carrying a
 * Follow / Following pill.
 *
 * A BODY, not a page: FollowBody slides it in where the leaderboard was while the Search
 * tile is selected. It replaced SentRequestsBody's "Add a friend" field (2026-12-14): a
 * follow needs no request, so there is nothing pending to list beneath the field.
 *
 * Each result EXPANDS IN PLACE like a leaderboard row, into the same FollowExpandedDetail
 * (docs/FOLLOW_FEATURE.md § "Expand in place"); its profile is read when it is opened.
 *
 * SEARCH IS LIVE: debounced by SEARCH_DEBOUNCE_MS, and each new query aborts the one in
 * flight so a slow early answer can never overwrite a later one. The server excludes the
 * viewer and every account blocked in either direction (FollowDAL.searchUsers).
 */
function SearchUsersBody({ onChanged }: FollowActionBodyProps) {
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<FollowUserSummary[]>([]);
    const [searching, setSearching] = useState(false);
    const [searchError, setSearchError] = useState<string | null>(null);

    // Typed query → results. `trimmed` drives the effect so trailing spaces don't refetch.
    const trimmed = query.trim().replace(/^@/, "");
    useEffect(() => {
        if (trimmed.length < SEARCH_MIN_CHARS) {
            setResults([]);
            setSearching(false);
            setSearchError(null);
            return;
        }
        const controller = new AbortController();
        setSearching(true);
        const timer = window.setTimeout(() => {
            searchUsers(trimmed, controller.signal)
                .then((list) => { setResults(list); setSearchError(null); })
                .catch((err: unknown) => {
                    if (controller.signal.aborted) return;
                    setSearchError(followErrorMessage(err, "Search failed"));
                })
                .finally(() => { if (!controller.signal.aborted) setSearching(false); });
        }, SEARCH_DEBOUNCE_MS);
        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [trimmed]);

    const { busyId, error: toggleError, toggleFollow } = useFollowToggle(setResults, onChanged);

    // A result expands in place exactly like a leaderboard row (user, 2026-12-14): one open
    // at a time, tapping the open row closes it, and the panel is the same
    // FollowExpandedDetail. Unlike the board, profiles are read ON OPEN, not prefetched —
    // a search can return many rows the learner never opens. The hook caches each read,
    // so reopening a row (or re-finding the person) does not read it again.
    const [expandedId, setExpandedId] = useState<string | null>(null);
    const openedIds = useMemo(() => (expandedId ? [expandedId] : []), [expandedId]);
    const { profiles, retry: retryProfile } = useFollowProfiles(openedIds);
    const toggleResultRow = useCallback((userId: string) => {
        setExpandedId((open) => (open === userId ? null : userId));
        // A read that failed earlier re-reads on open, as on the board.
        retryProfile(userId);
    }, [retryProfile]);

    const error = toggleError ?? searchError;

    return (
        <Box className="search-users-body" sx={{ display: "flex", flexDirection: "column", gap: 2, px: 2, pt: 2 }}>
            {/* The search card. `SectionCard` carries its own `.card` gutters, which this
                body's `px: 2` column already provides, so the margin is zeroed. */}
            <SectionCard className="search-users-body__card" sx={{ margin: 0 }}>
                <Typography component="h2" className="search-users-body__heading" sx={sectionHeadingSx}>
                    Find people
                </Typography>
                <TextField
                    className="search-users-body__input"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Username or name"
                    size="small"
                    fullWidth
                    // Search-as-you-type: the return key only dismisses the keyboard.
                    inputProps={{ autoCapitalize: "none", autoCorrect: "off", spellCheck: false, enterKeyHint: "search", "aria-label": "Search for people" }}
                    sx={{
                        mt: 1,
                        "& .MuiInputBase-input": { ...DATA_TYPE, fontSize: SIZE.caption },
                        "& .MuiOutlinedInput-root": { backgroundColor: COLORS.background, borderRadius: 2 },
                    }}
                />
                {error && (
                    <Typography className="search-users-body__error" sx={{ ...messageSx, mt: 1 }}>
                        {error}
                    </Typography>
                )}
            </SectionCard>

            {trimmed.length < SEARCH_MIN_CHARS ? null : searching && results.length === 0 ? (
                <Typography className="search-users-body__loading" sx={mutedTextSx}>Searching…</Typography>
            ) : results.length === 0 && !searchError ? (
                <Typography className="search-users-body__empty" sx={mutedTextSx}>
                    No one matches “{trimmed}”.
                </Typography>
            ) : (
                <Box className="search-users-body__results" sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                    {results.map((person) => (
                        <PersonRow
                            key={person.userId}
                            className="search-users-body__result"
                            name={person.name}
                            username={person.username}
                            avatarIconId={person.avatarIconId}
                            secondary={followSecondaryLine(person)}
                            // The whole result box toggles the panel; the Follow pill is a real
                            // button, so PersonRow's actions slot stops it from toggling.
                            onPersonPress={() => toggleResultRow(person.userId)}
                            expanded={expandedId === person.userId}
                            detail={<FollowExpandedDetail profileState={profiles[person.userId]} />}
                            actions={
                                <Button
                                    className={`search-users-body__follow-button${person.viewerFollows ? " search-users-body__follow-button--following" : ""}`}
                                    disabled={busyId === person.userId}
                                    onClick={() => toggleFollow(person)}
                                    sx={person.viewerFollows ? followingButtonSx : person.followsViewer ? followBackButtonSx : followButtonSx}
                                >
                                    {person.viewerFollows ? "Following" : person.followsViewer ? "Follow back" : "Follow"}
                                </Button>
                            }
                        />
                    ))}
                </Box>
            )}
        </Box>
    );
}

export default SearchUsersBody;
