/**
 * index.html's sky pre-paint duplicates launchOpensOnHome's decision (it runs before any
 * bundle, so it cannot import it). This runs the inline script against the same storage the
 * modules read and fails if the two disagree, or if its colour drifts from HOME_COVER_GROUND.
 *
 * Covers: index.html (#boot-sky-script, #boot-sky-style), src/components/bootCover/bootCoverGround.ts
 * (HOME_COVER_GROUND, BOOT_SKY_ATTR), src/features/deckTower/home/homeLaunch.ts (homeShowsFor),
 * src/utils/cachedUser.ts, src/utils/savedMasteredCount.ts, src/utils/homeShownAt.ts.
 * Docs: docs/LAUNCH_SCREEN.md § "The quiet cover (a launch onto the home)".
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BOOT_SKY_ATTR, HOME_COVER_GROUND } from "../bootCoverGround";
import { readCachedUser, writeCachedUser } from "../../../utils/cachedUser";
import { saveHomeMasteredCount } from "../../../utils/savedMasteredCount";
import { HOME_COOLDOWN_MS, saveHomeShownAt } from "../../../utils/homeShownAt";
import { homeShowsFor } from "../../../features/deckTower/home/homeLaunch";
import type { User } from "../../../types";

const HTML = readFileSync(resolve(__dirname, "../../../../index.html"), "utf8");
const SCRIPT = /<script id="boot-sky-script">([\s\S]*?)<\/script>/.exec(HTML)?.[1] ?? "";
const STYLE = /<style id="boot-sky-style">([\s\S]*?)<\/style>/.exec(HTML)?.[1] ?? "";

/** A Map-backed Storage, installed as the global the modules read. */
function memoryStorage(): Storage {
    const m = new Map<string, string>();
    return {
        get length() { return m.size; },
        clear: () => m.clear(),
        getItem: (k) => (m.has(k) ? m.get(k)! : null),
        key: (i) => [...m.keys()][i] ?? null,
        removeItem: (k) => void m.delete(k),
        setItem: (k, v) => void m.set(k, String(v)),
    };
}

let storage: Storage;
beforeEach(() => {
    storage = memoryStorage();
    (globalThis as { localStorage?: Storage }).localStorage = storage;
});
afterEach(() => {
    delete (globalThis as { localStorage?: Storage }).localStorage;
});

/** Run the inline script with `pathname`; returns the attribute it set on <html>, if any. */
function runPrepaint(pathname: string): string | null {
    const attrs = new Map<string, string>();
    const document = { documentElement: { setAttribute: (k: string, v: string) => attrs.set(k, v) } };
    new Function("location", "localStorage", "document", SCRIPT)({ pathname }, storage, document);
    return attrs.get(BOOT_SKY_ATTR) ?? null;
}

/** The bundle's own decision for a launch on `/` (launchOpensOnHome minus the URL read). */
function moduleSaysHome(): boolean {
    const cached = readCachedUser();
    return !!cached && homeShowsFor(cached.id);
}

const USER = { id: "u-1", username: "learner" } as unknown as User;

describe("index.html sky pre-paint", () => {
    it("is present and paints HOME_COVER_GROUND", () => {
        expect(SCRIPT).not.toBe("");
        expect(STYLE.toLowerCase()).toContain(`background-color: ${HOME_COVER_GROUND.toLowerCase()}`);
        expect(STYLE).toContain(`html[${BOOT_SKY_ATTR}="home"]`);
    });

    it("paints only the phone card on desktop, never the whole window", () => {
        // The whole-page rule must sit inside the mobile media query (MUI's down("md")).
        const mobile = /@media \(max-width: 899\.95px\) \{([\s\S]*?)\n {6}\}/.exec(STYLE)?.[1] ?? "";
        expect(mobile).toContain(`html[${BOOT_SKY_ATTR}="home"] body`);
        const outside = STYLE.replace(/@media[^{]*\{[\s\S]*?\n {6}\}/g, "");
        expect(outside).not.toContain("body");
        // Desktop: a box the phone card's width.
        expect(STYLE).toMatch(/@media \(min-width: 900px\)[\s\S]*::before[\s\S]*max-width: 402px/);
    });

    const cases: Array<[string, () => void]> = [
        ["nothing stored", () => {}],
        ["cached user, no saved count", () => writeCachedUser(USER)],
        ["cached user, saved count 0", () => { writeCachedUser(USER); saveHomeMasteredCount(USER.id, 0); }],
        ["cached user, saved count 12", () => { writeCachedUser(USER); saveHomeMasteredCount(USER.id, 12); }],
        ["another user's count only", () => { writeCachedUser(USER); saveHomeMasteredCount("u-2", 12); }],
        ["corrupt cached user", () => { storage.setItem("auth.cachedUser", "{"); saveHomeMasteredCount(USER.id, 12); }],
        ["cached user of another version", () => {
            storage.setItem("auth.cachedUser", JSON.stringify({ v: 2, user: USER }));
            saveHomeMasteredCount(USER.id, 12);
        }],
        ["non-integer saved count", () => { writeCachedUser(USER); storage.setItem(`deckTower.savedMasteredCountAllLanguages.${USER.id}`, "2.5"); }],
    ];
    for (const [name, seed] of cases) {
        it(`agrees with launchOpensOnHome: ${name}`, () => {
            seed();
            expect(runPrepaint("/") === "home").toBe(moduleSaysHome());
        });
    }

    // The launch cooldown (docs/HOME_SCREEN.md § "The launch cooldown"). The clock is frozen so
    // the script and the module judge the exact boundary at the same instant.
    const NOW = 1_800_000_000_000;
    const cooldownCases: Array<[string, () => void, boolean]> = [
        ["shown just now", () => saveHomeShownAt(USER.id, NOW), false],
        ["shown 1 ms inside the cooldown", () => saveHomeShownAt(USER.id, NOW - HOME_COOLDOWN_MS + 1), false],
        ["shown exactly the cooldown ago", () => saveHomeShownAt(USER.id, NOW - HOME_COOLDOWN_MS), true],
        ["stamp from the future (clock set back)", () => saveHomeShownAt(USER.id, NOW + 1000), true],
        ["corrupt stamp", () => storage.setItem(`deckTower.homeShownAt.${USER.id}`, "soon"), true],
        ["another user's stamp", () => saveHomeShownAt("u-2", NOW), true],
    ];
    for (const [name, seed, shows] of cooldownCases) {
        it(`cooldown: ${name}`, () => {
            vi.useFakeTimers({ now: NOW });
            try {
                writeCachedUser(USER);
                saveHomeMasteredCount(USER.id, 12);
                seed();
                expect(moduleSaysHome()).toBe(shows);
                expect(runPrepaint("/") === "home").toBe(shows);
            } finally {
                vi.useRealTimers();
            }
        });
    }

    it("never paints off `/`", () => {
        writeCachedUser(USER);
        saveHomeMasteredCount(USER.id, 12);
        expect(runPrepaint("/")).toBe("home");
        expect(runPrepaint("/login")).toBeNull();
        expect(runPrepaint("/dictionary")).toBeNull();
    });
});
