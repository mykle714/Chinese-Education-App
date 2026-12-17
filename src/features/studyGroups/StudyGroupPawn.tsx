import React from "react";
import { Box } from "@mui/material";
import { COLORS } from "../../theme/colors";
import { STUDY_GROUP_PAWN_FIGURE as FIGURE, STUDY_GROUP_PAWN_HEIGHT_PX as HEIGHT_PX, STUDY_GROUP_PAWN_WIDTH_PX as WIDTH_PX } from "./pawnSize";

/**
 * StudyGroupPawn — the ink pawn sitting behind a study-group member's cards, facing the
 * circle's centre, so the cards read as swiped by someone (docs/STUDY_GROUPS.md § 3).
 *
 * Layer: feature view. The iso kit's figure (iso/pawnFigure.ts) at rest, computed once in pawnSize.ts: the
 * same silhouette as the flp's hint pawn. Its movement is StudyGroupStack's, written onto the
 * element behind `ref`. The box's bottom centre is the pawn's feet.
 */
const StudyGroupPawn: React.FC<{ ref?: React.Ref<HTMLDivElement> }> = ({ ref }) => (
    <Box
        ref={ref}
        className="study-group-pawn"
        sx={{ position: "absolute", left: -WIDTH_PX / 2, top: -HEIGHT_PX, width: WIDTH_PX, height: HEIGHT_PX, transformOrigin: "50% 100%" }}
    >
        <svg
            className="study-group-pawn__figure"
            viewBox={`${-WIDTH_PX / 2} ${-HEIGHT_PX} ${WIDTH_PX} ${HEIGHT_PX}`}
            width={WIDTH_PX}
            height={HEIGHT_PX}
            style={{ display: "block", overflow: "visible" }}
        >
            <path className="study-group-pawn__body" d={FIGURE.bodyPath} fill={COLORS.onSurface} />
            <circle className="study-group-pawn__head" cx={FIGURE.head.cx} cy={FIGURE.head.cy} r={FIGURE.head.r} fill={COLORS.onSurface} />
        </svg>
    </Box>
);

export default StudyGroupPawn;
