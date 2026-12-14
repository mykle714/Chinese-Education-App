/**
 * Icon search agent — the persistent second pass behind backfill-icons.js.
 *
 * LAYER: data-enrichment (backfill) layer. Like backfill-icons.js it talks to the
 * icons8 HTTP API (via services/Icons8FetchService) and the Anthropic API directly;
 * it does NO database work — it only returns the icon it chose, and the caller links
 * it through the same UPSERT/LINK path as a judge-accepted icon.
 *
 * WHEN IT RUNS: only after backfill-icons.js's own search → judge loop ended with
 * no icon (every judged candidate below MIN_STORED_SCORE, or no search hit at all),
 * and directly — skipping that loop — under `--retry-no-icon`, which revisits words
 * an earlier run already stamped as no-icon.
 *
 * HOW IT DIFFERS FROM THE JUDGE LOOP:
 *   - It SEES the icons. Each search returns up to SEARCH_PAGE_SIZE candidates, each
 *     with its 96px PNG from the public icons8 CDN (img.icons8.com, no token), so
 *     inspecting a candidate spends no icons8 API budget. The judge loop is
 *     metadata-only by design; this agent exists for the words where metadata was
 *     not enough to find a good picture.
 *   - It drives its own search terms (Claude tool use), instead of one judge call
 *     per single candidate.
 *
 * LIMITS (decided with the user 2026-12-14):
 *   - MAX_AGENT_SEARCHES icons8 searches per word. One search = one icons8 API call
 *     regardless of page size, so a 5-icon page costs the same as the judge loop's
 *     amount=1 search.
 *   - The 3/5 score floor still applies (MIN_STORED_SCORE, passed in by the caller):
 *     choose_icon below the floor is refused and the agent must keep searching or
 *     give up. "No icon" is still a legal outcome — a misleading icon is worse.
 *   - MAX_AGENT_TURNS model turns, a backstop against a loop that neither searches
 *     nor finishes.
 *
 * NOT ORACLE-CAPABLE: run-log's oracle stands in for a single text reply, not a tool
 * loop, so the caller must skip this agent under BACKFILL_ORACLE.
 *
 * Referenced by: scripts/backfill/backfill-icons.js (processEntry, --retry-no-icon);
 * docs: docs/DISCOVER_LAZY_ENRICHMENT.md (the `backfill-icons` step note, "Icon search agent").
 */

import { searchIcons } from '../../services/Icons8FetchService.js';

export const AGENT_MODEL = 'claude-opus-5-5';
export const MAX_AGENT_SEARCHES = 12;
const MAX_AGENT_TURNS = 30;
const SEARCH_PAGE_SIZE = 5;
// Public CDN render of an icon by id. Not the authenticated API: no token, no budget.
const CDN_PNG_URL = (id) => `https://img.icons8.com/?size=96&id=${encodeURIComponent(id)}&format=png`;

const AGENT_SYSTEM = `You are curating icons for a language-learning flashcard app. A learner sees the icon next to a word; the icon must help them instantly recall the word's MEANING.

An earlier automated pass could not find a good icon for this word. Your job is to search the icons8 catalog yourself, look at the candidates, and either choose one or give up.

Tools:
- search_icons(term): searches icons8 for an English term and shows you up to ${SEARCH_PAGE_SIZE} candidates WITH their images. You have at most ${MAX_AGENT_SEARCHES} searches for this word; each one costs budget, so make every term count (concrete nouns, scenes, gestures, widely recognized symbols; vary the angle rather than re-wording the same idea).
- choose_icon(icon_id, score, reason): picks a candidate you have SEEN in a search result. score is 1-5 for how well the icon helps a learner recall the word (5 = perfect, 3 = a reasonable, clearly-connected visual metaphor, 2 or less = weak or misleading). Scores below 3 are refused.
- give_up(reason): ends the search with no icon.

Judge from the IMAGE, not the icon's name. A metaphor is fine (a shield for "protect", an ampersand for "also") as long as a learner would connect it to the word. Reject icons that are misleading, keyed off an unrelated homograph, brand logos, or generic UI glyphs standing in for meaning. For abstract or grammatical words with no honest picture, giving up is the correct answer — a misleading icon is worse than none.`;

const TOOLS = [
  {
    name: 'search_icons',
    description: 'Search the icons8 catalog for an English term. Returns up to 5 candidate icons with their id, name, category and image. Each call uses one of the limited searches for this word.',
    strict: true,
    input_schema: {
      type: 'object',
      properties: { term: { type: 'string', description: 'English search term, 1-4 words.' } },
      required: ['term'],
      additionalProperties: false,
    },
  },
  {
    name: 'choose_icon',
    description: 'Choose one icon you have seen in a search result as the icon for this word. Ends the search.',
    strict: true,
    input_schema: {
      type: 'object',
      properties: {
        icon_id: { type: 'string', description: 'The id of a candidate shown in a search result.' },
        score: { type: 'integer', description: '1-5: how well the icon helps a learner recall the word.' },
        reason: { type: 'string', description: 'One short sentence: why this icon serves the word.' },
      },
      required: ['icon_id', 'score', 'reason'],
      additionalProperties: false,
    },
  },
  {
    name: 'give_up',
    description: 'End the search with no icon, when nothing found (or findable) would honestly help a learner.',
    strict: true,
    input_schema: {
      type: 'object',
      properties: { reason: { type: 'string', description: 'One short sentence.' } },
      required: ['reason'],
      additionalProperties: false,
    },
  },
];

/** Fetch an icon's CDN PNG as base64; null on any failure (the agent still gets the metadata). */
async function fetchPngBase64(iconId) {
  try {
    const res = await fetch(CDN_PNG_URL(iconId));
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    return buf.length ? buf.toString('base64') : null;
  } catch {
    return null;
  }
}

/** Opening user message: the word, its glosses, and what the first pass already rejected. */
function buildBrief(wordContext, priorAttempts) {
  const defs = wordContext.definitions.slice(0, 6).join('; ') || '(none)';
  const prior = priorAttempts.length
    ? priorAttempts
      .map((a) => `- "${a.term}" → ${a.icon?.name ?? '?'} (${a.icon?.category ?? '?'}), rejected ${a.judgement?.score ?? '?'}/5: ${a.judgement?.reason ?? ''}`)
      .join('\n')
    : '(none recorded)';
  return `Word: ${wordContext.word1}
Definitions: ${defs}

Searches the first pass already tried (do not repeat these terms):
${prior}

Find an icon for this word, or give up if there is no honest one.`;
}

/**
 * Run the agent for one word.
 *
 * @param {object} anthropic        the run-log-instrumented client (usage is accrued by its wrapper)
 * @param {{word1: string, definitions: string[]}} wordContext
 * @param {Array} priorAttempts     the judge loop's attempts ({term, icon, judgement}); may be empty
 * @param {number} minScore         the caller's MIN_STORED_SCORE
 * @returns {Promise<{status: 'found', icon: object, term: string, score: number, reason: string, searches: number}
 *                 | {status: 'none', reason: string, searches: number}>}
 */
export async function runIconSearchAgent(anthropic, wordContext, priorAttempts, minScore) {
  const messages = [{ role: 'user', content: buildBrief(wordContext, priorAttempts) }];
  // Every candidate the agent has been SHOWN, by id → { icon, term }. choose_icon may
  // only pick from here, so the model cannot link an id it never looked at.
  const seen = new Map();
  let searches = 0;

  for (let turn = 0; turn < MAX_AGENT_TURNS; turn++) {
    const response = await anthropic.messages.create(
      {
        model: AGENT_MODEL,
        max_tokens: 16000,
        // Opus 5.5 always thinks; effort is the only control and its default is
        // `medium`. Set explicitly so a default change can't silently move cost.
        output_config: { effort: 'medium' },
        // Auto-caching: each turn re-sends the whole growing conversation (images
        // included), so cache the prefix instead of paying full input every turn.
        cache_control: { type: 'ephemeral' },
        system: AGENT_SYSTEM,
        tools: TOOLS,
        messages,
        // Server-side refusal fallback: on a policy decline the API re-runs the
        // request on a fallback model inside the same call.
        fallbacks: 'default',
      },
      // Sent as a request option so the call still goes through run-log's wrapped
      // messages.create (which accrues token usage), not the beta namespace.
      { headers: { 'anthropic-beta': 'server-side-fallback-2026-07-01' } },
    );

    if (response.stop_reason === 'refusal') {
      return { status: 'none', reason: 'agent request refused', searches };
    }
    // Append the FULL content (thinking blocks included, unchanged): Opus 5.5 ties
    // thinking blocks to the conversation and the history must stay append-only.
    messages.push({ role: 'assistant', content: response.content });

    const toolUses = response.content.filter((b) => b.type === 'tool_use');
    if (toolUses.length === 0) {
      // Ended its turn without a tool call — nudge once per turn; MAX_AGENT_TURNS bounds it.
      messages.push({ role: 'user', content: 'Use search_icons, choose_icon or give_up.' });
      continue;
    }

    const results = [];
    for (const use of toolUses) {
      const input = use.input ?? {};

      if (use.name === 'give_up') {
        return { status: 'none', reason: `agent gave up: ${input.reason ?? ''}`, searches };
      }

      if (use.name === 'choose_icon') {
        const pick = seen.get(String(input.icon_id));
        const score = Number(input.score);
        if (!pick) {
          results.push({ type: 'tool_result', tool_use_id: use.id, is_error: true, content: `Icon ${input.icon_id} was not shown in any search result. Choose an id you have seen.` });
        } else if (!Number.isFinite(score) || score < minScore) {
          results.push({ type: 'tool_result', tool_use_id: use.id, is_error: true, content: `Refused: score ${input.score} is below the floor of ${minScore}. Search more, or give_up.` });
        } else {
          return { status: 'found', icon: pick.icon, term: pick.term, score, reason: String(input.reason ?? ''), searches };
        }
        continue;
      }

      if (use.name === 'search_icons') {
        const term = String(input.term ?? '').trim();
        if (searches >= MAX_AGENT_SEARCHES) {
          results.push({ type: 'tool_result', tool_use_id: use.id, is_error: true, content: `Search budget used up (${MAX_AGENT_SEARCHES}). Choose an icon you have seen, or give_up.` });
          continue;
        }
        if (!term) {
          results.push({ type: 'tool_result', tool_use_id: use.id, is_error: true, content: 'Empty search term.' });
          continue;
        }
        searches++;
        let icons = [];
        try {
          ({ icons } = await searchIcons(term, { amount: SEARCH_PAGE_SIZE }));
        } catch (err) {
          // Same rule as backfill-icons.js → searchTopIcon: a 400 is icons8 rejecting
          // THIS term (report it, let the agent try another); anything else (401, 429,
          // 5xx) is a real fault and must fail the row rather than look like "no icon".
          if (!/HTTP 400\b/.test(err?.message ?? '')) throw err;
        }
        const remaining = MAX_AGENT_SEARCHES - searches;
        if (icons.length === 0) {
          results.push({ type: 'tool_result', tool_use_id: use.id, content: `No results for "${term}". Searches left: ${remaining}.` });
          continue;
        }
        const content = [{ type: 'text', text: `${icons.length} results for "${term}". Searches left: ${remaining}.` }];
        const pngs = await Promise.all(icons.map((icon) => fetchPngBase64(icon.id)));
        icons.forEach((icon, i) => {
          seen.set(String(icon.id), { icon, term });
          content.push({ type: 'text', text: `id ${icon.id}: "${icon.name}" — ${icon.category ?? '?'} / ${icon.subcategory ?? '?'}${pngs[i] ? '' : ' (image unavailable)'}` });
          if (pngs[i]) content.push({ type: 'image', source: { type: 'base64', media_type: 'image/png', data: pngs[i] } });
        });
        results.push({ type: 'tool_result', tool_use_id: use.id, content });
        continue;
      }

      results.push({ type: 'tool_result', tool_use_id: use.id, is_error: true, content: `Unknown tool ${use.name}.` });
    }
    // All tool results for this turn go back in ONE user message.
    messages.push({ role: 'user', content: results });
  }

  return { status: 'none', reason: `agent hit the ${MAX_AGENT_TURNS}-turn cap`, searches };
}
