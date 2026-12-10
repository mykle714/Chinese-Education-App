/**
 * Community types (docs/COMMUNITY_PAGE.md). These used to be a hand-kept second copy of the
 * wire contract's definitions and had drifted from it (`language: string` here vs `Language`
 * there); they are now re-exported from `server/contracts/wire.ts`, the single source.
 */
export type {
  CommunityDesign,
  VotedDesignKey,
  CommunityFeedScope,
  VoteResult,
  UsingDesignLook,
  AddDesignResult,
  RemoveDesignResult,
} from '../contracts/wire.js';
