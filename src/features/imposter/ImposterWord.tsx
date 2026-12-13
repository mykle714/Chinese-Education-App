import { useContext, useEffect, useRef, useState } from "react";
import { Box } from "@mui/material";
import ForeignText, { type CPCDSize } from "../../components/ForeignText";
import CpcdPopup from "../../components/CpcdPopup";
import { stripParentheses } from "../../utils/definitionUtils";
import type { ImposterRoomView } from "../../../server/contracts/imposter";
import { ImposterOpenWordContext } from "./imposterWordContext";

/**
 * ImposterWord — one shown word (role card, board, results) as a cpcd row with its pinyin, and
 * TAPPABLE: a tap floats the est's definition popup (the shared CpcdPopup, in its LINKED form —
 * the chevron) captioned with the word's dd, and a tap on that popup opens the word's eip
 * (docs/IMPOSTER_GAME.md § 2b "Pinyin and gloss on shown words").
 *
 * Pinyin and dd both come from the snapshot (`room.pinyin`, `room.gloss`), filled server-side
 * by ImposterService.wordFactsFor. A word with no gloss (not a det headword, or not looked up
 * yet) is not tappable: there is nothing to caption and no det row for the eip.
 *
 * The tap stops propagation, so a word on a vote-able board seat does not cast a vote, and
 * forces `pointer-events: auto`, because a disabled MUI ButtonBase (a seat outside a vote)
 * switches pointer events off for its whole subtree. (That only works because the board's seat
 * ButtonBase renders as a div: a disabled native <button> would swallow the click outright.)
 *
 * Tap mechanics follow SegmentedSentenceDisplay's popup: open on tap, the popup absorbs its own
 * pointerdown (preventDefault stops the ghost click landing behind it once it closes), and a
 * pointerdown anywhere else dismisses it.
 *
 * Drilling in DISMISSES the popup (owner, 2026-12-12), two ways: the popup closes when the eip
 * opens (`eipOpen` from ImposterOpenWordContext — the eip opens only after its async lookup),
 * and the word ignores taps for `GHOST_TAP_MS` after the drill, because the touch's synthesized
 * click lands on the word under the fading popup and would toggle the popup straight back open.
 *
 * Referenced by: ImposterBoard.tsx, ImposterStatus.tsx.
 */
/** How long after a drill-in the word ignores taps (the touch's trailing synthesized click). */
const GHOST_TAP_MS = 600;

export interface ImposterWordProps {
    word: string;
    room: Pick<ImposterRoomView, "pinyin" | "gloss">;
    size: CPCDSize;
}

export default function ImposterWord({ word, room, size }: ImposterWordProps) {
    const eip = useContext(ImposterOpenWordContext);
    const eipOpen = eip?.eipOpen ?? false;
    const gloss = room.gloss[word] ?? null;
    const anchorRef = useRef<HTMLSpanElement | null>(null);
    const cardRef = useRef<HTMLDivElement | null>(null);
    const [open, setOpen] = useState(false);
    const [pressed, setPressed] = useState(false);
    const drilledAtRef = useRef(0);

    // The eip is up: no popup floats over (or under) it.
    useEffect(() => {
        if (eipOpen) setOpen(false);
    }, [eipOpen]);

    // A pointerdown off the word and off its popup dismisses the popup.
    useEffect(() => {
        if (!open) return;
        const onDown = (event: PointerEvent) => {
            const target = event.target as Node | null;
            if (target && (anchorRef.current?.contains(target) || cardRef.current?.contains(target))) return;
            setOpen(false);
        };
        document.addEventListener("pointerdown", onDown, true);
        return () => document.removeEventListener("pointerdown", onDown, true);
    }, [open]);

    const text = <ForeignText text={word} pronunciation={room.pinyin[word] ?? null} language="zh" size={size} />;
    if (!gloss) return text;

    const interactive = !!eip;
    const toggle = () => {
        if (eipOpen || Date.now() - drilledAtRef.current < GHOST_TAP_MS) return;
        setOpen((wasOpen) => !wasOpen);
    };
    return (
        <Box
            component="span"
            ref={anchorRef}
            className="imposter-word"
            role="button"
            tabIndex={0}
            aria-label={`${word}: ${gloss}`}
            onClick={(event) => {
                event.stopPropagation();
                toggle();
            }}
            onKeyDown={(event) => {
                if (event.key !== "Enter" && event.key !== " ") return;
                event.preventDefault();
                event.stopPropagation();
                toggle();
            }}
            sx={{ display: "inline-flex", cursor: "pointer", pointerEvents: "auto", borderRadius: "6px" }}
        >
            {text}
            <CpcdPopup
                open={open}
                anchorEl={anchorRef.current}
                cardRef={cardRef}
                className="imposter-word-popup"
                text={stripParentheses(gloss)}
                interactive={interactive}
                // Another tap on the same word must not replay a stale grow-in.
                contentKey={word}
                pressed={pressed}
                // The popup is a React child of the word (portaled in the DOM only), so its
                // events bubble here: stop them, or a popup tap re-toggles the word / votes.
                onClick={(event) => event.stopPropagation()}
                onPointerDown={(event) => {
                    event.stopPropagation();
                    if (!interactive) return;
                    event.preventDefault();
                    setPressed(true);
                }}
                onPointerUp={
                    eip
                        ? (event) => {
                              event.stopPropagation();
                              event.preventDefault();
                              setPressed(false);
                              setOpen(false);
                              drilledAtRef.current = Date.now();
                              eip.openWord(word);
                          }
                        : undefined
                }
                onPointerLeave={interactive ? () => setPressed(false) : undefined}
                onPointerCancel={interactive ? () => setPressed(false) : undefined}
            />
        </Box>
    );
}
