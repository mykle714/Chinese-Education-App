import { Box } from "@mui/material";
import Icon from "../Icon";
import { SWITCH_KEY_HEIGHT, SWITCH_KEY_WIDTH, whiteKeySx } from "../../features/beginnerKeyboard/keycapStyle";
import { KEYBOARD_COLORS } from "../../features/beginnerKeyboard/keyboardColors";

/**
 * PanelDownKey — THE app's "put this panel down" control: the beginner keyboard's close key
 * (a raised white ⌄ keycap, 11 : 7 as shown). The exit plate's action gold was tried
 * 2026-12-18 and dropped the same day (owner: "too loud"). Every panel lowered by a down arrow wears it:
 *   - the beginner keyboard's switch bar (KeyboardSwitchBar);
 *   - the eip's pinned close control (EipBandCaret `kind="down"`);
 *   - a page-style sheet header, i.e. the account sheet (SheetPageHeader).
 * It always sits in the panel's TOP-RIGHT corner (owner, 2026-12-18), where a sheet's ✕ is.
 * NOT for a leaf PAGE's down arrow (PageHeader's bare chevron) or a sheet's ✕ (SheetCloseX).
 *
 * With `onClick` it is a real button. Without it, it only DRAWS the key, for a host that is
 * already the (larger) tap target; the press still shows (utils/keycapPressDelegate.ts).
 * The lip paints KEY_LIP px below the box, so an `overflow: hidden` host must leave room.
 *
 * Layer: shared presentational (src/components/sheet).
 * Docs: docs/EIP_SHEET_GESTURES.md § The panel down key; docs/BEGINNER_KEYBOARD.md § 6z-12.
 */
interface PanelDownKeyProps {
    /** Makes it a button. Omit when the host element takes the tap. */
    onClick?: () => void;
    /** The button's accessible name (only with `onClick`). */
    ariaLabel?: string;
    /** Keep focus (and the caret) in the field when pressed: the keyboard's key needs it. */
    keepFieldFocus?: boolean;
    className?: string;
}

const PanelDownKey: React.FC<PanelDownKeyProps> = ({ onClick, ariaLabel = "Close", keepFieldFocus = false, className }) => {
    const sx = {
        ...whiteKeySx(),
        boxSizing: "border-box",
        width: SWITCH_KEY_WIDTH,
        height: SWITCH_KEY_HEIGHT,
        flexShrink: 0,
        p: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
    } as const;
    const classes = className ? `panel-down-key ${className}` : "panel-down-key";
    const glyph = <Icon name="keyboard_arrow_down" size={20} color={KEYBOARD_COLORS.ink2} className="panel-down-key__glyph" />;

    if (!onClick) {
        return <Box component="span" aria-hidden className={classes} sx={sx}>{glyph}</Box>;
    }
    return (
        <Box
            component="button"
            type="button"
            className={classes}
            aria-label={ariaLabel}
            onMouseDown={keepFieldFocus ? (e: React.MouseEvent) => e.preventDefault() : undefined}
            onClick={onClick}
            sx={sx}
        >
            {glyph}
        </Box>
    );
};

export default PanelDownKey;
