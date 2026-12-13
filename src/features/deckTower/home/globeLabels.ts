import { mixHex } from "../iso";
import { COLORS } from "../../../theme/colors";
import { FONTS } from "../../../theme/fonts";
import { SIZE, WEIGHT } from "../../../theme/scale";
import { RIM_LIGHT_PX, RIM_LIGHT_WHITE_PCT } from "../../../theme/roundedEdge";
import type { GlobeLabel } from "./globeData";
import type { Mat3 } from "./globeGeometry";

/**
 * globeLabels — the home globe's place names (docs/HOME_SCREEN.md § "The globe" → "Labels";
 * owner, 2026-12-13: "major cities and major countries labels", English, major only, cities as
 * "tiny iso tags", then red pins — below).
 *
 * TWO MARKS:
 *  - CITY: a red PUSH PIN stuck in the city (owner, 2026-12-13: "3D labels that hover above the
 *    city and point down to it" … "the red pin trope" … "the push pins. the red circle with a
 *    line"): a flat red ball head (`ISO.pinHead`) with one soft glint up-left on a plain ink
 *    line, the needle, whose point is on the city (owner: "redder … make the stem a simple
 *    line"), and an ink glaze where the point meets the ground. The name floats beside the head on a flat paper
 *    label (`ISO.paper`, the rounded edge's rim light, no wall — it replaced a keycap-like tag),
 *    in the plate print (`TOWER_PLATE_PRINT`: UI sans, bold, upper-case, tracked) — the city,
 *    then its country on a second line in the same print at TAG_COUNTRY_INK_OPACITY (owner:
 *    "can the countries be on the second line?"); the head sits level with the city line — its glaze
 *    shadow cast down-right like every shadow under td's upper-left light.
 *  - COUNTRY: plain tracked capitals in the info-type face (`FONTS.label`), ink at
 *    COUNTRY_INK_OPACITY, printed flat on the land.
 *
 * SPRITES: every label is drawn ONCE into its own small canvas (`buildLabelSprites`, per colour
 * set, device-pixel ratio and font load) and each frame only copies the sprites (`drawImage`), so
 * the labels cost one image copy each per frame however elaborate the tag. Text is tracked by
 * hand, glyph by glyph: canvas `letterSpacing` is missing from older WebKit (iOS).
 *
 * PLACEMENT (`drawLabels`): labels are UPRIGHT on the screen (never rotated or squashed with
 * the surface, so they stay legible), pinned at their place. Whether a label shows is DECIDED
 * ONCE, when it comes onto the screen (over the horizon or in at an edge), and kept until it
 * leaves (owner, 2026-12-13: "if it's shown, it should stay shown. we need to determine if we
 * want to show it before rendering it"; a per-frame greedy pass had labels fading in and out as
 * they slid across). The decision looks AHEAD along the spin (`LabelSpin`): the newcomer shows
 * only if, at every step of its path while it stays on screen, it clears every label already
 * shown — no box overlap (LABEL_GAP_PX) and, city to city, no pins closer than
 * CITY_PIN_SPACING_PX. So two shown labels never collide, and a hidden one stays hidden for the
 * whole pass. Newcomers in the same frame are decided in priority order (globeData →
 * `buildLabels`: cities, then countries, each by rank). The one fade left is toward the horizon
 * (HORIZON_FADE), where the surface turns away: a label rises over it rather than popping.
 *
 * Layer: feature page logic (src/features/deckTower/home). Pure canvas drawing, no React.
 * Used by HomeGlobe.tsx. Docs: docs/HOME_SCREEN.md § "The globe" → "Labels".
 */

/** The city label's print size, px (SIZE.micro, 11px — the app's smallest type token). */
const TAG_FONT_PX = parseFloat(SIZE.micro) * 16;
/** The label's print tracking, em (TOWER_PLATE_PRINT's 0.08em). */
const TAG_TRACKING_EM = 0.08;
/** The paper label's padding round the print, px, its height, px, and corner radius, px. */
const TAG_PAD_X_PX = 5;
const TAG_HEIGHT_PX = 16;
const TAG_RADIUS_PX = 4;
/** How far the floating paper label's glaze shadow falls down-right of it (upper-left light), px. */
const TAG_SHADOW_PX = 2;
/** How far the country's line sits below the city's, px (baseline to baseline; the label grows
 *  by it), and the country's ink opacity (the same softened ink as the country names on the map). */
const TAG_COUNTRY_LINE_PX = 12;
const TAG_COUNTRY_INK_OPACITY = 0.5;
/** The gap between the pin's head and the paper label beside it, px. */
const TAG_GAP_PX = 3;
/** The push pin's round head, radius px. */
const PIN_HEAD_R_PX = 5;
/** The glint on the head: a tilted ellipse up-left of centre, radii px, and how much white is
 *  mixed into the head's red for it (the reference's soft highlight, not a white spot). */
const PIN_GLINT_RX_PX = 2.2;
const PIN_GLINT_RY_PX = 1.3;
const PIN_GLINT_WHITE = 0.3;
/** The needle: one plain ink line (owner: "just make the stem a simple line"), its width, px,
 *  and its length from the head's bottom to the point, px. */
const PIN_NEEDLE_W_PX = 1.25;
const PIN_NEEDLE_PX = 11;
/** The glaze where the point meets the ground: an ellipse, radii px, nudged down-right. */
const PIN_GROUND_RX_PX = 3.5;
const PIN_GROUND_RY_PX = 1.5;

/** The country name's size, px (SIZE.caption, 12px), tracking, em, and ink opacity. */
const COUNTRY_FONT_PX = parseFloat(SIZE.caption) * 16;
const COUNTRY_TRACKING_EM = 0.22;
const COUNTRY_INK_OPACITY = 0.5;

/** Space kept clear round every placed label's box, px. */
const LABEL_GAP_PX = 4;
/**
 * The least SCREEN distance between two placed cities' pins, px (owner, 2026-12-13: "there are
 * still way too many cities being shown at once"). The bag's great-circle separations
 * (globeCityBag.ts) could not do this alone: toward the horizon the surface foreshortens, so
 * 7° there is a few dozen px, and the always-shown and island cities are never thinned against
 * each other. Measured over every preset orbit (12 draws, a 390 px screen): cities on screen
 * per frame avg 3.8 / p90 7 / max 11 with no spacing → 1.5 / 3 / 5 at 160 px (measured with
 * the older per-frame placement). The city already shown keeps its spot; a newcomer that would
 * come within this of it stays hidden for its pass. Countries are not spaced.
 */
const CITY_PIN_SPACING_PX = 160;
/** The look-ahead's step and reach along the spin, radians: 0.5° is ≤ ~8 px of travel on a
 *  phone, and 100° covers a label's whole pass, from the horizon to off the bottom. */
const LOOKAHEAD_STEP_RAD = (0.5 * Math.PI) / 180;
const LOOKAHEAD_STEPS = 200;
/**
 * The horizon fade, as depths (the cosine of a place's angle from the view's centre): a label is
 * gone at or under the first, fully shown at or over the second.
 */
const HORIZON_FADE: readonly [number, number] = [0.12, 0.3];

/** The labels' colours under the hour's wash (HomeGlobe → `GlobeColours`). */
export interface LabelColours {
    /** The city label's paper, and the print/country ink. */
    paper: string;
    ink: string;
    /** The push pin's head (`ISO.pinHead`); its needle is `ink`. */
    pinHead: string;
    /** The glaze's opacity (iso/light.ts → SHADOW_GLAZE_OPACITY). */
    glazeOpacity: number;
}

/** One label's prerendered image and where its pin sits inside it (CSS px). */
export interface LabelSprite {
    image: HTMLCanvasElement;
    width: number;
    height: number;
    anchorX: number;
    anchorY: number;
}

const tagFont = () => `${WEIGHT.bold} ${TAG_FONT_PX}px ${FONTS.sans}`;
const countryFont = () => `${WEIGHT.semibold} ${COUNTRY_FONT_PX}px ${FONTS.label}`;

/** The fonts the sprites need, as CSS font shorthands (HomeGlobe waits on `document.fonts.load`). */
export const LABEL_FONTS = [tagFont(), countryFont()];

/** The width of `text` drawn with `tracking` px after every glyph but the last. */
function trackedWidth(ctx: CanvasRenderingContext2D, text: string, tracking: number): number {
    const glyphs = [...text];
    return glyphs.reduce((w, g) => w + ctx.measureText(g).width, 0) + tracking * Math.max(0, glyphs.length - 1);
}

/** Draws `text` from `x` (left) on the alphabetic baseline `y`, tracked by hand (see the header). */
function fillTracked(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, tracking: number) {
    let at = x;
    for (const g of text) {
        ctx.fillText(g, at, y);
        at += ctx.measureText(g).width + tracking;
    }
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
}

/** A new canvas `w` × `h` CSS px at `dpr`, its context scaled to CSS px. */
function spriteCanvas(w: number, h: number, dpr: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
    const image = document.createElement("canvas");
    image.width = Math.ceil(w * dpr);
    image.height = Math.ceil(h * dpr);
    const ctx = image.getContext("2d");
    if (!ctx) throw new Error("globeLabels: no 2d context");
    ctx.scale(dpr, dpr);
    return [image, ctx];
}

/** A city's push pin, its point on the city, and its name on paper beside the head (see the header). */
function citySprite(label: GlobeLabel, c: LabelColours, dpr: number, measure: CanvasRenderingContext2D): LabelSprite {
    const print = label.text.toUpperCase();
    const countryPrint = label.country?.toUpperCase();
    measure.font = tagFont();
    const tracking = TAG_FONT_PX * TAG_TRACKING_EM;
    const cityW = trackedWidth(measure, print, tracking);
    const printW = countryPrint ? Math.max(cityW, trackedWidth(measure, countryPrint, tracking)) : cityW;
    const faceW = Math.ceil(printW + 2 * TAG_PAD_X_PX);
    // The label: one line, or two with the country under the city (it grows downward, so the
    // head stays level with the city line).
    const tagH = countryPrint ? TAG_HEIGHT_PX + TAG_COUNTRY_LINE_PX : TAG_HEIGHT_PX;
    // The head's centre: inset so the head (and the label's first line, centred on it) fit the
    // sprite. The point is straight below it, at the head's bottom plus the needle.
    const hx = PIN_HEAD_R_PX + 1;
    const hy = Math.max(PIN_HEAD_R_PX + 1, TAG_HEIGHT_PX / 2);
    const anchorX = hx;
    const anchorY = hy + PIN_HEAD_R_PX + PIN_NEEDLE_PX;
    const tagX = hx + PIN_HEAD_R_PX + TAG_GAP_PX;
    const tagY = hy - TAG_HEIGHT_PX / 2;
    const width = Math.ceil(tagX + faceW + TAG_SHADOW_PX);
    const height = Math.ceil(Math.max(anchorY + PIN_GROUND_RY_PX + 2, tagY + tagH + TAG_SHADOW_PX));
    const [image, ctx] = spriteCanvas(width, height, dpr);

    // The glazes: where the point meets the ground, and the floating label's, cast down-right.
    ctx.fillStyle = c.ink;
    ctx.globalAlpha = c.glazeOpacity;
    ctx.beginPath();
    ctx.ellipse(anchorX + 1, anchorY + 0.5, PIN_GROUND_RX_PX, PIN_GROUND_RY_PX, 0, 0, 2 * Math.PI);
    ctx.fill();
    roundRect(ctx, tagX + TAG_SHADOW_PX, tagY + TAG_SHADOW_PX, faceW, tagH, TAG_RADIUS_PX);
    ctx.fill();
    ctx.globalAlpha = 1;
    // The needle: a plain ink line from the head's centre (hidden under the head) to the point.
    ctx.strokeStyle = c.ink;
    ctx.lineWidth = PIN_NEEDLE_W_PX;
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(hx, anchorY);
    ctx.stroke();
    // The head: a flat red ball with one soft glint up-left (the light's side).
    ctx.fillStyle = c.pinHead;
    ctx.beginPath();
    ctx.arc(hx, hy, PIN_HEAD_R_PX, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillStyle = mixHex(c.pinHead, COLORS.white, PIN_GLINT_WHITE);
    ctx.beginPath();
    ctx.ellipse(hx - 1.6, hy - 1.8, PIN_GLINT_RX_PX, PIN_GLINT_RY_PX, -Math.PI / 4, 0, 2 * Math.PI);
    ctx.fill();
    // The paper label: a flat card floating level with the head (no wall), the rounded edge's
    // rim light along its top (theme/roundedEdge.ts), then the print centred on it.
    ctx.fillStyle = c.paper;
    roundRect(ctx, tagX, tagY, faceW, tagH, TAG_RADIUS_PX);
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = mixHex(c.paper, COLORS.white, RIM_LIGHT_WHITE_PCT / 100);
    ctx.fillRect(tagX, tagY, faceW, RIM_LIGHT_PX);
    ctx.restore();
    ctx.font = tagFont();
    ctx.fillStyle = c.ink;
    ctx.textBaseline = "alphabetic";
    const capH = ctx.measureText("H").actualBoundingBoxAscent;
    const baseline = Math.round(tagY + TAG_HEIGHT_PX / 2 + capH / 2);
    fillTracked(ctx, print, tagX + TAG_PAD_X_PX, baseline, tracking);
    // The country on the line under the city, in the same print, its ink softened.
    if (countryPrint) {
        ctx.globalAlpha = TAG_COUNTRY_INK_OPACITY;
        fillTracked(ctx, countryPrint, tagX + TAG_PAD_X_PX, baseline + TAG_COUNTRY_LINE_PX, tracking);
        ctx.globalAlpha = 1;
    }
    return { image, width, height, anchorX, anchorY };
}

/** A country's name, centred on its pin (see the header). */
function countrySprite(text: string, c: LabelColours, dpr: number, measure: CanvasRenderingContext2D): LabelSprite {
    const print = text.toUpperCase();
    measure.font = countryFont();
    const tracking = COUNTRY_FONT_PX * COUNTRY_TRACKING_EM;
    const width = Math.ceil(trackedWidth(measure, print, tracking)) + 2;
    const height = Math.ceil(COUNTRY_FONT_PX * 1.2);
    const [image, ctx] = spriteCanvas(width, height, dpr);
    ctx.font = countryFont();
    ctx.fillStyle = c.ink;
    ctx.globalAlpha = COUNTRY_INK_OPACITY;
    const capH = ctx.measureText("H").actualBoundingBoxAscent;
    fillTracked(ctx, print, 1, Math.round(height / 2 + capH / 2), tracking);
    return { image, width, height, anchorX: width / 2, anchorY: height / 2 };
}

/** Every label's sprite, in `labels` order. Rebuild when the colours, the dpr or the fonts change. */
export function buildLabelSprites(labels: GlobeLabel[], colours: LabelColours, dpr: number): LabelSprite[] {
    const [, measure] = spriteCanvas(1, 1, 1);
    return labels.map((l) => (l.kind === "city" ? citySprite(l, colours, dpr, measure) : countrySprite(l.text, colours, dpr, measure)));
}

/** Where the globe sits on the screen (HomeGlobe's layout), for pinning. */
export interface LabelFrame {
    cx: number;
    cy: number;
    radiusPx: number;
    squash: number;
    /** The canvas, CSS px. */
    width: number;
    height: number;
}

/** Each label's decision (`LabelDecisions`): not yet decided (off screen), shown, or hidden for this pass. */
const UNDECIDED = 0;
const SHOWN = 1;
const HIDDEN = -1;
/** Per-label decisions, kept across frames by the caller (one Int8Array entry per label). */
export type LabelDecisions = Int8Array;

/** The spin the look-ahead follows: the current angle and the rotation at any angle
 *  (globeGeometry.ts → globeRotation for the session's orbit). Null: the globe holds still. */
export interface LabelSpin {
    angle: number;
    rotationAt: (angle: number) => Mat3;
}

/** A label's place on screen under one rotation: its box grown by LABEL_GAP_PX, its pin, and
 *  its depth; null when it is not on screen (under the horizon fade's floor or off the canvas). */
interface Placement {
    box: [number, number, number, number];
    pinX: number;
    pinY: number;
    depth: number;
}

function placeAt(at: GlobeLabel["at"], s: LabelSprite | undefined, f: Mat3, frame: LabelFrame): Placement | null {
    if (!s) return null;
    const depth = f[0][0] * at[0] + f[0][1] * at[1] + f[0][2] * at[2];
    if (depth <= HORIZON_FADE[0]) return null;
    const pinX = frame.cx + frame.radiusPx * (f[1][0] * at[0] + f[1][1] * at[1] + f[1][2] * at[2]);
    const pinY = frame.cy - frame.radiusPx * frame.squash * (f[2][0] * at[0] + f[2][1] * at[1] + f[2][2] * at[2]);
    const x = pinX - s.anchorX;
    const y = pinY - s.anchorY;
    const box: Placement["box"] = [x - LABEL_GAP_PX, y - LABEL_GAP_PX, x + s.width + LABEL_GAP_PX, y + s.height + LABEL_GAP_PX];
    if (box[2] <= 0 || box[0] >= frame.width || box[3] <= 0 || box[1] >= frame.height) return null;
    return { box, pinX, pinY, depth };
}

/** Whether two placed labels collide: their boxes overlap, or both are cities and their pins
 *  are closer than CITY_PIN_SPACING_PX. */
function collide(a: Placement, aCity: boolean, b: Placement, bCity: boolean): boolean {
    if (a.box[0] < b.box[2] && a.box[2] > b.box[0] && a.box[1] < b.box[3] && a.box[3] > b.box[1]) return true;
    return aCity && bCity && (a.pinX - b.pinX) ** 2 + (a.pinY - b.pinY) ** 2 < CITY_PIN_SPACING_PX ** 2;
}

/**
 * Decides and draws the labels for rotation `f` (see the header), in SCREEN px (the caller sets
 * the transform to plain dpr). `decisions` holds each label's decision across frames; `spin`
 * lets a newcomer's decision look ahead along its path (null: a still globe, decided as it is).
 */
export function drawLabels(
    ctx: CanvasRenderingContext2D,
    labels: GlobeLabel[],
    sprites: LabelSprite[],
    decisions: LabelDecisions,
    f: Mat3,
    frame: LabelFrame,
    spin: LabelSpin | null,
    dpr: number
) {
    const now = labels.map((l, i) => placeAt(l.at, sprites[i], f, frame));
    const shown: number[] = [];
    for (let i = 0; i < labels.length; i++) {
        if (!now[i]) decisions[i] = UNDECIDED; // off screen: decided afresh on its next pass
        else if (decisions[i] === SHOWN) shown.push(i);
    }
    // The look-ahead's rotations, built on first need and shared by this frame's newcomers.
    const ahead: Mat3[] = [f];
    const rotationAhead = (k: number) => (ahead[k] ??= spin!.rotationAt(spin!.angle + k * LOOKAHEAD_STEP_RAD));
    const steps = spin ? LOOKAHEAD_STEPS : 0;
    const fits = (i: number): boolean => {
        const iCity = labels[i].kind === "city";
        for (let k = 0; k <= steps; k++) {
            const fk = rotationAhead(k);
            const mine = k === 0 ? now[i] : placeAt(labels[i].at, sprites[i], fk, frame);
            if (!mine) break; // it has left the screen: no more of its pass to check
            for (const j of shown) {
                const theirs = k === 0 ? now[j] : placeAt(labels[j].at, sprites[j], fk, frame);
                if (theirs && collide(mine, iCity, theirs, labels[j].kind === "city")) return false;
            }
        }
        return true;
    };
    for (let i = 0; i < labels.length; i++) {
        if (!now[i] || decisions[i] !== UNDECIDED) continue;
        decisions[i] = fits(i) ? SHOWN : HIDDEN;
        if (decisions[i] === SHOWN) shown.push(i);
    }
    for (let i = 0; i < labels.length; i++) {
        const p = now[i];
        const s = sprites[i];
        if (decisions[i] !== SHOWN || !p || !s) continue;
        const t = Math.min(1, Math.max(0, (p.depth - HORIZON_FADE[0]) / (HORIZON_FADE[1] - HORIZON_FADE[0])));
        const alpha = t * t * (3 - 2 * t); // smoothstep
        if (alpha <= 0.01) continue;
        ctx.globalAlpha = alpha;
        // Snapped to the device pixel grid, so the print stays crisp.
        const x = p.box[0] + LABEL_GAP_PX;
        const y = p.box[1] + LABEL_GAP_PX;
        ctx.drawImage(s.image, Math.round(x * dpr) / dpr, Math.round(y * dpr) / dpr, s.width, s.height);
    }
    ctx.globalAlpha = 1;
}
