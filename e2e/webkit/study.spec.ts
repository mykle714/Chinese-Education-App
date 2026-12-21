/**
 * Smoke flow 2 — open the flashcard study session (flp) from the tower and mark one card
 * (docs/WEBKIT_SMOKE_TESTS.md). The flp runs in place inside the Deck Tower
 * (docs/DECK_TOWER.md; src/features/flashcards/FlashcardsLearnPage/). Writes ONE real mark
 * for the test user on the dev DB per run.
 */
import { expect, test, type Page } from '@playwright/test';
import { expectDeckTower, logIn } from './helpers';

/** Tap the Learning tower (DeckTowerPage → onStackTap) and wait for the dealt front card. */
async function openStudySession(page: Page) {
  const tower = page.getByRole('button', { name: 'Start studying' }).filter({ visible: true }).first();
  // `force`: the tower never holds still (idle sway, the pawn walking past), so Playwright's
  // "stable" actionability check never passes. The tap itself is an ordinary click.
  await tower.click({ force: true });
  // The studied session layer (DeckTowerPage → study-layer--studied) takes input once the
  // camera dive has landed; its card frame (FlashCardSection) holds the front card.
  const layer = page.locator('.deck-tower-page__study-layer--studied');
  const frame = layer.locator('.mobile-demo-card-frame');
  await expect(frame).toBeVisible();
  // The layer is painted during the dive but takes input only once the camera is down
  // (`pointerEvents: study.phase === "studying" ? "auto" : "none"`). A tap before that is
  // silently dropped, and the following swipe then lands on an unflipped card.
  await expect.poll(() => layer.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe('auto');
  return frame;
}

/**
 * Swipe the front card right (= Correct) with a mouse drag. useCardDrag listens to mouse
 * as well as touch; Playwright's WebKit can only synthesise touch TAPS, not touch moves, so
 * the swipe is a mouse drag. A card must be FLIPPED before it can be dragged
 * (useCardDrag → begin: `canDrag = hasFlippedRef.current`), so tap it first.
 */
async function swipeFrontCardRight(page: Page, frame: ReturnType<Page['locator']>) {
  const box = await frame.boundingBox();
  if (!box) throw new Error('flp card frame has no box');
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.click(x, y); // flip
  // Past the flip lock (taps are swallowed while the flip animates; drags are allowed, but
  // waiting keeps the test independent of that rule).
  await page.waitForTimeout(1200);
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let step = 1; step <= 12; step++) {
    await page.mouse.move(x + step * 25, y);
    await page.waitForTimeout(16);
  }
  await page.mouse.up();
}

test('opens the flp from the tower and marks one card', async ({ page }) => {
  await logIn(page);
  await expectDeckTower(page);

  const frame = await openStudySession(page);
  // Up to three flip-and-swipe attempts. A lost first tap (the card was still settling)
  // turns the swipe into a refused drag on an unflipped card; the next attempt's tap then
  // flips it. A tap on an already-flipped card only shakes it, so retrying is harmless.
  let res = null;
  for (let attempt = 0; attempt < 3 && !res; attempt++) {
    const markResponse = page
      .waitForResponse((r) => r.url().includes('/api/flashcards/mark') && r.request().method() === 'POST', {
        timeout: 8_000,
      })
      .catch(() => null);
    await swipeFrontCardRight(page, frame);
    res = await markResponse;
  }
  if (!res) throw new Error('no POST /api/flashcards/mark after three flip-and-swipe attempts');
  expect(res.status()).toBe(200);
  // A mark inside the card's cooldown is accepted but not recorded (`suppressed: true`,
  // docs/FLASHCARD_REVIEW_HISTORY_IMPLEMENTATION.md). Either way the round trip worked,
  // which is what this smoke test is for.
  const body = await res.json();
  expect(body).toBeTruthy();
});

/**
 * KNOWN WEBKIT BUG (found by this suite, 2026-12-20) — expected to fail until fixed.
 * src/services/tts/CloudTTSProvider.ts → SILENT_MP3, the silent clip the TTS provider plays
 * inside a gesture to unlock audio on iOS, is malformed base64: 329 characters, one more
 * than a valid length (329 % 4 === 1). Spec-strict decoders refuse it — WebKit's (console:
 * "Data URL decoding failed"), and Node's fetch — so on WebKit the unlock play() can never
 * succeed. Dropping the stray last character decodes to the same 246-byte MP3. When the
 * constant is fixed this test starts passing and Playwright reports it as an unexpected
 * pass: delete the `test.fail` line then.
 */
test('a study session logs no data-URL decode errors', async ({ page }) => {
  test.fail(true, 'CloudTTSProvider.SILENT_MP3 is malformed base64 (see comment above)');
  const decodeErrors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error' && msg.text().includes('Data URL decoding failed')) decodeErrors.push(msg.text());
  });
  await logIn(page);
  await expectDeckTower(page);
  const frame = await openStudySession(page);
  // The unlock fires on the first gesture inside the session: tap to flip.
  const box = await frame.boundingBox();
  if (box) await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(1500);
  expect(decodeErrors).toEqual([]);
});
