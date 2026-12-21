/**
 * UUID shape check, shared by every service that validates a client-supplied id
 * (a `users.id`, a game/challenge/story id, a mark `requestId`) before querying.
 *
 * Accepts any RFC 4122 version, case-insensitive. It used to be copied into five
 * services as a private `UUID_RE`; this is now the one copy.
 *
 * Consumers: FlashcardMarkService, FollowsService, SentenceTilesService, StoryService,
 * StudyChallengeService, UserProfileService.
 */
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Narrowing form of `UUID_RE`, for unvalidated input. */
export const isUuid = (value: unknown): value is string => typeof value === 'string' && UUID_RE.test(value);
