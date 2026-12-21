import { useRef, useState } from "react";
import { Box, Typography, Switch } from "@mui/material";
import DelayedCircularProgress from "../../components/DelayedCircularProgress";
import LibraryShelfPanel from "../../components/velocity/LibraryShelfPanel";
import MonthlyCalendar from "../../components/MonthlyCalendar";
import IconPickerDialog from "../../components/IconPickerDialog";
import BankBanner from "../../minutePoints/BankBanner";
import { Row, RowList, SectionRule } from "../../components/primitives";
import { TILE_VARIANTS } from "../../components/bento/Bento";
import { API_BASE_URL } from "../../constants";
import { useAuth } from "../../AuthContext";
import { useCategoryCounts } from "../../hooks/useCategoryCounts";
import { useVelocity } from "../../hooks/useVelocity";
import { COLORS, RAMP } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { forgiveAutoFocusNotice, oweAutoFocusNotice } from "../../features/focusMode/autoFocusNotice";
import { displayName } from "../../utils/displayName";
import {
    ACCOUNT_AVATAR_IMAGE_INSET_PX,
    ACCOUNT_AVATAR_INITIAL_FONT_PX,
    ACCOUNT_AVATAR_PX,
    ACCOUNT_AVATAR_RADIUS_PX,
} from "../../components/HeaderAvatarButton";

/**
 * AccountPane — the AccountSheet's General tab: artboard 5 of the shelf redesign
 * (docs/SHELF_REDESIGN.md entry 5).
 *
 * Assembled ENTIRELY from shelf-system primitives, in the artboard's order: the profile as
 * a `Row`, the minute bank as an unboxed figure (`BankBanner`, docs/DAILY_MINUTE_BANKING.md § 6 —
 * not on the artboard, added 2026-10-10), the four utcm bands and Velocity together in an
 * unboxed `LibraryShelfPanel` (the same panel a friend's row uses, without its header), this
 * month's study days as `MonthlyCalendar` (added 2026-12-10, not on the artboard), and the two
 * mastery goals as `Row`s with switches. (Log Out moved to the Settings tab, SettingsBody,
 * on 2026-12-14.)
 *
 * ⚠️ THE PANE ITSELF HAS NO SIDE PADDING. Every primitive here carries its own page gutter
 * (`RowList` 16px, `SectionRule` 22px, `SectionCard` 18px) plus its own top margin,
 * because in the design those gutters differ per shape.
 *
 * LAYER: app-level page surface (src/pages). Data comes from AuthContext +
 * useCategoryCounts/useVelocity; no direct server calls.
 *
 * Depended on by: AccountSheet, docs/SHELF_REDESIGN.md entry 5, docs/VELOCITY.md,
 * docs/MASTERY_REWORK.md.
 */

/**
 * The profile card's width : height — borrowed from the Bento HERO tile (user,
 * 2026-12-21; it was the iPhone 17 Pro camera plateau's ~1.8 : 1 until then, which read
 * too tall). A hero tile spans both bento columns, so on the 390px reference phone it is
 * 390 − 2×16 (the bento's side padding) = 358px wide by `TILE_VARIANTS.hero.minHeight`
 * (150) tall ≈ 2.39 : 1. Derived from the bento's own numbers so the two stay in step.
 */
const PROFILE_CARD_ASPECT = (390 - 2 * 16) / TILE_VARIANTS.hero.minHeight;

/** The profile card's width, as a share of the row list's width (user, 2026-12-21). */
const PROFILE_CARD_WIDTH = "70%";

function AccountPane() {
    const { user, isLoading, updateAvatar, updateGoals } = useAuth();

    // Goal toggles (docs/MASTERY_REWORK.md). Reading/Writing are only meaningful where
    // those marks can be earned (zh games), so the section is hidden for Spanish accounts.
    //
    // OPTIMISTIC: a tapped switch moves at once. `pendingGoals` holds the value it was
    // flipped to while its PUT is out, and the switch draws that over `user`'s value. On
    // success updateGoals patches `user` to the same value, so dropping the override changes
    // nothing on screen; on failure dropping it snaps the switch back to `user`'s untouched
    // value — the rollback. It has no message of its own: updateGoals is retried quietly
    // first, and a lost connection is said once by the shared notice
    // (docs/NOTIFICATIONS.md § 3a "Failures"). The switches are no longer
    // disabled while saving (that greyed them out); instead a second tap on a switch whose
    // save is still out is ignored (`goalSavingRef`), so two PUTs for one goal can never
    // land out of order. The two goals save independently.
    const [pendingGoals, setPendingGoals] = useState<{ reading?: boolean; writing?: boolean }>({});
    const goalSavingRef = useRef<{ reading: boolean; writing: boolean }>({ reading: false, writing: false });
    const showGoals = user?.selectedLanguage !== "es";
    const handleToggleGoal = async (which: "reading" | "writing", next: boolean) => {
        if (goalSavingRef.current[which]) return;
        goalSavingRef.current[which] = true;
        setPendingGoals((prev) => ({ ...prev, [which]: next }));
        try {
            const focusAutoEnabled = await updateGoals(which === "reading" ? { readingGoal: next } : { writingGoal: next });
            // A goal turned on may have opened a crowded world with focus mode switched on
            // for the learner; its explaining popup is owed until their first visit there.
            // Turning the goal back off forgives an unshown one (docs/FOCUS_MODE.md § 1a).
            if (user?.selectedLanguage) {
                if (next) oweAutoFocusNotice(user.id, user.selectedLanguage, focusAutoEnabled);
                else forgiveAutoFocusNotice(user.id, user.selectedLanguage, which);
            }
        } catch {
            /* Rolled back below: the override is dropped and `user` still holds the old value. */
        } finally {
            goalSavingRef.current[which] = false;
            setPendingGoals((prev) => {
                const rest = { ...prev };
                delete rest[which];
                return rest;
            });
        }
    };
    const readingGoalOn = pendingGoals.reading ?? (user?.readingGoal === true);
    const writingGoalOn = pendingGoals.writing ?? (user?.writingGoal === true);

    // Avatar picker (modal) open state.
    const [avatarPickerOpen, setAvatarPickerOpen] = useState(false);

    // Per-category library card counts, shown as the shelf's spine heights.
    const { counts: categoryCounts, loaded: countsLoaded } = useCategoryCounts();

    // Velocity — mastery band-steps climbed in the sliding 7-day window for the
    // account's selected language (docs/VELOCITY.md). Display-only.
    const { velocity, windowDays, boundaryCounts, loaded: velocityLoaded } = useVelocity();

    // Loading / signed-out are edge states: the host only offers the avatar button while
    // a user is loaded. They still render so the pane never opens blank.
    if (isLoading || !user) {
        return isLoading ? (
            <DelayedCircularProgress className="account-sheet__spinner" />
        ) : (
            <Typography
                className="account-sheet__no-user-text"
                sx={{ textAlign: "center", padding: "20px", color: COLORS.onSurface, fontFamily: FONTS.sans }}
            >
                Please log in to view your account
            </Typography>
        );
    }

    // Header identity, matching the leaderboards (user, 2026-12-14): the title is
    // `displayName` — the optional name (migration 188, docs/LOGIN_REWORK.md Q19), else
    // `@username` — exactly as LeaderboardPlaceholder labels a row. The `@username`
    // subtitle shows only when a name took the title, so the handle is never printed
    // twice. Email/phone are deliberately NOT shown here (user, 2026-11-14) — contact
    // details stay off the account header.
    const profileTitle = displayName(user);
    const profileSubtitle = user.name?.trim() ? `@${user.username}` : undefined;

    // The avatar OWNS the whole 48px slot (Row's `avatar` escape hatch) because it is
    // tappable and the styled 36px box the primitive draws for `icon`/`initials` is
    // neither the right size nor focusable. It is a real <button>, so the picker is
    // reachable by keyboard — the old MUI Avatar carried role="button" on a div.
    const avatarButton = (
        <Box
            className="account-sheet__avatar"
            component="button"
            type="button"
            aria-label="Change avatar"
            onClick={() => setAvatarPickerOpen(true)}
            sx={{
                // The size and corners td's header avatar shares (HeaderAvatarButton's
                // floating plate opens this sheet, so the two squares match).
                width: ACCOUNT_AVATAR_PX,
                height: ACCOUNT_AVATAR_PX,
                borderRadius: `${ACCOUNT_AVATAR_RADIUS_PX}px`,
                flexShrink: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                overflow: "hidden",
                border: "none",
                padding: 0,
                cursor: "pointer",
                // Artboard 5's avatar: `--bluK` (= the blue MID tier) with an ink initial.
                backgroundColor: COLORS.bluM,
                color: COLORS.onSurface,
                boxShadow: `inset 0 0 0 1px ${COLORS.markOutline}`,
                fontFamily: FONTS.sans,
                fontSize: ACCOUNT_AVATAR_INITIAL_FONT_PX,
                fontWeight: 600,
            }}
        >
            {user.avatarIconId ? (
                <Box
                    component="img"
                    className="account-sheet__avatar-image"
                    src={`${API_BASE_URL}/api/icons8/${encodeURIComponent(user.avatarIconId)}/image`}
                    alt=""
                    sx={{ width: "100%", height: "100%", objectFit: "contain", padding: `${ACCOUNT_AVATAR_IMAGE_INSET_PX}px` }}
                />
            ) : (
                (user.name || user.username).charAt(0).toUpperCase()
            )}
        </Box>
    );

    return (
        <>
                    {/* Profile — one Row: avatar, name (else @username), then @username. No email/phone. No user ID: the copyable ID
                        lives on the Follow tab, the one place a learner hands it out
                        (user, 2026-11-13). */}
                    <RowList className="account-sheet__profile">
                        <Row
                            className="account-sheet__profile-row"
                            avatar={avatarButton}
                            title={profileTitle}
                            subtitle={profileSubtitle}
                            // The org MID fill, the same "this is you" orange as the Follow
                            // tab's own-@username card (FollowBody → follow-page__my-id).
                            //
                            // FLAT (user, 2026-12-21: "let's go to flat shapes actually"): the
                            // Row's own card outline, no lip. Earlier that day it was a raised
                            // straight-lip keycap (theme/keycapButton.ts → keycapShadow).
                            //
                            // Shaped like a Bento hero tile (user): PROFILE_CARD_ASPECT
                            // wide-to-tall, at PROFILE_CARD_WIDTH of the
                            // row list's width (full width was far too big — user, 2026-12-21),
                            // so the height shrinks with it. Centred in the list (user, 2026-12-21).
                            // The avatar + name stay vertically centred inside it.
                            sx={{
                                backgroundColor: RAMP.org.mid,
                                width: PROFILE_CARD_WIDTH,
                                alignSelf: "center",
                                aspectRatio: `${PROFILE_CARD_ASPECT}`,
                            }}
                        />
                    </RowList>

                    {/* The minute bank — NET through yesterday, with today's minutes in
                        a right-hand column. Directly under the profile row, tying it to the
                        avatar the td banking embers fly into (Q4). */}
                    <BankBanner className="account-sheet__bank-banner" />

                    {/* Hairline between the minutes (BankBanner) and the library / Velocity
                        block (user, 2026-12-21). 14px above it matches the panel's own 14px
                        top margin below it, so the line sits midway. */}
                    <PaneDivider className="account-sheet__library-divider" topPx={14} />

                    {/* The library, unboxed on the page (user, 2026-11-14): one spine per
                        utcm band (same-size boxes showing each band's count), then the Velocity card
                        whose U-arrows join neighbouring spines with the cards that climbed
                        between them in the last 7 days (docs/VELOCITY.md). The same `LibraryShelfPanel` a friend's profile
                        draws per language, minus its flag/name header and minutes flame —
                        this sheet is already one language, and BankBanner above already
                        shows the minutes. No "Your library" header either (user,
                        2026-11-13). The panel holds each half
                        back until it loads and reserves its height, so nothing below
                        shifts. The panel's default `14px 18px 0` margin lines it up
                        with BankBanner directly above. */}
                    <LibraryShelfPanel
                        className="account-sheet__library"
                        counts={countsLoaded ? categoryCounts : null}
                        velocity={velocityLoaded ? { velocity, windowDays, boundaryCounts } : null}
                    />

                    {/* This month's study days (docs/MINUTE_POINTS_SYSTEM.md), drawn as a neutral
                        board — white plate on a grey diagonal wall, no outline (user, 2026-12-21).
                        Placed between Velocity and Goals. Fetches its own month on mount, like the panels above. */}
                    {/* Hairline between the library/Velocity block and the calendar (user,
                        2026-12-10). A bare rule, not a SectionRule: the calendar announces
                        itself with its month heading, so an overline would repeat it.
                        Inset by SectionRule's 22px gutter so it lines up with the Goals rule. */}
                    <PaneDivider className="account-sheet__calendar-divider" topPx={19} />
                    <MonthlyCalendar className="account-sheet__calendar" monthNav />

                {/* Goals — opt into the Reading / Writing mastery goals
                    (docs/MASTERY_REWORK.md). Recognition + Production are always pursued
                    and aren't shown. Hidden for Spanish accounts. Title-only rows: the
                    per-row "Adds a reading/writing bar to every card" subtitles were
                    dropped (user, 2026-11-14). */}
                {showGoals && (
                    <>
                        {/* A SectionRule (overline + hairline), not a SectionHeader: the
                            header shape is only for an overline with a tappable action,
                            and Goals has none (src/components/primitives/Label.tsx). */}
                        <SectionRule className="account-sheet__goals-header" label="Goals" />
                        <RowList className="account-sheet__goals">
                            <Row
                                className="account-sheet__goal-reading"
                                icon="menu_book"
                                hue="red"
                                title="Learn reading"
                                trailing={
                                    <Switch
                                        className="account-sheet__goal-reading-switch"
                                        sx={goalSwitchOnSx(COLORS.redMk)}
                                        inputProps={{ "aria-label": "Learn reading" }}
                                        checked={readingGoalOn}
                                        onChange={(e) => handleToggleGoal("reading", e.target.checked)}
                                    />
                                }
                            />
                            <Row
                                className="account-sheet__goal-writing"
                                icon="edit"
                                hue="org"
                                title="Learn writing"
                                trailing={
                                    <Switch
                                        className="account-sheet__goal-writing-switch"
                                        sx={goalSwitchOnSx(COLORS.orgMk)}
                                        inputProps={{ "aria-label": "Learn writing" }}
                                        checked={writingGoalOn}
                                        onChange={(e) => handleToggleGoal("writing", e.target.checked)}
                                    />
                                }
                            />
                        </RowList>
                    </>
                )}


            {/* Avatar icon picker — shared icon search/browser. Empty query browses all
                downloaded icons; typing searches icons8 (download-on-select). */}
            <IconPickerDialog
                open={avatarPickerOpen}
                onClose={() => setAvatarPickerOpen(false)}
                title="Choose your avatar"
                currentIconId={user.avatarIconId ?? null}
                onPick={(id) => updateAvatar(id)}
                onRemove={() => updateAvatar(null)}
                removeLabel="Remove icon"
            />
        </>
    );
}

/**
 * A bare hairline between two blocks of the pane — not a SectionRule (no overline). Inset by
 * SectionRule's 22px gutter so every rule on the pane lines up. `topPx` is its gap from the
 * block above; the block below brings its own top margin.
 */
function PaneDivider({ className, topPx }: { className: string; topPx: number }) {
    return <Box className={className} sx={{ margin: `${topPx}px 22px 0`, height: "1px", backgroundColor: COLORS.rowBorder }} />;
}

/**
 * "On" track colour for a goal switch: each one takes its row's ramp Mark tier
 * (Reading → `redMk`, Writing → `orgMk`, matching the row icon's hue). Only the TRACK
 * is recoloured — the knob keeps the theme's app-wide ink from the `MuiSwitch`
 * override (ThemeContext), per the user (2026-11-14).
 */
const goalSwitchOnSx = (onColor: string) => ({
    "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track": { backgroundColor: onColor },
});

export default AccountPane;
