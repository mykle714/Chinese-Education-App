import { Box, Button } from "@mui/material";
import ReaderSortMenu from "./ReaderSortMenu";
import { readerKeySx } from "../../reading/readerStyles";
import ReaderIconKey from "../../reading/ReaderIconKey";
import type { Tier2Look } from "../../timeOfDay/tier2Look";
import type { ReaderListView } from "./useReaderListView";
import type { ReaderSortKey } from "./readerListOrder";

/**
 * The `/reader` list TOOLBAR — one row under the Documents / Journal selector
 * (ReaderCollectionTiles), on the page's 16px gutters so its ends line up with the tiles:
 *
 *   [ New document ]                                [ sort ] [ grid/list ]
 *
 *   - LEFT — the create key, the blue Reader key (readerStyles → readerKeySx `hue: "blu"`,
 *     the edit toolbar's Save). Text only: an `edit_note` glyph made it too long (owner,
 *     2026-11-17). Its label is the host's (ReaderPage): "New document", "New entry"
 *     under Journal (a journal draft), "New story" under Adventures — and ABSENT there
 *     for a non-author (`createLabel` null), since only authors write stories.
 *   - RIGHT — the sort menu (ReaderSortMenu) and the grid ⇄ list toggle, both square
 *     neutral Reader keys (ReaderIconKey). The toggle's glyph names the view a tap
 *     switches TO. The sort menu is hidden under Adventures (`showSort` false): stories
 *     keep the server's order, most common first (owner, 2026-11-27).
 *
 * Every control is a half keycap (theme/halfKeycap.ts, since 2026-11-27; until then a flat
 * pill and two outlined HeaderIconButtons). The blue key is a pastel and stays one at
 * night; the icon keys take the page's time-of-day `look` so they read on the night slate.
 *
 * Every control is 36px tall (TOOLBAR_CONTROL_PX) so the three share one baseline. (History: until 2026-11-17 sort and view sat in the page header and New
 * document was a Bento tile.)
 *
 * Docs: docs/USER_DOCUMENT_FEATURE_SUMMARY.md § "List toolbar".
 * Layer: feature view (src/features/reader). Rendered by: ReaderPage.tsx.
 */

/**
 * The toolbar's key height, px: New document and the two square icon keys. Was the outlined
 * HeaderIconButton's box (PageHeader → HEADER_OUTLINED_BTN_PX) until the keys became half
 * keycaps (2026-11-27); kept at 36 so the toolbar row's height didn't change.
 */
const TOOLBAR_CONTROL_PX = 36;

interface ReaderListToolbarProps {
    /** The page's time-of-day look (ReaderPage → useTier2Look). */
    look: Tier2Look;
    /** The create key's label for the selected collection; null hides the key. */
    createLabel: string | null;
    /** Disables the create key while a create request is in flight (New story). */
    createDisabled?: boolean;
    onCreateNew: () => void;
    /** False hides the sort menu (Adventures). */
    showSort: boolean;
    sortKey: ReaderSortKey;
    onSortChange: (key: ReaderSortKey) => void;
    view: ReaderListView;
    onViewChange: (view: ReaderListView) => void;
}

function ReaderListToolbar({
    look,
    createLabel,
    createDisabled = false,
    onCreateNew,
    showSort,
    sortKey,
    onSortChange,
    view,
    onViewChange,
}: ReaderListToolbarProps) {
    return (
        <Box
            className="reader-page__toolbar"
            sx={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "12px 16px 0",
            }}
        >
            {createLabel !== null && (
                <Button
                    className="reader-page__toolbar-new-document"
                    onClick={onCreateNew}
                    disabled={createDisabled}
                    sx={{
                        ...readerKeySx(look, { hue: "blu" }),
                        height: TOOLBAR_CONTROL_PX,
                        px: 2,
                    }}
                >
                    {createLabel}
                </Button>
            )}

            {/* Pushes the two icon buttons to the right edge. */}
            <Box className="reader-page__toolbar-spacer" sx={{ flex: 1 }} />

            {showSort && <ReaderSortMenu look={look} sortKey={sortKey} onChange={onSortChange} sizePx={TOOLBAR_CONTROL_PX} />}
            <ReaderIconKey
                look={look}
                className="reader-page__view-toggle"
                sizePx={TOOLBAR_CONTROL_PX}
                icon={view === "grid" ? "view_list" : "grid_view"}
                label={view === "grid" ? "Show as list" : "Show as grid"}
                onClick={() => onViewChange(view === "grid" ? "list" : "grid")}
            />
        </Box>
    );
}

export default ReaderListToolbar;
