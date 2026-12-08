import { useState } from "react";
import { Box, Typography, useMediaQuery } from "@mui/material";
import { keyframes } from "@mui/material/styles";
import { Row, RowList } from "../../components/primitives";
import SwipeToDeleteRow from "./SwipeToDeleteRow";
import ReaderDocumentGrid from "./ReaderDocumentGrid";
import ReaderStoryCollection from "./ReaderStoryCollection";
import type { ReaderStories } from "./useReaderStories";
import type { StoryListItem } from "../../../server/contracts/stories";
import type { ReaderListView } from "./useReaderListView";
import type { Text } from "../../types";
import { readerMessageSx, readerMutedTextSx } from "../../reading/readerStyles";
import type { Tier2Look } from "../../timeOfDay/tier2Look";
import { iconImageUrl } from "../../cardIcons/cardIconLayout";
import Icon from "../../components/Icon";
import { COLORS } from "../../theme/colors";
import { HALF_KEYCAP_LIP_PX } from "../../theme/halfKeycap";
import { documentKeyRowTones, documentKeySx } from "./readerDocumentKey";
import { formatJournalDate, isJournal, readerDocumentGlyph, readerDocumentHue, type ReaderCollection } from "./readerListOrder";

/** The collection swap's slide — the Friends tab's (FriendsBody VIEW_SLIDE_*). */
const COLLECTION_SLIDE_MS = 280;
const COLLECTION_SLIDE_EASING = "cubic-bezier(0.2, 0.8, 0.2, 1)";
const slideInFromRight = keyframes`from { transform: translateX(100%); } to { transform: translateX(0); }`;
const slideInFromLeft = keyframes`from { transform: translateX(-100%); } to { transform: translateX(0); }`;

/** Empty-state copy per collection. */
const EMPTY_MESSAGE: Record<ReaderCollection, string> = {
    document: "No documents yet.",
    journal: "No journal entries yet. Tap New entry to write one.",
    adventure: "No adventures yet.",
};

interface TextSidebarProps {
    /** The page's time-of-day look (ReaderPage → useTier2Look): rows, cards, copy colours. */
    look: Tier2Look;
    /** Already filtered to `collection` and sorted (ReaderPage, readerListOrder.ts). Empty for Adventures. */
    texts: Text[];
    /** The Adventures collection's stories + their load state (useReaderStories), drawn instead of `texts` while it is selected. */
    stories: ReaderStories;
    /** Open a story card (ReaderPage → handleStoryOpen: an own draft opens its editor). */
    onStoryOpen: (story: StoryListItem) => void;
    loading: boolean;
    error: string | null;
    // A failed swipe-delete, shown above the list (the list itself stays).
    actionError: string | null;
    onDismissActionError: () => void;
    onTextSelect: (text: Text) => void;
    // LIST view: swipe-left → Delete. Deletes immediately (iPhone style, no confirmation).
    onDelete: (text: Text) => void;
    // Which body to draw (the toolbar's grid/list toggle, useReaderListView.ts).
    view: ReaderListView;
    // GRID view: Delete from a card's ⋯ menu — ReaderPage confirms first.
    onRequestDelete: (text: Text) => void;
    /** The selected collection tile (useReaderCollection.ts). Keys the slide + empty copy. */
    collection: ReaderCollection;
    /** Where the body enters from after a collection change; null = no slide (first paint). */
    slideFrom: "left" | "right" | null;
}

/**
 * The Reader's document list (`/reader`, rendered by ReaderPage) in the Friends panel's
 * flat look on the Tier 2 time-of-day ground (readerStyles.ts):
 *
 *   - ABOVE it (rendered by ReaderPage, not here): the Documents / Journal selector
 *     (ReaderCollectionTiles) and the list toolbar (ReaderListToolbar: New document,
 *     sort, grid/list). Changing the collection slides this body in from the side the new
 *     tile sits on (Friends' carousel rule) — `collection` + `slideFrom`.
 *   - Below it, ONE of two bodies, by `view` (the header toggle on ReaderPage,
 *     useReaderListView.ts): the GRID (default) is ReaderDocumentGrid — 2-column cards,
 *     centred icon, title below, Delete behind a ⋯ menu with a confirmation; the LIST is
 *     described next.
 *   - LIST: a `RowList` of `Row`s (the shelf system's `.rw`), each a DOCUMENT KEY like the
 *     grid's cards (readerDocumentKey.ts, since 2026-11-27): the whole row is a half keycap
 *     in the document's hue (`documentKeySx` in its `sx`, ink tones via
 *     `documentKeyRowTones`), with the glyph — or the picked icon, texts."iconId" — bare
 *     on it in the avatar slot (no avatar box), the title, and a chevron because the row
 *     navigates. A journal entry (texts.kind = 'journal') is yellow with its `createdAt`
 *     date as the subtitle. Every other document is purple (the Documents key's hue);
 *     the learner's own can be swiped left to Delete (SwipeToDeleteRow), a built-in cannot. (Until 2026-11-27:
 *     flat white/slate rows with a 36px pastel avatar.)
 *   - ADVENTURES (the third collection, FEATURE_FLAGS.cyoa; since 2026-11-27) draws the
 *     cyoa story list instead of texts — ReaderStoryCollection, green story keys in the
 *     same two views — with the stories' own loading / error state (useReaderStories).
 *   - Loading / empty / error states are plain text lines, as on the Friends board.
 *
 * Despite its name this has not been a sidebar since the Reader went mobile-only; it is
 * the list body of ReaderPage. Docs: docs/USER_DOCUMENT_FEATURE_SUMMARY.md § Frontend.
 * Layer: feature view (src/features/reader).
 */
function TextSidebar({
    look,
    texts,
    stories,
    onStoryOpen,
    loading: textsLoading,
    error: textsError,
    actionError,
    onDismissActionError,
    onTextSelect,
    onDelete,
    view,
    onRequestDelete,
    collection,
    slideFrom,
}: TextSidebarProps) {
    // At most one row is swiped open at a time; opening another closes this one.
    const [openRowId, setOpenRowId] = useState<string | null>(null);
    const reduceMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
    // Adventures draws stories, with their own load state; the other collections draw texts.
    const isAdventure = collection === "adventure";
    const loading = isAdventure ? stories.loading : textsLoading;
    const error = isAdventure ? stories.error : textsError;
    const itemCount = isAdventure ? stories.stories.length : texts.length;
    return (
        <Box className="reader-page-sidebar-content" sx={{ display: "flex", flexDirection: "column" }}>

            {error && (
                <Typography className="reader-page-sidebar-error" sx={{ ...readerMessageSx(look), px: "22px", pt: 1.5 }}>
                    {error}
                </Typography>
            )}

            {/* Delete failure (the row is restored by ReaderPage). Tap to dismiss — the
                Friends panel's error lines carry no close button either. */}
            {actionError && (
                <Typography
                    className="reader-page-sidebar-action-error"
                    onClick={onDismissActionError}
                    sx={{ ...readerMessageSx(look), px: "22px", pt: 1.5, cursor: "pointer" }}
                >
                    {actionError}
                </Typography>
            )}

            {/* Loading text rather than a spinner: the list is one small query and a
                spinner flashes more than it informs (same call as the Friends board). */}
            {loading && (
                <Typography className="reader-page-sidebar-loading" sx={readerMutedTextSx(look)}>Loading…</Typography>
            )}

            {/* The swapped area. `key={collection}` remounts the body so its slide plays;
                `overflow: hidden` keeps it from painting over the tiles mid-slide. */}
            <Box className="reader-page-sidebar-collection-viewport" sx={{ overflow: "hidden" }}>
            <Box
                key={collection}
                className={`reader-page-sidebar-collection reader-page-sidebar-collection--${collection}`}
                // NOTE: each body pads its own foot by the keys' lip (ReaderDocumentGrid's
                // padding, the RowList's paddingBottom): the viewport above clips at
                // overflow: hidden, and the last key's lip paints below its box.
                sx={slideFrom && !reduceMotion
                    ? { animation: `${slideFrom === "right" ? slideInFromRight : slideInFromLeft} ${COLLECTION_SLIDE_MS}ms ${COLLECTION_SLIDE_EASING}` }
                    : undefined}
            >
            {!loading && !error && itemCount === 0 && (
                <Typography className="reader-page-sidebar-empty" sx={readerMutedTextSx(look)}>
                    {EMPTY_MESSAGE[collection]}
                </Typography>
            )}

            {/* Texts list — each user document is a SwipeToDeleteRow (swipe left →
            Delete). No per-row edit: content is edited inside the open document. */}
            {/* Adventures — the story keys, in either view (ReaderStoryCollection). */}
            {isAdventure && !loading && !error && itemCount > 0 && (
                <ReaderStoryCollection look={look} stories={stories.stories} view={view} onOpen={onStoryOpen} />
            )}

            {!isAdventure && !loading && !error && texts.length > 0 && view === "grid" && (
                <ReaderDocumentGrid look={look} texts={texts} onTextSelect={onTextSelect} onRequestDelete={onRequestDelete} />
            )}

            {!isAdventure && !loading && !error && texts.length > 0 && view === "list" && (
                <RowList className="reader-page-sidebar-texts-list" sx={{ paddingBottom: `${HALF_KEYCAP_LIP_PX}px` }}>
                    {texts.map((text) => {
                        const hue = readerDocumentHue(text);
                        const row = (
                            <Row
                                className="reader-page-sidebar-text-button"
                                // The icon sits BARE on the hued key (no avatar box): the
                                // learner's picked icon (texts."iconId"), else the glyph.
                                avatar={text.iconId ? (
                                    <Box
                                        component="img"
                                        className="reader-page-sidebar-text-icon-image"
                                        src={iconImageUrl(text.iconId)}
                                        alt=""
                                        sx={{ width: 30, height: 30, objectFit: "contain", display: "block", flexShrink: 0 }}
                                    />
                                ) : (
                                    <Icon
                                        name={readerDocumentGlyph(text)}
                                        size={24}
                                        color={COLORS.onSurface}
                                        className="reader-page-sidebar-text-icon-glyph"
                                    />
                                )}
                                title={text.title}
                                // A journal entry's date (its createdAt); other documents have no subtitle.
                                subtitle={isJournal(text) ? formatJournalDate(text.createdAt) : undefined}
                                chevron
                                tones={documentKeyRowTones(hue)}
                                onClick={() => onTextSelect(text)}
                                sx={documentKeySx(hue, look)}
                            />
                        );
                        return (
                            <Box className="reader-page-sidebar-text-item" key={text.id}>
                                {text.isUserCreated ? (
                                    <SwipeToDeleteRow
                                        groundColor={look.ground}
                                        open={openRowId === text.id}
                                        onOpenChange={(isOpen) => setOpenRowId(isOpen ? text.id : null)}
                                        onDelete={() => {
                                            setOpenRowId(null);
                                            onDelete(text);
                                        }}
                                    >
                                        {row}
                                    </SwipeToDeleteRow>
                                ) : row}
                            </Box>
                        );
                    })}
                </RowList>
            )}
            </Box>
            </Box>
        </Box>
    );
}

export default TextSidebar;
