import { useState } from "react";
import { Box, Menu, MenuItem, Typography } from "@mui/material";
import Icon from "../../components/Icon";
import type { Text } from "../../types";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { LEADING, SIZE, WEIGHT } from "../../theme/scale";
import { iconImageUrl } from "../../cardIcons/cardIconLayout";
import { readerMenuPaperSx } from "../../reading/readerStyles";
import type { Tier2Look } from "../../timeOfDay/tier2Look";
import { HALF_KEYCAP_LIP_PX } from "../../theme/halfKeycap";
import { KEYCAP_PRESSED_CLASS } from "../../theme/keycapPress";
import { documentKeySx } from "./readerDocumentKey";

/** The picked icon's size on the card, px (icons8 artwork carries its own padding, hence larger than the glyph). */
const CARD_ICON_IMAGE_PX = 52;
/** The fallback glyph's size on the card, px. */
const CARD_GLYPH_PX = 36;
import { formatJournalDate, isJournal, readerDocumentGlyph, readerDocumentHue } from "./readerListOrder";

/**
 * The Reader's GRID view (`/reader`, the default — useReaderListView.ts): a 2-column grid
 * of 4:5 PORTRAIT DOCUMENT KEYS — each card is a whole half keycap in the document's hue
 * (readerDocumentKey.ts → `documentKeySx`; redesigned 2026-11-27, owner's call "redo the
 * grid style documents"), with the document's icon bare and centred on it and the title
 * below (two lines, then an ellipsis); the pair is centred vertically in the card.
 *
 *   - CARD — RAMP[hue].mid face on a 2px RAMP[hue].mark lip, the look's outline ring,
 *     16px corner, the snap press (theme/halfKeycap.ts). Hue from readerListOrder.ts →
 *     `readerDocumentHue`: yellow for a journal entry, purple for any document (its
 *     collection's hue) — as in the list. A pastel, so the same by day and night; text and
 *     glyph on it are ink (COLORS.onSurface).
 *   - ICON — the picked icon (texts."iconId", 52px) or the fallback glyph
 *     (readerDocumentGlyph, 36px), straight on the face: no inner pastel tile now that
 *     the whole card carries the hue.
 *   - JOURNAL DATE — a journal entry's card shows its `createdAt` date under the title.
 *   - ⋯ MENU — top-right, on the learner's OWN documents only (a built-in text cannot be
 *     deleted). It holds one item, Delete, which asks the parent to confirm
 *     (`onRequestDelete` → DeleteDocumentDialog on ReaderPage). The swipe gesture of
 *     the list view does not exist here — it does not read on a 2-column grid. The ⋯ is a
 *     bare ink glyph printed on the key; while the card is held it sinks with it
 *     (`:has` on the item — see RIDES WITH THE CARD below).
 *
 * Until 2026-11-27: flat white/slate cards on a `line` hairline with the icon in a 64px
 * pastel tile.
 *
 * DOM note: the ⋯ button is a SIBLING of the card's tap target, not a child — a
 * <button> inside a <button> is invalid HTML and its tap would also open the document.
 *
 * Gutters / gap match the Documents / Journal keys above it (16px sides, 10px gap) so the
 * grid's two columns line up with those two keys. The grid pads its foot by the lip: the
 * collection viewport around it clips (TextSidebar), and the last row's lip paints below
 * its box.
 *
 * Docs: docs/USER_DOCUMENT_FEATURE_SUMMARY.md § List views.
 * Layer: feature view (src/features/reader). Rendered by: TextSidebar.tsx.
 */

interface ReaderDocumentGridProps {
    /** The page's time-of-day look (ReaderPage → useTier2Look). */
    look: Tier2Look;
    texts: Text[];
    onTextSelect: (text: Text) => void;
    /** Delete chosen from a card's ⋯ menu — the parent confirms before deleting. */
    onRequestDelete: (text: Text) => void;
}

function ReaderDocumentGrid({ look, texts, onTextSelect, onRequestDelete }: ReaderDocumentGridProps) {
    // The ⋯ menu is one shared MUI Menu anchored to whichever card's button opened it.
    const [menu, setMenu] = useState<{ anchor: HTMLElement; text: Text } | null>(null);

    return (
        <Box
            className="reader-document-grid"
            sx={{
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                gap: "10px",
                // Foot padding = the lip: the last row's lip paints below its box, and the
                // collection viewport (TextSidebar) clips at overflow: hidden.
                padding: `13px 16px ${HALF_KEYCAP_LIP_PX}px`,
            }}
        >
            {texts.map((text) => {
                const hue = readerDocumentHue(text);
                return (
                    <Box
                        className="reader-document-grid__item"
                        key={text.id}
                        sx={{
                            position: "relative",
                            minWidth: 0,
                            // RIDES WITH THE CARD: the ⋯ is a sibling of the card (DOM
                            // note above), so it would stay put while the key sinks. While
                            // the card is held (`:active`, or the press delegate's class),
                            // drop the ⋯ by the same lip so it reads as printed on the key.
                            [`&:has(.reader-document-grid__card:active, .reader-document-grid__card.${KEYCAP_PRESSED_CLASS}) .reader-document-grid__more-button`]: {
                                transform: `translateY(${HALF_KEYCAP_LIP_PX}px)`,
                            },
                        }}
                    >
                        {/* The card itself — the tap target that opens the document. */}
                        <Box
                            component="button"
                            type="button"
                            className="reader-document-grid__card"
                            onClick={() => onTextSelect(text)}
                            sx={{
                                width: "100%",
                                // A 4:5 PORTRAIT cell (owner's call 2026-11-17, after 2:3 and A4 read too tall), so every
                                // card is the same size whatever its title's length.
                                aspectRatio: "4 / 5",
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "center",
                                // The icon + title group sits in the card's vertical middle.
                                justifyContent: "center",
                                gap: "10px",
                                // Extra top room so a long title never runs under the ⋯.
                                padding: "22px 12px 14px",
                                cursor: "pointer",
                                font: "inherit",
                                color: COLORS.onSurface,
                                // Opts out of the ~300ms double-tap-zoom delay.
                                touchAction: "manipulation",
                                // The document key: hued face, 2px lip, ring, snap press.
                                ...documentKeySx(hue, look),
                            }}
                        >
                            {/* The icon, bare on the hued face. */}
                            {text.iconId ? (
                                <Box
                                    component="img"
                                    className="reader-document-grid__icon-image"
                                    src={iconImageUrl(text.iconId)}
                                    alt=""
                                    sx={{ width: CARD_ICON_IMAGE_PX, height: CARD_ICON_IMAGE_PX, objectFit: "contain", display: "block", flexShrink: 0 }}
                                />
                            ) : (
                                <Icon
                                    name={readerDocumentGlyph(text)}
                                    size={CARD_GLYPH_PX}
                                    color={COLORS.onSurface}
                                    className="reader-document-grid__icon-glyph"
                                />
                            )}
                            <Typography
                                className="reader-document-grid__title"
                                sx={{
                                    fontFamily: FONTS.sans,
                                    fontSize: 14.5,
                                    fontWeight: WEIGHT.semibold,
                                    letterSpacing: "-0.01em",
                                    lineHeight: LEADING.tight,
                                    // Ink on the pastel face, by day and night.
                                    color: COLORS.onSurface,
                                    textAlign: "center",
                                    width: "100%",
                                    overflowWrap: "anywhere",
                                    // Two lines, then an ellipsis.
                                    display: "-webkit-box",
                                    WebkitLineClamp: 2,
                                    WebkitBoxOrient: "vertical",
                                    overflow: "hidden",
                                }}
                            >
                                {text.title}
                            </Typography>
                            {/* A journal entry's date (its createdAt), under the title. */}
                            {isJournal(text) && (
                                <Typography
                                    className="reader-document-grid__journal-date"
                                    sx={{
                                        fontFamily: FONTS.sans,
                                        fontSize: SIZE.caption,
                                        color: COLORS.textSecondary,
                                        lineHeight: LEADING.tight,
                                        // The title gives up its space first; the date stays one line.
                                        marginTop: "-4px",
                                        whiteSpace: "nowrap",
                                    }}
                                >
                                    {formatJournalDate(text.createdAt)}
                                </Typography>
                            )}
                        </Box>

                        {/* ⋯ — own documents only. */}
                        {text.isUserCreated && (
                            <Box
                                component="button"
                                type="button"
                                className="reader-document-grid__more-button"
                                aria-label={`More actions for ${text.title}`}
                                aria-haspopup="menu"
                                onClick={(e: React.MouseEvent<HTMLElement>) => setMenu({ anchor: e.currentTarget, text })}
                                sx={{
                                    position: "absolute",
                                    top: 4,
                                    right: 4,
                                    width: 32,
                                    height: 32,
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    padding: 0,
                                    border: "none",
                                    borderRadius: "10px",
                                    background: "transparent",
                                    cursor: "pointer",
                                    touchAction: "manipulation",
                                }}
                            >
                                {/* Ink on the pastel face (look.ink2 would be light at night). */}
                                <Icon name="more_horiz" size={20} color={COLORS.onSurface} />
                            </Box>
                        )}
                    </Box>
                );
            })}

            {/* The card ⋯ menu — flat Reader look (readerStyles.ts): the look's surface, hairline, no elevation. */}
            <Menu
                className="reader-document-grid__menu"
                anchorEl={menu?.anchor ?? null}
                open={menu !== null}
                onClose={() => setMenu(null)}
                anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                transformOrigin={{ vertical: "top", horizontal: "right" }}
                slotProps={{
                    paper: { elevation: 0, sx: { ...readerMenuPaperSx(look), minWidth: 148 } },
                }}
            >
                <MenuItem
                    className="reader-document-grid__menu-delete"
                    onClick={() => {
                        const target = menu?.text;
                        setMenu(null);
                        if (target) onRequestDelete(target);
                    }}
                    sx={{ gap: "10px", py: 1.25 }}
                >
                    {/* dangerInk is plain ink in v2, so the look's ink (light at night). */}
                    <Icon name="delete" size={19} color={look.ink} />
                    <Typography
                        className="reader-document-grid__menu-delete-label"
                        sx={{ fontFamily: FONTS.sans, fontSize: SIZE.body, fontWeight: WEIGHT.medium, color: look.ink }}
                    >
                        Delete
                    </Typography>
                </MenuItem>
            </Menu>
        </Box>
    );
}

export default ReaderDocumentGrid;
