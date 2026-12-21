// The HALF-THICKNESS KEYCAP — a raised key on a 2px lip, for dense control rows where a
// full keycap (the eip Add key's 5px lip, the Dictionary keycap's 4px) would be too heavy.
// Introduced 2026-11-27 for the Reader (owner's call: "a new half thickness keycap… style
// everything on the reader page with these").
//
// A half keycap is:
//   - a face in the caller's colour, a ROUNDED RECTANGLE (HALF_KEYCAP_RADIUS_PX), never a capsule;
//   - the app's 1px outline (CLAUDE.md § Buttons & cards) drawn as an INSET ring, so it
//     never changes the key's box;
//   - NO rounded edge — neither rim light nor fillet. An exception to the rounded-edge
//     rule (docs/designGuidelines.md § "The rounded edge" → Exceptions), owner's call
//     2026-11-27: on a 2px-lip key the rim light's pale line along the top edge read as a
//     SIDE of the key (the key looked seen from below), most of all on the night slate,
//     where it is the face mixed 45% toward white. With so shallow a lip, the top edge
//     must stay as dark as the outline so the only "side" the eye finds is the lip below;
//   - a solid HALF_KEYCAP_LIP_PX lip beneath, in the caller's lip colour;
//   - the app's snap press (theme/keycapPress.ts): held, it drops onto its lip, no easing.
//
// LATCHED: an on/off key has exactly TWO states (owner, 2026-11-27: "the pinyin phrase
// buttons should have 2 states") — OFF raised on its lip, ON pressed fully DOWN (flush,
// ring only), the beginner keyboard's switch bar (keycapStyle.ts → `latchedKeySx`).
// Holding an ON key changes nothing (it is already down); the tap that switches it off
// pops it up. (Briefly on 2026-11-27 ON rested half-way — 1px down on a 1px lip — after an
// ON key was reported edgeless; the real cause was MUI's hover `box-shadow: none`, fixed by
// the guard below, so the half position went again.)
//
// ⚠️ THE LIP PAINTS OUTSIDE THE KEY'S BOX (it's a box-shadow). A key inside an `overflow`
// or `clip-path` box needs HALF_KEYCAP_LIP_PX of room below it, or it looks flat.
//
// Layer: theme (pure sx builder; no state, no DOM).
// Colours come from the caller's face + lip + outline, so nothing here leaves the colour
// framework.
// Read by: src/reading/readerStyles.ts → `readerKeySx` (every Reader pill / icon key),
// src/reading/ReaderMoreInfoKey.tsx → `ReaderKeycapButton`,
// src/features/flashcards/FlashcardsLearnPage/EipAddKey.tsx (`thickness="half"`, the Reader's rdb).
// src/features/flashcards/FlashcardsLearnPage/WritingSourceWords.tsx → `WritingCardKey` (the writing flp card's tool row: Clear, Undo, assist, "Used in").
// src/games/memory-map/MemoryMapLengthFilter.tsx (Memory Map's latching 1–4 length keys).
// Docs: docs/designGuidelines.md § "The half keycap"; docs/USER_DOCUMENT_FEATURE_SUMMARY.md § Look.

import { keycapPressSx } from "./keycapPress";

/** The half keycap's lip, px — half the Dictionary keycap's 4px. */
export const HALF_KEYCAP_LIP_PX = 2;

/** The half keycap's corner radius, px — the keycap family's rounded rectangle, sized for a ~30px key. */
export const HALF_KEYCAP_RADIUS_PX = 10;

export interface HalfKeycapOptions {
    /** The key's face colour. */
    face: string;
    /** The lip's colour (darker than the face). */
    lip: string;
    /** The 1px outline ring's colour. */
    outline: string;
    /** ON for an on/off key: rests fully down, flush (see header). */
    latched?: boolean;
    /** Override the corner radius, px (default HALF_KEYCAP_RADIUS_PX). */
    radiusPx?: number;
}

/**
 * `sx` for a half keycap: face, radius, outline ring + lip, and the snap press. Spread
 * into the control's own `sx`; it sets `border: none` (the ring replaces any border) and
 * `transition: none` (the press must snap).
 */
export function halfKeycapSx({ face, lip, outline, latched = false, radiusPx = HALF_KEYCAP_RADIUS_PX }: HalfKeycapOptions) {
    // The outline ring alone — no rim light (see the header's NO rounded edge).
    const flush = `inset 0 0 0 1px ${outline}`;
    // Raised: the ring on a 2px lip. Latched: already down, so the ring alone. Held, either
    // bottoms out flush.
    const restShadow = latched ? flush : `${flush}, 0 ${HALF_KEYCAP_LIP_PX}px 0 ${lip}`;
    return {
        border: "none",
        borderRadius: `${radiusPx}px`,
        backgroundColor: face,
        // ⚠️ MUI BUTTON GUARD. The app theme sets `disableElevation: true` on every MuiButton
        // (contexts/ThemeContext.tsx), and that adds `box-shadow: none` on `:hover`,
        // `.Mui-focusVisible` and `.Mui-disabled`. The ring and lip ARE box-shadows, so a
        // hovered key went flat — and on a touch screen `:hover` sticks to the last-tapped
        // element until the next tap elsewhere, so a tapped Pinyin key stayed edgeless
        // (owner's report, 2026-11-27). Re-state the resting shadow for those states. It is
        // listed BEFORE the press entries on purpose: same specificity, so the later
        // `:active` / KEYCAP_PRESSED_CLASS rules still win while the key is held. Its own
        // key (a selector list) so a caller's `"&:hover"` can never overwrite it.
        "&:hover, &.Mui-focusVisible, &.Mui-disabled": { boxShadow: restShadow },
        ...keycapPressSx({
            restShadow,
            pressedShadow: flush,
            restY: latched ? HALF_KEYCAP_LIP_PX : 0,
            pressedY: HALF_KEYCAP_LIP_PX,
        }),
    } as const;
}
