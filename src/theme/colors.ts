// Central color palette — the single source of truth for every color in the app.
//
// ⚠️ SHELF SYSTEM v2 — the "highlighter palette" (docs/SHELF_REDESIGN.md § A1b).
// The palette is the design's `shelf-system-v2.css`. v1 gave each hue TWO members, a
// pastel surface and a dark INK (`--redA` …). v2 drops the ink tier entirely — text,
// icons, borders and the four semantic roles (danger / success / info / warn) are all
// `--ink` now — and gives each hue FOUR FILL tiers instead:
//
//   {hue}      SURFACE  large fills: cards, sheets, centers, panels
//   {hue}M     MID      mid-size fills: menu tiles, bento, spines, rows, pills,
//                       avatars, bubbles, a game's whole-screen ground
//                       (the design's `--{hue}K` is an alias of M and is not repeated)
//   {hue}Mk    MARK     fluorescent: dictionary keys, mastery cells, mini-card bars
//   {hue}Tint  TINT     near-white second tone: a game's HUD/timer strip, zone rows
//
// Colour, in v2, never carries text: every one of these is a GROUND that ink sits on.
//
// ⚠️ HOW "ship hex" IS DONE IN v2 — PER-CHANNEL CLIP, NOT GAMUT-MAP (a reversal of v1).
// Most v2 values sit OUTSIDE sRGB (and many outside Display-P3 too). The design preview
// shows them the way the browser draws an out-of-gamut oklch(): each sRGB channel is
// clamped independently. That clamp is lossy on hue, but it is what keeps the tiers
// apart — hue-preserving gamut-mapping (the v1 rule) collapses red/org/blu/pur
// Surface ≈ Mid ≈ Mark into one pastel (redMk would be #FFC8C5 against red #FFD1D3).
// The user ruled (2026-09-23) that the app matches the design PREVIEW, so every value
// below is the clamped sRGB rendering of the oklch noted beside it; `clipped` marks the
// ones where the clamp did anything. Re-derive with `oklch_to_hex` in
// docs/SHELF_REDESIGN.md § A1 (the per-channel one, NOT `gamut_map`).
//
// WHY HEX AND NOT `oklch()`: MUI's `alpha()` cannot parse an `oklch()` string and
// throws. Author in oklch, ship hex.
//
// Progress-category (bucket) colors also exist as CATEGORY_COLORS / BAND_MARK in
// utils/categoryColors.ts — use those when the color is chosen *by a card's category*.
//
// ⚠️ THIS FILE IMPORTS NOTHING. It is the palette's root: `utils/categoryColors.ts`
// derives its category and collection colours FROM the ramp below, so the dependency
// runs one way. (It once imported CATEGORY_COLORS back, which made the two modules a
// cycle that evaluated half the palette as `undefined` at startup.) The surfaces the
// `*Main` aliases share with the ramp are hoisted as constants for the same reason.
const RED_SURFACE = "#FFC9CD";   // oklch(90% 0.08    15) clipped — --red  — Unfamiliar
const YEL_SURFACE = "#FFEAAA";   // oklch(94% 0.085   92) clipped — --yel  — Target (v2: was org)
const GRN_SURFACE = "#C2F8CC";   // oklch(93% 0.08   150)         — --grn  — Comfortable
const BLU_SURFACE = "#C3E1FF";   // oklch(91% 0.09   264) clipped — --blu  — Mastered

/** --ink. Every text, icon and border in v2, and every semantic role. */
const INK = "#17161A";

export const COLORS = {
    // ── The raw ramp ──────────────────────────────────────────────
    // Named exactly as the design's CSS custom properties, so an artboard's
    // `background: var(--purM)` translates to `COLORS.purM` with no lookup table.
    // Prefer a SEMANTIC token below, or a hue KEY into RAMP, where one exists.
    //
    // grey is the achromatic rung and has only two members: `grey` (an inert filled
    // surface — tracks, empty cells) and `greyA`, a mid grey the design still keeps for
    // spent pips and the neutral bubble ring. It is the one `*A` v2 did not remove,
    // because it is a FILL (a pip), not an ink.
    grey: "#E7E7EA",     // oklch(93% 0.004 285)
    greyA: "#A4A4A9",    // oklch(72% 0.008 285)

    pur: "#EDD8FF",      // oklch(92%   0.085  300) clipped
    purM: "#F2CDFF",     // oklch(91.5% 0.1425 300) clipped
    purMk: "#E19AFF",    // oklch(83%   0.24   300) clipped — darkened 5% L, 2026-09-28
    purTint: "#F8F4FF",  // oklch(97.5% 0.018  300) clipped

    blu: BLU_SURFACE,    // oklch(91%   0.09   264) clipped
    bluM: "#A9DFFF",     // oklch(90.5% 0.145  261.5) clipped
    bluMk: "#59BFFF",    // oklch(82%   0.24   259) clipped — darkened 5% L, 2026-09-28
    bluTint: "#F0F7FF",  // oklch(97.5% 0.018  259) clipped

    red: RED_SURFACE,    // oklch(90%   0.08    15) clipped
    redM: "#FFB8BC",     // oklch(90.5% 0.14    18.5) clipped
    redMk: "#FF767D",    // oklch(83%   0.24    22) clipped — darkened 5% L, 2026-09-28
    redTint: "#FFF2F1",  // oklch(97.5% 0.018   22) clipped

    org: "#FFDEB0",      // oklch(93%   0.08    65) clipped
    orgM: "#FFD07C",     // oklch(92%   0.14    63.5) clipped
    orgMk: "#FF9800",    // oklch(83%   0.24    62) clipped — darkened 5% L, 2026-09-28
    orgTint: "#FFF4EB",  // oklch(97.5% 0.018   62) clipped

    grn: GRN_SURFACE,    // oklch(93%   0.08   150)
    grnM: "#ABF5B4",     // oklch(90.5% 0.115  147.5)
    grnMk: "#50DF5F",    // oklch(80%   0.21   145) — darkened 5% L, 2026-09-28
    grnTint: "#F0FAF0",  // oklch(97.5% 0.018  145)

    // tea has no Mark tier in the design; RAMP.tea.mark falls back to teaM.
    tea: "#B0F7F6",      // oklch(93%   0.07   195)
    teaM: "#70FAFA",     // oklch(91%   0.12   195)
    teaTint: "#EAFBFA",  // oklch(97.5% 0.018  195)
    // teaM's slab walls (2026-12-21). shadeHex darkens by HSL lightness, which on cyan
    // saturates toward neon #00FFFF instead of darkening (its walls came out #3BFCFC /
    // #05FFFF, brighter-looking than the face). These are darkened in OKLCH lightness
    // instead, so they read as the face in shade. Read by gameBreak/interimCardPlate.ts
    // → `hueTones` (Superposition's Play plate and glyph token).
    teaWallL: "#40E4E8", // oklch(84%   0.13   197)
    teaWallR: "#17D0D7", // oklch(78%   0.13   199)
    // Green plate walls, hand-tuned for the same reason as tea's: HSL-darkening grnM barely
    // darkens it (L 90.5 → 84) and pushes it neon. These sit as far below grnM as blu/red's
    // shadeHex walls sit below theirs (interimCardPlate.ts → WALL_OVERRIDES).
    grnWallL: "#85E294", // oklch(83.5% 0.14   148)
    grnWallR: "#68D07F", // oklch(77.5% 0.15   149)

    // `moss` (2026-11-22) — a leafy "nature" green, OUTSIDE the design's v2 ramp. Asked for
    // as "some nature green" for Sentence Tiles (docs/SENTENCE_TILES_GAME.md § "Pages"), its
    // only wearer. It is NOT `grn`: grn (hue 150, Comfortable's band colour) reads as cool
    // mint, and a game tinted with it would look like it shows mastery. Moss sits 15° warmer
    // (hue 135, toward yellow-green) at lower chroma, so it reads as foliage. Built on the
    // ramp's tier recipe; all four are inside sRGB.
    moss: "#D1F0C1",     // oklch(92%   0.07   135)
    mossM: "#BAE8A1",    // oklch(88%   0.105  135)
    mossMk: "#83C66C",   // oklch(76%   0.14   138)
    mossTint: "#F2FAEE", // oklch(97.5% 0.018  135)

    // `--yel` — v2 promotes it from a side hue to a BAND hue: Target is yellow now
    // (artboard 18: "Target yellow"). It also still carries Study Mix / Learning.
    yel: YEL_SURFACE,    // oklch(94%   0.085   92) clipped
    yelM: "#FFE66E",     // oklch(92.5% 0.1425  97) clipped
    // Darkened 5% L on 2026-09-28, which also made it deep enough for the mini-card's
    // 3.5px strip on the cream face — the separate `yelMkD` (#EEC900) that strip used
    // to take was retired in the same pass.
    yelMk: "#E8C800",    // oklch(83%   0.24   102) clipped — darkened 5% L, 2026-09-28
    yelTint: "#F9F7EA",  // oklch(97.5% 0.018  102)

    // ── `--{hue}Bg`, the PAGE GROUND tier — none carried today ─────
    // A muted ground a page sits on when the page itself is "in" a hue (≈ −3.5 L from the
    // surface, chroma matched perceptually to the design's `--bluBg` #C6D9EE). `grnBg`
    // (#C4E7CA) and `purBg` (#DED2F7) served the Reading / Writing Centers until they were
    // deleted 2026-11-04. Add a ground from `shelf-system-v2.css` when a page needs one.

    // ── Sky green, pinks and cornflower: single-tier colours outside the design's ramp ─
    // For the Deck Tower's reading world (green sky, pink platform) and writing world
    // (cherry-blossom sky, cornflower platform). Main's clear sky is skyClear, turned by
    // the weather (deckTower/weatherSky.ts) — src/features/deckTower/towerWorlds.ts,
    // docs/DECK_TOWER.md § Worlds. Not in RAMP:
    // they have no other tiers. Add the rest from the same recipe before using them
    // elsewhere.
    //  - grnSky (2026-10-24) replaced the lime sky `limMk` (#BEF200, oklch 89% 0.24 123),
    //    which read as neon yellow-green. It is the grn hue nudged to 150, between a
    //    surface and a mark: 83% L is close to the main world's clear sky (skyClear, 80%),
    //    and 0.15 chroma is softer than grnMk (0.21), so it reads as a fresh spring green
    //    rather than a highlighter.
    //  - pnk (2026-10-19, asked for as #FFCFFF) is the reading world's platform, on hue
    //    326 between pur and red. It started as a SURFACE (pur's own 92% / 0.085, #FFD1FF),
    //    but that sat outside sRGB (red and blue both clipped to 255) and read as a harsh,
    //    electric magenta. On 2026-11-07 it was eased to 90% / 0.060 on the same hue, a
    //    soft orchid inside the gamut.
    //  - pnkSky (2026-11-04, "cherry blossom") is the writing world's sky. It replaced
    //    the 2026-10-24 "powder pink" (#F7C6D0, oklch 87% 0.057 5), which replaced the
    //    red sky (redMk) and read as dingy: a dusty, greyish pink at a middling lightness.
    //    This one is lighter and cooler at about the same chroma, so it reads soft rather
    //    than dusty. Hue 349 still sits 23° clear of pnk (326), so the two pinks stay
    //    apart; don't turn it further toward pnk. ⚠️ At 92% L, the white page title is
    //    faint on it (1.29:1, down from 1.51:1).
    //  - bluCorn (2026-11-04) is the writing world's platform, replacing bluMk there: a
    //    pale cornflower — CSS's named `cornflowerblue` (#6495ED, 67% 0.141 261, tried
    //    first), then #7AA7F6 (73% 0.125), then #91B8FB (78% 0.105), lifted again to
    //    82% L on the same hue with chroma eased to 0.085. A violet-leaning blue still
    //    6 points below the MASTERED plate (bluM, measured 88% once clipped), so the
    //    plate still reads on it — ⚠️ don't lift it much further, or the plate blurs into it.
    bluCorn: "#A5C5FC",  // oklch(82%   0.085  261) — a very pale CSS cornflowerblue
    //  - skyClear (owner, 2026-12-18, picked in the Clear sky lab) is the main world's CLEAR
    //    day sky, the login screen's ground with it. It was the ramp's bluMk (#59BFFF, 77% L)
    //    until then; it is its own token so tuning the sky never recolours bluMk's marks (the
    //    globe's sea, card bands, paper rules, selection outlines). The most chroma sRGB holds
    //    at 80% L on hue 244. Its first value that day (#86D2FF, 83% L, hue 236) leaned cyan
    //    and read as tropical water; don't turn it back toward 236.
    skyClear: "#7EC6FF", // oklch(80%   0.110  244)
    grnSky: "#78E292",   // oklch(83%   0.15   150)
    pnk: "#F4D1F4",      // oklch(90%   0.060  326) — soft orchid, in gamut (was #FFD1FF, 2026-11-07)
    pnkSky: "#FFD8EA",   // oklch(92%   0.049  349) clipped

    // ── Hi-viz: a prop colour, not a surface ─────────────────────────────
    // hiViz (2026-11-08) is the flp hint pawn's night-time safety vest
    // (features/flashcards/FlashcardsLearnPage/hintPawn/HintPawn.tsx, docs/HINT_PAWN.md
    // § "Night vest"). Deliberately the neon yellow-green the lime sky `limMk` was cut for
    // reading as (above): on a ~20 px vest that IS the point. In gamut. Use it for nothing
    // that has to sit calmly on a page.
    hiViz: "#D3EE2B",    // oklch(90%   0.20   118)

    // ── `--gld`, the action metal ─────────────────────────────────
    // A saturated gold, the one ramp member that is NOT a pale ground. The arena flow
    // (docs/ARENA_FEATURE.md) needs a single page-level ACTION that is unmistakably the
    // one thing to tap, and a FROZEN, finished board; both wanted a metal, and every
    // other hue on that page is spoken for (green promotion, red demotion, org "you").
    //
    // ⚠️ IT BREAKS THE LIGHTNESS BANDS ON PURPOSE: 82%, not 90–94%. That is what makes it
    // read as an action instead of a surface. Do not "correct" it — a pale gold is `yel`.
    // v2 removed its ink (`--gldA`): text on gold is `--ink`, like everywhere else.
    gld: "#FFB100",      // oklch(82%   0.19    78) clipped — the action's ground
    gldTint: "#F8D9AA",  // oklch(90%   0.07    78) — the same action, disabled
    // The locked board's frame: an antique gold a step duller than the button, so a
    // finished week reads as metal rather than as something to tap.
    gldFrame: "#E0A82F", // oklch(76.5% 0.144   82) — `--gldFrame`

    // ── Surfaces ──────────────────────────────────────────────────
    // The app runs on ONE light palette during the redesign (decision D4); the
    // Dark theme in ThemeContext is not derived yet.
    background: "#FBFAF8",       // --paper — the app's ground. Warm, not neutral grey.
    header: "#F2F2F4",           // --header — unchanged; the design uses this exact value
    white: "#FFFFFF",            // --white — cards, rows, sheets sit ON the paper ground
    card: "#E7E7EA",             // --grey — inert filled surfaces (tracks, empty cells)
    // THE CARD FACE. Every flashcard face, mini card and card preview that has no
    // per-card `cardColor` override lands here, via the light theme's
    // `flashcard.flashCard` (ThemeContext). It is the design's own card fill: the
    // artboards paint `.hero` (the full flashcard face) AND `.mgrid .mcd` (frame 17's
    // mini card previews) with this exact value, so the big face and its thumbnails are
    // literally the same surface — which is the point of frame 17's caption, "the
    // preview is literally the card".
    //
    // Warm cream, not the grey it used to be (`COLORS.card`, #E7E7EA). The ground the
    // app runs on is warm (`--paper` #FBFAF8) and a neutral grey card sitting on it read
    // as slightly dead — and it also made the fie's `auto` swatch indistinguishable from
    // its explicit `grey` swatch in the light theme, which is the one place those two are
    // supposed to differ.
    cardFace: "#FBF7EC",         // the design's `.hero` / `.mgrid .mcd` fill
    // A SECOND, DEEPER beige. NOT the card face — the artboards use it for the base
    // `.mcd` before `.mgrid` overrides it, and the app uses it for eip/info panels and a
    // couple of hub tiles. Named for its colour rather than its role because it has no
    // single role; `cardFace` above is the one with a role.
    cardBeige: "#F5EBE0",        // the design's bare `.mcd` fill
    // The flashcard's SHADED wall: `cardBeige` darkened one iso step (= the Deck Tower's
    // `shadeHex(cardBeige, 0.07)`, frozen here as a literal so shared chrome can use it
    // without importing the iso framework). The card stock's right wall in the tower
    // (ISO.card.right) and the lip under the tower page's slab footer (MobileFooter
    // `slab` style). Docs: docs/DECK_TOWER.md § Footer.
    cardWall: "#EDDAC4",
    infoCard: "#F5EBE0",         // same beige — kept as a distinct token for eip surfaces
    sectionCard: "#FFFFFF",      // was a beige; the design puts sections on white over paper
    iconBg: "#E7E7EA",           // --grey — the tinted square behind a leading icon

    // ── Text (the ink ramp) ───────────────────────────────────────
    onSurface: INK,              // --ink   — primary text, and in v2 every semantic role
    textSecondary: "#6B6873",    // --muted — secondary text, subtitles
    textFaint: "#9C98A4",        // --faint — mono overlines, metadata, placeholder text
    iconColor: "#3C3A42",        // --ink2  — icons, back chevrons, secondary controls

    // ── Lines & overlays ──────────────────────────────────────────
    // Ink-tinted alphas rather than opaque greys, so a line reads the same over
    // paper, white and any pastel surface.
    border: "rgba(23, 22, 26, 0.16)",    // --line2 — outlines that must be seen (inputs, buttons)
    rowBorder: "rgba(23, 22, 26, 0.10)", // --line  — hairlines between rows
    rowHoverBg: "rgba(23, 22, 26, 0.05)", // --hover (was 0.04, off the design by 1%)
    wood: "rgba(23, 22, 26, 0.22)",      // --wood  — the shelf BOARD. Only the shelf uses this.
    // The design's `rgba(255,255,255,0.72)` — a FROSTED white chip or option sitting on
    // a hued fill (a spine's pin, a bento pin, a games-carousel option). Lets the hue
    // through faintly so the chip reads as belonging to its tile.
    frost: "rgba(255, 255, 255, 0.72)",
    scrim: "rgba(23, 22, 26, 0.28)",     // --scrim — behind sheets
    modalScrim: "rgba(23, 22, 26, 0.45)", // heavier scrim behind blocking modals
    // Heaviest — behind a focused drawing surface whose scrim covers only PART of the
    // screen (the Writing Notebook's cell editor, under a lit header + word bar). The
    // busy sheet of inked cells beneath needs more knock-back for the canvas to read as
    // the one thing in focus. Same ink as the two above.
    focusScrim: "rgba(23, 22, 26, 0.62)",

    // ── Bucket / progress-category colors ─────────────────────────
    // The SURFACE tier of each band hue. Text on one of these is always INK
    // (`COLORS.onSurface`); white on a pale ground is unreadable.
    //
    // Small band-coloured shapes (chips, pills, cells) do NOT use these: a pill takes the
    // band's MID and a mastery cell its MARK — see BAND_MID / BAND_MARK in
    // utils/categoryColors.ts.
    //
    // `*Main` is the band's surface and `*Accent` the near-white TINT at the same hue.
    // ⚠️ The names are historical: `yellowMain` WAS the orange Target pastel until v2 made
    // Target yellow, so the name is finally accurate. `yellowAccent` and the other four
    // accents also back the fie card-fill swatches, which are PINNED to their stored hexes
    // in utils/cardColor.ts rather than read from here — see that file.
    redMain: RED_SURFACE,                   // --red     — Unfamiliar
    redAccent: "#FFF2F1",                   // --redTint
    yellowMain: YEL_SURFACE,                // --yel     — Target
    yellowAccent: "#F9F7EA",                // --yelTint
    greenMain: GRN_SURFACE,                 // --grn     — Comfortable
    greenAccent: "#F0FAF0",                 // --grnTint
    blueMain: BLU_SURFACE,                  // --blu     — Mastered
    blueAccent: "#F0F7FF",                  // --bluTint
    purpleAccent: "#F8F4FF",                // --purTint
    // --tea. Claimed by the SIXTH game's hub row (Hydra Bubbles): the five accents above
    // were each already taken by a game (`GameDef.hue` is a persistent per-game colour).
    tealAccent: "#EAFBFA",                  // --teaTint

    /**
     * The inset ring every pastel-filled mark must carry, from the design's
     * `.msb .cells i`. Apply as an inset 1px box-shadow of this color (or as a plain
     * `outline`, where the shape already uses box-shadow for elevation).
     *
     * This is what makes a 1.15:1 fill legible. It is not optional decoration — see
     * the warning on the category block above.
     */
    markOutline: "rgba(23, 22, 26, 0.12)",

    // ── Highlights on a DARK ground (the design's --hlR / --hlY / --hlG / --hlB) ──
    // The pastel ramp above is tuned for the paper ground and disappears on charcoal.
    // These four are its counterpart: saturated, mid-lightness values whose only job
    // is to make a NUMBER read as a value rather than as body text when the surface
    // behind it is near-black.
    //
    // The only dark surfaces in the app are the challenge round scoreboard and the
    // running-total card on View Challenge (docs/STUDY_CHALLENGE.md § 5.5, § 6), so
    // that is where these are used — do NOT reach for them on the paper ground, where
    // they are loud and fail against the pastel ramp they are not part of.
    hlRed: "oklch(66% 0.24 25)",            // --hlR
    hlYellow: "oklch(84% 0.19 92)",         // --hlY — a per-round figure
    hlGreen: "oklch(78% 0.22 148)",         // --hlG
    hlBlue: "oklch(70% 0.19 252)",          // --hlB — the total

    // ── Semantic roles ────────────────────────────────────────────
    // v2 SETS ALL FOUR TO INK (`--danger:var(--ink);--success:var(--ink);…`), and the
    // artboards follow through: the Delete Account button is a black pill, the arena's
    // promotion banner is black. (v2's swipe hints are black too, but the flp overrides
    // them to the Mark tier — see CORRECT_LABEL in features/flashcards/constants.ts.)
    // Meaning is carried by WORDS, ICONS and position, not by hue — the palette's hues are all pale grounds now and
    // none of them can be text.
    //
    // The four tokens are KEPT as names (the design keeps `--danger` & co. too) so a
    // call site still says what the colour is FOR, and a later revision that brings one
    // back (a red danger, say) is a one-line change here rather than a 48-site hunt.
    //
    //   Is it a FILL that something else sits on top of?      -> a ramp tier
    //   Is it TEXT, an ICON, a BORDER, or a button's ground?  -> these (= ink)
    dangerInk: INK,          // --danger  — destructive actions, errors, negative deltas
    successInk: INK,         // --success — confirmations, wins, positive deltas
    infoInk: INK,            // --info    — neutral emphasis, informational chips
    warnInk: INK,            // --warn    — cautions, pending states. NOT AI provenance
                             //             (that is `aiGenerated` below).

    // ── Zone rows (Arena promotion / relegation bands) ────────────
    // Near-white tints at the green/red hues — a row that is IN the zone, as opposed
    // to the saturated `.zone` divider above it.
    zoneUpRow: "#F0FAF0",        // --grnTint
    zoneDownRow: "#FFF2F1",      // --redTint

    // ── Streak / activity ─────────────────────────────────────────
    // Deliberately OUTSIDE the ramp and unchanged by the redesign: the design's
    // `.hd .fire` specifies this exact value. The streak flame is the one place the
    // app is allowed a hue the palette does not own.
    fireActive: "#E65100",
    // The progress brackets' higher flames (user, 2026-12-10 — docs/MINUTE_POINTS_SYSTEM.md
    // § "Bracketed progress"): a day of 10–19 minutes burns light blue, 20+ purple. Outside
    // the ramp for the same reason as fireActive: the ramp's mark tones (bluMk 82% L,
    // purMk 83% L) are far paler than this orange (63% L), so a ramp flame would read as a
    // WEAKER day than the orange one it outranks. Both are matched to fireActive's weight
    // in OKLCH instead. Read only through src/minutePoints/progressBracket.ts.
    fireBlue: "#16A4E2",     // oklch(68% 0.14 235)
    firePurple: "#8C5EE8",   // oklch(60% 0.20 295)
    // The higher flames' extra tones (user, 2026-12-10: "upgrading just feels like a
    // colour palette swap"). Each bracket above orange gains a layer: blue is TWO-tone (a
    // pale hot core inside the body, with yellow welding arcs flashing off it), purple is
    // THREE-tone (a hot-pink core with a yellow heart inside it, yellow sparks arcing off
    // it, and it burns). fireSpark is the one yellow: purple's heart and sparks, blue's weld arcs. Cores are lighter than their bodies because a flame's
    // heart is its hottest part. Drawn by src/minutePoints/BracketFlame.tsx only.
    fireBlueCore: "#8FE7FD",   // oklch(88% 0.09 215)
    firePurpleCore: "#F674D0", // oklch(74% 0.19 340)
    fireSpark: "#FFD12E",      // oklch(88% 0.17  90)
    // The golden flame (40+ minutes, user 2026-12-12: "even more elaborate than the purple
    // flame"). Outside the ramp like the other flames: the ramp's golds are a pale ground
    // (`yel*`) and an ACTION metal (`gld`, the arena's one button), and a flame must not
    // borrow either meaning. Gold at fireActive's 63% L turns brown, so the body sits
    // lighter (81% L) and a bronze RIM (stroked round the silhouette) carries the edge on
    // paper, where the body alone is 1.75:1; the rim is also the figure ink beside a gold
    // flame (4.75:1 on paper). Hues sit yellow of orange (body 87°, rim 72°; user
    // 2026-12-12: "a little less orange and a little more yellow"). The core is a pale
    // butter and the heart is `white`: gold is the one flame that burns white-hot. The aura
    // is the pale glow behind it.
    fireGold: "#EFB805",       // oklch(81% 0.165 87)
    fireGoldRim: "#9A6509",    // oklch(55% 0.115 72)
    fireGoldCore: "#FFEC95",   // oklch(94% 0.11  98)
    fireGoldAura: "#F5E19C",   // oklch(91% 0.09  94)

    // ── Provenance: AI-generated content ──────────────────────────
    // ALSO deliberately outside the ramp, and its OWN token rather than an alias.
    //
    // This marks "a machine wrote this, a human has not approved it" — a provenance
    // flag, not a category, not a severity. It briefly rode `COLORS.warnInk` (--orgA
    // `#A46400`) during the redesign because both were loosely "the orange one"; that
    // was wrong twice over. `warnInk` means "caution" and is a dark gold, so the
    // treatment went muddy AND started reading as a warning about the content rather
    // than a note about where it came from.
    //
    // The value is the app's original AI-highlight orange, restored. It is oklch(78.6%
    // 0.143 54) — hue 54, which sits BETWEEN the ramp's `--red` (20) and `--org` (70)
    // on purpose. That gap is what keeps it from being confused with the Unfamiliar or
    // Target band fills when an AI-flagged surface appears next to banded content, and
    // it is why snapping it onto the hue-70 axis (which would give `#F3A744`) would be
    // a regression rather than a tidy-up.
    //
    // Used as a 1px border + an ~8% tint of itself; see theme/aiGeneratedStyling.ts,
    // which is the only place that composition is written down.
    aiGenerated: "#FF9E5A",

    // ── In-copy UI keywords ───────────────────────────────────────
    // ALSO outside the ramp (owner, 2026-11-08: "Red Salmon"). Colours the words in a
    // line of help copy that name a button the learner can press (More Info, Breakdown,
    // Compare, the header pencil), so the eye finds the control the tip is talking about. A deep
    // salmon rather than the classic #FA8072: that one is only 2.5:1 on white and faint at
    // caption size, this one is 3.4:1. Not the ramp's redMk (#FF767D), which means
    // Unfamiliar and is fainter still (2.6:1).
    //
    // Used by: src/features/flashcards/FlashcardsLearnPage/hintPawn/PawnHintBody.tsx
    // (the wrong-streak hints' {keyword} markup, docs/HINT_PAWN.md § Wrong-streak).
    keywordInk: "#E8604C",

    // ── In-copy utcm band names ───────────────────────────────────
    // ALSO outside the ramp (owner, 2026-11-21). Colours a utcm band's NAME where it is
    // written in a line of copy ("Comfortable", "Mastered"), in the band's own hue. The
    // ramp's tiers are grounds, never text: the band's Mark tier as text is too faint on a
    // white bubble (grnMk 1.8:1, bluMk 2.1:1), so each ink is its band's hue pulled down to
    // ~57% L. Same hues as BAND_HUES.Comfortable (grn 145) and .Mastered (blu 259).
    //
    // Used by: src/features/flashcards/FlashcardsLearnPage/hintPawn/PawnHintBody.tsx
    // (the `[Band]` markup → `BAND_INK`, docs/HINT_PAWN.md § Deck review).
    comfortableInk: "#1D9330",   // oklch(58% 0.17 145) — 4.0:1 on white
    masteredInk: "#3174D9",      // oklch(57% 0.17 259) — 4.6:1 on white

    // ── Sense star ────────────────────────────────────────────────
    // ALSO outside the ramp (owner, 2026-12-13: "change the sense star to a dark blue").
    // The filled star on a STARRED sense (`isStarredSense`: the default, or commonality
    // 4–5). The ramp has no dark blue (v2 tiers are grounds, never ink), and masteredInk
    // (57% L) reads as mid blue, so this is the Mastered hue pulled down to 42% L.
    //
    // Used by: src/features/flashcards/card/SensePicker.tsx (the sheet's star) and
    // src/components/senseListSegments.tsx (`senseStar`, the eip's sense list) — the two
    // surfaces star the same senses, so they wear the same colour (docs/DEFINITION_CLUSTERS.md).
    senseStarInk: "#1A469D",     // oklch(42% 0.15 262)

    // ── Notification badge ────────────────────────────────────────
    // ALSO outside the ramp (owner, 2026-11-13: "a red that more closely aligns with the
    // classic notification"). The saturated system red of an app-icon badge, under white
    // text — 3.6:1, the convention every phone badge uses; bold 10px digits carry it.
    // No ramp red is saturated enough to read as "notification" (redMk is a pastel).
    //
    // Used by: src/components/notificationBadgeFace.ts — the app's one numbered notification
    // badge (NotificationBadge, and CardShell's `pinTone="alert"` pin).
    notificationRed: "#FF3B30",
} as const;

export type ColorToken = keyof typeof COLORS;

/**
 * SPEAKER_INKS — the colours of people's names in the study group chat, one per person so they
 * can be told apart (owner, 2026-12-17; docs/STUDY_GROUPS.md § 5a). Which is whose is random
 * (src/features/studyGroups/roomFeed.ts → `inkFor`), so none carries a meaning.
 *
 * ALSO outside the ramp, whose tiers are grounds and never text. Each is a ramp hue (olive is
 * yel's, pink is pnkSky's) pulled down to about 54% L, the way `masteredInk` was, until it reads
 * as text: all are at least 4.9:1 on white, and at least 4.5:1 on `cardFace`. A room seats 6;
 * there are 8, so members who come and go rarely force one to be reused.
 */
export const SPEAKER_INKS = [
    "#C13B42", // red    — oklch(55%   0.17   22)
    "#AC5701", // orange — oklch(55%   0.136  55)
    "#807104", // olive  — oklch(54.5% 0.112 100)
    "#028321", // green  — oklch(53%   0.166 145)
    "#077D7D", // teal   — oklch(53.5% 0.09  195)
    "#2B6DD3", // blue   — oklch(55%   0.17  259)
    "#8254C4", // purple — oklch(55%   0.17  300)
    "#B23E88", // pink   — oklch(55%   0.17  345)
] as const;

/**
 * RAMP — each hue as its four v2 tiers {surface, mid, mark, tint}, rather than ~35 loose
 * tokens.
 *
 * WHY THIS EXISTS: a component that paints a hue in more than one place (a bento tile
 * and its ghost glyph, a game's ground and its HUD strip) must take all of them from
 * the SAME hue. Handing it a hue KEY instead of loose hexes makes that pairing
 * unbreakable at the call site.
 *
 *   surface  90–94%  large fills: cards, sheets, centers, panels
 *   mid      ~91%    tiles, spines, rows, pills, avatars, bubbles, a game's ground
 *   mark     80–83%  fluorescent: dictionary keys, mastery cells, mini-card bars
 *                    (the design's 84–88%, darkened 5% L app-wide on 2026-09-28)
 *   tint     97.5%   the near-white second tone (HUD strips, zone rows)
 *
 * There is NO ink member any more (v2 removed the tier): text and icons on every one
 * of these are `COLORS.onSurface`.
 *
 * Degenerate entries, because the design does not define every tier for every hue:
 * `grey` has no mid (it IS the neutral mid) and its "mark" is the mid grey `greyA`;
 * its tint is the paper `background`. `tea` has no mark, so mark = mid. `gld` is an
 * action rather than a ground and has one fill for all three; its tint is the
 * DISABLED action, not a second tone.
 *
 * See docs/SHELF_REDESIGN.md § A1b.
 */
export const RAMP = {
    grey: { surface: COLORS.grey, mid: COLORS.grey, mark: COLORS.greyA, tint: COLORS.background },
    pur: { surface: COLORS.pur, mid: COLORS.purM, mark: COLORS.purMk, tint: COLORS.purTint },
    blu: { surface: COLORS.blu, mid: COLORS.bluM, mark: COLORS.bluMk, tint: COLORS.bluTint },
    red: { surface: COLORS.red, mid: COLORS.redM, mark: COLORS.redMk, tint: COLORS.redTint },
    org: { surface: COLORS.org, mid: COLORS.orgM, mark: COLORS.orgMk, tint: COLORS.orgTint },
    grn: { surface: COLORS.grn, mid: COLORS.grnM, mark: COLORS.grnMk, tint: COLORS.grnTint },
    tea: { surface: COLORS.tea, mid: COLORS.teaM, mark: COLORS.teaM, tint: COLORS.teaTint },
    moss: { surface: COLORS.moss, mid: COLORS.mossM, mark: COLORS.mossMk, tint: COLORS.mossTint },
    yel: { surface: COLORS.yel, mid: COLORS.yelM, mark: COLORS.yelMk, tint: COLORS.yelTint },
    gld: { surface: COLORS.gld, mid: COLORS.gld, mark: COLORS.gld, tint: COLORS.gldTint },
} as const;

/** One tier of a hue — the unit a single-colour call site picks from RAMP. */
export type RampTier = keyof (typeof RAMP)["red"];

/** A hue's key in {@link RAMP} — the unit a component should take when it needs a
 *  fill and its matching ink together. */
export type RampHue = keyof typeof RAMP;
