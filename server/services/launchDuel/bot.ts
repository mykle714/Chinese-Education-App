import { LAUNCH_TUNING } from '../../contracts/launchDuel.js';

/**
 * The Launch bot's decisions — PURE (docs/LAUNCH_GAME.md § 7 "Bots"). It sees only what a player
 * sees and acts through the room's ordinary player actions, so it obeys every rule (the lock
 * included). It is never labelled as a bot.
 *
 * Used by: server/services/launchDuel/LaunchDuelRoom.ts.
 */
export type BotMove =
  | { kind: 'drop'; blockId: number; wordId: number }
  | { kind: 'dismiss'; blockId: number }
  | { kind: 'wait' };

/** `ms` ±40%, so a bot never ticks like a clock. */
const vary = (ms: number, random: () => number) => ms * (0.6 + random() * 0.8);

/** How long the bot takes to find its next match: faster at higher levels. */
export function botMatchDelay(level: number, random: () => number): number {
  const { botMatchMsSlow: slow, botMatchMsFast: fast } = LAUNCH_TUNING;
  const share = (Math.min(6, Math.max(1, level)) - 1) / 5;
  return vary(slow + (fast - slow) * share, random);
}

export const botDismissDelay = (random: () => number): number => vary(LAUNCH_TUNING.botDismissMs, random);

/**
 * The next move. `bench` is the bot's blocks with the word each defines; `resting` the ids of the
 * words it could drop onto.
 */
export function chooseBotMove(
  bench: ReadonlyArray<{ id: number; wordId: number }>,
  resting: readonly number[],
  random: () => number,
): BotMove {
  if (bench.length === 0) return { kind: 'wait' };
  const playable = bench.filter((b) => resting.includes(b.wordId));
  if (playable.length === 0) return { kind: 'dismiss', blockId: bench[Math.floor(random() * bench.length)].id };
  const block = playable[Math.floor(random() * playable.length)];
  const others = resting.filter((id) => id !== block.wordId);
  const wrong = others.length > 0 && random() < LAUNCH_TUNING.botWrongShare;
  return { kind: 'drop', blockId: block.id, wordId: wrong ? others[Math.floor(random() * others.length)] : block.wordId };
}
