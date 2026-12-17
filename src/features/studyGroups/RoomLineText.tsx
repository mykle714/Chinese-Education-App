import React from "react";
import { Box } from "@mui/material";
import { WEIGHT } from "../../theme/scale";
import type { RoomLine } from "./roomFeed";

/**
 * RoomLineText — one study-group line as inline text: "name: message", or
 * "name has seen 25 cards today!", with the name (and its colon) in its speaker's own colour
 * (docs/STUDY_GROUPS.md § 5a). Every place a line is drawn uses this, so the format is one.
 *
 * Layer: feature view. The host supplies size, font and ground, which must be light
 * (`SPEAKER_INKS`). Depended on by: StudyGroupMessages.tsx, StudyGroupChat.tsx.
 */
const RoomLineText: React.FC<{ line: RoomLine }> = ({ line }) => (
    <>
        <Box component="span" className="room-line__name" sx={{ fontWeight: WEIGHT.semibold }} style={{ color: line.ink }}>
            {line.kind === "chat" ? `${line.speaker.name}:` : line.speaker.name}
        </Box>
        {line.kind === "chat" ? ` ${line.text}` : ` has seen ${line.count} cards today!`}
    </>
);

export default RoomLineText;
