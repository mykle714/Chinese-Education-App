/**
 * Imposter — the wire contract and the rule constants both halves read (docs/IMPOSTER_GAME.md).
 *
 * A real-time, matchmade social deduction word game for 7 seats: 5 crew + 2 imposters. The crew
 * sees a TARGET word; the imposters see one HINT word. Two rounds of one EMITTED word per seat,
 * an untimed discussion, a live 30 s vote (runoffs on a tie), and — when a present human
 * imposter is caught — a 30 s guess at the target.
 *
 * Transport is one WebSocket (IMPOSTER_SOCKET_PATH). The server is authoritative for everything:
 * after every change it sends each connection a full SNAPSHOT of what that player may see
 * (`ImposterView`), never a diff, so a reconnect is just the next snapshot. Role-secret fields
 * (target, hint, glosses, the imposter chat, who the imposters are) are filled per recipient by
 * the server; a client never receives a secret it may not see.
 *
 * Lives in server/contracts/ because the client renders against the same caps, timers and
 * emitted-word rule (see featureFlags.ts for why contracts live here).
 *
 * Referenced by: server/services/imposter/* (ImposterRoom, ImposterMatchmaker, ImposterService),
 * server/controllers/ImposterController.ts, server/routes/imposterRoutes.ts,
 * src/api/imposterSocket.ts, src/features/imposter/*.
 * Docs: docs/IMPOSTER_GAME.md § 2 (rules), § 7 (layering), § 8 (phase machine).
 */

// ─────────────────────────────────────────────────────────────────────────────
// Rules (docs/IMPOSTER_GAME.md § 1, § 2)
// ─────────────────────────────────────────────────────────────────────────────

/** WebSocket path (under /api so nginx + the dev setup forward it unchanged, like Voice). */
export const IMPOSTER_SOCKET_PATH = '/api/imposter/socket';

/** Seats in every room: 5 crew + 2 imposters. */
export const IMPOSTER_ROOM_SIZE = 7;
export const IMPOSTER_IMPOSTER_COUNT = 2;
/** Rounds of emitted words. Every seat emits once per round, so a game has 14 emitted words. */
export const IMPOSTER_ROUNDS = 2;
/** The emitted-word box and the guess box both hold at most this many characters. */
export const IMPOSTER_MAX_WORD_CHARS = 4;

/** How long the role card shows before turn 1 (not a design number: a reading pause). */
export const IMPOSTER_ROLES_MS = 6_000;
/** One emitted-word turn. */
export const IMPOSTER_TURN_MS = 30_000;
/** One vote (or runoff). The phase ends only on the timer, even when every vote is in. */
export const IMPOSTER_VOTE_MS = 30_000;
/** The caught imposter's guess. */
export const IMPOSTER_GUESS_MS = 30_000;
/** "Ready to vote" presses that end the discussion while nobody is AFK. */
export const IMPOSTER_READY_TO_VOTE = 5;

/** A chat message's longest text, in characters. */
export const IMPOSTER_CHAT_MAX_CHARS = 200;
/** The most recent chat messages a snapshot carries. */
export const IMPOSTER_CHAT_HISTORY = 150;

/** Close code: the account is not a feature tester (the server-side tester gate). */
export const IMPOSTER_CLOSE_FORBIDDEN = 4403;
/** Close code: an auth failure during the `hello` handshake. */
export const IMPOSTER_CLOSE_UNAUTHORIZED = 4401;
/** Close code: the same account opened the game in another tab; this connection was replaced. */
export const IMPOSTER_CLOSE_REPLACED = 4409;

/** Languages a room can be played in. Spanish is paused (CLAUDE.md), so only zh is built. */
export type ImposterLanguage = 'zh';

// ─────────────────────────────────────────────────────────────────────────────
// The emitted-word rule (docs/IMPOSTER_GAME.md § 2b) — shared so the box can refuse early
// ─────────────────────────────────────────────────────────────────────────────

/** Why an emitted word (or a guess) was refused; null = acceptable. */
export type ImposterWordProblem = 'empty' | 'tooLong' | 'notChinese' | 'isTarget' | 'containsTarget';

/** Han ideographs only (the CJK blocks, incl. extension A and compatibility ideographs). */
const HAN_ONLY = /^[\p{Script=Han}]+$/u;

/** Characters as the learner sees them (code points, so an astral ideograph counts once). */
export function imposterCharCount(text: string): number {
  return [...text].length;
}

/**
 * The emitted-word rules, `zh`. `target` is null on the CLIENT for an imposter (who never sees the
 * target): only the shape rules are checked there and the server applies the rest.
 *
 *   - at most IMPOSTER_MAX_WORD_CHARS characters;
 *   - Chinese characters only;
 *   - not the target, and not any word containing the whole target (杯子 bans 杯子套, allows 杯).
 *
 * No dictionary-word rule and no uniqueness rule (owner, 2026-12-09).
 */
export function checkEmittedWord(raw: string, target: string | null): ImposterWordProblem | null {
  const word = raw.trim();
  if (!word) return 'empty';
  if (imposterCharCount(word) > IMPOSTER_MAX_WORD_CHARS) return 'tooLong';
  if (!HAN_ONLY.test(word)) return 'notChinese';
  if (target) {
    if (word === target) return 'isTarget';
    if (word.includes(target)) return 'containsTarget';
  }
  return null;
}

/** A guess only has the shape rules: it is MEANT to be the target. Correct = exact match. */
export function checkGuess(raw: string): Extract<ImposterWordProblem, 'empty' | 'tooLong' | 'notChinese'> | null {
  const word = raw.trim();
  if (!word) return 'empty';
  if (imposterCharCount(word) > IMPOSTER_MAX_WORD_CHARS) return 'tooLong';
  if (!HAN_ONLY.test(word)) return 'notChinese';
  return null;
}

/** Learner-facing text for a refused word. */
export const IMPOSTER_WORD_PROBLEM_TEXT: Record<ImposterWordProblem, string> = {
  empty: 'Type a word first.',
  tooLong: `At most ${IMPOSTER_MAX_WORD_CHARS} characters.`,
  notChinese: 'Chinese characters only.',
  isTarget: "You can't say the word itself.",
  containsTarget: "You can't use a word that contains the word itself.",
};

// ─────────────────────────────────────────────────────────────────────────────
// The crew-only chat warning (docs/IMPOSTER_GAME.md § 2f)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Turn the target's det glosses into the phrases the warning watches for: parenthetical notes
 * stripped (`"cup (for tea)"` → `cup`), lower-cased, blanks and duplicates dropped. Computed on
 * the server; the crew's snapshot carries the result as `warnPhrases`.
 */
export function warningPhrasesFromGlosses(glosses: readonly string[]): string[] {
  const out = new Set<string>();
  for (const gloss of glosses) {
    const phrase = gloss
      .replace(/\([^)]*\)/g, ' ')
      .replace(/\[[^\]]*\]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
    if (phrase) out.add(phrase);
  }
  return [...out];
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Does a chat draft give the target away? True when it contains the target word itself
 * (substring: Chinese has no word spaces) or any warning phrase as WHOLE words,
 * case-insensitively. Passive: the client only shows a line; nothing is blocked.
 */
export function chatDraftMentionsTarget(draft: string, target: string, phrases: readonly string[]): boolean {
  if (!draft) return false;
  if (target && draft.includes(target)) return true;
  const lower = draft.toLowerCase();
  return phrases.some((phrase) => new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegExp(phrase)}($|[^\\p{L}\\p{N}])`, 'u').test(lower));
}

// ─────────────────────────────────────────────────────────────────────────────
// The snapshot (server → client)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Where the player is.
 *   idle       — connected, not queued, not seated.
 *   queue      — waiting for a room.
 *   roles      — the role reveal, a full-page card (active game starts here).
 *   turns      — emitted-word rounds.
 *   discussion — untimed, ends on enough "Ready to vote".
 *   vote       — 30 s live vote (`vote.runoff` > 0 for a runoff).
 *   guess      — the caught imposter's 30 s guess.
 *   results    — winners shown; the open room (Play again / Leave). Not an active game.
 *   refill     — everyone left pressed Play again; waiting for the queue to fill the room.
 */
export type ImposterPhase = 'idle' | 'queue' | 'roles' | 'turns' | 'discussion' | 'vote' | 'guess' | 'results' | 'refill';

/** Phases that earn minute points (docs/IMPOSTER_GAME.md § 6: role reveal → results). */
export const IMPOSTER_ACTIVE_PHASES: readonly ImposterPhase[] = ['roles', 'turns', 'discussion', 'vote', 'guess'];

export type ImposterRole = 'crew' | 'imposter';

export interface ImposterSeatView {
  seat: number;
  /**
   * Display name. Bots are HIDDEN (owner, 2026-12-12): they carry ordinary filler names (the
   * Arena's pool) and the view never says which seats are bots — there is no `isBot` here.
   */
  name: string;
  isYou: boolean;
  /** Left or disconnected mid-game. Their turn is auto-emitted; they cast no vote. */
  afk: boolean;
  /**
   * Known to this viewer only: the viewer's own role, the other imposter's when the viewer is
   * an imposter, and every role once the imposters are revealed. Otherwise null.
   */
  role: ImposterRole | null;
}

export interface ImposterEmittedView {
  seat: number;
  /** 0-based round. */
  round: number;
  word: string;
}

export interface ImposterTurnView {
  /** 0-based index into the whole game's turns (round × 7 + position). */
  index: number;
  round: number;
  seat: number;
  /** Epoch ms the turn times out at (compare with `serverNow`). */
  deadline: number;
}

export interface ImposterVoteView {
  /** Seats that may be voted for: everyone, or only the tied seats in a runoff. */
  candidates: number[];
  /** Live votes: everyone sees who voted for whom. */
  votes: { voter: number; target: number }[];
  deadline: number;
  /** 0 for the first vote, 1+ for each runoff. */
  runoff: number;
}

export interface ImposterGuessView {
  seat: number;
  deadline: number;
  /** Set once guessed (or null when the timer ran out); revealed with `correct`. */
  word: string | null;
  correct: boolean | null;
}

export type ImposterWinner = 'crew' | 'imposters';
/**
 * Why the game ended:
 *   votedCrew        — the vote chose a crew seat;
 *   noVotes          — nobody voted;
 *   imposterAway     — the vote chose an imposter who could not guess (AFK, or a bot);
 *   guessRight / guessWrong / guessTimeout — the caught imposter's guess.
 */
export type ImposterEndReason = 'votedCrew' | 'noVotes' | 'imposterAway' | 'guessRight' | 'guessWrong' | 'guessTimeout';

export interface ImposterResultView {
  winner: ImposterWinner;
  reason: ImposterEndReason;
}

export type ImposterChatChannel = 'global' | 'imposter';

export interface ImposterChatMessage {
  id: number;
  /** null = a system line. */
  seat: number | null;
  channel: ImposterChatChannel;
  text: string;
  at: number;
}

export interface ImposterRoomView {
  roomId: string;
  /** The room's level (rounded mean of the humans' levels), 1–6. */
  level: number;
  mySeat: number;
  myRole: ImposterRole;
  seats: ImposterSeatView[];
  /** Crew: from the start. Imposters: only at results. */
  target: string | null;
  /** Imposters: from the start. Crew: only at results. */
  hint: string | null;
  /** Crew only: the target's English glosses as warning phrases (§ 2f). Empty for imposters. */
  warnPhrases: string[];
  /** Fixed turn order (seats), set at game start. */
  order: number[];
  turn: ImposterTurnView | null;
  emitted: ImposterEmittedView[];
  /**
   * Tone-marked pinyin (space-separated, one syllable per character) for the words this
   * recipient is shown — target or hint, emitted words, the guess — keyed by word. A word is
   * missing until the server has looked it up, or when it has no reading.
   */
  pinyin: Record<string, string>;
  /**
   * The dd (display definition) of each shown word that is a det headword, keyed by word —
   * the caption of the word's tap popup, whose drill-in opens the eip. Same scope and timing
   * as `pinyin`; a non-dictionary word never has one.
   */
  gloss: Record<string, string>;
  /** Seats that pressed Ready to vote, and how many are needed. */
  ready: number[];
  readyNeeded: number;
  vote: ImposterVoteView | null;
  /** The seat the vote chose; null before the vote resolves, or when nobody voted. */
  chosen: number | null;
  guess: ImposterGuessView | null;
  result: ImposterResultView | null;
  /** True once the imposter chat has merged into global chat (guess, or result reveal). */
  chatsMerged: boolean;
  /** The chat this viewer may read (global, plus the imposter channel for imposters). */
  chat: ImposterChatMessage[];
  /** Seats (humans) that pressed Play again in the open room. */
  playAgain: number[];
  /** Phase deadline for `roles` (epoch ms); null otherwise. */
  phaseDeadline: number | null;
}

export interface ImposterQueueView {
  /** Epoch ms this player joined the queue (or the refill began). */
  joinedAt: number;
  /** Players in the queue for this language right now, this player included. */
  waiting: number;
  /** Epoch ms bots will fill the room if it is not full by then. */
  botFillAt: number;
}

export interface ImposterView {
  phase: ImposterPhase;
  /** The server's clock when the snapshot was built, to offset deadlines against. */
  serverNow: number;
  queue: ImposterQueueView | null;
  room: ImposterRoomView | null;
}

// ─────────────────────────────────────────────────────────────────────────────
// Client → server (text frames)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * The first frame. A browser WebSocket cannot set an Authorization header, so the live access
 * token rides here (as Voice's `start`); the httpOnly cookie on the upgrade is accepted too.
 * A player already seated in a live room is put straight back in it.
 */
export interface ImposterHelloMessage {
  type: 'hello';
  token?: string | null;
  language: ImposterLanguage;
}

export type ImposterClientMessage =
  | ImposterHelloMessage
  | { type: 'queue' }
  /** Skip the queue: start a game at once with 6 bots (§ 3b). Feature testers only, like the game. */
  | { type: 'playBots' }
  | { type: 'leaveQueue' }
  /** The emitted-word box's current value, sent as it changes (the timeout emits it, § 2b). */
  | { type: 'draft'; text: string }
  | { type: 'emit'; word: string }
  | { type: 'chat'; text: string; channel: ImposterChatChannel }
  | { type: 'ready' }
  /** `target` null withdraws the vote. */
  | { type: 'vote'; target: number | null }
  | { type: 'guess'; word: string }
  | { type: 'playAgain' }
  /** Leave the room: AFK during an active game, gone from the open room. */
  | { type: 'leave' };

// ─────────────────────────────────────────────────────────────────────────────
// Server → client (text frames)
// ─────────────────────────────────────────────────────────────────────────────

export type ImposterServerEvent =
  | { type: 'state'; view: ImposterView }
  /** A refused action (an emitted word that breaks a rule, a guess out of turn, …). */
  | { type: 'refused'; action: string; problem: ImposterWordProblem | 'notAllowed'; message: string }
  | { type: 'error'; code: 'unauthorized' | 'forbidden' | 'badRequest' | 'internal'; message: string; fatal: boolean };
