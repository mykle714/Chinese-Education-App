import { forwardRef, useImperativeHandle, useRef } from "react";
import { Box } from "@mui/material";
import type { useDrag } from "@use-gesture/react";
import { SPEAKER_BUTTON_SIZE } from "../../../components/SpeakerButton";
import type { SheetTelescopeHandle } from "../../../components/sheet/SheetPanel";
import EipBandCaret from "./EipBandCaret";
import EipBandTitle from "./EipBandTitle";
import { EIP_PANEL_GUTTER as PANEL_GUTTER } from "./styled";
import {
    COMPARE_CENTER,
    HEADER_BOTTOM_PAD,
    HEADER_GAP,
    SPEAKER_CENTER,
    TRAIL_LEFT,
    TRAIL_ROW_GAP,
    TRAIL_ROW_HEIGHT,
    TRAIL_ROW_SLACK,
    TRAIL_TOP_PAD,
    squeezeShift,
    trailRightMargin,
} from "./eipBandLayout";

/**
 * EipUpperPanel — the eip's UPPER panel (Tower Tier 2 design): the tinted band above the
 * white tab shelf. Three rows, top to bottom:
 *
 *   TITLE  "More Info" · flame                  (a real leaf PageHeader; maximized only)
 *   TRAIL  speaker · compare · the word trail · [Add key]
 *   HEADER the entry header (headword tile, gloss, sense chip) (`.ehd`)
 *
 * These are the band's WORD FACE. While Compare is open (docs/WORD_COMPARE_FEATURE.md) the
 * host lays the compare face over it (`overlay`, compare/CompareBand) and hides this one
 * (`faceHidden`); this face keeps setting the band's height. Shared geometry: eipBandLayout.ts.
 *
 * It is SheetPanel's TELESCOPE (SheetTelescopeHandle; docs/EIP_SHEET_GESTURES.md
 * § Telescope): the frame is a clipping box whose height SheetPanel writes from the sheet's
 * own height — 0 → the trail+header height as the sheet opens, then on up to include the
 * title row as the sheet is pulled to max. The content is bottom-anchored (flex-end), so a
 * short frame shows the header first and growing reveals the rows above it. The TITLE row
 * is `extra`: the part only a maximized sheet shows.
 *
 * CLOSE IS THE WHITE PanelDownKey in the TOP-RIGHT corner (2026-12-18; a bare caret top-left
 * before). It closes the whole panel (SheetPanel's `dismiss` — it does NOT pop a word; tapping
 * an earlier crumb does that). THERE IS ONE at every height, and it belongs to the panel
 * rather than to a row: it is pinned to the frame, so it rides the top of the panel up the
 * screen. Below the open height it is LEFT BEHIND (2026-11-14): it lifts by
 * `--sheet-telescope-clip` to stay on the trail row's line and is clipped away with that row
 * as the panel minimizes. Its offset from the frame's top eases from the trail row's line to
 * the page header's line over the travel that reveals the title (`--sheet-telescope-t`,
 * written by SheetPanel's writeTelescope). The rows only keep room for it: the trail row a
 * right margin (`trailRightMargin`), the title row a hidden key, so the flame sits left of it.
 *
 * The TITLE ROW IS A REAL PageHeader (leaf size, `safeAreaTop={false}`), so a maximized
 * panel's title and flame land on exactly the pixels a drill-in page's would, with the
 * down key in the right corner: SheetPanel's merged top padding supplies the status-bar inset, PageHeader adds the
 * leaf's own 27px, and its 18px side padding is the panel's own gutter. The flame shows only
 * toward max with it; the page header it stands in for is covered by the sheet.
 *
 * THE SPEAKER CLUSTER (2026-10-31) leads the trail row: the speaker, then the compare button
 * (2026-12-17). It stays put at every height and keeps its width when either button is absent.
 *
 * The GLOSS starts at the right edge of a one-character headword keycap and runs off the
 * screen's right edge (EipEntryHeader's `glossToScreenEdge`); a wider keycap pushes it. The
 * TRAIL starts on the same line. Its right end (the Add key, or the crumbs) stops short of the
 * down key at the open height and slides right into the freed corner toward max.
 *
 * The whole panel is a resize handle (`bindHeaderDrag`; filterTaps keeps the caret, the
 * speaker, the Add key and the trail words tappable). The trail row's own word list pans sideways
 * (`touch-action: pan-x`, EipTabStrip).
 *
 * Layer: feature component (src/features/flashcards). Depended on by: InfoCardSection.
 * Docs: docs/EIP_SHEET_GESTURES.md § Telescope.
 */

interface EipUpperPanelProps {
    /** Panel title for the maximized row ("More Info"). */
    title: string;
    /** The word trail (EipTabStrip). Optional: the saved-card cdp's sheet has no trail. */
    trail?: React.ReactNode;
    /** The showing word's SpeakerButton, leading the trail row. */
    speaker?: React.ReactNode;
    /** Opens Compare on the showing word (EipCompareButton), right after the speaker. */
    compareButton?: React.ReactNode;
    /** The Dictionary eip's Add key (EipAddKey), at the trail row's right end. */
    addKey?: React.ReactNode;
    /** The header row: the eip's entry header (EipEntryHeader). Optional — without one both header gaps drop out. */
    header?: React.ReactNode;
    /** The down caret's action — SheetPanel's `dismiss` (closes the whole panel). */
    onClose: () => void;
    /** Show the minute-points flame in the title row (study surfaces; see SheetPanel). */
    showMinutePoints?: boolean;
    bindHeaderDrag: ReturnType<typeof useDrag>;
    /** The word face's element, for the compare swap's motion (compare/useCompareSwap). */
    faceRef?: React.Ref<HTMLDivElement>;
    /** Hide the word face (kept mounted): the compare face is up and at rest. */
    faceHidden?: boolean;
    /** A second face laid over the whole band (compare/CompareBand). */
    overlay?: React.ReactNode;
}

const EipUpperPanel = forwardRef<SheetTelescopeHandle, EipUpperPanelProps>(function EipUpperPanel(
    { title, trail, speaker, compareButton, addKey, header, onClose, showMinutePoints, bindHeaderDrag, faceRef, faceHidden, overlay },
    ref,
) {
    // Overstretch spacing (see the OVERSTRETCH note in eipBandLayout.ts): the gap above the entry
    // header only exists when there is one.
    // The three closable spans, top to bottom:
    //   above  title → the trail's buttons
    //   below  the trail's buttons → the header row (or the shelf, when there is none)
    //   bottom the entry header → the shelf
    const squeezeAbove = TRAIL_TOP_PAD + TRAIL_ROW_SLACK;
    const squeezeBelow = (addKey ? 0 : TRAIL_ROW_SLACK) + (header ? HEADER_GAP : 0);
    const squeezeBottom = header ? HEADER_BOTTOM_PAD : 0;
    const squeezable = squeezeAbove + squeezeBelow + squeezeBottom;
    const squeezableRef = useRef(squeezable);
    squeezableRef.current = squeezable;
    const frameRef = useRef<HTMLDivElement | null>(null);
    const contentRef = useRef<HTMLDivElement | null>(null);
    const extraRef = useRef<HTMLDivElement | null>(null);
    useImperativeHandle(ref, () => ({
        get frame() { return frameRef.current; },
        get content() { return contentRef.current; },
        get extra() { return extraRef.current; },
        get squeezable() { return squeezableRef.current; },
    }), []);

    return (
        <Box
            ref={frameRef}
            className="eip-upper"
            {...bindHeaderDrag()}
            sx={{
                // Positioning context for the two faces.
                position: "relative",
                flexShrink: 0,
                // Height is owned by SheetPanel (writeTelescope); starts closed.
                height: 0,
                overflow: "hidden",
                touchAction: "none",
                userSelect: "none",
            }}
        >
            {/* The WORD FACE: everything that drops behind the shelf when Compare opens. Fills
                the frame, so its bottom-anchored content sits as if it were the frame's own. */}
            <Box
                ref={faceRef}
                className="eip-upper__word-face"
                sx={{
                    position: "absolute",
                    inset: 0,
                    display: "flex",
                    flexDirection: "column",
                    // Bottom-anchored: overflow is clipped off the TOP, so the header shows
                    // first and the title row is the last thing revealed.
                    justifyContent: "flex-end",
                    // Hidden, never unmounted, while the compare face is up: it keeps
                    // measuring the band's height (SheetPanel's telescope).
                    visibility: faceHidden ? "hidden" : undefined,
                }}
            >
            {/* THE caret — the only one, pinned to the frame (see the header comment). */}
            <EipBandCaret kind="down" label="Close" onClick={onClose} />
            <Box
                ref={contentRef}
                className="eip-upper__content"
                sx={{ flexShrink: 0, display: "flex", flexDirection: "column", padding: `0 ${PANEL_GUTTER}px` }}
            >
                {/* TITLE — held still through the overstretch by the whole squeeze. */}
                <EipBandTitle
                    rootRef={extraRef}
                    title={title}
                    onBack={onClose}
                    downKey
                    showFlame={!!showMinutePoints}
                    squeezable={squeezable}
                />

                {/* TRAIL — `.trail`: the speaker, compare, the words, the Add key, room for the down key. */}
                <Box
                    className="eip-upper__trail-row"
                    sx={{
                        minHeight: TRAIL_ROW_HEIGHT,
                        boxSizing: "content-box",
                        paddingTop: `${TRAIL_TOP_PAD}px`,
                        display: "flex",
                        alignItems: "center",
                        gap: `${TRAIL_ROW_GAP}px`,
                        // Clear of the pinned down key at the open height; toward max the key
                        // rides up and the row's end slides right: the Add key to the gutter,
                        // or the crumbs off the screen edge (resting inside the gutter).
                        marginRight: trailRightMargin(addKey ? 0 : -PANEL_GUTTER),
                        "& .eip-entry-tab-list": {
                            paddingRight: addKey ? 0 : `calc(${PANEL_GUTTER}px * var(--sheet-telescope-t, 0))`,
                        },
                        // Overstretch: its own top gap closes (see squeezeShift).
                        ...squeezeShift(squeezeBelow + squeezeBottom),
                        // Both slides ride the sheet's snap (restates squeezeShift's `top`).
                        transition: ["top", "margin-right"].map((prop) => `${prop} var(--sheet-telescope-transition, 0ms) ease-out`).join(", "),
                    }}
                >
                    {/* The cluster's width places the trail. Its buttons are absolute, centred
                        on the row. */}
                    <Box
                        className="eip-upper__speaker-cluster"
                        sx={{
                            position: "relative",
                            flexShrink: 0,
                            alignSelf: "stretch",
                            width: TRAIL_LEFT - TRAIL_ROW_GAP,
                        }}
                    >
                        {speaker && (
                            <Box
                                className="eip-upper__speaker"
                                sx={{
                                    position: "absolute",
                                    top: "50%",
                                    left: SPEAKER_CENTER - SPEAKER_BUTTON_SIZE / 2,
                                    marginTop: `${-SPEAKER_BUTTON_SIZE / 2}px`,
                                    display: "flex",
                                }}
                            >
                                {speaker}
                            </Box>
                        )}
                        {compareButton && (
                            <Box
                                className="eip-upper__compare"
                                sx={{
                                    position: "absolute",
                                    top: "50%",
                                    left: COMPARE_CENTER - SPEAKER_BUTTON_SIZE / 2,
                                    marginTop: `${-SPEAKER_BUTTON_SIZE / 2}px`,
                                    display: "flex",
                                }}
                            >
                                {compareButton}
                            </Box>
                        )}
                    </Box>
                    {trail ?? <Box sx={{ flex: 1 }} />}
                    {addKey}
                </Box>

                {header && (
                    <Box
                        className="eip-upper__header"
                        sx={{
                            paddingTop: `${HEADER_GAP}px`,
                            paddingBottom: `${HEADER_BOTTOM_PAD}px`,
                            // Overstretch: the gaps above and below it close (see squeezeShift).
                            ...squeezeShift(squeezeBottom),
                        }}
                    >
                        {header}
                    </Box>
                )}
            </Box>
            </Box>
            {overlay}
        </Box>
    );
});

export default EipUpperPanel;
