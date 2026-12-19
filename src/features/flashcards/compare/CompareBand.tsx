import { Box } from "@mui/material";
import EipBandCaret from "../FlashcardsLearnPage/EipBandCaret";
import EipBandTitle from "../FlashcardsLearnPage/EipBandTitle";
import { HEADER_BOTTOM_PAD, squeezeShift } from "../FlashcardsLearnPage/eipBandLayout";
import { EIP_PANEL_GUTTER } from "../FlashcardsLearnPage/styled";
import CompareSlots from "./CompareSlots";
import type { CompareSlot, CompareState } from "./compareState";

/**
 * CompareBand — the eip upper band's COMPARE face: the light-orange band's content
 * (docs/WORD_COMPARE_FEATURE.md § Layout). It is laid over the word face inside the
 * telescope's frame (EipUpperPanel `overlay`) and takes its height from it, so opening
 * Compare never moves the white shelf.
 *
 *   TITLE  "Compare" (maximized only), on the word face's title line
 *   ←      back to the word, pinned top-left (the word face's down key is top-right)
 *   SLOTS  the two word keycaps, taking the height of the trail row and entry header together
 *
 * No minute-points flame: dictionary flows never show one (2026-10-06), and the word face's
 * own header stays mounted underneath, so earning carries on.
 *
 * Layer: feature component (src/features/flashcards/compare). Must sit under an
 * EipPaletteProvider holding the compare palette. Depended on by: InfoCardSection.
 */
interface CompareBandProps {
    state: CompareState;
    searchSlot: CompareSlot | null;
    onSlotPress: (slot: CompareSlot) => void;
    onBack: () => void;
    showPinyinColor: boolean;
    rootRef: React.Ref<HTMLDivElement>;
}

// Clears the back arrow's tap target, on both sides so the pair stays centred.
const SLOT_ROW_PAD_X = EIP_PANEL_GUTTER + 28;

export default function CompareBand({ state, searchSlot, onSlotPress, onBack, showPinyinColor, rootRef }: CompareBandProps) {
    return (
        <Box
            ref={rootRef}
            className="compare-band"
            sx={{
                position: "absolute",
                inset: 0,
                display: "flex",
                flexDirection: "column",
                // Bottom-anchored like the word face, so the sheet's telescope reveals it the same way.
                justifyContent: "flex-end",
                overflow: "hidden",
            }}
        >
            <EipBandCaret className="compare-band__back" kind="back" label="Back to the word" onClick={onBack} />
            {/* Pinned to the frame's top instead of stacked on the keycaps: the word face's rows
                may be taller than them, and the two titles must share a line. It slides in from
                above by its own height as the sheet is pulled to max. */}
            <Box
                className="compare-band__title"
                sx={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    right: 0,
                    padding: `0 ${EIP_PANEL_GUTTER}px`,
                    transform: "translateY(calc(-100% * (1 - var(--sheet-telescope-t, 0))))",
                    transition: "transform var(--sheet-telescope-transition, 0ms) ease-out",
                }}
            >
                {/* Already pinned to the frame's top, so the overstretch does not move it. */}
                <EipBandTitle title="Compare" onBack={onBack} showFlame={false} squeezable={0} />
            </Box>
            <Box
                className="compare-band__slots"
                sx={{
                    flexShrink: 0,
                    padding: `0 ${SLOT_ROW_PAD_X}px ${HEADER_BOTTOM_PAD}px`,
                    // Pulled past max, the gap under the keycaps closes like the entry header's.
                    ...squeezeShift(HEADER_BOTTOM_PAD),
                }}
            >
                <CompareSlots state={state} searchSlot={searchSlot} onSlotPress={onSlotPress} showPinyinColor={showPinyinColor} />
            </Box>
        </Box>
    );
}
