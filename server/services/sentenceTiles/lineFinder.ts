import Anthropic from '@anthropic-ai/sdk';
import { SENTENCE_TILES_FREE_WORDS } from '../../contracts/sentenceTiles.js';
import { getSentenceTilesAiClient } from '../anthropicClient.js';
import { describeSlot, type LineSlot } from './lineSlots.js';

/**
 * Sentence Tiles — the LINE FINDER (docs/SENTENCE_TILES_GAME.md § 4b): solo mode's "AI" button.
 *
 * One model call that proposes several whole lines, each for a numbered slot (lineSlots.ts). It is
 * asked for reasonable lines, not the highest-scoring ones. Nothing here is trusted: the caller
 * places, prices and dictionary-checks every proposal, then runs it past the same two judges a
 * player's line faces.
 *
 * Safety: the prompt holds only words already on the board (dictionary headwords) and our own topic.
 *
 * LAYER: service helper (external I/O, no DB). Caller: SentenceTilesService.suggestLine.
 */

const LINE_FINDER_MODEL = 'claude-sonnet-5-5';
const PROPOSALS = 8;

const SYSTEM_PROMPT = `You play a word-tile game in Mandarin Chinese. Every tile is one whole word. You lay one line of tiles that reads as a single natural, complete Chinese sentence, using words already on the board.

You get a topic, a credit budget and a numbered list of slots. A slot shows the words already there in [brackets] and how many new words fit around them. "Up to" includes zero; "exactly" must be filled completely.

Propose ${PROPOSALS} different lines, best first, using several different slots.

Each line:
- "slot": the slot's number.
- "words": every word of the line in order, one tile each, INCLUDING the bracketed words exactly as written. Never split, join or change a bracketed word.
- It must be one natural, complete sentence a native speaker would say. This matters most: a plain sentence beats a clever one. Drop a slot whose fixed words don't fit a natural sentence.
- It should be about the topic when the fixed words allow it.
- Usually 3 to 7 words long, with at least one new word that is not free.
- Each new word must be a common entry in a Chinese-English dictionary, 1 to 4 characters long. Split phrases into their words: 中国 + 菜, 看 + 书, 不 + 喜欢. No names of people, digits, letters or punctuation.

Costs: bracketed words are free. So are ${SENTENCE_TILES_FREE_WORDS.map((f) => f.word).join(' ')}. Other very common words cost 10 to 50, everyday nouns and verbs 50 to 150, less common words up to 255. The new words of one line must fit the budget.`;

const LINES_SCHEMA = {
  type: 'object',
  properties: {
    lines: {
      type: 'array',
      items: {
        type: 'object',
        properties: { slot: { type: 'integer' }, words: { type: 'array', items: { type: 'string' } } },
        required: ['slot', 'words'],
        additionalProperties: false,
      },
    },
  },
  required: ['lines'],
  additionalProperties: false,
} as const;

export interface ProposedLine {
  slot: LineSlot;
  words: string[];
}

export type LineFinderResult =
  | { kind: 'lines'; lines: ProposedLine[] }
  /** No key, a refusal, a truncation or an API error. */
  | { kind: 'unavailable'; billed: boolean };

/** Ask for lines that fit these slots. Never throws. */
export async function proposeLines(slots: readonly LineSlot[], topic: string | null, credits: number): Promise<LineFinderResult> {
  const client = getSentenceTilesAiClient();
  if (!client) return { kind: 'unavailable', billed: false };
  const list = slots.map((s, i) => `${i + 1}. ${describeSlot(s)}`).join('\n');
  try {
    const response = await client.messages.create({
      model: LINE_FINDER_MODEL,
      max_tokens: 8000,
      output_config: { effort: 'low', format: { type: 'json_schema', schema: LINES_SCHEMA } },
      system: [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
      messages: [{ role: 'user', content: `Topic: ${topic ?? 'anything'}\nBudget: ${credits}\nSlots:\n${list}` }],
    });
    if (response.stop_reason === 'refusal' || response.stop_reason === 'max_tokens') {
      console.warn(`[line-finder] no lines (stop_reason=${response.stop_reason})`);
      return { kind: 'unavailable', billed: true };
    }
    const text = response.content
      .filter((b): b is Anthropic.TextBlock => b.type === 'text')
      .map((b) => b.text)
      .join('');
    return { kind: 'lines', lines: parseProposedLines(text, slots) };
  } catch (error: any) {
    console.error('[line-finder] call failed:', error?.message ?? error);
    return { kind: 'unavailable', billed: error instanceof Anthropic.APIError };
  }
}

/** Parse the model's JSON, dropping anything malformed or aimed at a slot that wasn't offered. */
export function parseProposedLines(text: string, slots: readonly LineSlot[]): ProposedLine[] {
  let parsed: { lines?: unknown } | null;
  try {
    parsed = JSON.parse(text);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed?.lines)) return [];
  return parsed.lines.slice(0, PROPOSALS).flatMap((l: { slot?: unknown; words?: unknown } | null) => {
    const slot = typeof l?.slot === 'number' ? slots[l.slot - 1] : undefined;
    const words = l?.words;
    return slot && Array.isArray(words) && words.every((w): w is string => typeof w === 'string') ? [{ slot, words }] : [];
  });
}
