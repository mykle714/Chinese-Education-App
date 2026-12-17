import { makeProjector } from "../deckTower/iso/geometry";
import { HEAD_CENTRE, HEAD_RADIUS, pawnFigure, REST_POSE } from "../deckTower/iso/pawnFigure";

/**
 * pawnSize — the study-group pawn's still figure and its size at scale 1, px.
 *
 * Layer: pure geometry (no React, no DOM).
 * Depended on by: StudyGroupPawn.tsx, __tests__/seatLayout.test.ts (the pawn fits the area).
 * Docs: docs/STUDY_GROUPS.md § 3 (the pawn).
 */

/** Sized to look out over the cards: the head of the member straight across clears their top edge. */
const PROJ = makeProjector(27);

export const STUDY_GROUP_PAWN_FIGURE = pawnFigure(PROJ, { x: 0, y: 0, z: 0 }, REST_POSE);
export const STUDY_GROUP_PAWN_HEIGHT_PX = HEAD_CENTRE * PROJ.heightUnit + HEAD_RADIUS * PROJ.facingScaleAt(0, 0, 0);
/** The head is the widest part. */
export const STUDY_GROUP_PAWN_WIDTH_PX = STUDY_GROUP_PAWN_FIGURE.head.r * 2;
