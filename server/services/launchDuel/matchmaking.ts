import { LAUNCH_TUNING } from '../../contracts/launchDuel.js';

/**
 * Launch matchmaking — PURE (docs/LAUNCH_GAME.md § 7). Two players pair only when their levels are
 * equal and neither has blocked the other. Waiting never widens the level; a
 * player with no equal gets a bot after `botFillMs`.
 *
 * Used by: server/services/launchDuel/LaunchDuelService.ts.
 */
export interface QueueEntry {
  playerId: string;
  level: number;
  joinedAt: number;
  /** Queued players this one must not meet (a block in either direction). */
  blocked: ReadonlySet<string>;
}

export interface FormedDuel {
  /** Two players, or one who plays a bot. */
  players: [QueueEntry] | [QueueEntry, QueueEntry];
}

/** The bot wait in force: the env override when it parses, else the tuning default. */
export function botFillAfterMs(env: string | undefined = process.env.LAUNCH_BOT_FILL_AFTER_MS): number {
  const n = Number(env);
  return env !== undefined && env !== '' && Number.isFinite(n) && n >= 0 ? n : LAUNCH_TUNING.botFillMs;
}

const canMeet = (a: QueueEntry, b: QueueEntry) =>
  a.level === b.level &&
  !a.blocked.has(b.playerId) &&
  !b.blocked.has(a.playerId);

/** Every duel that can start now, longest-waiting players first. */
export function formDuels(entries: readonly QueueEntry[], now: number, botFillMs: number): FormedDuel[] {
  const waiting = [...entries].sort((a, b) => a.joinedAt - b.joinedAt);
  const duels: FormedDuel[] = [];
  for (let a = waiting.shift(); a; a = waiting.shift()) {
    const first = a;
    const i = waiting.findIndex((b) => canMeet(first, b));
    if (i >= 0) duels.push({ players: [first, waiting.splice(i, 1)[0]] });
    else if (now - first.joinedAt >= botFillMs) duels.push({ players: [first] });
  }
  return duels;
}
