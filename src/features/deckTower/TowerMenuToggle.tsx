import { forwardRef, useLayoutEffect, useRef } from "react";
import { Box } from "@mui/material";
import Icon from "../../components/Icon";
import { prefersReducedMotion } from "./iso";
import { NOTIFY_BADGE_POSITION_SX } from "./towerMenuShared";
import NotificationBadge from "../../components/NotificationBadge";
import { ACCOUNT_AVATAR_PX } from "../../components/HeaderAvatarButton";

/**
 * TowerMenuToggle — the td header's menu toggle: a bare glyph at the EXACT HORIZONTAL CENTRE
 * of the screen, on the header's row, that puts the menu row (TowerMenuRow) away and brings
 * it back (owner, 2026-12-08). The keys fly INTO this
 * button as they tuck and shoot back OUT of it (TowerMenuRow § TUCKING): the page passes
 * this button's ref to the row as the flights' target.
 *
 * Layer: page-private component (feature module `src/features/deckTower`). Pure UI: the
 * shown/tucked state lives in the page (useTowerMenuShown), remembered per device.
 *
 * PLACEMENT. Passed through PageHeader's `rightContent` (MobileTabScreen
 * `headerExtraActions`) but taken out of that flex row with `position: absolute`: `left: 50%`
 * + `translateX(-50%)` against the nearest positioned ancestor, td's full-width header layer
 * (`deck-tower-page__header-layer`, PageHeader's own `Header` is unpositioned), so it sits
 * on the screen's centre line whatever the title and the flame measure. No `top` is set, so
 * it keeps its STATIC position — and the static position of an absolute child of a flex
 * container is that of a lone flex item, which the right slot's `align-items: center` centres
 * on the header's row (all three engines). Taking no room in the row, it never shifts the
 * flame or the avatar.
 *
 * SKIN. No circle and no outline (owner, 2026-12-08 — an exception to CLAUDE.md § Buttons
 * & cards, like the header's other bare glyphs): the glyph alone, in td's sky ink
 * (`color`, `skyInk`) so it reads on the sky and on space. SIZE (owner, 2026-12-22): the
 * glyph's em box and the tap target are both the avatar plate's side (`ACCOUNT_AVATAR_PX`,
 * 48), so the `apps` grid draws 32px of it (16/24 of the em). The glyph is `apps` (a grid — "the menu is in here")
 * while tucked and `close` while the row is out; the two cross-fade with a quarter turn.
 *
 * GULP. When the last key lands (`catchMs` after the tap — TowerMenuRow → `towerMenuTuckMs`)
 * the glyph swells and settles, as if it swallowed them; as they shoot out it recoils.
 * None under reduced motion.
 *
 * NOTIFICATIONS. `notifyCount` raises the same numbered badge as the menu keys (TowerMenuRow
 * § NOTIFICATIONS) on the glyph's top-right. The page sets it while the row is tucked, to
 * the SUM of the hidden keys' counts, so the notification passes through the toggle
 * instead of disappearing with the keys. A badge carried in by tucking keys pops up as
 * they land, not before; on the way out it shrinks still showing its last number.
 *
 * Depended on by: DeckTowerPage.tsx. Docs: docs/DECK_TOWER.md § "The menu row".
 */

interface TowerMenuToggleProps {
    /** The menu row is out (true) or tucked into this button (false). */
    shown: boolean;
    onToggle: () => void;
    /** The notification count to show; 0 = none (header § NOTIFICATIONS). */
    notifyCount: number;
    /** When the last tucking key lands in the button, ms after the tap (header § GULP). */
    catchMs: number;
    /** The glyph's ink: td's `skyInk`, so it reads on the sky and on space. */
    color: string;
}

/** The tap target's side, px — the header avatar plate's (HeaderAvatarButton `ACCOUNT_AVATAR_PX`). */
const TOGGLE_SIZE_PX = ACCOUNT_AVATAR_PX;
/**
 * The share of the em box the Material Symbols `apps` grid actually draws: its nine squares
 * span 16 of the 24-unit design grid (4 → 20). Used to put the badge on the grid's corner.
 */
const APPS_GLYPH_DRAWN_SHARE = 16 / 24;
/** The glyph's font size, px: the avatar plate's side. */
const GLYPH_PX = ACCOUNT_AVATAR_PX;
/** The swallow: the glyph's peak scale as the keys land, and its length, ms. */
const GULP_SCALE = 1.14;
const GULP_MS = 260;
/** The recoil: the glyph's low scale as the keys shoot out, and its length, ms. */
const RECOIL_SCALE = 0.88;
const RECOIL_MS = 220;
/** The badge's pop, ms, overshooting like the keys' flight out. */
const DOT_POP_MS = 240;
const DOT_POP_EASE = "cubic-bezier(0.2, 1.6, 0.4, 1)";
/** The glyphs' cross-fade, ms. */
const GLYPH_SWAP_MS = 200;
/** How far the badge sits in from the tap target's corner, px: overhanging the drawn grid's top-right corner by 6px, like the avatar's badge (HeaderAvatarButton `BADGE_OVERHANG_PX`). */
const BADGE_INSET_PX = (TOGGLE_SIZE_PX - GLYPH_PX * APPS_GLYPH_DRAWN_SHARE) / 2 - 6;

const TowerMenuToggle = forwardRef<HTMLButtonElement, TowerMenuToggleProps>(({ shown, onToggle, notifyCount, catchMs, color }, ref) => {
    const notify = notifyCount > 0;
    // The last count shown, so the badge keeps its number while it shrinks away (scale 0)
    // rather than going blank mid-animation. Updated during render: it only ever follows
    // the prop, so a re-render can never disagree with it.
    const shownCount = useRef(notifyCount);
    if (notifyCount > 0) shownCount.current = notifyCount;
    // The glyphs' wrapper carries the gulp, so the button's own box (the flights' target) never moves.
    const faceRef = useRef<HTMLSpanElement>(null);
    const settled = useRef(false);

    useLayoutEffect(() => {
        // No gulp on the mount; only on a toggle.
        if (!settled.current) {
            settled.current = true;
            return;
        }
        const face = faceRef.current;
        if (!face || prefersReducedMotion()) return;
        face.getAnimations().forEach((a) => a.cancel());
        if (shown) {
            face.animate([{ transform: "scale(1)" }, { transform: `scale(${RECOIL_SCALE})` }, { transform: "scale(1)" }], {
                duration: RECOIL_MS, easing: "ease-out",
            });
        } else {
            face.animate([{ transform: "scale(1)" }, { transform: `scale(${GULP_SCALE})`, offset: 0.35 }, { transform: "scale(1)" }], {
                duration: GULP_MS, delay: catchMs, easing: "ease-out",
            });
        }
        // Only a change of `shown` gulps; `catchMs` is read at that moment.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [shown]);

    const glyphSx = (visible: boolean) => ({
        position: "absolute",
        inset: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        opacity: visible ? 1 : 0,
        transform: visible ? "rotate(0deg)" : "rotate(-90deg)",
        transition: `opacity ${GLYPH_SWAP_MS}ms ease, transform ${GLYPH_SWAP_MS}ms ease`,
    }) as const;

    return (
        <Box
            ref={ref}
            component="button"
            type="button"
            className={`tower-menu-toggle${shown ? " tower-menu-toggle--shown" : ""}`}
            aria-label={shown ? "Hide menu" : "Show menu"}
            aria-expanded={shown}
            onClick={onToggle}
            sx={{
                // On the screen's centre line, on the header's row (header § PLACEMENT).
                position: "absolute",
                left: "50%",
                transform: "translateX(-50%)",
                width: TOGGLE_SIZE_PX,
                height: TOGGLE_SIZE_PX,
                flexShrink: 0,
                padding: 0,
                border: "none",
                background: "none",
                cursor: "pointer",
                WebkitTapHighlightColor: "transparent",
            }}
        >
            <Box
                component="span"
                ref={faceRef}
                className="tower-menu-toggle__glyphs"
                sx={{ position: "absolute", inset: 0 }}
            >
                <Box component="span" className="tower-menu-toggle__glyph tower-menu-toggle__glyph--tucked" sx={glyphSx(!shown)}>
                    <Icon name="apps" size={GLYPH_PX} weight={500} color={color} />
                </Box>
                <Box component="span" className="tower-menu-toggle__glyph tower-menu-toggle__glyph--shown" sx={glyphSx(shown)}>
                    <Icon name="close" size={GLYPH_PX} weight={500} color={color} />
                </Box>
            </Box>
            <NotificationBadge
                count={shownCount.current}
                className="tower-menu-toggle__notify-badge"
                sx={{
                    ...NOTIFY_BADGE_POSITION_SX,
                    top: BADGE_INSET_PX,
                    right: BADGE_INSET_PX,
                    transform: notify ? "scale(1)" : "scale(0)",
                    // Carried in by tucking keys: wait for them to land. Leaving: at once.
                    transition: `transform ${DOT_POP_MS}ms ${DOT_POP_EASE} ${notify && !shown ? catchMs : 0}ms`,
                }}
            />
        </Box>
    );
});

TowerMenuToggle.displayName = "TowerMenuToggle";

export default TowerMenuToggle;
