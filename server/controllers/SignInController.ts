import { Request, Response } from 'express';
import { UserService } from '../services/UserService.js';
import { SignInService, type SignInOutcome } from '../services/auth/SignInService.js';
import { DALError } from '../types/dal.js';
import type { AuthResponse } from '../types/index.js';
import { clearAuthCookies, setAuthCookies, REFRESH_COOKIE } from './authCookies.js';
import { respondWithError } from './httpErrors.js';
import { isFeatureEnabled } from '../contracts/featureFlags.js';
import { DELETE_ACCOUNT_CONFIRMATION_PHRASE, isDeleteAccountConfirmation } from '../contracts/wire.js';

/**
 * SignInController — HTTP for the identifier-first sign-in and the account-channel settings
 * (docs/LOGIN_REWORK.md § 4, routes in server/routes/authRoutes.ts):
 *
 *   POST /api/auth/email/sendCode        { email, purpose: 'sign-in' | 'reset' }
 *   POST /api/auth/email/verifyCode      { email, code }            → signed-in | sign-up
 *   POST /api/auth/password/signIn       { email | phone, password } → signed-in
 *   POST /api/auth/password/reset        { email, code, newPassword } → signed-in
 *   POST /api/auth/password/resetWithPhone { idToken, newPassword } → signed-in
 *   POST /api/auth/phone/verify          { idToken }                → signed-in | sign-up
 *   POST /api/auth/guest                 { tz? }  (docs/GUEST_MODE.md)
 *   POST /api/auth/signUp                { signUpTicket, username, name?, password?, gender?, birthDate?, tz? }
 *   GET  /api/auth/usernameAvailable     ?username=
 *   GET  /api/auth/methods               → which sign-in methods this server can run
 *   (verificationCodes flag OFF only — authRoutes.ts mounts these INSTEAD of the code routes)
 *   POST /api/auth/email/startSignUp     { email }                  → sign-up (unverified ticket)
 *   POST /api/auth/email/change          { email, stepUpToken }     → user (saved unverified)
 *   (dev only, DevConsolePhoneVerifier)
 *   POST /api/auth/phone/devSendCode     { phone }                  → code printed to the backend log
 *   POST /api/auth/phone/devConfirmCode  { phone, code }            → { idToken }
 *   (authenticated)
 *   POST /api/auth/stepUp/sendCode       {}                         → code to the account's email
 *   POST /api/auth/stepUp/verify         { password } | { code } | { phoneIdToken } → { stepUpToken }
 *   POST /api/auth/email/startChange     { email, stepUpToken }
 *   POST /api/auth/email/confirmChange   { email, code }            → user
 *   POST /api/auth/phone/change          { idToken, stepUpToken }   → user
 *   POST /api/auth/password/set          { newPassword, stepUpToken } → user (accounts with no password)
 *   PUT  /api/users/username             { username }               → user
 *   PUT  /api/users/name                 { name }                   → user
 *   DELETE /api/auth/deleteAccount       { confirmation: "Please delete my account" }
 *
 * Every response that signs someone in sets the cookies here (authCookies.ts) and returns
 * `{ status: 'signed-in', user, token }`; a sign-up continuation returns
 * `{ status: 'sign-up', signUpTicket, suggestedUsername, channel }`.
 *
 * Layer: controller. Logic lives in SignInService / UserService.
 */
export class SignInController {
  constructor(
    private readonly signInService: SignInService,
    private readonly userService: UserService,
  ) {}


  // ── Route handlers: each runs its Impl and maps errors (httpErrors.ts) ─────────
  methods = (req: Request, res: Response): Promise<void> => this.run(req, res, this.methodsImpl);
  sendEmailCode = (req: Request, res: Response): Promise<void> => this.run(req, res, this.sendEmailCodeImpl);
  verifyEmailCode = (req: Request, res: Response): Promise<void> => this.run(req, res, this.verifyEmailCodeImpl);
  passwordSignIn = (req: Request, res: Response): Promise<void> => this.run(req, res, this.passwordSignInImpl);
  resetPassword = (req: Request, res: Response): Promise<void> => this.run(req, res, this.resetPasswordImpl);
  resetPasswordWithPhone = (req: Request, res: Response): Promise<void> => this.run(req, res, this.resetPasswordWithPhoneImpl);
  setPassword = (req: Request, res: Response): Promise<void> => this.run(req, res, this.setPasswordImpl);
  phoneVerify = (req: Request, res: Response): Promise<void> => this.run(req, res, this.phoneVerifyImpl);
  devSendPhoneCode = (req: Request, res: Response): Promise<void> => this.run(req, res, this.devSendPhoneCodeImpl);
  devConfirmPhoneCode = (req: Request, res: Response): Promise<void> => this.run(req, res, this.devConfirmPhoneCodeImpl);
  startUnverifiedSignUp = (req: Request, res: Response): Promise<void> => this.run(req, res, this.startUnverifiedSignUpImpl);
  changeEmailUnverified = (req: Request, res: Response): Promise<void> => this.run(req, res, this.changeEmailUnverifiedImpl);
  signUp = (req: Request, res: Response): Promise<void> => this.run(req, res, this.signUpImpl);
  startGuest = (req: Request, res: Response): Promise<void> => this.run(req, res, this.startGuestImpl);
  usernameAvailable = (req: Request, res: Response): Promise<void> => this.run(req, res, this.usernameAvailableImpl);
  sendStepUpCode = (req: Request, res: Response): Promise<void> => this.run(req, res, this.sendStepUpCodeImpl);
  verifyStepUp = (req: Request, res: Response): Promise<void> => this.run(req, res, this.verifyStepUpImpl);
  startEmailChange = (req: Request, res: Response): Promise<void> => this.run(req, res, this.startEmailChangeImpl);
  confirmEmailChange = (req: Request, res: Response): Promise<void> => this.run(req, res, this.confirmEmailChangeImpl);
  changePhone = (req: Request, res: Response): Promise<void> => this.run(req, res, this.changePhoneImpl);
  changeUsername = (req: Request, res: Response): Promise<void> => this.run(req, res, this.changeUsernameImpl);
  changeName = (req: Request, res: Response): Promise<void> => this.run(req, res, this.changeNameImpl);
  deleteAccount = (req: Request, res: Response): Promise<void> => this.run(req, res, this.deleteAccountImpl);

  /** Run a handler, turning anything it throws into the app's JSON error response. */
  private async run(req: Request, res: Response, impl: (req: Request, res: Response) => Promise<void>): Promise<void> {
    try {
      await impl.call(this, req, res);
    } catch (error) {
      respondWithError(res, error, 'SignInController');
    }
  }

  private userIdOf(req: Request): string {
    const userId = (req as any).user?.userId as string | undefined;
    if (!userId) throw new DALError('User not authenticated', 'ERR_NOT_AUTHENTICATED', 401);
    return userId;
  }

  /**
   * Issue the refresh token, set both cookies, and send the signed-in body. Every sign-in on
   * this controller passes through here, so it is also where a guest session this device held
   * is retired when a DIFFERENT account signs in (docs/GUEST_MODE.md). A guest finishing its
   * own account (signUp) or resuming itself (guest) is the same id and is left alone.
   */
  private async sendSignedIn(req: Request, res: Response, auth: AuthResponse): Promise<void> {
    await this.userService.retireGuestLeftBehind(req.cookies?.[REFRESH_COOKIE], auth.user.id);
    const refresh = await this.userService.issueRefreshToken(auth.user.id, req.headers['user-agent'] ?? null);
    setAuthCookies(res, auth.token, refresh);
    res.json({ status: 'signed-in', user: auth.user, token: auth.token });
  }

  private async sendOutcome(req: Request, res: Response, outcome: SignInOutcome): Promise<void> {
    if (outcome.status === 'signed-in') {
      await this.sendSignedIn(req, res, outcome.auth);
      return;
    }
    res.json(outcome);
  }

  private async methodsImpl(_req: Request, res: Response): Promise<void> {
    // Phone sign-in is code-only, so it is off with the verificationCodes flag.
    res.json({ email: true, phone: isFeatureEnabled('verificationCodes') && this.signInService.phoneConfigured });
  }

  private async startUnverifiedSignUpImpl(req: Request, res: Response): Promise<void> {
    res.json(await this.signInService.startUnverifiedSignUp(req.body?.email));
  }

  private async changeEmailUnverifiedImpl(req: Request, res: Response): Promise<void> {
    const { email, stepUpToken } = req.body ?? {};
    res.json(await this.signInService.changeEmailUnverified(this.userIdOf(req), email, stepUpToken));
  }

  private async sendEmailCodeImpl(req: Request, res: Response): Promise<void> {
    const { email, purpose } = req.body ?? {};
    const kind = purpose === 'reset' ? 'reset' : 'sign-in';
    res.json(await this.signInService.sendEmailCode(email, kind));
  }

  private async verifyEmailCodeImpl(req: Request, res: Response): Promise<void> {
    const { email, code } = req.body ?? {};
    await this.sendOutcome(req, res, await this.signInService.redeemSignInCode(email, code));
  }

  private async passwordSignInImpl(req: Request, res: Response): Promise<void> {
    const { email, phone, password } = req.body ?? {};
    await this.sendSignedIn(req, res, await this.signInService.passwordSignIn({ email, phone }, password));
  }

  private async resetPasswordWithPhoneImpl(req: Request, res: Response): Promise<void> {
    const { idToken, newPassword } = req.body ?? {};
    await this.sendSignedIn(req, res, await this.signInService.resetPasswordWithPhone(idToken, newPassword));
  }

  private async setPasswordImpl(req: Request, res: Response): Promise<void> {
    const { newPassword, stepUpToken } = req.body ?? {};
    res.json(await this.signInService.setPassword(this.userIdOf(req), newPassword, stepUpToken));
  }

  private async resetPasswordImpl(req: Request, res: Response): Promise<void> {
    const { email, code, newPassword } = req.body ?? {};
    await this.sendSignedIn(req, res, await this.signInService.resetPassword(email, code, newPassword));
  }

  private async phoneVerifyImpl(req: Request, res: Response): Promise<void> {
    const { idToken } = req.body ?? {};
    await this.sendOutcome(req, res, await this.signInService.phoneSignIn(idToken));
  }

  private async devSendPhoneCodeImpl(req: Request, res: Response): Promise<void> {
    this.signInService.sendDevPhoneCode(req.body?.phone);
    res.json({ sent: true });
  }

  private async devConfirmPhoneCodeImpl(req: Request, res: Response): Promise<void> {
    const { phone, code } = req.body ?? {};
    res.json(this.signInService.confirmDevPhoneCode(phone, code));
  }

  /**
   * POST /api/auth/guest { tz? } — the login screen's "Continue as guest" (docs/GUEST_MODE.md).
   * A device that already holds a live guest session gets THAT guest back (its presented
   * refresh token is swapped for the fresh one sendSignedIn issues); otherwise a new guest.
   */
  private async startGuestImpl(req: Request, res: Response): Promise<void> {
    const rawRefresh = req.cookies?.[REFRESH_COOKIE];
    const existingGuestId = await this.userService.liveGuestIdForRefreshToken(rawRefresh);
    const auth = await this.signInService.startGuest(existingGuestId, req.body?.tz);
    if (existingGuestId) await this.userService.revokeRefreshToken(rawRefresh);
    await this.sendSignedIn(req, res, auth);
  }

  private async signUpImpl(req: Request, res: Response): Promise<void> {
    const { signUpTicket, username, name, password, gender, birthDate, tz } = req.body ?? {};
    // A sign-up from a guest session finishes THAT guest's account in place (docs/GUEST_MODE.md):
    // the refresh cookie (scoped to /api/auth, so it rides this request) names the guest. The
    // access token is not used: it lives 15 minutes, and the details form can outlast it.
    const guestId = await this.userService.liveGuestIdForRefreshToken(req.cookies?.[REFRESH_COOKIE]);
    const auth = await this.signInService.completeSignUp({
      signUpTicket,
      username,
      name,
      password,
      gender,
      birthDate,
      timezone: tz,
    }, guestId);
    await this.sendSignedIn(req, res, auth);
  }

  /** Live check for the username field. Usernames are public, so this leaks nothing. */
  private async usernameAvailableImpl(req: Request, res: Response): Promise<void> {
    const raw = typeof req.query.username === 'string' ? req.query.username : '';
    const viewerId = (req as any).user?.userId as string | undefined;
    try {
      const username = await this.userService.assertUsernameAvailable(raw, viewerId);
      res.json({ available: true, username });
    } catch (e) {
      if (e instanceof DALError && (e.statusCode === 400 || e.statusCode === 409)) {
        res.json({ available: false, problem: e.message });
        return;
      }
      throw e;
    }
  }

  private async sendStepUpCodeImpl(req: Request, res: Response): Promise<void> {
    res.json(await this.signInService.sendStepUpCode(this.userIdOf(req)));
  }

  private async verifyStepUpImpl(req: Request, res: Response): Promise<void> {
    const { password, code, phoneIdToken } = req.body ?? {};
    const proof =
      typeof password === 'string' ? { password }
      : typeof code === 'string' ? { code }
      : { phoneIdToken: String(phoneIdToken ?? '') };
    const stepUpToken = await this.signInService.verifyStepUp(this.userIdOf(req), proof);
    res.json({ stepUpToken });
  }

  private async startEmailChangeImpl(req: Request, res: Response): Promise<void> {
    const { email, stepUpToken } = req.body ?? {};
    res.json(await this.signInService.startEmailChange(this.userIdOf(req), email, stepUpToken));
  }

  private async confirmEmailChangeImpl(req: Request, res: Response): Promise<void> {
    const { email, code } = req.body ?? {};
    res.json(await this.signInService.confirmEmailChange(this.userIdOf(req), email, code));
  }

  private async changePhoneImpl(req: Request, res: Response): Promise<void> {
    const { idToken, stepUpToken } = req.body ?? {};
    res.json(await this.signInService.changePhone(this.userIdOf(req), idToken, stepUpToken));
  }

  private async changeUsernameImpl(req: Request, res: Response): Promise<void> {
    res.json(await this.userService.changeUsername(this.userIdOf(req), req.body?.username));
  }

  private async changeNameImpl(req: Request, res: Response): Promise<void> {
    const name = req.body?.name;
    res.json(await this.userService.changeName(this.userIdOf(req), typeof name === 'string' ? name : null));
  }

  /**
   * DELETE /api/auth/deleteAccount { confirmation } — the learner typed
   * DELETE_ACCOUNT_CONFIRMATION_PHRASE ("Please delete my account"). No password or step-up
   * (owner, 2026-12-14): the signed-in session is the credential, and the typed phrase is the
   * guard against an accidental delete. Checked BEFORE anything is touched.
   */
  private async deleteAccountImpl(req: Request, res: Response): Promise<void> {
    const userId = this.userIdOf(req);
    if (!isDeleteAccountConfirmation(req.body?.confirmation)) {
      throw new DALError(
        `Type "${DELETE_ACCOUNT_CONFIRMATION_PHRASE}" to delete your account`,
        'ERR_DELETE_CONFIRMATION_REQUIRED',
        400,
      );
    }
    await this.userService.deleteUser(userId);
    // ON DELETE CASCADE removed the account's refresh_tokens rows with it.
    clearAuthCookies(res);
    res.json({ message: 'Account deleted successfully' });
  }
}
