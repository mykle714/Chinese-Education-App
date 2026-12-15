import { type ReactNode } from "react";
import { Box } from "@mui/material";
import { styled } from "@mui/material/styles";
import type { SxProps, Theme } from "@mui/material/styles";
import MobileTabScreen from "./MobileTabScreen";
import { type PageHeaderSize } from "./PageHeader";
import { usePageSlide } from "../hooks/usePageSlide";
import type { DashLaunch, ScreenPoint } from "../utils/pageTransition";
import { runPageDash } from "../hooks/pageDash";
import type { FooterTab } from "./MobileFooter";
import { useFooterTabOverride } from "./footerTabOverride";
import FloatingCornerPlate from "./FloatingCornerPlate";
import type { FloatingPlateWalls } from "../theme/floatingPlate";

/**
 * A NodePage's Back drawn as the gold floating corner plate (FloatingCornerPlate,
 * `placement="absolute"`) instead of the header's back arrow — for a FOOTERLESS node page
 * whose way out is the flp's exit button. The plate plays the SAME exit as the arrow did
 * (`onBack`, with `exitDash` / `exitCircleTo`). Today: acp (features/discover/AddCardsPage).
 */
export interface NodePageBackPlate {
    /** Material Symbols glyph name, e.g. "logout" (the flp's exit sign). */
    icon: string;
    /** The plate's accessible name. */
    label: string;
    /** Wall form (FloatingCornerPlate § The skin). Default "diagonal". */
    walls?: FloatingPlateWalls;
}

// NODE PAGE — a hub that is still part of lateral navigation. See
// docs/LEAF_NODE_PAGES.md.
//
// Design rules encoded here:
//   • KEEPS THE FOOTER. Built on MobileTabScreen, so it retains the scroll-away
//     header, floating-footer pill, and edge fade. Lateral nav stays available.
//     Exceptions are footerless (`footerless` + no routeMeta `footerTab`): /reader/:id,
//     Imposter, and acp — whose Back is the gold corner plate (`backPlate`).
//   • LEFT arrow (arrowDirection="left") — or NO arrow when `onBack` is omitted
//     (a Menu destination that is a lateral peer, e.g. /reader: the footer is the
//     way out). It still slides in from the right.
//   • Motion: slides IN FROM THE RIGHT on enter (translateX 100% → 0). On exit it
//     slides OUT TO THE RIGHT *only* when the back arrow is used — footer-tab taps
//     navigate normally with no slide (the "iff the arrow" rule). The wrapper only
//     hooks the back arrow, so footer navigation is untouched by design.
//
// The animated container fills MobileDemoFrame (position:relative, overflow:hidden)
// so the horizontal slide stays inside the phone card.

const Surface = styled(Box)(() => ({
    position: "absolute",
    inset: 0,
    display: "flex",
    flexDirection: "column",
}));

interface NodePageProps {
    title: string;
    // Where the back arrow goes. Invoked IMMEDIATELY (the destination mounts beneath)
    // while a clone of this page slides right on top — see usePageSlide's `exit`.
    // Omit it for a page with NO back arrow (today: /reader); the header then takes
    // PageHeader's arrowless "hub" size, and `exitCircleTo`/`exitDash`/`backOnFooterTab`
    // are inert.
    onBack?: () => void;
    /**
     * Close Back with the circle transition onto this viewport point instead of the slide
     * to the right — for a page opened WITH the circle (useSlideNavigate `circleFrom`),
     * the same as LeafPage's prop (docs/LEAF_NODE_PAGES.md § The circle transition).
     * Today: acp opened from the Deck Tower's mini sort platform. Undefined: the slide.
     */
    exitCircleTo?: ScreenPoint;
    /**
     * Close Back with the DASH transition instead (src/hooks/pageDash.ts): for a page opened
     * with one (useSlideNavigate `dash`), the camera dashes back LEFT — this page whips off
     * to the right and the destination slides in from the left. Wins over `exitCircleTo`.
     * Today: acp opened from the Deck Tower's mini sort platform
     * (docs/LEAF_NODE_PAGES.md § The dash transition). Undefined: the slide.
     */
    exitDash?: DashLaunch;
    /**
     * Draw Back as the bottom-right gold corner plate instead of the header arrow (see
     * `NodePageBackPlate`). Needs `onBack`; the header then has no arrow but keeps the
     * "node" title size unless `headerSize` says otherwise. Pair it with `footerless`.
     */
    backPlate?: NodePageBackPlate;
    /**
     * A footer tab whose tap plays this page's Back (the back arrow's exit, circle
     * or dash included) instead of the footer's plain jump — for a page whose Back leads where that
     * tab does (footerTabOverride.ts). Today: Community opened from the Deck Tower, on "deck".
     * Undefined: the footer navigates as usual.
     */
    backOnFooterTab?: FooterTab;
    headerExtraActions?: ReactNode;
    // Forwarded to MobileTabScreen -> PageHeader. Pass "dense" on a node page whose
    // header carries three or more right-slot actions (e.g. Card Detail).
    headerSize?: PageHeaderSize;
    // Header title + back-arrow ink, forwarded to MobileTabScreen → PageHeader
    // `titleColor`. Only for a node page whose ground the default ink cannot read on —
    // today acp at night (docs/SORT_CARDS_REQUIREMENTS.md § 4.9).
    headerTitleColor?: string;
    // Left-side header node after the back arrow, outside its tap area — forwarded to
    // MobileTabScreen → PageHeader `leadingContent`. Today: Sentence Tiles' scores.
    headerLeadingContent?: ReactNode;
    surfaceColor?: string;
    // Decoration behind the header and content. See MobileTabScreen.backdrop.
    backdrop?: ReactNode;
    contentSx?: SxProps<Theme>;
    contentClassName?: string;
    // Fixed, non-scrolling node pages set this false so content is clipped (not
    // scrolled) — the inner flex column shrinks to fit — and the edge fade is dropped.
    scrollable?: boolean;
    // Drop the soft fade at the TOP edge (keeps the bottom fade). See MobileTabScreen.
    topFade?: boolean;
    // Height of the bottom fade band above the footer bar. See MobileTabScreen.
    bottomFadeBand?: number;
    // This page owns a horizontal scroller (a pager, a sideways shelf) that must be
    // pannable by touch. Required, not cosmetic: the scroll area's own `touch-action`
    // is a ceiling on its descendants, so without this a sideways swipe inside the page
    // does nothing at all. See the note on MobileTabScreen's ScrollArea.
    horizontalPan?: boolean;
    // Footerless route: no bottom clearance for the slab. See MobileTabScreen.footerless.
    footerless?: boolean;
    // Hide the page's scrollbar (it still scrolls). See MobileTabScreen.hideScrollbar.
    hideScrollbar?: boolean;
    // Wrap the page header in this page's own chrome — see MobileTabScreen.wrapHeader.
    // /arena uses it to draw the header inside its full-bleed division banner.
    wrapHeader?: (header: ReactNode) => ReactNode;
    /**
     * Frame-level furniture rendered as a SIBLING of the scroll area, not inside it:
     * a pull-up `SheetPanel`, a peek lip, a floating overlay.
     *
     * It has to be here rather than in `children` because such a panel is
     * `position: absolute; bottom: 0` and sizes itself from its offset parent's height
     * — put it in the scroll area and it lands inside the scrolled content, scrolls
     * away with it, and measures the content's height instead of the frame's. The
     * `Surface` below is the positioned box that fills the frame, so this slot is the
     * only place on a NodePage where that geometry is correct.
     *
     * The floating footer is rendered above both, at frame level by the app shell.
     */
    overlay?: ReactNode;
    children: ReactNode;
}

const NodePage: React.FC<NodePageProps> = ({
    title,
    onBack,
    exitCircleTo,
    exitDash,
    backPlate,
    backOnFooterTab,
    headerExtraActions,
    headerSize,
    headerTitleColor,
    headerLeadingContent,
    surfaceColor,
    backdrop,
    contentSx,
    contentClassName,
    scrollable,
    topFade,
    bottomFadeBand,
    horizontalPan,
    footerless,
    hideScrollbar,
    wrapHeader,
    overlay,
    children,
}) => {
    const { surfaceRef, style, exit } = usePageSlide({ axis: "x" });

    // Only the back arrow animates: navigate (destination mounts beneath) while a
    // clone of this page slides out to the right on top. Footer-tab taps navigate
    // normally (no slide) — except `backOnFooterTab`, which plays this same exit.
    // A dash launch dashes back instead (pageDash.ts clones this surface itself).
    const handleBack = () => {
        if (!onBack) return;
        const surface = surfaceRef.current;
        if (exitDash && surface) runPageDash({ leaving: surface, direction: -1, lineColor: exitDash.lineColor, navigate: onBack });
        else exit(onBack, exitCircleTo);
    };
    useFooterTabOverride(onBack ? backOnFooterTab : undefined, handleBack);

    return (
        <Surface ref={surfaceRef} className="node-page" style={style}>
            <MobileTabScreen
                title={title}
                // A back plate replaces the arrow; the title keeps the arrowed "node" size.
                showBack={onBack !== undefined && !backPlate}
                arrowDirection="left"
                onBack={handleBack}
                headerExtraActions={headerExtraActions}
                headerSize={headerSize ?? (onBack && backPlate ? "node" : undefined)}
                headerTitleColor={headerTitleColor}
                headerLeadingContent={headerLeadingContent}
                surfaceColor={surfaceColor}
                backdrop={backdrop}
                contentSx={contentSx}
                contentClassName={contentClassName}
                scrollable={scrollable}
                topFade={topFade}
                bottomFadeBand={bottomFadeBand}
                horizontalPan={horizontalPan}
                footerless={footerless}
                hideScrollbar={hideScrollbar}
                wrapHeader={wrapHeader}
            >
                {children}
            </MobileTabScreen>
            {overlay}
            {onBack && backPlate && (
                <FloatingCornerPlate
                    className="node-page__back-plate"
                    placement="absolute"
                    walls={backPlate.walls ?? "diagonal"}
                    icon={backPlate.icon}
                    label={backPlate.label}
                    onTap={handleBack}
                />
            )}
        </Surface>
    );
};

export default NodePage;
