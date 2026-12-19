import { COLORS } from "../../theme/colors";

/**
 * The login screen's sky colour (main's day sky, from the colour framework): its background
 * (src/pages/LoginPage.tsx), painted while the still scene's chunk loads. It must equal
 * `launchLook().world.sky` (src/features/deckTower/launch/launchLook.ts) so nothing visibly
 * changes when the scene lands. Guarded by
 * src/features/deckTower/launch/__tests__/launchLook.test.ts. (It was the boot cover's colour
 * too until 2026-12-14; the cover now paints the true sky, launch/bootSky.ts.)
 *
 * Layer: shared UI constant. Docs: docs/LOGIN_REWORK.md § 1, docs/LAUNCH_SCREEN.md.
 */
export const BOOT_COVER_GROUND = COLORS.skyClear;

/**
 * The boot cover's ground on a launch onto the HOME (SkyBootCover.tsx, App.tsx → `BOOT_SKY`): the home stage's space at launch — main's
 * night sky under clear weather, `phaseSky(worldsUnderWeather(weatherDaySky(null)).core,
 * "night")` (src/features/deckTower/timeOfDay.ts), i.e. the colour framework's `skyClear` turned
 * by td's NIGHT_SKY. A literal because computing it needs the iso kit, which must stay out of
 * the main chunk. The home's landing pan opens on empty space of exactly this colour, so the
 * quiet cover leaves without a visible change. Guarded by
 * src/features/deckTower/launch/__tests__/launchLook.test.ts.
 *
 * Docs: docs/LAUNCH_SCREEN.md § "The sky cover".
 */
export const HOME_COVER_GROUND = "#16395f";

/**
 * THE PRE-PAINT. index.html's inline script makes the same call as `launchOpensOnHome`
 * (src/features/deckTower/home/homeLaunch.ts) before any JS bundle has loaded, and on a launch
 * onto the home sets this attribute on <html>. index.html's own <style> then paints the page
 * HOME_COVER_GROUND, so the sky is the first thing on screen rather than a white page while the
 * main chunk downloads (owner, 2026-12-14: "load the sky first"). The cover, drawn by the
 * main chunk, lands on that colour and adds the stars. Other launches get no pre-paint: their
 * sky depends on the hour and the weather, which the inline script would have to recompute.
 *
 * The inline script duplicates the decision (it cannot import), so
 * src/components/bootCover/__tests__/bootSkyPrepaint.test.ts runs it against the same storage
 * the module reads and fails if the two disagree, or if its colour drifts from HOME_COVER_GROUND.
 */
export const BOOT_SKY_ATTR = "data-boot-sky";

/**
 * Drop the pre-paint once the boot cover has gone (BootCoverProvider), so the page's own
 * grounds (CssBaseline's paper, the desktop backdrop around the phone card) take over again.
 */
export function clearBootSky(): void {
    document.documentElement.removeAttribute(BOOT_SKY_ATTR);
}
