// The app's INVALID-OPERATION SHAKE — "no, not that": a damped side-to-side wobble.
//
// One definition so every refusal reads identically:
//   - dragging an already-sorted card on the sort cards page
//     (features/discover/AddCardsPage.tsx → `DraggableCard`);
//   - tapping your own row on the Follow leaderboard (features/follows/PersonRow.tsx → `refuseTap`).
// Replay it with hooks/useInvalidShake, which owns the restart-on-each-refusal trick.
// It lives in theme/ (not games/) so features/ can use it: features/ must not import games/.
//
// Use: spread INVALID_SHAKE_KEYFRAMES into an `sx` beside `animation: INVALID_SHAKE_ANIMATION`,
// or use hooks/useInvalidShake, which replays it in place on each refusal. (Re-keying the
// element also replays it, but strands a gesture in progress — see AddCardsPage.)
//
// Docs: docs/GAMES_FEATURE.md (`WRONG_SHAKE_KEYFRAMES`), docs/BUCKET_DROP_GAME.md,
// docs/SORT_CARDS_REQUIREMENTS.md § 4.5 "Already-sorted cards are locked".

/** How long one shake runs, ms. (Bubble Match's wrong-pair feedback beat.) */
export const INVALID_SHAKE_MS = 420;

/** The shake's `@keyframes`, as an MUI `sx` block. Name: `invalidShake`. */
export const INVALID_SHAKE_KEYFRAMES = {
    "@keyframes invalidShake": {
        "0%, 100%": { transform: "translateX(0)" },
        "20%": { transform: "translateX(-6px)" },
        "40%": { transform: "translateX(6px)" },
        "60%": { transform: "translateX(-4px)" },
        "80%": { transform: "translateX(4px)" },
    },
} as const;

/** The `animation` value that plays one shake. */
export const INVALID_SHAKE_ANIMATION = `invalidShake ${INVALID_SHAKE_MS}ms ease-in-out`;
