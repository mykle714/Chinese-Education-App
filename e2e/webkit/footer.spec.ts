/**
 * Smoke flow 3 — the footer tabs each respond, and the Menu popover opens
 * (docs/WEBKIT_SMOKE_TESTS.md; docs/UX_AND_NAVIGATION.md for the tab structure).
 * Covers: src/components/MobileFooter.tsx (`baseTabs`), the Coming-soon bubble
 * (src/components/comingSoon/ComingSoonBubble.tsx), and
 * src/components/menuPopover/MenuPopover.tsx.
 */
import { expect, test } from '@playwright/test';
import { expectDeckTower, logIn } from './helpers';

test('footer tabs respond and the Menu popover opens', async ({ page }) => {
  await logIn(page);
  await expectDeckTower(page);

  // Dictionary → navigates to /dictionary and lights its tab.
  await page.locator('.mobile-footer-item--dictionary').click();
  await expect(page).toHaveURL(/\/dictionary$/);
  await expect(page.locator('.mobile-footer-item--dictionary.mobile-footer-item--active')).toBeVisible();

  // Lessons → not built yet: a "Coming soon!" bubble, no navigation (`comingSoon: true`).
  await page.locator('.mobile-footer-item--lessons').click();
  await expect(page.locator('.mobile-footer__coming-soon-bubble')).toBeVisible();
  await expect(page).toHaveURL(/\/dictionary$/);

  // Flashcards → back to the Deck Tower.
  await page.locator('.mobile-footer-item--deck').click();
  await expectDeckTower(page);

  // Menu → raises the popover (role="menu", aria-label "Menu") instead of navigating.
  await page.locator('.mobile-footer-item--menu').click();
  const menu = page.getByRole('menu', { name: 'Menu' });
  await expect(menu).toBeVisible();
  await expect(menu.getByRole('menuitem').first()).toBeVisible();
  await expect(page).toHaveURL(/\/$/);

  // Tapping the scrim closes it again.
  await page.locator('.menu-popover__scrim').click({ position: { x: 10, y: 10 } });
  await expect(menu).toBeHidden();
});
