import { Box, ButtonBase, Typography } from "@mui/material";
import Icon from "../../components/Icon";
import ImposterWord from "./ImposterWord";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { SIZE, WEIGHT } from "../../theme/scale";
import { IMPOSTER_ROUNDS, type ImposterRoomView, type ImposterSeatView } from "../../../server/contracts/imposter";
import { GAME_HUE, ROLE_HUE, keycapShadow, labelSx, panelSx } from "./imposterStyles";

/**
 * ImposterBoard — every seat in the fixed TURN ORDER, with its emitted words by round
 * (docs/IMPOSTER_GAME.md § 2b–§ 2d).
 *
 * One row per seat: name + badges (You, AFK, a role chip when this viewer knows the role),
 * the round 1 / round 2 words, and the phase's live state:
 *   - turns: the seat whose turn it is wears the game hue;
 *   - discussion: a check on seats that pressed Ready to vote;
 *   - vote: the row is a BUTTON for every candidate (tap to vote, tap again to withdraw), and
 *     the voters' names show on the seat they voted for — votes are public and live (§ 2d);
 *   - after the vote: the chosen seat is marked.
 * A seat tile is a straight-lip keycap (imposterStyles → keycapShadow); a non-candidate in a
 * runoff, or any seat outside a vote, is a flat row.
 *
 * Each word is an ImposterWord (pinyin; tap for its dd popup → eip). A tap on a word never votes.
 *
 * Auto-emits are not marked: the view does not say which words were (§ 2b).
 *
 * Referenced by: src/features/imposter/ImposterPage.tsx.
 */
export interface ImposterBoardProps {
    room: ImposterRoomView;
    /** Your current vote, if any. */
    myVote: number | null;
    onVote(seat: number | null): void;
}

export default function ImposterBoard({ room, myVote, onVote }: ImposterBoardProps) {
    const voting = room.vote;
    const canVote = !!voting && !room.seats[room.mySeat].afk;
    const nameOf = (seat: number) => room.seats[seat]?.name ?? "?";

    return (
        <Box className="imposter-board" sx={{ ...panelSx, p: 1, display: "flex", flexDirection: "column", gap: 0.75 }}>
            <Box className="imposter-board__head" sx={{ display: "grid", gridTemplateColumns: "1fr 72px 72px", px: 1, pt: 0.5 }}>
                <Typography sx={labelSx}>Player</Typography>
                {Array.from({ length: IMPOSTER_ROUNDS }, (_, r) => (
                    <Typography key={r} sx={{ ...labelSx, textAlign: "center" }}>Round {r + 1}</Typography>
                ))}
            </Box>
            {room.order.map((seatNo) => {
                const seat = room.seats[seatNo];
                const isTurn = room.turn?.seat === seatNo;
                const isCandidate = !!voting && voting.candidates.includes(seatNo);
                const voters = voting ? voting.votes.filter((v) => v.target === seatNo).map((v) => v.voter) : [];
                const isMine = myVote === seatNo;
                const face = isMine ? GAME_HUE.tint : isTurn ? GAME_HUE.tint : COLORS.cardFace;
                const words = Array.from({ length: IMPOSTER_ROUNDS }, (_, r) => room.emitted.find((e) => e.seat === seatNo && e.round === r)?.word ?? null);
                const clickable = canVote && isCandidate;
                return (
                    <ButtonBase
                        key={seatNo}
                        // A div, not a native <button>: a DISABLED <button> swallows clicks on
                        // everything inside it, which made the row's tappable words dead outside a
                        // vote (and a word's role="button" may not nest inside a <button>).
                        // ButtonBase still adds role="button", tabIndex and aria-disabled.
                        component="div"
                        className={`imposter-board__seat${isTurn ? " imposter-board__seat--turn" : ""}${isMine ? " imposter-board__seat--voted" : ""}`}
                        disabled={!clickable}
                        onClick={() => onVote(isMine ? null : seatNo)}
                        aria-label={clickable ? (isMine ? `Withdraw your vote for ${seat.name}` : `Vote for ${seat.name}`) : undefined}
                        sx={{
                            display: "grid",
                            gridTemplateColumns: "1fr 72px 72px",
                            alignItems: "center",
                            textAlign: "left",
                            minHeight: 48,
                            px: 1,
                            py: 0.5,
                            borderRadius: "10px",
                            backgroundColor: face,
                            boxShadow: clickable ? keycapShadow(face) : `inset 0 0 0 1px ${isTurn ? GAME_HUE.mid : "transparent"}`,
                            mb: clickable ? "3px" : 0,
                            opacity: voting && !isCandidate ? 0.55 : 1,
                            "&.Mui-disabled": { color: "inherit" },
                        }}
                    >
                        <Box className="imposter-board__seat-who" sx={{ display: "flex", flexDirection: "column", gap: 0.25, minWidth: 0 }}>
                            <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, minWidth: 0 }}>
                                {room.ready.includes(seatNo) && room.vote === null && room.result === null && (
                                    <Icon name="check_circle" size={16} color={GAME_HUE.mark} />
                                )}
                                {room.chosen === seatNo && <Icon name="how_to_vote" size={16} color={COLORS.onSurface} />}
                                <Typography noWrap sx={{ fontFamily: FONTS.sans, fontSize: SIZE.body, fontWeight: isTurn ? WEIGHT.bold : WEIGHT.semibold, color: COLORS.onSurface }}>
                                    {seat.name}
                                </Typography>
                                <SeatBadges seat={seat} />
                            </Box>
                            {voters.length > 0 && (
                                <Typography className="imposter-board__voters" noWrap sx={{ fontFamily: FONTS.sans, fontSize: SIZE.micro, color: COLORS.textSecondary }}>
                                    ← {voters.map(nameOf).join(", ")}
                                </Typography>
                            )}
                        </Box>
                        {words.map((word, r) => (
                            <Box key={r} className="imposter-board__word" sx={{ display: "flex", justifyContent: "center" }}>
                                {word ? (
                                    <ImposterWord word={word} room={room} size="sm" />
                                ) : (
                                    <Typography sx={{ fontFamily: FONTS.sans, fontSize: SIZE.caption, color: COLORS.textFaint }}>
                                        {isTurn && room.turn?.round === r ? "…" : "—"}
                                    </Typography>
                                )}
                            </Box>
                        ))}
                    </ButtonBase>
                );
            })}
        </Box>
    );
}

/** You / AFK, and the role chip (bots are hidden: no badge, docs/IMPOSTER_GAME.md § 3b) when this viewer knows the seat's role. */
function SeatBadges({ seat }: { seat: ImposterSeatView }) {
    const chip = (label: string, fill: string) => (
        <Box
            component="span"
            className="imposter-board__badge"
            sx={{
                flex: "0 0 auto",
                px: 0.75,
                borderRadius: "6px",
                border: `1px solid ${COLORS.border}`,
                backgroundColor: fill,
                fontFamily: FONTS.sans,
                fontSize: SIZE.micro,
                fontWeight: WEIGHT.semibold,
                color: COLORS.onSurface,
                lineHeight: "18px",
            }}
        >
            {label}
        </Box>
    );
    return (
        <>
            {seat.isYou && chip("You", COLORS.background)}
            {seat.afk && chip("Away", COLORS.background)}
            {seat.role === "imposter" && chip("Imposter", ROLE_HUE.imposter.tint)}
            {seat.role === "crew" && !seat.isYou && chip("Crew", ROLE_HUE.crew.tint)}
        </>
    );
}
