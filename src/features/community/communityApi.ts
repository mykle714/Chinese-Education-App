// Thin client for the Community page endpoints (docs/COMMUNITY_PAGE.md). All are auth-gated.
//
// Every call goes through src/api/http.ts, which supplies the base URL, the JSON
// envelope, `credentials: 'include'` and the Authorization header (read fresh at call
// time via authHeader(), so a silent token refresh never changes a caller's identity —
// see CLAUDE.md "Never reload/reset a page on a silent token refresh"). These functions
// therefore take NO `token` parameter: passing one around was how the token leaked into
// component dependency arrays. A non-2xx throws ApiError. See
// docs/ARCHITECTURE_REVIEW.md finding 5.

import { apiGet, apiPost } from "../../api/http";
import type {
  CommunityDesign,
  CommunityFeedScope,
  VotedDesignKey,
  VoteResult,
  Language,
} from "../../types";

/**
 * A page of a word-scoped feed (Top / New). Already-shown designs are excluded via the parallel
 * author/key arrays — keyed on the design's AUTHOR so other users' copies of a shown design are
 * suppressed too. `scope` is the page's All / My words toggle (CommunityFeedScope).
 */
async function fetchScopedFeed(
  path: string,
  language: Language,
  scope: CommunityFeedScope,
  excludeAuthors: string[],
  excludeKeys: string[],
  limit: number,
): Promise<CommunityDesign[]> {
  const data = await apiPost<{ designs?: CommunityDesign[] }>(path, {
    language,
    scope,
    excludeAuthors,
    excludeKeys,
    limit,
  });
  return data.designs ?? [];
}

/** The Top feed — a page of advanced layouts ranked by votes this week. */
export function fetchTopFeed(
  language: Language,
  scope: CommunityFeedScope,
  excludeAuthors: string[],
  excludeKeys: string[],
  limit: number,
): Promise<CommunityDesign[]> {
  return fetchScopedFeed("/api/community/topFeed", language, scope, excludeAuthors, excludeKeys, limit);
}

/** The New feed — a page of layouts designed this week (vet "designedAt", migration 214), newest first. */
export function fetchNewFeed(
  language: Language,
  scope: CommunityFeedScope,
  excludeAuthors: string[],
  excludeKeys: string[],
  limit: number,
): Promise<CommunityDesign[]> {
  return fetchScopedFeed("/api/community/newFeed", language, scope, excludeAuthors, excludeKeys, limit);
}

/** The word feed — page of advanced layouts for one specific word, ranked by votes this week. */
export async function fetchEntryFeed(
  language: Language,
  entryKey: string,
  excludeAuthors: string[],
  excludeKeys: string[],
  limit: number,
): Promise<CommunityDesign[]> {
  const data = await apiPost<{ designs?: CommunityDesign[] }>("/api/community/entryFeed", {
    entryKey,
    language,
    excludeAuthors,
    excludeKeys,
    limit,
  });
  return data.designs ?? [];
}

/** The design keys the viewer voted on this week (drives the greyed/voted state). */
export async function fetchMyVotes(): Promise<VotedDesignKey[]> {
  const data = await apiGet<{ votes?: VotedDesignKey[] }>("/api/community/myVotes");
  return data.votes ?? [];
}

/** Cast an upvote. Returns 'recorded' or 'already-voted' (blocked until next week). */
export async function voteForDesign(
  ownerUserId: string,
  entryKey: string,
  language: Language,
): Promise<VoteResult> {
  const data = await apiPost<{ result: VoteResult }>("/api/community/vote", {
    ownerUserId,
    entryKey,
    language,
  });
  return data.result;
}

/** Toggle a vote off — remove this week's vote for the design. Returns whether one was removed. */
export async function unvoteDesign(
  ownerUserId: string,
  entryKey: string,
  language: Language,
): Promise<boolean> {
  const data = await apiPost<{ removed: boolean }>("/api/community/unvote", {
    ownerUserId,
    entryKey,
    language,
  });
  return data.removed;
}

// The design library endpoints (/api/community/designs/*) live in
// src/cardIcons/designLibraryApi.ts: both this page and the card editor's use tray call them.
