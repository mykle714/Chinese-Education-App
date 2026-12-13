import { Box, Button, Typography } from "@mui/material";
import ImposterWord from "./ImposterWord";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { SIZE, WEIGHT } from "../../theme/scale";
import type { ImposterEndReason, ImposterPhase, ImposterRoomView } from "../../../server/contracts/imposter";
import { useCountdown } from "./useImposterGame";
import { GAME_HUE, ROLE_HUE, bodySx, keyButtonSx, labelSx, mutedSx, panelSx } from "./imposterStyles";

/**
 * ImposterStatus — the top of a room: YOUR ROLE and word, the PHASE line with its timer, and
 * the Ready-to-vote / results controls (docs/IMPOSTER_GAME.md § 2).
 *
 *   - Role card: crew see the target; imposters see "You are an imposter" + the hint word. The
 *     card wears the role hue (imposterStyles → ROLE_HUE). Every word is an ImposterWord: its pinyin, and a tap
 *     popup with its dd that drills into the eip (docs/IMPOSTER_GAME.md § 2b).
 *   - Results: winners, the reason, the target and the hint, the guess; then Play again / Leave
 *     (the open room, § 2g).
 *
 * Referenced by: src/features/imposter/ImposterPage.tsx.
 */
export interface ImposterStatusProps {
    phase: ImposterPhase;
    room: ImposterRoomView;
    clockOffset: number;
    onReady(): void;
    onPlayAgain(): void;
    onLeave(): void;
}

const REASON_TEXT: Record<ImposterEndReason, string> = {
    votedCrew: "The vote caught a crew member.",
    noVotes: "Nobody voted.",
    imposterAway: "The caught imposter couldn't guess.",
    guessRight: "The caught imposter guessed the word!",
    guessWrong: "The caught imposter guessed wrong.",
    guessTimeout: "The caught imposter ran out of time.",
};

export default function ImposterStatus({ phase, room, clockOffset, onReady, onPlayAgain, onLeave }: ImposterStatusProps) {
    const deadline = room.vote?.deadline ?? (phase === "guess" ? room.guess?.deadline : null) ?? room.turn?.deadline ?? room.phaseDeadline;
    const secondsLeft = useCountdown(deadline, clockOffset);
    const roleHue = ROLE_HUE[room.myRole];
    const nameOf = (seat: number) => room.seats[seat]?.name ?? "?";
    const iAmReady = room.ready.includes(room.mySeat);
    const iPressedPlayAgain = room.playAgain.includes(room.mySeat);

    let line: string;
    switch (phase) {
        case "roles":
            line = "Get ready — the first turn is coming.";
            break;
        case "turns":
            line = room.turn
                ? `Round ${room.turn.round + 1} of 2 · ${room.turn.seat === room.mySeat ? "your turn" : `${nameOf(room.turn.seat)}'s turn`}`
                : "";
            break;
        case "discussion":
            line = `Discuss! Voting starts when ${room.readyNeeded} players are ready (${room.ready.length} so far).`;
            break;
        case "vote":
            line = room.vote && room.vote.runoff > 0 ? "Runoff vote — tap a tied player." : "Vote — tap the player you suspect.";
            break;
        case "guess":
            line = room.guess?.seat === room.mySeat ? "You were caught — guess the word!" : `${nameOf(room.guess?.seat ?? 0)} is guessing the word…`;
            break;
        default:
            line = "";
    }

    const over = phase === "results" || phase === "refill";

    return (
        <Box className="imposter-status" sx={{ display: "flex", flexDirection: "column", gap: 1.25 }}>
            {!over && (
                <Box className="imposter-status__role" sx={{ ...panelSx, backgroundColor: roleHue.tint, p: 1.5, display: "flex", alignItems: "center", gap: 1.5 }}>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography sx={labelSx}>{room.myRole === "crew" ? "You are crew · the word is" : "You are an imposter · your hint is"}</Typography>
                    </Box>
                    {(() => {
                        const word = (room.myRole === "crew" ? room.target : room.hint) ?? "";
                        return <ImposterWord word={word} room={room} size="lg" />;
                    })()}
                </Box>
            )}

            {!over && (
                <Box className="imposter-status__phase" sx={{ display: "flex", alignItems: "center", gap: 1, px: 0.5 }}>
                    <Typography sx={{ ...bodySx, fontWeight: WEIGHT.semibold, flex: 1 }}>{line}</Typography>
                    {secondsLeft !== null && (
                        <Typography className="imposter-status__timer" sx={{ ...mutedSx, fontVariantNumeric: "tabular-nums", color: secondsLeft <= 5 ? COLORS.redMk : COLORS.textSecondary }}>
                            {secondsLeft}s
                        </Typography>
                    )}
                    {phase === "discussion" && (
                        <Button className="imposter-status__ready" onClick={onReady} disabled={iAmReady} sx={keyButtonSx(GAME_HUE.mid)}>
                            {iAmReady ? "Ready ✓" : "Ready to vote"}
                        </Button>
                    )}
                </Box>
            )}

            {over && room.result && (
                <Box
                    className="imposter-status__results"
                    sx={{ ...panelSx, backgroundColor: ROLE_HUE[room.result.winner === "crew" ? "crew" : "imposter"].tint, p: 2, display: "flex", flexDirection: "column", gap: 1 }}
                >
                    <Typography sx={{ fontFamily: FONTS.sans, fontSize: SIZE.title, fontWeight: WEIGHT.bold, color: COLORS.onSurface }}>
                        {room.result.winner === "crew" ? "The crew wins!" : "The imposters win!"}
                    </Typography>
                    <Typography sx={bodySx}>{REASON_TEXT[room.result.reason]}</Typography>
                    <Box sx={{ display: "flex", gap: 3, flexWrap: "wrap", alignItems: "flex-end" }}>
                        <WordFact label="The word" word={room.target} room={room} />
                        <WordFact label="Imposters' hint" word={room.hint} room={room} />
                        {room.guess?.word && <WordFact label="The guess" word={room.guess.word} room={room} />}
                    </Box>
                    <Typography sx={mutedSx}>
                        Imposters: {room.seats.filter((s) => s.role === "imposter").map((s) => s.name).join(", ")}
                    </Typography>
                    {phase === "results" ? (
                        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                            <Button className="imposter-status__play-again" onClick={onPlayAgain} disabled={iPressedPlayAgain} sx={keyButtonSx(GAME_HUE.mid)}>
                                {iPressedPlayAgain ? "Waiting for the others…" : "Play again"}
                            </Button>
                            <Button className="imposter-status__leave" onClick={onLeave} sx={keyButtonSx(COLORS.cardFace)}>
                                Leave
                            </Button>
                        </Box>
                    ) : null}
                </Box>
            )}
        </Box>
    );
}

function WordFact({ label, word, room }: { label: string; word: string | null; room: ImposterRoomView }) {
    if (!word) return null;
    return (
        <Box className="imposter-status__fact" sx={{ display: "flex", flexDirection: "column", gap: 0.25 }}>
            <Typography sx={labelSx}>{label}</Typography>
            <ImposterWord word={word} room={room} size="md" />
        </Box>
    );
}
