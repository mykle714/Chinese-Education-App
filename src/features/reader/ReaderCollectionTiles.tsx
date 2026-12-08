import { Box, ButtonBase } from "@mui/material";
import Icon from "../../components/Icon";
import { COLORS, RAMP, type RampHue } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { WEIGHT } from "../../theme/scale";
import { halfKeycapSx } from "../../theme/halfKeycap";
import type { Tier2Look } from "../../timeOfDay/tier2Look";
import { READER_COLLECTIONS, type ReaderCollection } from "./readerListOrder";

/**
 * The `/reader` page's collection SELECTOR — HUED HALF KEYCAPS in one row
 * (theme/halfKeycap.ts; since 2026-11-27, owner's call "all the reader home buttons …
 * should be restyled like this"):
 *
 *   ┌─────────┐ ┌─────────┐ ┌──────────┐
 *   │   📄    │ │   📖    │ │    ⑂     │   RAMP[hue].mid face on its .mark lip,
 *   │Documents│ │ Journal │ │Adventures│   ink icon OVER the label
 *   └─────────┘ └─────────┘ └──────────┘
 *     purple      yellow       green
 *
 * ADVENTURES (the cyoa story list) joined as a third key on 2026-11-27 (owner: "move the
 * adventures into the reader alongside documents and journal"), present only while
 * FEATURE_FLAGS.cyoa is on (readerListOrder.ts → READER_COLLECTIONS). Three keys across a
 * phone leave ~103px each — too narrow for "Adventures" beside an icon — so the icon sits
 * ABOVE the label (owner's pick), on every key, whether two or three show. Its glyph is
 * `alt_route` (a fork, for the branching choices): Journal already wears `auto_stories`,
 * which Adventures used on its old Menu row.
 *
 * Plain SWITCH keys: pressing one shows that collection (Documents by default). NONE shows
 * a selected state — all always rest raised (owner, 2026-11-17: "just switch on press";
 * re-confirmed 2026-11-27 when they became keycaps, rather than latching the current one).
 * They share only the snap press.
 *
 * Until 2026-11-27 they were two `compact` Bento tiles (the Friends action tiles' shape,
 * with `toggleTileSx`'s scale press and a ghost glyph). The pastel face is the same by day
 * and night; the ring is the look's `outline`.
 *
 * The page's actions (New document / New story, sort, grid/list) live in the toolbar below
 * it (ReaderListToolbar).
 *
 * The host (ReaderPage) owns the selection and the body's slide; this file only draws.
 *
 * Docs: docs/USER_DOCUMENT_FEATURE_SUMMARY.md § "Collections (Documents / Journal / Adventures)".
 * Layer: feature view (src/features/reader). Rendered by: ReaderPage.tsx.
 */

interface CollectionKey {
    title: string;
    hue: RampHue;
    icon: string;
}

const COLLECTION_KEYS: Record<ReaderCollection, CollectionKey> = {
    document: { title: "Documents", hue: "pur", icon: "description" },
    // Yellow by owner's call (2026-11-17).
    journal: { title: "Journal", hue: "yel", icon: "auto_stories" },
    // Green: Adventures' hue since its Menu row (the story cards wear it too).
    adventure: { title: "Adventures", hue: "grn", icon: "alt_route" },
};

/** A collection key's face height, px — room for the icon over a one-line label. */
const COLLECTION_KEY_HEIGHT_PX = 60;
/** Its corner — between the small keys' 10px and the document keys' 16px, for a mid-sized key. */
const COLLECTION_KEY_RADIUS_PX = 14;

interface ReaderCollectionTilesProps {
    /** The page's time-of-day look (ReaderPage → useTier2Look) — the keys' outline ring. */
    look: Tier2Look;
    collection: ReaderCollection;
    /** Select a collection key (a no-op for the selected one — the host decides). */
    onSelect: (collection: ReaderCollection) => void;
}

function ReaderCollectionTiles({ look, collection, onSelect }: ReaderCollectionTilesProps) {
    return (
        <Box
            className="reader-page__collection-tiles"
            sx={{
                display: "grid",
                gridTemplateColumns: `repeat(${READER_COLLECTIONS.length}, minmax(0, 1fr))`,
                // The document grid's gutters / gap.
                gap: "10px",
                padding: "14px 16px 0",
            }}
        >
            {READER_COLLECTIONS.map((kind) => {
                const key = COLLECTION_KEYS[kind];
                return (
                    <ButtonBase
                        key={kind}
                        // `--current` is a hook for tests/styling only; it draws nothing.
                        className={`reader-page__collection-tile reader-page__collection-tile--${kind}${collection === kind ? " reader-page__collection-tile--current" : ""}`}
                        onClick={() => onSelect(kind)}
                        disableRipple
                        sx={{
                            height: COLLECTION_KEY_HEIGHT_PX,
                            minWidth: 0,
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "3px",
                            px: "6px",
                            color: COLORS.onSurface,
                            fontFamily: FONTS.sans,
                            fontSize: 13.5,
                            fontWeight: WEIGHT.semibold,
                            letterSpacing: "-0.015em",
                            lineHeight: 1.2,
                            touchAction: "manipulation",
                            ...halfKeycapSx({ face: RAMP[key.hue].mid, lip: RAMP[key.hue].mark, outline: look.outline, radiusPx: COLLECTION_KEY_RADIUS_PX }),
                            "&:hover": { filter: "brightness(0.97)" },
                        }}
                    >
                        <Icon name={key.icon} size={20} color={COLORS.onSurface} className="reader-page__collection-tile-icon" />
                        <Box
                            component="span"
                            className="reader-page__collection-tile-label"
                            // One line; a narrower phone clips with an ellipsis rather than wrapping.
                            sx={{ maxWidth: "100%", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}
                        >
                            {key.title}
                        </Box>
                    </ButtonBase>
                );
            })}
        </Box>
    );
}

export default ReaderCollectionTiles;
