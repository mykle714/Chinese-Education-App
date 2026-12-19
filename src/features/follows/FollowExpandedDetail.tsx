import { Box, Typography } from "@mui/material";
import LibraryShelfPanel from "../../components/velocity/LibraryShelfPanel";
import FireCount from "../../minutePoints/FireCount";
import type { FriendProfileState } from "./useFollowProfiles";
import { formatMinutesAsDuration } from "../../utils/formatDuration";
import { LANGUAGE_FLAGS, LANGUAGE_NAMES, languageRegionCode } from "../../types";
import type { Language } from "../../types";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { LEADING, SIZE, WEIGHT } from "../../theme/scale";

/**
 * FollowExpandedDetail — what a leaderboard row shows when it is expanded in place
 * (docs/FOLLOW_FEATURE.md § "Expand in place"). Replaced the `/users/:userId` profile page,
 * deleted 2026-11-13. It is ONE progress panel (`LibraryShelfPanel`) for the friend's ACTIVE language —
 * the language the row is ranked in, unboxed: its flag-over-name title, the
 * banked-minutes flame in the corner, the spines, and the Velocity card under them.
 *
 * The old page header's lines (@handle, "Studying 🇨🇳 CN · friends since …") were dropped
 * 2026-11-22: the handle moved up into the row's always-visible subtitle, and the
 * studying language already reads off the panel's flag title.
 *
 * NOT shown, by decision (2026-11-13): the "friends since" date (2026-11-22), the Reading / Writing goal badges, every
 * relationship control (unfriending lives behind the Remove tile), the Study Challenge
 * block toggle (dropped — docs/DEFERRED_WORK.md), and the community designs grid.
 *
 * The viewer's own row opens the same panel (user, 2026-12-19), fed by their own profile read.
 *
 * ⚠️ EVERY NUMBER HERE IS IN THE FRIEND'S OWN LANGUAGE, never the viewer's. The flag
 * title is what says so.
 *
 * ── DATA ──
 * Presentational: the host passes the friend's profile read in. FollowBody PREFETCHES
 * every listed person's `GET /api/users/:userId/profile` as soon as the board loads
 * (`useFollowProfiles`), so a row normally opens with its data already here; "Loading…"
 * shows only when a row is opened before its read lands.
 *
 * Layer: feature view (src/features/follows). Rendered through PersonRow's `detail` slot
 * by FollowBody (leaderboard rows) and SearchUsersBody (search results, 2026-12-14).
 */

/** Small muted line — the loading / error / no-stats states. */
const metaSx = {
    fontFamily: FONTS.sans,
    fontSize: SIZE.micro,
    color: COLORS.textSecondary,
} as const;

interface FollowExpandedDetailProps {
    /**
     * The language the row is ranked in — the person's active language. Omitted by a host
     * that does not know it (a Search result, SearchUsersBody): the panel then shows the
     * one language the profile read sends, which is the person's selected one.
     */
    language?: string;
    /** This friend's profile read (`useFollowProfiles`); undefined before it has started. */
    profileState: FriendProfileState | undefined;
}

function FollowExpandedDetail({ language: rankedLanguage, profileState }: FollowExpandedDetailProps) {
    if (profileState?.status === "error") {
        return <Typography className="follow-expanded-detail__error" sx={{ ...metaSx, color: COLORS.dangerInk }}>{profileState.message}</Typography>;
    }
    if (profileState?.status !== "ready") {
        return <Typography className="follow-expanded-detail__loading" sx={metaSx}>Loading…</Typography>;
    }
    const { profile } = profileState;

    // The ranked language's stats. The server sends exactly one entry (the selected
    // language — docs/USER_PROFILE_PAGE.md § Stats); matching on `language` rather than
    // taking [0] keeps the panel honest if the friend switched language between the
    // leaderboard read and this one — then no panel is better than the wrong language's.
    // With no `language` from the host, the profile's own single entry is the language.
    const language = rankedLanguage ?? profile.stats.languages[0]?.language;
    if (!language) {
        return <Typography className="follow-expanded-detail__empty" sx={metaSx}>No progress to show yet.</Typography>;
    }
    const stats = profile.stats.languages.find((l) => l.language === language) ?? null;
    const flag = LANGUAGE_FLAGS[language as Language] ?? "";
    const code = languageRegionCode(language as Language) || language.toUpperCase();
    const languageName = LANGUAGE_NAMES[language as Language] ?? code;

    return (
        <Box className="follow-expanded-detail" sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
            {stats ? (
                <LibraryShelfPanel
                    className={`follow-expanded-detail__panel follow-expanded-detail__panel--${stats.language}`}
                    // The row's own padding already insets the panel.
                    sx={{ m: 0 }}
                    counts={stats.bandCounts}
                    velocity={{
                        velocity: stats.velocity,
                        windowDays: profile.stats.velocityWindowDays,
                        boundaryCounts: stats.velocityBoundaryCounts,
                    }}
                    /* The banked wallet as the app's flame readout, pinned top-right out of
                       flow. Flat — no gauge: a part-full gauge would invite watching a
                       number that is somebody else's and cannot move here. */
                    corner={
                        <FireCount
                            className="follow-expanded-detail__minutes"
                            value={formatMinutesAsDuration(stats.netMinutes, { weeks: true })}
                            countFontSize={SIZE.caption}
                            title={`${stats.netMinutes} minute points banked in ${languageName}`}
                        />
                    }
                    /* Flag over language name, centred. The name is not decoration:
                       Windows draws regional-indicator pairs as letters ("CN"), so the
                       flag must never be the only carrier of the language. */
                    header={
                        <>
                            <Typography
                                className="follow-expanded-detail__flag"
                                aria-hidden
                                sx={{ fontSize: SIZE.display, lineHeight: LEADING.none }}
                            >
                                {flag}
                            </Typography>
                            <Typography
                                className="follow-expanded-detail__language-name"
                                sx={{ fontFamily: FONTS.sans, fontSize: SIZE.caption, fontWeight: WEIGHT.semibold, color: COLORS.onSurface }}
                            >
                                {languageName}
                            </Typography>
                        </>
                    }
                />
            ) : (
                <Typography className="follow-expanded-detail__no-stats" sx={metaSx}>
                    No progress to show in {languageName} yet.
                </Typography>
            )}
        </Box>
    );
}

export default FollowExpandedDetail;
