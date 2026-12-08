import { ButtonBase } from "@mui/material";
import Icon from "../../../components/Icon";
import { COLORS } from "../../../theme/colors";
import { FONTS } from "../../../theme/fonts";
import { WEIGHT } from "../../../theme/scale";
import { keycapPressSx } from "../../../theme/keycapPress";
import { roundedEdgeRimLightTop } from "../../../theme/roundedEdge";
import { halfKeycapSx } from "../../../theme/halfKeycap";
import type { LearningToggleState } from "../../../hooks/useLearningToggle";
import { useEipColors } from "./useEipPalette";
import { EIP_ADD_KEY_SIZES, type EipAddKeySize } from "./eipAddKeySizes";

/**
 * EipAddKey — the Dictionary eip's "Add ⇄ Added!" Learning key (Tower Tier 2 design,
 * `.kc.add`, artboard "Dictionary · entry"), built to the design exactly. It sits in the
 * word-trail row at its right end (EipUpperPanel). Driven by `useLearningToggle`, the
 * one Learning control the eip has.
 *
 * A RAISED KEY: a solid lip under the face, no blur. Four states:
 *
 *   Add          face on a 5px `edge` lip, lifted 1px            (+  Add)
 *   Add, held    sunk 4px, no lip — the key bottoms out
 *   Added!       face on a 2px lip, sat 2px lower; green check     (✓  Added!)
 *   Added!, held sunk 4px, no lip
 *
 * The key's resting height drops by 3px once added (5px lip → 2px), so "Added!" reads as a
 * key that has been pressed and stayed down.
 *
 * `thickness="half"` (the Reader's dictionary keycap, 2026-11-27 — every Reader control is
 * a half keycap) draws it as theme/halfKeycap.ts instead: Add on a 2px lip, Added! LATCHED
 * (pressed fully down, flush) — the same "pressed and stayed down" read.
 * Width, type, icon and corner stay this key's. The eip itself keeps the full key. Still a button when added: tap = remove, no
 * confirmation (removal demotes to 'provisional'; see useLearningToggle). No glow.
 *
 * Fixed 92px width so "Add" → "Added!" never moves the trail beside it; the label is
 * centred in the space right of the icon (design `.add i{flex:1;text-align:center}`).
 * Carries the app's 1px outline (CLAUDE.md § Buttons & cards; the design's `.ol` ring) as
 * an inset shadow so it adds no width.
 *
 * Status unknown (still loading) or entry ineligible → renders nothing.
 *
 * ⚠️ COLOUR OUTSIDE THE FRAMEWORK: the check is the design's oklch(55% 0.15 155), shipped as
 * #008A48. The framework's greens are all pale grounds (grnMk #50DF5F reads as a highlighter
 * on white) and its `successInk` is ink, so no token is close. Flagged in
 * docs/EIP_SHEET_GESTURES.md § Add key.
 *
 * Layer: feature component (src/features/flashcards). Depends on: EipPaletteContext,
 * useLearningToggle. Depended on by: EipUpperPanel (hosts: EipSheet; the flp, add-only) and the Reader's
 * dictionary keycap (ReaderDocumentPage → VocabDisplayCard `renderHeaderActions`; `compact` when stacked). Docs: docs/EIP_SHEET_GESTURES.md § Add key.
 */

/** The check's green: oklch(55% 0.15 155), clamped to sRGB. */
const ADDED_CHECK = "#008A48";

// The key's sizes (regular / compact) live in eipAddKeySizes.ts, shared with the Reader's
// More Info key, which is built to the same recipe.
const KEY_SIZES = EIP_ADD_KEY_SIZES;

const stop = (e: React.SyntheticEvent) => e.stopPropagation();

const EipAddKey: React.FC<{ state: LearningToggleState; size?: EipAddKeySize; thickness?: "full" | "half" }> = ({ state, size = "regular", thickness = "full" }) => {
    const k = KEY_SIZES[size];
    const { available, inLibrary, toggle } = state;
    const colors = useEipColors();
    if (!available || inLibrary === undefined) return null;

    // The outline ring: the app's border token on the light palette, a faint white ring on the dark slate.
    const outline = colors.dark ? "rgba(255, 255, 255, 0.12)" : COLORS.border;
    const ring = `inset 0 0 0 1px ${outline}`;
    const lip = inLibrary ? k.lipAdded : k.lipAdd;
    // The hairline rounded edge (theme/roundedEdge.ts, straight-lip form) — rim light ONLY:
    // it sits under the ring (listed after it, so it shows as the 1px just inside the
    // outline). No fillet: the inset ring separates face from fillet, so the fillet's
    // face→lip blend showed as a near-white seam under the outline (2026-11-17). The ring
    // already marks the edge — the outlined-key exception in designGuidelines.md.
    const rim = roundedEdgeRimLightTop(colors.face, 1);

    return (
        <ButtonBase
            // Pressed look from the app-wide keycap delegate (keycapPressDelegate.ts) — the
            // key sits in the upper panel's drag handle, whose pointer capture steals `:active`.
            className={`eip-add-key eip-add-key--${size} ${inLibrary ? "eip-add-key--added" : "eip-add-key--add"}`}
            aria-label={inLibrary ? "Added to Learning — tap to remove" : "Add to Learning"}
            aria-pressed={inLibrary}
            // The hook flips Add ⇄ Added! at once and sends the request after paint
            // (optimistic), so the key never waits on — or is disabled by — the network.
            onClick={(e) => { stop(e); toggle(); }}
            onMouseDown={stop}
            onTouchStart={stop}
            onTouchEnd={stop}
            disableRipple
            sx={{
                boxSizing: "border-box",
                width: k.width,
                flexShrink: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-start",
                gap: `${k.gap}px`,
                padding: k.padding,
                borderRadius: `${k.radius}px`,
                backgroundColor: colors.face,
                color: colors.ink,
                fontFamily: FONTS.sans,
                fontSize: k.fontSize,
                fontWeight: WEIGHT.semibold,
                whiteSpace: "nowrap",
                // The app's raised-key press (theme/keycapPress.ts — it snaps, no easing):
                // lifted 1px at rest (an added key sits 2px LOW, as if it stayed pressed);
                // held, it jumps 4px down with the lip gone, and jumps back.
                ...(thickness === "half"
                    // The half keycap: Add raised on 2px, Added! latched (fully down, flush). Keeps this
                    // key's own corner.
                    ? halfKeycapSx({ face: colors.face, lip: colors.edge, outline, latched: inLibrary, radiusPx: k.radius })
                    : keycapPressSx({
                        restShadow: `${ring}, ${rim}, 0 ${lip}px 0 ${colors.edge}`,
                        pressedShadow: `${ring}, ${rim}`,
                        restY: inLibrary ? k.restAddedY : k.restAddY,
                        pressedY: k.sink,
                    })),
            }}
        >
            <Icon
                name={inLibrary ? "check" : "add"}
                size={k.icon}
                color={inLibrary ? ADDED_CHECK : colors.ink}
                className="eip-add-key__icon"
            />
            <span className="eip-add-key__label" style={{ flex: 1, textAlign: "center" }}>
                {inLibrary ? "Added!" : "Add"}
            </span>
        </ButtonBase>
    );
};

export default EipAddKey;
