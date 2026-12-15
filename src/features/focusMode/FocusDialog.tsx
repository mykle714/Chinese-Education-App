import React from "react";
import { Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions, Button } from "@mui/material";
import { SIZE, WEIGHT } from "../../theme/scale";
import { FOCUS_DAILY_CARDS } from "../../../server/contracts/focusMode";
import type { MasteryWorldId } from "../../../server/contracts/wire";

/**
 * FocusDialog — every focus-mode popup (docs/FOCUS_MODE.md § 5), one component so their
 * look and wording stay one family. The copy names no world (owner, 2026-12-14):
 *
 *   turn-on   the lever was pulled while focus is off: the daily cap + confirm.
 *   turn-off  the lever was tapped while focus is on: confirm switching it off (title only).
 *   auto-on   first visit to a world whose focus was switched on for the learner when
 *             its Reading / Writing goal was turned on (docs/FOCUS_MODE.md § 1a). Info only.
 *   ended     the server switched focus off by itself (the pile is back under that world's FOCUS_DAILY_CARDS).
 *
 * No popup ever refuses a game: a focused flp break pads from outside today's set (§ 4a).
 * Same MUI Dialog treatment as the app's other confirms (NewGameConfirmDialog).
 * Callers: src/features/deckTower/useFocusLever.tsx (turn-on / turn-off / auto-on),
 * FocusEndedNoticeHost.tsx (ended).
 */

export type FocusDialogContent =
    | { kind: "turn-on"; world: MasteryWorldId }
    | { kind: "turn-off"; world: MasteryWorldId }
    | { kind: "auto-on"; world: MasteryWorldId }
    /** `worlds` is not named in the copy; FocusEndedNoticeHost acknowledges them on dismiss. */
    | { kind: "ended"; worlds: MasteryWorldId[] };

interface FocusDialogProps {
    /** null = closed. */
    content: FocusDialogContent | null;
    /** The dismissive answer (Not now / Keep it on / OK), and a backdrop tap. */
    onClose: () => void;
    /** The confirming answer — only turn-on and turn-off have one. */
    onConfirm?: () => void;
    /** A confirm is in flight: its button is disabled. */
    busy?: boolean;
}

/** The daily-cap paragraph — the turn-on popup's whole body, and the auto-on popup's second paragraph. */
function dailyCapParagraph(world: MasteryWorldId): string {
    const cap = FOCUS_DAILY_CARDS[world];
    return `Focus mode recommends ${cap} cards for you to focus on each day. When you complete all ${cap} cards, you're done for the day!`;
}

/** `body` is a list of paragraphs; an empty list draws no body at all (title + buttons only). */
function copyFor(content: FocusDialogContent): { title: string; body: string[]; dismiss: string; confirm?: string } {
    switch (content.kind) {
        case "turn-on":
            return {
                title: "Turn on focus mode?",
                body: [dailyCapParagraph(content.world)],
                dismiss: "Not now",
                confirm: "Turn on",
            };
        case "turn-off":
            return {
                title: "Turn off focus mode?",
                body: [],
                dismiss: "Keep it on",
                confirm: "Turn off",
            };
        case "auto-on":
            return {
                title: "Focus mode is on",
                body: [
                    "We turned on focus mode for you, because you have a lot of cards here. You can turn it off manually.",
                    dailyCapParagraph(content.world),
                ],
                dismiss: "Got it",
            };
        case "ended":
            return {
                title: "Focus mode is off",
                body: [
                    "Congratulations! You've worked your way back to a manageable deck size. We're turning focus mode off. " +
                        "Cards will be added back into the deck as they come off cooldown again.",
                ],
                dismiss: "Nice",
            };
    }
}

const FocusDialog: React.FC<FocusDialogProps> = ({ content, onClose, onConfirm, busy = false }) => {
    // Keep the last content while the dialog animates closed, so its text does not blank.
    const lastContent = React.useRef<FocusDialogContent | null>(content);
    if (content) lastContent.current = content;
    const shown = content ?? lastContent.current;
    const copy = shown ? copyFor(shown) : null;
    return (
        <Dialog className="focus-dialog" open={content !== null} onClose={onClose} maxWidth="xs">
            {copy && (
                <>
                    <DialogTitle className="focus-dialog__title" sx={{ fontSize: SIZE.bodyLg, fontWeight: WEIGHT.bold }}>
                        {copy.title}
                    </DialogTitle>
                    {copy.body.length > 0 && (
                        <DialogContent className="focus-dialog__content">
                            {copy.body.map((paragraph, i) => (
                                <DialogContentText
                                    key={i}
                                    className="focus-dialog__body"
                                    sx={{ fontSize: SIZE.body, mt: i > 0 ? 1.5 : 0 }}
                                >
                                    {paragraph}
                                </DialogContentText>
                            ))}
                        </DialogContent>
                    )}
                    <DialogActions className="focus-dialog__actions" sx={{ px: 3, pb: 2 }}>
                        <Button
                            className="focus-dialog__dismiss"
                            onClick={onClose}
                            size="small"
                            variant={copy.confirm ? "text" : "contained"}
                        >
                            {copy.dismiss}
                        </Button>
                        {copy.confirm && onConfirm && (
                            <Button
                                className="focus-dialog__confirm"
                                onClick={onConfirm}
                                disabled={busy}
                                variant="contained"
                                size="small"
                            >
                                {copy.confirm}
                            </Button>
                        )}
                    </DialogActions>
                </>
            )}
        </Dialog>
    );
};

export default FocusDialog;
