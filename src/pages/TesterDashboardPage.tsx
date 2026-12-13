import { useEffect } from "react";
import { Box, Container, Typography } from "@mui/material";
import { useNavigate } from "react-router-dom";
import Message from "../components/Message";
import { useAuth } from "../AuthContext";
import { useTestingFeatures } from "../hooks/useTestingFeatures";
import LeafPage from "../components/LeafPage";
import { useMinutePoints } from "../minutePoints/useMinutePoints";
import TimeDisplay from "../components/TimeDisplay";
import StreakCounter from "../components/StreakCounter";
import MonthlyCalendar, { BOARD_FLUSH_SIDE_INSET_PX } from "../components/MonthlyCalendar";
import LeaderboardPlaceholder from "../components/LeaderboardPlaceholder";
import { usePageTitle } from "../hooks/usePageTitle";
import UsageDashboardSection from "../features/usageDashboard/UsageDashboardSection";
import { navigateBackOr } from "../utils/navigateBack";

// Tester Dashboard — the former landing page content (study time, streak, monthly
// calendar, leaderboard) plus, for admins only, the User Usage section
// (docs/USAGE_DASHBOARD.md). Reached from the Menu popover (the row is feature-tester- or
// admin-only, see src/components/menuPopover/menuDestinations.ts); the back arrow returns
// to the page the popover was opened over.
function TesterDashboardPage() {
    usePageTitle("Tester Dashboard");
    const navigate = useNavigate();
    const { user, isAuthenticated } = useAuth();
    const testingFeatures = useTestingFeatures();

    // Feature-tester (with testing features on — useTestingFeatures) or admin-only surface (users.isFeatureTester, migration 178;
    // users.isAdmin, migration 168). Once auth resolves, bounce everyone else to `/` so a deep link /
    // stale bookmark can't reach it. This is a UX gate, not a security boundary: the
    // personal widgets read user-scoped endpoints, and the cross-user usage endpoint is
    // gated on isAdmin by the server (UsageDashboardService).
    useEffect(() => {
        if (isAuthenticated && user && !testingFeatures && !user.isAdmin) navigate("/", { replace: true });
    }, [isAuthenticated, user, testingFeatures, navigate]);

    const {
        accumulativeMinutePoints, // NET balance → big converted-time number
        lifetimeMinutesEarned,       // GROSS lifetime earned → small caption
        currentStreak
    } = useMinutePoints();

    return (
        // Tester Dashboard is a LEAF PAGE (see docs/LEAF_NODE_PAGES.md): no footer,
        // DOWN back arrow (→ the previous page, else `/` — navigateBackOr), slides up on enter / down on exit.
        <LeafPage title="Tester Dashboard" onBack={() => navigateBackOr(navigate, "/")} className="tester-dashboard-page">
            <Box className="tester-dashboard-page__scroll" sx={{ flex: 1, overflowY: "auto" }}>
                {/* Always rendered in the mobile single-column layout regardless
                    of viewport width — the desktop two-column layout is retired. */}
                <Container maxWidth="sm" sx={{ py: 4 }}>
                    <Message />

                    <Box sx={{
                        display: 'grid',
                        gridTemplateColumns: '1fr',
                        gap: 4
                    }}>
                        {/* Left Column - User Dashboard */}
                        <Box sx={{ minWidth: 0 }}>
                            <Box sx={{ mb: 2 }}>
                                {/* Test User Message */}
                                {import.meta.env.VITE_TEST_USER_MESSAGE && (
                                    <Box className="test-user-message-banner" sx={{ mb: 3, p: 2, bgcolor: 'grey.100', borderRadius: 1 }}>
                                        <Typography variant="body1" color="text.secondary">
                                            📢 {import.meta.env.VITE_TEST_USER_MESSAGE}
                                        </Typography>
                                    </Box>
                                )}

                                {/* Total Study Time Display */}
                                <TimeDisplay netMinutes={accumulativeMinutePoints} grossMinutes={lifetimeMinutesEarned} />

                                {/* Streak Counter */}
                                <StreakCounter currentStreak={currentStreak} />

                                {/* Monthly Activity Calendar */}
                                <MonthlyCalendar className="tester-dashboard-page__calendar" sideInsetPx={BOARD_FLUSH_SIDE_INSET_PX} sx={{ mt: 0, mb: 3 }} />
                            </Box>
                        </Box>

                        {/* Right Column - Leaderboard */}
                        <Box sx={{ minWidth: 0 }}>
                            <LeaderboardPlaceholder />
                        </Box>

                        {/* Admin-only cross-user usage (migration 168). Last, so the
                            personal widgets above keep their position for everyone. */}
                        {user?.isAdmin && (
                            <Box className="tester-dashboard-page__usage" sx={{ minWidth: 0 }}>
                                <UsageDashboardSection />
                            </Box>
                        )}
                    </Box>
                </Container>
            </Box>
        </LeafPage>
    );
}

export default TesterDashboardPage;
