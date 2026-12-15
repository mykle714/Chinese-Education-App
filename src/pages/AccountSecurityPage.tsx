import { Box } from "@mui/material";
import LeafPage from "../components/LeafPage";
import { usePageTitle } from "../hooks/usePageTitle";
import { useSlideNavigate } from "../hooks/useSlideNavigate";
import AccountSecurityBody from "./account/AccountSecurityBody";

/**
 * Settings · account & security (`/settings/account`) — the LeafPage shell around
 * AccountSecurityBody (artboard 11b, docs/SHELF_REDESIGN.md entry 11b).
 *
 * ⚠️ NO IN-APP ENTRY POINT since 2026-12-14: SettingsBody's Account & security row now
 * slides the body in place (inside the AccountSheet's Settings tab) instead of navigating
 * here. The route still resolves if typed. See docs/ACTIVE_DUTY_PAGES.md.
 *
 * It is a LEAF page — down arrow, no footer — declared as such in
 * `src/routes/routeMeta.ts`, which is what tells `pageTransition` and `FooterPresenter`
 * how it behaves.
 *
 * Depended on by: src/routes, docs/SHELF_REDESIGN.md entry 11b, docs/LEAF_NODE_PAGES.md.
 */
function AccountSecurityPage() {
    usePageTitle("Account & security");
    const slideNavigate = useSlideNavigate();
    return (
        <LeafPage
            title="Account & security"
            onBack={() => slideNavigate("/settings")}
            className="account-security-page"
        >
            <Box className="account-security-page__scroll" sx={{ flex: 1, overflowY: "auto" }}>
                <AccountSecurityBody />
                <Box className="account-security-page__bottom-clearance" sx={{ height: 28 }} />
            </Box>
        </LeafPage>
    );
}

export default AccountSecurityPage;
