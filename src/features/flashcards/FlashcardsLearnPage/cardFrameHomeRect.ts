/**
 * cardFrameHomeRect — the flp card frame's box on screen as it is with the cards IN PLACE, even
 * while they are dragged down or away for the study group's chat (useCardsPullDown slides the
 * card slot with a transform). Everything that lays something over the card, or aims at it,
 * must read this rather than `getBoundingClientRect`, or it follows the cards off the screen.
 *
 * Layer: flp DOM helper. Depended on by: hintPawn/useSpaceBelowCard.ts;
 * src/features/deckTower/useTowerStudy.ts (the study camera's frame, the count card's landing).
 * Docs: docs/STUDY_GROUPS.md § 5a.
 */
export function cardFrameHomeRect(frame: HTMLElement): DOMRect {
    const rect = frame.getBoundingClientRect();
    const slot = frame.closest(".mobile-demo-card-slot");
    const slid = slot ? new DOMMatrixReadOnly(getComputedStyle(slot).transform).m42 : 0;
    return slid === 0 ? rect : new DOMRect(rect.x, rect.y - slid, rect.width, rect.height);
}
