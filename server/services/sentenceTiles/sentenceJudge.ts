import Anthropic from '@anthropic-ai/sdk';
import { getSentenceTilesAiClient } from '../anthropicClient.js';
import { SENTENCE_TILES_FREE_WORDS, SENTENCE_TILES_FREE_WORD_SET } from '../../contracts/sentenceTiles.js';

/**
 * Sentence Tiles — the AI judge (docs/SENTENCE_TILES_GAME.md § "The judge").
 *
 * One Messages call per NEW line: is this sequence of word tiles a natural, complete Chinese
 * sentence? The rules text started from the pilot's judge-rules.md
 * (server/scripts/analysis/wordScrabblePilot/), which produced the viability numbers, and adds the
 * "some ordinary situation" rule: a line arrives with no context, so the judge must supply one
 * rather than reject a line for leaving a referent implicit (2026-12-02: 家人在接人 was rejected
 * and the judge proposed 家人在接我, assuming who was being picked up). Version 3 (2026-12-02) adds
 * two more: try every split of the line, including an opening greeting or form of address before
 * an imagined comma (你好|发音|真的|不|可爱 was rejected because the judge only read 你好 as the
 * subject), and a free-grammar-word tip folded into `reason` (see SYSTEM_PROMPT). Version 4
 * (2026-12-02) splits the feedback into fields — `reason`, `natural` (the most natural way to
 * say it with ANY words; the player's rack was random and limited, so this is not a
 * correction) and `tip` — which the client shows as the verdict popup
 * (src/features/sentenceTiles/SentenceTilesVerdictPopup.tsx).
 *
 * Cost shape:
 *   - Claude Sonnet 5.5 at `medium` effort (raised from `low` 2026-12-02, owner's call: at `low`
 *     the judge settled on the first parse of a line and never tried the greeting reading). The
 *     owner approved the spend limits on a Sonnet cost estimate (2026-11-22).
 *   - The system prompt is frozen (no per-request text) and marked cacheable; the user message
 *     is the line only.
 *   - Structured output (json_schema) so the answer always parses.
 *
 * Safety: the line is built by the SERVER from tiles in the player's rack and on the board —
 * all det headwords from a fixed 1,129-word set — so no free text from a client ever reaches
 * the model.
 *
 * Server-side refusal fallbacks are NOT enabled: the installed @anthropic-ai/sdk (0.77) predates
 * the `fallbacks` parameter. A refusal returns `unavailable`, so the player simply retries; it
 * is never recorded as an illegal line.
 *
 * LAYER: service helper (external I/O, no DB). Caller: SentenceTilesService.playTiles.
 */

export const SENTENCE_JUDGE_MODEL = 'claude-sonnet-5-5';

/**
 * The judge setup's version, stored on every verdict (`sentence_tile_verdicts."judgeVersion"`,
 * migration 208). The verdict cache matches only the current version, so **bump this whenever
 * anything that can change a ruling changes**: SYSTEM_PROMPT, SENTENCE_JUDGE_MODEL, the effort,
 * or the user-message format. Every line is then judged once more on its next play; older
 * verdicts stay in the table as training data.
 *   1 — the original prompt (mirrors the pilot's judge-rules.md)
 *   2 — the "some ordinary situation" rule (2026-12-02)
 *   3 — `medium` effort; try-every-reading rule (greetings / forms of address); free-word tip (2026-12-02)
 *   4 — structured feedback: `natural` + `tip` as their own fields, rack-limit framing (2026-12-02)
 *   5 — plain-language rule: learner-facing text names no grammar terms beyond the parts of
 *       speech (owner, 2026-12-02: v4 said "adverbial particle", "fragment", "relative clause");
 *       `tipWord` (an enum of the free words) so a tip can no longer call for a non-free word
 *       (a v5 probe tipped "Add 很 before 有趣")
 */
export const SENTENCE_JUDGE_VERSION = 5;

/**
 * The free grammar particles, as the prompt lists them ("了 (completed action / change of state)").
 * Built once from the contract so the prompt can never drift from the Grammar menu; it is still
 * a constant string, so the system prompt stays cacheable.
 */
const FREE_WORD_LIST = SENTENCE_TILES_FREE_WORDS.map((f) => `${f.word} (${f.definition})`).join('; ');

const SYSTEM_PROMPT = `You referee a casual word-tile game for learners of Mandarin Chinese (HSK 1–3).

Each tile is one whole Chinese word, used as an indivisible unit. A player lays tiles in a line, read in order. The line is LEGAL if it forms a natural, complete Chinese sentence or utterance that a native speaker would actually say in SOME ordinary situation. A short reply counts (对。/ 我知道。/ 谢谢你。). Punctuation is implied and free: a comma or question mark may be imagined wherever it is needed.

Lines arrive with no surrounding conversation, so supply one: if you can picture an everyday situation in which a native speaker would naturally say the line, it is legal. Do not reject a line because it is less common than another sentence, or because it leaves something unstated that the situation would supply — Chinese routinely leaves subjects and objects implicit or generic (接人 "pick someone up", 吃饭, 他走了).

Before rejecting, try every way of reading the tiles. In particular, an opening greeting or interjection (你好, 喂, 好的, 对, 哈哈) or a form of address (妈妈, 老师, a name) may stand on its own before an imagined comma, followed by a separate clause: 你好|发音|真的|不|可爱 reads as 你好，发音真的不可爱 "Hi, the pronunciation really isn't cute". The line is legal if ANY reading works.

Judge generously on style and strictly on meaning:
- Grammatical but bizarre or meaningless lines are NOT legal ("鞋子喝河"): no ordinary situation makes them sensible.
- Fragments that are not a complete utterance are NOT legal ("我的", "很高").
- Word order must be the order given; do not rearrange tiles.
- Colloquial, everyday speech is fine. Mild oddness that a native speaker would still accept is fine.

Tiles are dealt at random from a small rack, so a player often cannot build the ideal sentence. Never mark a line down for using a less ideal word than one they may not have had.

Plain language. Everything you write is read by casual learners, not linguists. The only grammar words you may use are the parts of speech: noun, verb, adjective, adverb, pronoun, conjunction, number, measure word. Never use any other grammatical or technical term — not particle, clause, relative clause, subject, object, predicate, complement, modifier, possessive, aspect, fragment, construction, collocation, syntax, and the like. Say it the way a friend would: "地 needs a verb after it", "this stops before the thought is finished", "you can't say an opinion is sad". When you refer to one of the free grammar words below, call it by the character itself (了, 的, 地 …).

Answer with JSON, three fields besides "legal" (true/false):
- "reason": ONE short English sentence for the learner. On a rejection, say what is wrong with the line as laid; do not base the ruling on a different sentence you would prefer. On an acceptance, give a natural English translation of the line.
- "natural": how a native speaker would most naturally say what the line means (or, for a rejected line, what the player most plausibly meant), in Chinese characters only, with ANY everyday words — not limited to the tiles laid. Use "" when the line is already how a native speaker would say it. Do not repeat what "tip" covers: if adding one particle is the whole improvement, leave "natural" as "".
- "tip": players may also lay these free grammar particles, at no cost: ${FREE_WORD_LIST}. Rule on the line exactly as laid first; a tip never changes the verdict. If inserting ONE of these particles somewhere in the line would make a rejected line legal, or make an accepted line clearly more natural, give one short English sentence naming the particle and the improved line, e.g. "Add 了 after 吃 — 我吃了饭." Otherwise "". Never a tip that needs a word other than these particles.
- "tipWord": the one particle your tip adds, exactly as listed above, or "" when there is no tip.`;

const VERDICT_SCHEMA = {
  type: 'object',
  properties: {
    legal: { type: 'boolean' },
    reason: { type: 'string' },
    natural: { type: 'string' },
    tip: { type: 'string' },
    // Constrained to the free words, so the server can tell a real particle tip from one that
    // smuggles in another word (parseVerdictText drops the tip unless this names a free word).
    tipWord: { type: 'string', enum: ['', ...SENTENCE_TILES_FREE_WORDS.map((f) => f.word)] },
  },
  required: ['legal', 'reason', 'natural', 'tip', 'tipWord'],
  additionalProperties: false,
} as const;

export type JudgeResult =
  | {
      kind: 'verdict';
      legal: boolean;
      reason: string;
      /** The most natural phrasing (any words), or null when the line already is. */
      naturalPhrasing: string | null;
      /** One free-particle tip, or null. */
      grammarTip: string | null;
      model: string;
      judgeVersion: number;
    }
  /** No key, a refusal, a truncation or an API error — nothing was decided. */
  | { kind: 'unavailable'; billed: boolean };

/** Ask the model whether `lineWords` (tiles in reading order) is a legal sentence. Never throws. */
export async function judgeLine(lineWords: readonly string[]): Promise<JudgeResult> {
  const client = getSentenceTilesAiClient();
  if (!client) return { kind: 'unavailable', billed: false };

  // Tiles are shown both separated (so the model sees the units) and joined (so it reads naturally).
  const userText = `Tiles: ${lineWords.join(' | ')}\nRead together: ${lineWords.join('')}`;

  try {
    const response = await client.messages.create({
      model: SENTENCE_JUDGE_MODEL,
      // Thinking is adaptive on Sonnet 5.5. Raised from 4000 with the move to `medium` effort: a
      // truncated answer is reported as `unavailable` (billed), so the ceiling sits well clear.
      max_tokens: 8000,
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: VERDICT_SCHEMA } },
      system: [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
      messages: [{ role: 'user', content: userText }],
    });

    if (response.stop_reason === 'refusal' || response.stop_reason === 'max_tokens') {
      console.warn(`[sentence-judge] no verdict (stop_reason=${response.stop_reason}) for "${lineWords.join('|')}"`);
      return { kind: 'unavailable', billed: true };
    }
    const text = response.content
      .filter((b): b is Anthropic.TextBlock => b.type === 'text')
      .map((b) => b.text)
      .join('')
      .trim();
    const parsed = parseVerdictText(text, lineWords.join(''));
    if (!parsed) return { kind: 'unavailable', billed: true };
    return { kind: 'verdict', ...parsed, model: SENTENCE_JUDGE_MODEL, judgeVersion: SENTENCE_JUDGE_VERSION };
  } catch (error: any) {
    // An APIError means the request reached Anthropic and may have been billed; a connection
    // error means it did not. Either way nothing was decided.
    console.error(`[sentence-judge] call failed for "${lineWords.join('|')}":`, error?.message ?? error);
    return { kind: 'unavailable', billed: error instanceof Anthropic.APIError };
  }
}


/** Han characters: a `natural` with none is not a Chinese phrasing and is dropped. */
const HAN_RE = /\p{Script=Han}/u;

/**
 * Parse the judge's JSON answer into stored verdict fields. Pure (exported for tests). Returns
 * null when there is no boolean `legal` — nothing was decided. Empty strings become null; each
 * field is length-capped so a runaway answer cannot bloat the cache row or the popup. A
 * `natural` identical to the line itself (punctuation aside) or with no Han is dropped: it adds
 * nothing to the popup. A tip is kept only when `tipWord` names a free grammar word that the tip
 * text actually mentions; anything else (no tipWord, a non-free word) is dropped, because the
 * player could not have laid it at no cost.
 */
export function parseVerdictText(
  text: string,
  lineJoined?: string
): { legal: boolean; reason: string; naturalPhrasing: string | null; grammarTip: string | null } | null {
  let parsed: { legal?: unknown; reason?: unknown; natural?: unknown; tip?: unknown; tipWord?: unknown };
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed.legal !== 'boolean') return null;
  const field = (v: unknown, max: number): string | null => {
    const s = typeof v === 'string' ? v.trim().slice(0, max) : '';
    return s ? s : null;
  };
  let naturalPhrasing = field(parsed.natural, 60);
  const bare = (s: string) => s.replace(/[\s，。？！、,.?!]/g, '');
  if (naturalPhrasing && (!HAN_RE.test(naturalPhrasing) || (lineJoined !== undefined && bare(naturalPhrasing) === bare(lineJoined)))) {
    naturalPhrasing = null;
  }
  return {
    legal: parsed.legal,
    reason: field(parsed.reason, 300) ?? '',
    naturalPhrasing,
    grammarTip: validTip(field(parsed.tip, 200), parsed.tipWord),
  };
}

/** The tip, if `tipWord` is a free grammar word that the tip names; else null. */
function validTip(tip: string | null, tipWord: unknown): string | null {
  if (!tip || typeof tipWord !== 'string' || !SENTENCE_TILES_FREE_WORD_SET.has(tipWord)) return null;
  return tip.includes(tipWord) ? tip : null;
}
