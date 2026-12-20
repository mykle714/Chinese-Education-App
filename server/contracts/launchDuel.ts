/**
 * Launch — the wire contract, the field geometry and EVERY tunable number (docs/LAUNCH_GAME.md).
 *
 * A live two-player word duel. The DRAFT picks the word set; in the DUEL, dropping a definition
 * block on the matching Chinese word on your own side launches that word at your opponent. You
 * lose when a word comes to rest across the partition on your side. A READING game: pinyin is never
 * shown, so it is never sent either.
 *
 * `launchDuel` in code, never `launch`: that name already means the app's boot scene and card
 * launch (src/features/deckTower/launch/). Players see "Launch".
 *
 * The server owns all state. Every server message is a full per-player SNAPSHOT (`LaunchView`),
 * so a reconnect needs no replay. Movement is sent as a computed path with absolute server times.
 *
 * Browser-safe: no Node imports. Read by server/services/launchDuel/, the controller, and
 * src/features/launchDuel/.
 */

export const LAUNCH_SOCKET_PATH = '/api/launchDuel/socket';

/** Close codes, shared with Imposter's and Voice's meanings. */
export const LAUNCH_CLOSE_UNAUTHORIZED = 4401;
export const LAUNCH_CLOSE_FORBIDDEN = 4403;
export const LAUNCH_CLOSE_REPLACED = 4409;

/**
 * THE TUNING BLOCK. Every number the owner may want to change while playtesting is here, and
 * nowhere else. A change needs both containers rebuilt on PPE (dev reloads by itself).
 */
export const LAUNCH_TUNING = {
  // ── The field (logical units; the client scales them to the phone) ──
  /** Width of a side. */
  fieldWidth: 393,
  /** Height of one side, partition to bench. */
  sideHeight: 315,
  /** Character size of an ordinary word. */
  fontSize: 36,
  /** Starting words land within this share of their side's height. */
  startFill: 0.6,
  /** A resting word's tilt is random within ± this many degrees. */
  maxTiltDeg: 25,

  // ── Launching ──
  /** Launch angle: random within ± this many degrees of straight at the enemy bench. */
  launchConeDeg: 60,
  /** Units per second. */
  flightSpeed: 520,
  /** Units per second for a fresh word dropping in. */
  dropSpeed: 360,
  /** Units per second squared for a word that lost its support. */
  fallGravity: 1800,

  // ── Words ──
  /** Words in the set, and tiles in the draft. */
  wordSetSize: 30,
  /** Matches after which a word despawns. */
  matchesToDespawn: 4,
  /** Words longer than this many characters are never dealt. */
  maxWordChars: 4,
  /** Definitions longer than this do not fit a bench block. */
  maxDdChars: 34,

  // ── Overtime ──
  overtimeBatch: 6,
  /** Each overtime word spawns this much bigger than the one before it. */
  overtimeSpawnGrowth: 1.06,
  /** Each match makes an overtime word this much bigger. */
  overtimeMatchGrowth: 1.08,

  // ── The bench ──
  benchBlocks: 3,
  /** A new block arrives this long after there is room for it. */
  benchRefillMs: 700,
  /** A wrong drop locks the player out for this long. */
  wrongLockMs: 1_000,

  // ── Phases ──
  /** "You vs …" before the draft. */
  introMs: 3_000,
  draftMs: 10_000,
  /** The laid-out board is shown this long before anyone can act. */
  countdownMs: 2_500,
  /** With both players gone, the duel ends after this long. */
  bothAwayMs: 15_000,

  // ── Matchmaking and bots ──
  /** A bot takes the empty seat after this wait. Env LAUNCH_BOT_FILL_AFTER_MS overrides it. */
  botFillMs: 20_000,
  /** A bot's time to find a match, at level 1 and level 6; each is randomized by ±40%. */
  botMatchMsSlow: 4_600,
  botMatchMsFast: 2_600,
  /** A bot's time to dismiss a useless block (also ±40%). */
  botDismissMs: 1_100,
  /** Share of a bot's matches that go to the wrong word. */
  botWrongShare: 0.08,
} as const;

/** The unrotated box of a word: what collides, and exactly what the client draws into. */
export function launchWordBox(text: string, font: number): { w: number; h: number } {
  return { w: [...text].length * font, h: font };
}

/** The height of a falling word at time `t` (constant acceleration from rest to `toY`). */
export function launchFallY(fall: { fromY: number; start: number; end: number }, toY: number, t: number): number {
  if (t >= fall.end || fall.end <= fall.start) return toY;
  const share = Math.max(0, (t - fall.start) / (fall.end - fall.start));
  return fall.fromY + (toY - fall.fromY) * share * share;
}

/** Where a flying word is at time `t`: the point, and the index of the path segment it is on. */
export function launchFlightAt(points: readonly LaunchPathPoint[], t: number): { x: number; y: number; segment: number } {
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    if (t >= b.t) continue;
    const share = b.t > a.t ? Math.max(0, (t - a.t) / (b.t - a.t)) : 1;
    return { x: a.x + (b.x - a.x) * share, y: a.y + (b.y - a.y) * share, segment: i - 1 };
  }
  const last = points[points.length - 1];
  return { x: last.x, y: last.y, segment: Math.max(0, points.length - 2) };
}

export type LaunchPhase = 'idle' | 'queue' | 'intro' | 'draft' | 'countdown' | 'duel' | 'over';
/** Phases that earn minute points. */
export const LAUNCH_ACTIVE_PHASES: readonly LaunchPhase[] = ['intro', 'draft', 'countdown', 'duel'];

export interface LaunchDraftTile {
  slot: number;
  /** Changes when the tile is discarded and replaced. */
  wordId: number;
  text: string;
  dd: string;
  heldBy: 'me' | 'them' | null;
}

/** One corner of a flight: where the word is at server time `t`. */
export interface LaunchPathPoint {
  x: number;
  y: number;
  t: number;
}

export type LaunchMotion =
  | { kind: 'fly'; points: LaunchPathPoint[] }
  | { kind: 'fall'; fromY: number; start: number; end: number };

/**
 * A word on the field. Coordinates are its CENTRE in the frame of the side it is on (or flying
 * to): x rightwards, y from 0 at the partition to `sideHeight` at that side's bench. A flying
 * word starts at a negative y, on the other side. The client turns the enemy's side by 180°.
 * x/y are where the word rests once its motion ends.
 */
export interface LaunchWordView {
  id: number;
  text: string;
  side: 'mine' | 'theirs';
  x: number;
  y: number;
  tilt: number;
  font: number;
  motion: LaunchMotion | null;
}

/** A bench block. It never carries its word's id: that would give the answer away. */
export interface LaunchBlockView {
  id: number;
  dd: string;
}

export type LaunchEndReason = 'overLine' | 'abandoned' | 'terminated';

export interface LaunchResultView {
  /** Null when the duel was terminated with no result. */
  winner: 'me' | 'them' | null;
  reason: LaunchEndReason;
  /** The word that crossed the line. */
  wordId: number | null;
  myMatches: number;
  theirMatches: number;
}

export interface LaunchRoomView {
  roomId: string;
  level: number;
  opponentName: string;
  opponentAway: boolean;
  /** When the current timed phase ends (epoch ms); null in the duel. */
  phaseDeadline: number | null;
  draft: LaunchDraftTile[];
  words: LaunchWordView[];
  bench: LaunchBlockView[];
  /** I cannot act until this time (epoch ms); 0 when free. */
  lockedUntil: number;
  /** My latest wrong drop; `seq` rises with each one so a repeat still shakes. */
  wrong: { seq: number; wordId: number; blockId: number } | null;
  overtime: boolean;
  result: LaunchResultView | null;
}

export interface LaunchView {
  phase: LaunchPhase;
  serverNow: number;
  queue: { joinedAt: number } | null;
  room: LaunchRoomView | null;
}

export type LaunchClientMessage =
  | { type: 'hello'; token?: string | null; language: 'zh' }
  | { type: 'queue' }
  | { type: 'leaveQueue' }
  /** Draft: pick a tile up, put it back, or discard it. */
  | { type: 'grab'; slot: number; wordId: number }
  | { type: 'release'; slot: number }
  | { type: 'discard'; slot: number; wordId: number }
  /** Duel: drop a block on a word of mine, or tap a block away. */
  | { type: 'drop'; blockId: number; wordId: number }
  | { type: 'dismiss'; blockId: number }
  /** The app went to the background (true) or came back (false). */
  | { type: 'away'; away: boolean }
  /** Close a finished duel's result. */
  | { type: 'leave' };

export type LaunchServerEvent =
  | { type: 'state'; view: LaunchView }
  | { type: 'error'; code: 'unauthorized' | 'forbidden' | 'badRequest' | 'internal'; message: string; fatal: boolean };
