import type { IDictionaryDAL } from '../dal/interfaces/IDictionaryDAL.js';
import { RateLimitError } from '../types/dal.js';
import { DICTIONARY_AI_DAILY_LIMIT, GUEST_DICTIONARY_AI_DAILY_LIMIT } from '../constants.js';

/**
 * The daily AI allowance check, shared by every surface that bills a model call against
 * `dictionary_ai_usage` (migration 99): the dictionary AI fallback and Compare
 * (DictionaryService) and the sentence explanation (SentenceExplanationService). Those three
 * used to repeat the same read-compare-throw inline.
 *
 * Throws a RateLimitError (HTTP 429) once the user has spent their day's allowance:
 * DICTIONARY_AI_DAILY_LIMIT for an account, GUEST_DICTIONARY_AI_DAILY_LIMIT for a guest
 * (docs/GUEST_MODE.md), whose message also says that an account lifts the smaller limit.
 * Call it BEFORE the model call and outside any try/catch that would swallow it.
 *
 * Layer: service helper. Depended on by: DictionaryService, SentenceExplanationService;
 * docs/DICTIONARY_AI_FALLBACK_SEARCH.md, docs/GUEST_MODE.md.
 */
export async function assertAiAllowance(dictionaryDAL: IDictionaryDAL, userId: string, usageDate: string): Promise<void> {
  const { usedToday, isGuest } = await dictionaryDAL.getAiAllowance(userId, usageDate);
  const limit = isGuest ? GUEST_DICTIONARY_AI_DAILY_LIMIT : DICTIONARY_AI_DAILY_LIMIT;
  if (usedToday < limit) return;
  throw new RateLimitError(
    isGuest
      ? `Guest accounts get ${limit} AI lookups a day. Create an account for more, or try again tomorrow.`
      : `You've reached your daily limit of ${limit} AI lookups. Try again tomorrow.`,
  );
}
