import { describe, expect, it } from "vitest";
import { launchLook } from "../launchLook";
import { BOOT_COVER_GROUND, HOME_COVER_GROUND } from "../../../../components/bootCover/bootCoverGround";
import { phaseSky } from "../../timeOfDay";
import { weatherDaySky } from "../../weatherSky";
import { worldsUnderWeather } from "../../towerWorlds";

// The main chunk paints BOOT_COVER_GROUND while the cover's scene loads; the scene then draws
// launchLook's sky over it. Equal, or the cover visibly changes colour as it lands
// (docs/LOGIN_REWORK.md § 1).
describe("launchLook", () => {
    it("paints the same sky as the boot cover's pre-load ground", () => {
        expect(launchLook().world.sky.toLowerCase()).toBe(BOOT_COVER_GROUND.toLowerCase());
    });
});

// The quiet cover (a launch onto the home) paints HOME_COVER_GROUND, then fades onto the home
// stage, whose landing pan opens on empty space in main's clear-weather night sky. Equal, or
// the hand-off visibly changes colour (docs/LAUNCH_SCREEN.md § "The quiet cover").
describe("HOME_COVER_GROUND", () => {
    it("is the home stage's opening space colour", () => {
        const space = phaseSky(worldsUnderWeather(weatherDaySky(null)).core, "night");
        expect(space.toLowerCase()).toBe(HOME_COVER_GROUND.toLowerCase());
    });
});
