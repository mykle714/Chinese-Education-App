import { Box, Typography } from "@mui/material";
import { Row, RowList } from "../../components/primitives";
import Icon from "../../components/Icon";
import { CommonalityMeter } from "../../components/ScoreMeters";
import { iconImageUrl } from "../../cardIcons/cardIconLayout";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { LEADING, SIZE, WEIGHT } from "../../theme/scale";
import { HALF_KEYCAP_LIP_PX } from "../../theme/halfKeycap";
import type { Tier2Look } from "../../timeOfDay/tier2Look";
import type { StoryListItem } from "../../../server/contracts/stories";
import type { ReaderListView } from "./useReaderListView";
import { documentKeyRowTones, documentKeySx } from "./readerDocumentKey";

/**
 * The Reader's ADVENTURES collection body — the cyoa story list, drawn as DOCUMENT KEYS
 * like the Documents / Journal bodies (readerDocumentKey.ts), in GREEN (Adventures' hue).
 * Moved here from the deleted `/adventures` page on 2026-11-27 (owner: "move the adventures
 * into the reader alongside documents and journal"); until then each story was a flat
 * white/slate card with its icon in a green pastel tile.
 *
 * Both views follow the toolbar's grid/list toggle (useReaderListView, the same per-device
 * choice as the documents'):
 *
 *   GRID — ReaderDocumentGrid's 4:5 portrait key, centred:
 *     ┌──────────────┐
 *     │   [Draft]    │  corner chip: "Draft" (an author's own unpublished story) or
 *     │     ⑂ / 🖼    │  "In progress" (a saved resume point); a draft wins the corner
 *     │  Story title │  the story's icon (stories."iconId") bare on the face, else `alt_route`
 *     │ ●●●○○ · 1/3  │  meta: the 5-circle CommonalityMeter + "Endings found/total"
 *     └──────────────┘
 *   LIST — a `Row` key: the icon bare in the avatar slot, the title, the meta line as the
 *     subtitle, the corner chip as `trailing`, and a chevron. No swipe-to-delete: a story is
 *     deleted in its editor (docs/CYOA_FEATURE.md § 5), and only by its author.
 *
 * No ⋯ menu on the grid for the same reason. The chip is a child of the card's button, so
 * it sinks with the key on its own (no `:has` rule, unlike the documents' sibling ⋯).
 *
 * Tapping opens the story — the host (ReaderPage → handleStoryOpen) sends an author's own
 * DRAFT to its editor instead, as the old page did.
 *
 * Everything on the pastel face is ink (COLORS.onSurface / textSecondary), by day and night.
 *
 * Docs: docs/CYOA_FEATURE.md § 6.2a (card fields), § 7; docs/USER_DOCUMENT_FEATURE_SUMMARY.md
 * § "Collections". Layer: feature view (src/features/reader). Rendered by: TextSidebar.tsx.
 */

/** Adventures' hue — the selector key's, every story key's. */
const STORY_HUE = "grn" as const;
/** The fallback glyph when a story has no icon — the Adventures selector key's. */
const STORY_GLYPH = "alt_route";
/** The picked icon / fallback glyph on a grid card, px (ReaderDocumentGrid's sizes). */
const CARD_ICON_IMAGE_PX = 52;
const CARD_GLYPH_PX = 36;

interface ReaderStoryCollectionProps {
    look: Tier2Look;
    /** In the server's order (most common first, then newest). */
    stories: StoryListItem[];
    view: ReaderListView;
    onOpen: (story: StoryListItem) => void;
}

function ReaderStoryCollection({ look, stories, view, onOpen }: ReaderStoryCollectionProps) {
    if (view === "list") {
        return (
            <RowList className="reader-story-list" sx={{ paddingBottom: `${HALF_KEYCAP_LIP_PX}px` }}>
                {stories.map((story) => (
                    <Box className="reader-story-list__item" key={story.id}>
                        <Row
                            className="reader-story-list__row"
                            avatar={<StoryIcon story={story} imagePx={30} glyphPx={24} />}
                            title={story.title}
                            subtitle={hasMeta(story) ? <StoryMeta story={story} /> : undefined}
                            trailing={<StoryCornerChip story={story} />}
                            chevron
                            tones={documentKeyRowTones(STORY_HUE)}
                            onClick={() => onOpen(story)}
                            sx={documentKeySx(STORY_HUE, look)}
                        />
                    </Box>
                ))}
            </RowList>
        );
    }

    return (
        <Box
            className="reader-story-grid"
            sx={{
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                gap: "10px",
                // Foot padding = the lip (ReaderDocumentGrid's rule: the collection viewport clips).
                padding: `13px 16px ${HALF_KEYCAP_LIP_PX}px`,
            }}
        >
            {stories.map((story) => (
                <Box
                    key={story.id}
                    component="button"
                    type="button"
                    className="reader-story-grid__card"
                    onClick={() => onOpen(story)}
                    sx={{
                        position: "relative",
                        width: "100%",
                        minWidth: 0,
                        aspectRatio: "4 / 5",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "10px",
                        // Extra top room so a long title never runs under the corner chip.
                        padding: "22px 12px 14px",
                        cursor: "pointer",
                        font: "inherit",
                        color: COLORS.onSurface,
                        touchAction: "manipulation",
                        ...documentKeySx(STORY_HUE, look),
                    }}
                >
                    <Box component="span" className="reader-story-grid__corner" sx={{ position: "absolute", top: 8, right: 8 }}>
                        <StoryCornerChip story={story} />
                    </Box>
                    <StoryIcon story={story} imagePx={CARD_ICON_IMAGE_PX} glyphPx={CARD_GLYPH_PX} />
                    <Typography
                        className="reader-story-grid__title"
                        sx={{
                            fontFamily: FONTS.sans,
                            fontSize: 14.5,
                            fontWeight: WEIGHT.semibold,
                            letterSpacing: "-0.01em",
                            lineHeight: LEADING.tight,
                            color: COLORS.onSurface,
                            textAlign: "center",
                            width: "100%",
                            overflowWrap: "anywhere",
                            display: "-webkit-box",
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: "vertical",
                            overflow: "hidden",
                        }}
                    >
                        {story.title}
                    </Typography>
                    {hasMeta(story) && (
                        <Box
                            className="reader-story-grid__meta"
                            // The title gives up its space first; the meta stays one line.
                            sx={{ marginTop: "-4px", maxWidth: "100%" }}
                        >
                            <StoryMeta story={story} />
                        </Box>
                    )}
                </Box>
            ))}
        </Box>
    );
}

/** "Endings f/t", or null when the story has no ending yet. */
function endingsLabel(story: StoryListItem): string | null {
    return story.endingsTotal > 0 ? `Endings ${story.endingsFound}/${story.endingsTotal}` : null;
}

function hasMeta(story: StoryListItem): boolean {
    return story.commonality !== null || endingsLabel(story) !== null;
}

/** The story's picked icon, bare on the face, else the Adventures glyph. */
function StoryIcon({ story, imagePx, glyphPx }: { story: StoryListItem; imagePx: number; glyphPx: number }) {
    return story.iconId ? (
        <Box
            component="img"
            className="reader-story__icon-image"
            src={iconImageUrl(story.iconId)}
            alt=""
            sx={{ width: imagePx, height: imagePx, objectFit: "contain", display: "block", flexShrink: 0 }}
        />
    ) : (
        <Icon name={STORY_GLYPH} size={glyphPx} color={COLORS.onSurface} className="reader-story__icon-glyph" />
    );
}

/** Commonality meter · endings, in muted ink, on one line. */
function StoryMeta({ story }: { story: StoryListItem }) {
    const endings = endingsLabel(story);
    return (
        <Box
            component="span"
            className="reader-story__meta"
            sx={{
                display: "flex",
                alignItems: "center",
                gap: "5px",
                fontFamily: FONTS.sans,
                fontSize: SIZE.caption,
                color: COLORS.textSecondary,
                lineHeight: LEADING.tight,
                whiteSpace: "nowrap",
                overflow: "hidden",
            }}
        >
            {/* Filled and empty circles both in the muted ink, as the eip draws them in its ink2. */}
            {story.commonality !== null && (
                <CommonalityMeter
                    className="reader-story__commonality-meter"
                    score={story.commonality}
                    filledColor={COLORS.textSecondary}
                    emptyColor={COLORS.textSecondary}
                />
            )}
            {story.commonality !== null && endings && <span className="reader-story__meta-separator">·</span>}
            {endings && (
                <Box component="span" className="reader-story__endings" sx={{ overflow: "hidden", textOverflow: "ellipsis" }}>
                    {endings}
                </Box>
            )}
        </Box>
    );
}

/**
 * The corner chip: "Draft" (outline only) or "In progress" (white fill, so it reads on the
 * green face — the old page's green-pastel fill would vanish on a green key). Null for
 * neither. Both ink on a `markOutline` ring, the small-pastel-mark ring (CLAUDE.md § Buttons).
 */
function StoryCornerChip({ story }: { story: StoryListItem }) {
    const isDraft = story.publishedAt === null;
    const label = isDraft ? "Draft" : story.inProgress ? "In progress" : null;
    if (!label) return null;
    return (
        <Box
            component="span"
            className={`reader-story__chip reader-story__chip--${isDraft ? "draft" : "in-progress"}`}
            sx={{
                display: "inline-flex",
                alignItems: "center",
                fontFamily: FONTS.sans,
                fontSize: SIZE.micro,
                fontWeight: WEIGHT.semibold,
                lineHeight: LEADING.tight,
                color: isDraft ? COLORS.iconColor : COLORS.onSurface,
                backgroundColor: isDraft ? "transparent" : COLORS.white,
                boxShadow: `inset 0 0 0 1px ${COLORS.markOutline}`,
                borderRadius: "999px",
                px: 0.875,
                py: "2px",
                whiteSpace: "nowrap",
            }}
        >
            {label}
        </Box>
    );
}

export default ReaderStoryCollection;
