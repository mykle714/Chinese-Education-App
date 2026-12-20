import Anthropic from '@anthropic-ai/sdk';
import { getSentenceTilesAiClient } from '../anthropicClient.js';

/**
 * Sentence Tiles — the TOPIC judge (docs/SENTENCE_TILES_GAME.md § 4a).
 *
 * The second of two judges. sentenceJudge.ts first rules whether a line is a natural sentence;
 * only an accepted line comes here, to be rated 1–5 on how well it fits the turn's topic. The
 * rating sets how much of the line's points the player keeps (contract → topicMultiplier).
 *
 * Kept a separate call, not a field on the first judge: a line's naturalness does not depend on
 * the topic, so its verdict stays cacheable across topics, and neither question colours the other.
 *
 * Safety: the line is dictionary headwords checked by the server and the topic is our own text,
 * so no free client text reaches the model.
 *
 * LAYER: service helper (external I/O, no DB). Caller: SentenceTilesService.
 */

export const TOPIC_JUDGE_MODEL = 'claude-sonnet-5-5';

/** Stored on every rating; the cache matches only this version. Bump it on any change that can move a rating.
 * 2 (owner, 2026-12-20) = more generous: a line that could easily be said in the topic's situation is a 5. */
export const TOPIC_JUDGE_VERSION = 2;

const REASON_MAX_CHARS = 300;

const SYSTEM_PROMPT = `You rate sentences in a casual word game for learners of Mandarin Chinese. The player was given a topic and wrote one Chinese sentence about it. Another judge has already accepted the sentence as natural Chinese. Rate only how well it fits the topic.

Ratings:
5 - Fits. Someone in this situation, or talking about this topic, could easily say it. It does not have to be the most typical thing to say, and it may fit other topics just as well (a delayed plane is a 5 for an airport; "I want to eat dumplings" is a 5 for ordering food).
4 - Fits loosely: the topic is in it, but the sentence is mainly about something else.
3 - Related: it takes one easy step to connect the sentence to the topic.
2 - Barely related: it shares only a word, a setting or a mood with the topic.
1 - Not related.

How to rate:
- The player writes short sentences on a limited budget. A plain five-word sentence can earn a 5. Never lower a rating because the sentence is short, simple or leaves details out.
- Be generous. Start from 5 and go lower only when the sentence is really about something else. Between two ratings, give the higher one.
- The topic's exact wording is not a checklist. Never lower a rating because one part of the topic is not shown or spelled out, or because the sentence could be said elsewhere too.
- Any angle on the topic counts: praise, a complaint, a question, a joke, a fact, a denial, someone else's experience. It need not say the topic's name.
- Do not judge grammar, style, truth, or whether what it says is kind or sensible.
- Generous does not mean inventing. If it takes a made-up story to connect the sentence to the topic, it is a 1 or a 2.

Answer with JSON:
- "rating": the number, 1 to 5.
- "reason": one short, friendly English sentence, 25 words at most, telling the player what ties the sentence to the topic. Below 5, say what it is mainly about instead. Everyday words only, no grammar terms. Do not repeat the whole sentence and do not mention the number.`;

const RATING_SCHEMA = {
  type: 'object',
  properties: {
    rating: { type: 'integer', enum: [1, 2, 3, 4, 5] },
    reason: { type: 'string' },
  },
  required: ['rating', 'reason'],
  additionalProperties: false,
} as const;

export type TopicJudgeResult =
  | { kind: 'rating'; rating: number; reason: string; model: string; judgeVersion: number }
  /** No key, a refusal, a truncation or an API error — nothing was decided. */
  | { kind: 'unavailable'; billed: boolean };

/** Rate how well `lineWords` fits `topic`. Never throws. */
export async function judgeTopic(lineWords: readonly string[], topic: string): Promise<TopicJudgeResult> {
  const client = getSentenceTilesAiClient();
  if (!client) return { kind: 'unavailable', billed: false };
  try {
    const response = await client.messages.create({
      model: TOPIC_JUDGE_MODEL,
      max_tokens: 4000,
      output_config: { effort: 'low', format: { type: 'json_schema', schema: RATING_SCHEMA } },
      system: [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
      messages: [{ role: 'user', content: `Topic: ${topic}\nSentence: ${lineWords.join('')}` }],
    });
    if (response.stop_reason === 'refusal' || response.stop_reason === 'max_tokens') {
      console.warn(`[topic-judge] no rating (stop_reason=${response.stop_reason}) for "${lineWords.join('|')}" on "${topic}"`);
      return { kind: 'unavailable', billed: true };
    }
    const text = response.content
      .filter((b): b is Anthropic.TextBlock => b.type === 'text')
      .map((b) => b.text)
      .join('');
    const parsed = parseTopicRating(text);
    if (!parsed) return { kind: 'unavailable', billed: true };
    return { kind: 'rating', ...parsed, model: TOPIC_JUDGE_MODEL, judgeVersion: TOPIC_JUDGE_VERSION };
  } catch (error: any) {
    console.error(`[topic-judge] call failed for "${lineWords.join('|')}":`, error?.message ?? error);
    return { kind: 'unavailable', billed: error instanceof Anthropic.APIError };
  }
}

/** Parse the judge's JSON. Null when there is no whole 1–5 rating: nothing was decided. */
export function parseTopicRating(text: string): { rating: number; reason: string } | null {
  let parsed: { rating?: unknown; reason?: unknown } | null;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }
  const rating = parsed?.rating;
  if (typeof rating !== 'number' || !Number.isInteger(rating) || rating < 1 || rating > 5) return null;
  return { rating, reason: typeof parsed?.reason === 'string' ? parsed.reason.trim().slice(0, REASON_MAX_CHARS) : '' };
}
