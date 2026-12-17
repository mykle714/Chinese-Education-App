import { useState } from "react";
import {
    Box,
    Typography,
    Alert,
    TextField,
    Button,
    IconButton,
    InputAdornment,
    Dialog,
    DialogContent,
    CircularProgress,
} from "@mui/material";
import Icon from "../../components/Icon";
import { SettingsSection } from "../../components/primitives";
import { useAuth } from "../../AuthContext";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { LEADING, SIZE } from "../../theme/scale";
import AccountIdentitySection from "./AccountIdentitySection";
import SetPasswordSection from "./SetPasswordSection";
import CreateAccountButton from "../../components/guest/CreateAccountButton";
import {
    DELETE_ACCOUNT_CONFIRMATION_PHRASE,
    isDeleteAccountConfirmation,
} from "../../../server/contracts/wire";

/**
 * AccountSecurityBody — the Account & security content with no page shell or scroller:
 * artboard 11b of the shelf redesign (docs/SHELF_REDESIGN.md entry 11b).
 *
 * The WRITE-heavy half of settings, split off the Settings body so the read-heavy half is a
 * list you can skim. Holds three sections:
 *   - "Your account" (AccountIdentitySection): username, name, email, phone, the last two
 *     changed through step-up re-auth (docs/LOGIN_REWORK.md Q24);
 *   - the three-field password form for an account that HAS a password, or "Set a password"
 *     (SetPasswordSection, step-up gated) for one that does not: the password is optional for
 *     every account, email or phone (owner, 2026-11-15; migration 191);
 *   - the red-boxed danger zone, whose delete dialog asks the learner to type
 *     DELETE_ACCOUNT_CONFIRMATION_PHRASE ("Please delete my account"), the same for every
 *     account; no password or step-up (owner, 2026-12-14).
 *
 * Two hosts, the same split as SettingsBody:
 *   - SettingsBody, which slides it in IN PLACE of its own list when the Account & security
 *     row is tapped (2026-12-14) — so inside the AccountSheet it arrives under the tabs, in
 *     the Settings pane, not as a new page;
 *   - the `/settings/account` LeafPage (AccountSecurityPage).
 *
 * A GUEST account (docs/GUEST_MODE.md) has none of these to change: no channel, no password,
 * and nothing worth a typed-phrase delete (logging out ends a guest). It gets GuestAccountSection
 * instead, which explains what a guest is and holds the Create account button. The AccountSheet
 * opens a guest straight onto this view (AccountSheet → `isGuest`), so the learner who taps
 * their avatar lands on finishing the account.
 *
 * Depended on by: SettingsBody, AccountSecurityPage, docs/SHELF_REDESIGN.md entry 11b,
 * docs/NAVIGATION.md, docs/GUEST_MODE.md.
 */

/** The guest view of Account & security (docs/GUEST_MODE.md). */
function GuestAccountSection({ onBeforeCreateAccount }: { onBeforeCreateAccount?: () => void }) {
    return (
        <SettingsSection className="account-security-page__guest-section" icon="person" title="Guest account">
            <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5, mt: 1.5 }}>
                <Typography className="account-security-page__guest-explainer" sx={{ fontFamily: FONTS.sans, fontSize: SIZE.body, color: COLORS.textSecondary, lineHeight: LEADING.normal }}>
                    You're using a guest account. Everything works, but your progress lives only on this device and could suddenly be lost. Create an account to keep it: your cards, streak and minutes all come with you.
                </Typography>
                <CreateAccountButton className="account-security-page__guest-create-account" fullWidth onBeforeNavigate={onBeforeCreateAccount} />
            </Box>
        </SettingsSection>
    );
}

/** A visibility toggle for one password field. The three password-form fields were each
 *  re-declaring this same eight-line adornment. */
const revealAdornment = (shown: boolean, onToggle: () => void, label: string) => ({
    endAdornment: (
        <InputAdornment position="end">
            <IconButton aria-label={label} onClick={onToggle} edge="end" size="small">
                <Icon name={shown ? "visibility_off" : "visibility"} size={18} color={COLORS.textSecondary} />
            </IconButton>
        </InputAdornment>
    ),
});

interface AccountSecurityBodyProps {
    /** A guest's Create account is about to navigate away: the AccountSheet closes itself first. */
    onBeforeCreateAccount?: () => void;
}

function AccountSecurityBody({ onBeforeCreateAccount }: AccountSecurityBodyProps = {}) {
    const { user, changePassword, deleteAccount } = useAuth();
    // The password is optional (migration 191). Without one: "Set a password" instead of the
    // change form. (Deleting never asks for it: the dialog takes a typed phrase.)
    const hasPassword = !!user?.hasPassword;

    // Password change form state
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [isSubmittingPassword, setIsSubmittingPassword] = useState(false);
    const [passwordSuccess, setPasswordSuccess] = useState(false);
    const [passwordError, setPasswordError] = useState<string | null>(null);
    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const validatePasswordForm = () => {
        if (!currentPassword) {
            setPasswordError("Current password is required");
            return false;
        }
        if (!newPassword) {
            setPasswordError("New password is required");
            return false;
        }
        if (newPassword !== confirmPassword) {
            setPasswordError("New passwords do not match");
            return false;
        }
        return true;
    };

    const handleSubmitPasswordChange = async (e: React.FormEvent) => {
        e.preventDefault();
        setPasswordError(null);
        setPasswordSuccess(false);
        if (!validatePasswordForm()) {
            return;
        }
        setIsSubmittingPassword(true);
        try {
            await changePassword(currentPassword, newPassword);
            setPasswordSuccess(true);
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
        } catch (err: unknown) {
            setPasswordError(err instanceof Error ? err.message : "Failed to change password");
        } finally {
            setIsSubmittingPassword(false);
        }
    };

    // Delete account dialog state. The learner types the confirmation phrase; the Delete
    // button stays disabled until it matches (the server checks the same phrase).
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [deleteConfirmation, setDeleteConfirmation] = useState("");
    const [deleteError, setDeleteError] = useState<string | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const deleteConfirmed = isDeleteAccountConfirmation(deleteConfirmation);

    const handleOpenDeleteDialog = () => {
        setDeleteDialogOpen(true);
        setDeleteConfirmation("");
        setDeleteError(null);
    };

    const handleCloseDeleteDialog = () => {
        setDeleteDialogOpen(false);
        setDeleteConfirmation("");
        setDeleteError(null);
    };

    const handleDeleteAccount = async () => {
        setDeleteError(null);
        if (!deleteConfirmed) {
            setDeleteError(`Type "${DELETE_ACCOUNT_CONFIRMATION_PHRASE}" to delete your account`);
            return;
        }
        setIsDeleting(true);
        try {
            await deleteAccount(deleteConfirmation);
            // Navigation to login is handled in the deleteAccount function
        } catch (err: unknown) {
            setDeleteError(err instanceof Error ? err.message : "Failed to delete account");
            setIsDeleting(false);
        }
    };

    // Hooks above, early return here: a guest has nothing on this page to change.
    if (user?.isGuest) return <GuestAccountSection onBeforeCreateAccount={onBeforeCreateAccount} />;

    return (
        <>
            {/* ── Your account (username, name, email, phone) ─────────────────── */}
            <AccountIdentitySection />

            {/* ── Change password (accounts that have one) ───────────────────── */}
            {hasPassword && (
            <SettingsSection className="account-security-page__password-section" icon="lock" title="Change Password">
                {passwordSuccess && (
                    <Alert className="account-security-page__password-success-alert" severity="success" sx={{ mt: 1.5 }}>
                        Password changed successfully!
                    </Alert>
                )}
                {passwordError && (
                    <Alert className="account-security-page__password-error-alert" severity="error" sx={{ mt: 1.5 }}>
                        {passwordError}
                    </Alert>
                )}

                <Box
                    className="account-security-page__password-form"
                    component="form"
                    onSubmit={handleSubmitPasswordChange}
                    noValidate
                >
                    <TextField
                        margin="normal"
                        required
                        fullWidth
                        name="currentPassword"
                        label="Current password"
                        type={showCurrentPassword ? "text" : "password"}
                        id="currentPassword"
                        autoComplete="current-password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        InputProps={revealAdornment(
                            showCurrentPassword,
                            () => setShowCurrentPassword(!showCurrentPassword),
                            "Show current password",
                        )}
                    />
                    <TextField
                        margin="normal"
                        required
                        fullWidth
                        name="newPassword"
                        label="New password"
                        type={showNewPassword ? "text" : "password"}
                        id="newPassword"
                        autoComplete="new-password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        InputProps={revealAdornment(
                            showNewPassword,
                            () => setShowNewPassword(!showNewPassword),
                            "Show new password",
                        )}
                    />
                    <TextField
                        margin="normal"
                        required
                        fullWidth
                        name="confirmPassword"
                        label="Confirm new password"
                        type={showConfirmPassword ? "text" : "password"}
                        id="confirmPassword"
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        InputProps={revealAdornment(
                            showConfirmPassword,
                            () => setShowConfirmPassword(!showConfirmPassword),
                            "Show confirmed password",
                        )}
                    />
                    {/* `contained` — the artboard fills this one, unlike the outlined
                        `.btn3`s around it, because it is the section's own commit. */}
                    <Button
                        className="account-security-page__password-submit-button"
                        type="submit"
                        fullWidth
                        variant="contained"
                        sx={{ mt: 1.5, borderRadius: "14px" }}
                        disabled={isSubmittingPassword}
                    >
                        {isSubmittingPassword ? "Changing..." : "Change Password"}
                    </Button>
                </Box>
            </SettingsSection>
            )}

            {/* ── Set a password (accounts without one) ──────────────────────── */}
            {!hasPassword && <SetPasswordSection />}

            {/* ── Danger zone ────────────────────────────────────────────────── */}
            <SettingsSection
                className="account-security-page__delete-section"
                icon="warning"
                title="Delete Account"
                tone="danger"
                description="This action is permanent and cannot be undone."
            >
                {/* `color="error"` rather than the theme's primary: `error.main` is
                    `COLORS.dangerInk`, which v2 sets to ink — artboard 11b's Delete is an
                    ink OUTLINE here and a solid ink pill with white text in the confirm
                    dialog below. The name keeps the intent readable. */}
                <Button
                    className="account-security-page__delete-button"
                    fullWidth
                    variant="outlined"
                    color="error"
                    onClick={handleOpenDeleteDialog}
                    sx={{ mt: 1.5 }}
                >
                    Delete My Account
                </Button>
            </SettingsSection>

            {/* Delete confirmation — the artboard's bottom-anchored `.modal .cd`, which
                is why it is `fullScreen`-width at the bottom rather than a centred MUI
                dialog: the confirm needs a thumb-reachable pair of buttons. */}
            <Dialog
                className="account-security-page__delete-dialog"
                open={deleteDialogOpen}
                onClose={handleCloseDeleteDialog}
                fullWidth
                maxWidth="sm"
                slotProps={{
                    paper: {
                        sx: {
                            margin: "18px",
                            width: "calc(100% - 36px)",
                            borderRadius: "18px",
                            backgroundColor: COLORS.white,
                        },
                    },
                }}
            >
                <DialogContent className="account-security-page__dialog-content" sx={{ padding: "20px" }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: "9px" }}>
                        <Icon name="warning" size={19} color={COLORS.dangerInk} />
                        <Typography
                            className="account-security-page__dialog-title"
                            component="h2"
                            sx={{ fontFamily: FONTS.sans, fontSize: 16, fontWeight: 700, color: COLORS.dangerInk }}
                        >
                            Delete Account
                        </Typography>
                    </Box>
                    <Typography
                        className="account-security-page__dialog-text"
                        sx={{
                            fontFamily: FONTS.sans,
                            fontSize: 12.5,
                            lineHeight: 1.5,
                            color: COLORS.iconColor,
                            marginTop: "8px",
                        }}
                    >
                        Are you sure? This action is permanent and cannot be undone.
                    </Typography>

                    {deleteError && (
                        <Alert className="account-security-page__dialog-error-alert" severity="error" sx={{ mt: 2 }}>
                            {deleteError}
                        </Alert>
                    )}

                    <Typography
                        className="account-security-page__dialog-phrase-prompt"
                        sx={{
                            fontFamily: FONTS.sans,
                            fontSize: 12.5,
                            lineHeight: 1.5,
                            color: COLORS.iconColor,
                            marginTop: "12px",
                        }}
                    >
                        To confirm, type <strong>{DELETE_ACCOUNT_CONFIRMATION_PHRASE}</strong> below.
                    </Typography>
                    {/* Plain text, not a password field: the learner should see what they typed.
                        autoCorrect/autoCapitalize off so a phone keyboard does not rewrite it. */}
                    <TextField
                        className="account-security-page__dialog-phrase-field"
                        autoFocus
                        margin="dense"
                        placeholder={DELETE_ACCOUNT_CONFIRMATION_PHRASE}
                        autoComplete="off"
                        fullWidth
                        value={deleteConfirmation}
                        onChange={(e) => setDeleteConfirmation(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter" && deleteConfirmed && !isDeleting) handleDeleteAccount();
                        }}
                        inputProps={{ autoCorrect: "off", autoCapitalize: "off", spellCheck: false }}
                    />

                    <Box sx={{ display: "flex", gap: "9px", marginTop: "13px" }}>
                        <Button
                            className="account-security-page__dialog-cancel-button"
                            variant="outlined"
                            onClick={handleCloseDeleteDialog}
                            disabled={isDeleting}
                            sx={{ flex: 1 }}
                        >
                            Cancel
                        </Button>
                        <Button
                            className="account-security-page__dialog-delete-button"
                            variant="contained"
                            color="error"
                            onClick={handleDeleteAccount}
                            disabled={isDeleting || !deleteConfirmed}
                            startIcon={isDeleting ? <CircularProgress size={16} color="inherit" /> : undefined}
                            sx={{ flex: 1, borderRadius: "14px" }}
                        >
                            {isDeleting ? "Deleting..." : "Delete"}
                        </Button>
                    </Box>
                </DialogContent>
            </Dialog>
        </>
    );
}

export default AccountSecurityBody;
