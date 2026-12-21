/**
 * Smoke flow 1 — sign in and land on the Deck Tower (docs/WEBKIT_SMOKE_TESTS.md).
 * Covers: src/pages/LoginPage.tsx (+ pages/login/IdentifierStep, PasswordSignInForm),
 * the refresh-cookie session, and the first paint of src/features/deckTower/DeckTowerPage.tsx.
 */
import { expect, test } from '@playwright/test';
import { expectDeckTower, logIn } from './helpers';

test('signs in with email + password and lands on the Deck Tower', async ({ page }) => {
  await logIn(page);
  await expectDeckTower(page);
  // The footer is mounted with the Flashcards tab lit (src/components/MobileFooter.tsx).
  await expect(page.locator('.mobile-footer-item--deck.mobile-footer-item--active')).toBeVisible();

  // The session survives a reload: WebKit's cookie handling of the HttpOnly refresh
  // token is exactly what differs between engines (docs/TOKEN_EXPIRATION_IMPLEMENTATION.md).
  await page.reload();
  await expectDeckTower(page);
});
