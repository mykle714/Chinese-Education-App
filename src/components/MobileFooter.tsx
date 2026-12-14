import { useCallback, useState } from "react";
import { runFooterTabOverride } from "./footerTabOverride";
import MenuPopover from "./menuPopover/MenuPopover";
import { useLocation, useNavigate } from "react-router-dom";
import { Box, Typography } from "@mui/material";
import { styled } from "@mui/material/styles";
import { COLORS } from "../theme/colors";
import { FONTS } from "../theme/fonts";
import { LEADING } from "../theme/scale";
import { SAFE_BOTTOM } from "../theme/safeArea";
import Icon from "./Icon";
import ComingSoonBubble from "./comingSoon/ComingSoonBubble";
import { useComingSoonBubble } from "./comingSoon/useComingSoonBubble";
import { SLAB_CAST_SHADOW_VAR } from "./footerCastShadow";
import { footerVar } from "../theme/footerChrome";
import { CARD_SURFACE_RADIUS } from "../theme/surfaces";
import { roundedEdgeFillet, roundedEdgeRimLight } from "../theme/roundedEdge";
import { silhouetteCenteredInsets } from "../theme/diagonalWall";
import { registerDictionaryTabTap, requestDictionarySearchFocus } from "../features/dictionary/dictionarySearchFocus";

// Footer geometry. There is ONE footer: the floating slab (Tower Style design, `.sx-flp
// .ft`), described by the SLAB_FOOTER_* family below. Exported so scroll containers (see
// MobileTabScreen) can reserve matching bottom padding and never let content hide
// behind it.
//
// ⚠️ The app-wide flat `bar` footer (FOOTER_HEIGHT / FOOTER_CLEARANCE / FOOTER_TOTAL_*,
// the `FooterStyle` type and routeMeta's `footerStyle` field) was DELETED 2026-11-16,
// when the Reader moved onto the slab — Arena and the flagged-off Community / Study
// Challenge pages were its last other wearers and switched with it. Do not reinstate a
// per-route footer style; every footer-bearing route wears the slab.

// Extra breathing gap added on top of the slab's footprint, so the last row clears it
// with a little slack. Bump this (not the slab's height) to give every page more bottom
// room without resizing or repositioning the slab itself.
export const FOOTER_EXTRA_GAP = 16;

// ── The SLAB (Tower Style design, `.sx-flp .ft`) ──────────────────────────────────
// Worn by every footer-bearing route (routeMeta `footerTab`). Started on the Deck Tower,
// spread to the Dictionary / cdp / acp / Lessons in Oct–Nov 2026, and became the only
// footer on 2026-11-16 (see the note above).
// Instead of a flat bar flush to the edge it is a floating flashcard: a cream slab held
// off the screen's sides and bottom, standing on a lip in the card's shaded wall colour,
// casting an iso shadow onto whatever is painted behind it (the tower's sky).
// Docs: docs/DECK_TOWER.md § Footer.
//
// Its gap to the screen's bottom edge. The design's 26px sits inside an iPhone frame, so
// on a device whose home-indicator inset is larger the inset wins instead of the slab
// sitting on the indicator.
export const SLAB_FOOTER_BOTTOM = `max(26px, ${SAFE_BOTTOM})`;
// Gap to the screen's left/right edges a wall-less slab would have.
const SLAB_FOOTER_SIDE_INSET = 16;
// The slab's own height, and the lip it stands on — the card's thickness.
const SLAB_FOOTER_HEIGHT = 64;
const SLAB_FOOTER_LIP = 6;
// The slab is centred by its whole silhouette — face + the diagonal lip to its right — not
// by its face (theme/diagonalWall.ts): the face keeps its width and sits half a lip left of
// centre, so the screen shows the same gap either side of the slab (13px each with the
// 16px inset and 6px lip; it was 16px left vs 10px right until 2026-12-12).
const SLAB_FOOTER_INSETS = silhouetteCenteredInsets(SLAB_FOOTER_SIDE_INSET, SLAB_FOOTER_LIP);
// Corner radius: the app's card-sized-surface radius (theme/surfaces.ts → 15px, the same
// curve as the cards, td's filter keys and the card stock). It used to be its own 22px,
// which read rounder than everything else on screen (user call 2026-11-08).
const SLAB_FOOTER_RADIUS = CARD_SURFACE_RADIUS;
// The face's padding round the tab keys.
const SLAB_FOOTER_PADDING = 6;
// The active tab key's radius. It started CONCENTRIC with the slab (its radius minus the
// padding between them = 9); bumped +2 to 11 (user call 2026-11-10) so the key reads
// slightly rounder — the corner gap to the slab is no longer exactly even.
const SLAB_KEY_RADIUS = SLAB_FOOTER_RADIUS - SLAB_FOOTER_PADDING + 2;
// The lip is a DIAGONAL wall (2026-11-08), showing below AND to the right of the face —
// the slab's thickness seen from the tower's (1, 1) light, like the other raised keys
// (td's filter keys, components/FilterKeycaps.tsx; the mini cards' card stock, components/miniCardStock.ts →
// `panelWall`). box-shadow cannot slant, so it is the face's outline stepped 1px at a time
// along (1, 1), one copy per px of lip, so the wall stays continuous round the radius.
// (It used to be a solid `0 6px 0` lip — the wall seen straight from the front.)
// The face's perimeter is a hairline ROUNDED edge (theme/roundedEdge.ts, 2026-11-08 — the
// filter keys' and card stock's edge): a 1px rim light on the face's top-left edge and a
// 0.5px fillet, half-way between face and wall colour, over the lip's first step. Both
// colours are `footerVar(…)` CSS variables; the helper mixes them with `color-mix`.
const slabLipShadow = (face: string, wall: string) =>
    [
        roundedEdgeRimLight(face),
        roundedEdgeFillet(face, wall),
        ...Array.from({ length: SLAB_FOOTER_LIP }, (_, i) => `${i + 1}px ${i + 1}px 0 ${wall}`),
    ].join(", ");
// The cast shadow on the sky: along the SAME (1, 1) diagonal as the lip, reaching
// SLAB_CAST_REACH past the wall on both axes — the tower style's one shadow rule, shared
// with td's filter keys (components/FilterKeycaps.tsx → `FILTER_KEYCAP_CAST_PX` = wall 5 + reach 4) and the
// card stock (sortCardStock.ts → `panelCastShadow`, wall 4 + reach 4). Hard-edged like the
// filter keys. (It was the design's `10px 16px` until 2026-11-08 — steeper than every
// other object's shadow, so the slab looked lit from a different sun.)
const SLAB_CAST_REACH = 4;
const SLAB_CAST_PX = SLAB_FOOTER_LIP + SLAB_CAST_REACH;
// The band from the screen's bottom edge to the slab's TOP — the slab's real footprint.
// A page laid out around the slab (the Deck Tower's scroller clip and spacer) reserves
// this, as a CSS string because it carries the safe area. The cast shadow is excluded:
// it falls on sky and may overlap the scene.
export const SLAB_FOOTER_TOTAL_HEIGHT = `calc(${SLAB_FOOTER_BOTTOM} + ${SLAB_FOOTER_HEIGHT + SLAB_FOOTER_LIP}px)`;
// The band from the screen's bottom edge to the slab FACE's visible top edge. The lip hangs
// BELOW (and right of) the face, inside SLAB_FOOTER_BOTTOM, so it adds nothing above the
// face: this is SLAB_FOOTER_TOTAL_HEIGHT less the lip. Use it to measure a visual gap to the
// footer's top (components/FloatingCornerPlate.tsx's floor, on td's cards page).
export const SLAB_FOOTER_FACE_TOP = `calc(${SLAB_FOOTER_BOTTOM} + ${SLAB_FOOTER_HEIGHT}px)`;
// Same, for a scroll reservation: the footprint plus FOOTER_EXTRA_GAP, so a list's last
// row clears the slab with 16px of slack.
export const SLAB_FOOTER_TOTAL_CLEARANCE = `calc(${SLAB_FOOTER_TOTAL_HEIGHT} + ${FOOTER_EXTRA_GAP}px)`;
// How far FooterPresenter pushes the slab to clear the frame's bottom edge entirely:
// its footprint plus the cast shadow, or the shadow's tail would peek up when hidden.
export const SLAB_FOOTER_HIDDEN_OFFSET = `calc(${SLAB_FOOTER_BOTTOM} + ${SLAB_FOOTER_HEIGHT + SLAB_CAST_PX}px)`;

// The single, app-wide bottom spacer. Render it as the LAST child of any
// footer-bearing scroll surface (hubs, decks, dictionary, card details, mastered
// cards) so the final row clears the footer slab. We rely on this explicit block —
// NOT MobileTabScreen's ScrollArea paddingBottom — because that padding is (a) eaten
// when the flex content column overflows its computed height and (b) covered by the
// scroll area's bottom edge-fade mask. One shared height (SLAB_FOOTER_TOTAL_CLEARANCE)
// means a single edit reflows every page at once.
export const FooterSpacer: React.FC = () => (
    <Box
        className="footer-spacer"
        sx={{ width: "100%", height: SLAB_FOOTER_TOTAL_CLEARANCE, flexShrink: 0 }}
    />
);

// Extra room BELOW FooterSpacer, so a page that exactly fills the screen can still
// be dragged up a little and settle back. FooterSpacer only guarantees the last row
// CLEARS the footer — it leaves zero slack, so a full hub feels pinned: the content
// stops dead on the bar with nothing behind it.
//
// This is overscroll comfort, not clearance, which is why it is a separate constant
// and a separate element: raising FOOTER_EXTRA_GAP would push every footer-bearing
// surface in the app (decks, dictionary, card details) away from its footer as a side
// effect of wanting a bit of give on the hubs.
export const SCROLL_PAST_HEIGHT = 96;

// Render AFTER FooterSpacer on scroll surfaces that should have a little give at the
// bottom. Purely decorative space — nothing may be positioned inside it.
export const ScrollPastSpacer: React.FC = () => (
    <Box
        className="scroll-past-spacer"
        sx={{ width: "100%", height: SCROLL_PAST_HEIGHT, flexShrink: 0 }}
    />
);

// The slab (see the SLAB_FOOTER_* constants), in two layers:
//   - SlabFooter (outer): position + the cast shadow on the sky. Transparent: box-shadow
//     paints only outside the box, so the face above covers the rest.
//   - SlabFooterFace (inner): the flashcard itself, painted in the flashcard's own colours
//     — the same stock the tower's cards are cut from (ISO.card): cardFace top, cardWall lip
//     (diagonal — below and right, see `slabLipShadow`).
//     (It used to be drawn through the Deck Tower's time-of-day wash as an SVG `url()`
//     filter; cut 2026-10-30 — WebKit rasterises that on the CPU on every repaint.)
//   Every slab colour reads `footerVar(…, its card colour)` (src/theme/footerChrome.ts):
//   the Dark theme in Settings turns it slate on every page; on Light the variables are
//   unset and the slab is the card stock above. It never follows the time of day.
const SlabFooter = styled(Box)(() => ({
    position: "absolute",
    left: SLAB_FOOTER_INSETS.left,
    right: SLAB_FOOTER_INSETS.right,
    bottom: SLAB_FOOTER_BOTTOM,
    height: SLAB_FOOTER_HEIGHT,
    borderRadius: SLAB_FOOTER_RADIUS,
    boxShadow: `${SLAB_CAST_PX}px ${SLAB_CAST_PX}px 0 var(${SLAB_CAST_SHADOW_VAR}, transparent)`,
    // Block native pan/scroll: dragging from the footer must not scroll/bounce the page
    // (it sits over drag-to-sort/game surfaces).
    touchAction: "none",
    zIndex: 10,
}));

const SlabFooterFace = styled(Box)(() => ({
    height: "100%",
    backgroundColor: footerVar("face", COLORS.cardFace),
    borderRadius: "inherit",
    boxShadow: slabLipShadow(footerVar("face", COLORS.cardFace), footerVar("wall", COLORS.cardWall)),
    display: "grid",
    // One equal column per tab — `grid-auto-flow: column` rather than a fixed count, so
    // the slab stays balanced if a tab is ever flagged off.
    gridAutoFlow: "column",
    gridAutoColumns: "1fr",
    padding: SLAB_FOOTER_PADDING,
    boxSizing: "border-box",
    // Containing block for the sliding SlabFooterSelector.
    position: "relative",
}));

// The active tab's selector: ONE flat rounded rectangle — the beige face panel (cardBeige)
// with the app's 1px outline (CLAUDE.md § Buttons & cards) — that SLIDES between tab cells
// rather than each tab drawing its own background. It was a keycap with a 3px inset
// diagonal lip + rounded edge until 2026-11-10; the user asked for the plain rectangle the
// app's other selectors use, so it is flat now (no lip, no rim light, no fillet — it is
// not a raised object any more). The outline reads the footer's themed `outline` so the
// Dark theme's slate gets its white-12% ring.
//
// Geometry: it sits in the face's padding box, one column wide (the face is `1fr`
// columns, so a column = (inner width) / tab count), and moves by `translateX(i * 100%)`
// — a percentage of its OWN width, i.e. exactly one column per step. Transform-only, so
// the slide is compositor-driven and never relayouts the tabs.
const SLAB_SELECTOR_SLIDE = "transform 280ms cubic-bezier(0.2, 0.8, 0.2, 1)";
const SlabFooterSelector = styled(Box)(() => ({
    position: "absolute",
    top: SLAB_FOOTER_PADDING,
    bottom: SLAB_FOOTER_PADDING,
    left: SLAB_FOOTER_PADDING,
    boxSizing: "border-box",
    borderRadius: SLAB_KEY_RADIUS,
    backgroundColor: footerVar("key", COLORS.cardBeige),
    border: `1px solid ${footerVar("outline", COLORS.border)}`,
    transition: `${SLAB_SELECTOR_SLIDE}, opacity 150ms ease`,
    pointerEvents: "none",
    "@media (prefers-reduced-motion: reduce)": { transition: "none" },
}));

// One slab tab: icon over label. Transparent — the selector behind it marks the active
// one; `position: relative` lifts the tab's content above the absolutely-placed selector.
const SlabFooterItem = styled(Box)(() => ({
    position: "relative",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    cursor: "pointer",
}));

// The top-level footer tabs. Every other surface is a drill-in reached from one of
// these — there is no separate Games tab; Games lives under Menu. Account is not a
// destination either: it is a maximizable sheet (AccountSheet, with Settings as one of
// its tabs) raised from the Deck Tower header's avatar.
//
// The four tabs, left to right: Flashcards · Lessons · Dictionary · Menu (2026-11-10; the
// first tab was labelled "Deck" until 2026-11-08). Flashcards is the Deck Tower, which
// renders at `/` (it replaced the old Home tab, the fdp, on 2026-11-04). Lessons
// took Arena's slot on 2026-11-10 and is not built yet: since 2026-12-10 a tap does not
// navigate (its `/lessons` placeholder page has no entry point) but raises a "Coming soon!"
// bubble over the tab (src/components/comingSoon/ComingSoonBubble.tsx);
// Arena went back to being a Menu row (src/components/menuPopover/menuDestinations.ts).
//
// Menu is the one tab that is NOT a destination: it does not navigate. A tap raises
// MenuPopover, a list of rows (Reader, Tester Dashboard, …) over whatever page is on screen.
// It sits last so the popover can anchor bottom-right, right above it. The `/menu` bento
// page it used to open was deleted 2026-11-06. `menu` remains a FooterTab because the
// Menu-reached pages (Reader, Arena, the `/friends/*` drill-ins, …) still light it (routeMeta `footerTab`).
export type FooterTab = "deck" | "menu" | "lessons" | "dictionary";

/** One footer tab: its key, label, slab icon (Material Symbols name) and tap handler. */
interface FooterTabRow {
    tab: FooterTab;
    label: string;
    icon: string;
    onClick: () => void;
    /**
     * Not built yet: a tap raises the "Coming soon!" bubble over the tab instead of
     * `onClick`, and the selector stays where it is (the tab is never a destination).
     */
    comingSoon?: boolean;
}

interface MobileFooterProps {
    activePage?: FooterTab;
    // Spread onto the slab element. Used by FooterPresenter to drive the vertical
    // slide-in/out transform (the footer is animated independently of the page-slide
    // transitions). See FooterPresenter / docs/LEAF_NODE_PAGES.md.
    style?: React.CSSProperties;
}

const MobileFooter: React.FC<MobileFooterProps> = ({ activePage = "deck", style }) => {
    const navigate = useNavigate();
    // Whether the Menu tab's popover is up (MenuPopover). Local state: the footer is
    // rendered once at frame level, so this survives navigation between footer routes.
    const [menuOpen, setMenuOpen] = useState(false);
    const closeMenu = useCallback(() => setMenuOpen(false), []);
    // Rendered next to the slab; anchored right above it.
    const menuPopover = (
        <MenuPopover open={menuOpen} onClose={closeMenu} footerClearance={SLAB_FOOTER_TOTAL_HEIGHT} />
    );

    // One row per tab, in the design's left-to-right order. This used to be four
    // copy-pasted JSX blocks differing only in label, icon and handler; with the icons
    // gone (decision D5) there was nothing left to justify the repetition.
    // `icon` is a Material Symbols name, drawn above the label.
    const baseTabs: FooterTabRow[] = [
        { tab: "deck", label: "Flashcards", icon: "stacks", onClick: () => navigate("/") },
        // Not built yet: a "Coming soon!" bubble, no navigation (`comingSoon`).
        { tab: "lessons", label: "Lessons", icon: "school", onClick: () => {}, comingSoon: true },
        {
            tab: "dictionary", label: "Dictionary", icon: "translate",
            // Single tap navigates only; a double tap also focuses the search field
            // (src/features/dictionary/dictionarySearchFocus.ts).
            onClick: () => {
                navigate("/dictionary");
                if (registerDictionaryTabTap()) requestDictionarySearchFocus();
            },
        },
        // Opens the popover instead of navigating. Closing is the popover's job: while
        // open its scrim covers this tab, so a second tap lands on the scrim.
        { tab: "menu", label: "Menu", icon: "apps", onClick: () => setMenuOpen(true) },
    ];
    // The tab the selector shows, ahead of the route. React Router v7 runs every
    // navigation as a React transition, so while the destination page is still loading
    // (a lazy route chunk suspending) or mounting, `activePage` — read from the location
    // by FooterPresenter — keeps the OLD tab, and the selector would wait for the page.
    // A tap records the tab it is heading to as an urgent state update, which commits
    // before the transition does, so the selector starts sliding on the tap itself.
    // `fromKey` ties the record to the location it was made on (`location.key` is new for
    // every completed navigation, redirects included): once the location moves on, the
    // record is stale and the route is the truth again — no effect needed to clear it.
    // Menu never records one (it opens the popover; it does not navigate).
    const { key: locationKey } = useLocation();
    const [pendingTab, setPendingTab] = useState<{ tab: FooterTab; fromKey: string } | null>(null);
    // The "Coming soon!" bubble over a `comingSoon` tab (keyed by the tab).
    const comingSoon = useComingSoonBubble();
    const displayedTab = pendingTab && pendingTab.fromKey === locationKey ? pendingTab.tab : activePage;

    const TABS: FooterTabRow[] = baseTabs.map((t) => ({
        ...t,
        // The page on screen may take over a tab's tap (footerTabOverride.ts — acp opened
        // from the Deck Tower plays its circle Back on the Flashcards tab); otherwise navigate.
        onClick: () => {
            if (t.comingSoon) {
                comingSoon.show(t.tab);
                return;
            }
            if (t.tab !== "menu") setPendingTab({ tab: t.tab, fromKey: locationKey });
            if (!runFooterTabOverride(t.tab)) t.onClick();
        },
    }));

    // Which cell the sliding selector sits in (-1 = no tab lit → selector hidden).
    const activeIndex = TABS.findIndex((t) => t.tab === displayedTab);
    return (
        <>
            <SlabFooter className="mobile-footer mobile-footer--slab" style={style}>
                <SlabFooterFace className="mobile-footer__slab-face">
                    {/* The sliding selector. Persists across footer routes (the footer is
                        rendered once at frame level), so a tab change animates it from the
                        old cell to the new one. A page that lights no tab hides it. */}
                    <SlabFooterSelector
                        className="mobile-footer__slab-selector"
                        style={{
                            width: `calc((100% - ${2 * SLAB_FOOTER_PADDING}px) / ${TABS.length})`,
                            transform: `translateX(${Math.max(activeIndex, 0) * 100}%)`,
                            opacity: activeIndex < 0 ? 0 : 1,
                        }}
                    />
                    {TABS.map(({ tab, label, icon, onClick }) => {
                        // `displayedTab`, not `activePage`: the ink moves with the selector.
                        const active = displayedTab === tab;
                        const tone = active
                            ? footerVar("inkActive", COLORS.onSurface)
                            : footerVar("ink", COLORS.textSecondary);
                        return (
                            <SlabFooterItem
                                key={tab}
                                className={`mobile-footer-item mobile-footer-item--${tab}${active ? " mobile-footer-item--active" : ""}`}
                                onClick={onClick}
                            >
                                {/* Filled, weight 500 — the design's icon-font axes for this footer. */}
                                <Icon className={`mobile-footer__${tab}-icon`} name={icon} size={22} weight={500} fill={1} color={tone} />
                                <Typography
                                    className={`mobile-footer__${tab}-label`}
                                    sx={{
                                        // 11px/600 flat, the design's `.ft div` — pinned
                                        // independently of the body ramp.
                                        fontSize: 11,
                                        fontWeight: 600,
                                        lineHeight: LEADING.tight,
                                        color: tone,
                                        fontFamily: FONTS.sans,
                                    }}
                                >
                                    {label}
                                </Typography>
                                {comingSoon.bubble?.key === tab && (
                                    <ComingSoonBubble
                                        key={comingSoon.bubble.id}
                                        phase={comingSoon.bubble.phase}
                                        placement="above"
                                        classBlock="mobile-footer"
                                    />
                                )}
                            </SlabFooterItem>
                        );
                    })}
                </SlabFooterFace>
            </SlabFooter>
            {menuPopover}
        </>
    );
};

export default MobileFooter;
