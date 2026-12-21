/**
 * Shared steps for the WebKit smoke tests (docs/WEBKIT_SMOKE_TESTS.md).
 *
 * SELECTORS. The app gives every component a descriptive BEM class (CLAUDE.md § "User-Defined
 * Rules"), so the tests select by those classes plus roles and visible text. No
 * `data-testid` was needed. When one of these classes is renamed, the test that uses it is
 * the thing to update: each selector below names the component that owns it.
 */
import { expect, type Page } from '@playwright/test';

/**
 * The test account the flows run as: docs/TEST_USERS.md → "Large User" (52 seeded cards,
 * so the Learning tower always has cards to deal). Every dev user is `isPublic`, so no route
 * is gated away from it. The flp flow writes REAL marks to this account on the dev DB.
 */
export const TEST_USER = {
  email: process.env.E2E_EMAIL ?? 'large@test.com',
  password: process.env.E2E_PASSWORD ?? 'testing123',
};

/**
 * Log in through the real sign-in UI (src/pages/LoginPage.tsx) and wait until the app has
 * left /login. Path: step 1 shows the phone field first, so open "Other ways to sign in" →
 * "Continue with email" (IdentifierStep), type the email, Continue, then open the
 * verification window's "Sign in with password" section (PasswordSignInForm) and sign in.
 */
export async function logIn(page: Page, user = TEST_USER): Promise<void> {
  await page.goto('/login');
  // Getting to the email box is retried as a whole. On a cold load the login step can
  // REMOUNT after first paint (seen in WebKit: "Continue with email" visible, then detached
  // and the disclosure folded shut again — most likely the auth bootstrap's failed refresh
  // re-rendering the tree), and a click can land before React has attached its handler.
  // Each attempt opens the disclosure only while it is shut, so a late-opening one is never
  // toggled closed, and short timeouts keep a lost attempt from eating the test's budget.
  const emailInput = page.locator('.login-identifier-step__email input');
  const useEmail = page.locator('.login-identifier-step__use-email');
  await expect(async () => {
    if (await emailInput.isVisible()) return;
    if (!(await useEmail.isVisible())) {
      await page.getByText('Other ways to sign in').click({ timeout: 2_000 });
    }
    await useEmail.click({ timeout: 2_000 });
    await expect(emailInput).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 30_000 });
  await emailInput.fill(user.email);
  await page.locator('.login-identifier-step__email-continue').click();
  await page.getByText('Sign in with password').click();
  await page.locator('.login-password-form__password input').fill(user.password);
  await page.locator('.login-password-form__sign-in').click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'));
}

/**
 * The Deck Tower (`/`, src/features/deckTower/DeckTowerPage.tsx) is up and its Learning
 * tower is tappable: the standing stack is a `role="button"` named "Start studying"
 * (DeckTowerPlatform → stackTapLabel) once its count has loaded.
 */
export async function expectDeckTower(page: Page): Promise<void> {
  await expect(page).toHaveURL(/\/$/);
  const tower = page.getByRole('button', { name: 'Start studying' }).first();
  // A COLD start on `/` (a reload, a fresh launch) opens td's home screen first
  // (docs/HOME_SCREEN.md): the globe, with a "Swipe down to enter" hint
  // (src/features/deckTower/home/HomeEnterHint.tsx) whose tap also enters the tower.
  // Arriving from /login skips it. Accept either, and step through the home screen.
  const enterHint = page.locator('.home-enter-hint');
  await expect(tower.or(enterHint).first()).toBeAttached();
  if (await enterHint.isVisible()) await enterHint.click({ force: true });
  await expect(page.locator('.deck-tower-page')).toBeVisible();
  await expect(tower).toBeAttached();
}
