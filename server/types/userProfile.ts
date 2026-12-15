/**
 * Wire types for the User Profile page (docs/USER_PROFILE_PAGE.md).
 *
 * A profile is a READ-ONLY, cross-cutting view of one account assembled from data
 * five other features already own — identity (`users`), the friend edge
 * (`follows` / `user_blocks`), velocity (`category_promotions`), the wallet (`user_languages`),
 * band counts (the vet tables) and card designs (vet `iconLayout`). It introduces NO
 * storage of its own: there is no `profiles` table and no new column anywhere.
 *
 * Depended on by:
 *   server/dal/interfaces/IUserDAL.ts        (findPublicProfileById)
 *   server/services/UserProfileService.ts
 *   server/controllers/UserProfileController.ts
 *   src/api/userProfile.ts                   (client mirror — keep the two in step)
 */
import type { MasteryWorldId } from '../contracts/wire.js';

/**
 * The viewer's relationship to the profiled account in the follow graph (migration 219).
 * Both directions, since a follow is one-way. A pair with a block in either direction
 * never gets here: the profile read 404s for them (UserProfileService.getProfile).
 */
export interface ProfileRelationship {
  /** The viewer's own profile. */
  isSelf: boolean;
  /** The viewer follows this account. */
  viewerFollows: boolean;
  /** This account follows the viewer. */
  followsViewer: boolean;
}

/** One account's public identity, as the profile header renders it. */
export interface ProfileIdentity {
  userId: string;
  name: string | null;
  /** The public handle (migration 188). Never the email (docs/LOGIN_REWORK.md Q20). */
  username: string;
  avatarIconId: string | null;
  /** The language THIS person is studying — the scope of every stat below. */
  language: string;
  /** Account opt-ins, rendered as the two goal badges. */
  readingGoal: boolean;
  writingGoal: boolean;
  /** Account creation date, for the "learning since" line. */
  createdAt: string;
}

/**
 * One language's study stats for the profiled account.
 *
 * ⚠️ Scoped to THAT PERSON'S language, never the viewer's. A Chinese viewer looking at
 * a Spanish learner reads Spanish numbers, exactly as the friends leaderboard does
 * (docs/FOLLOW_FEATURE.md § Leaderboard); scoring them in the viewer's language would
 * report a dedicated account as four zeros.
 */
export interface ProfileLanguageStats {
  /** The language these figures describe — the client renders its flag beside them. */
  language: string;
  /** Always true now that only the selected language is sent (kept for the contract). */
  isSelected: boolean;
  /** Band-steps climbed in the velocity window, counting only bars they pursue. */
  velocity: number;
  /**
   * `velocity` split across the band boundaries it was earned on, aligned with
   * `CATEGORY_BOUNDARIES` (contracts/mastery.ts) and summing to `velocity`. Always
   * the right length, even when every entry is zero — see `VelocityBreakdown`.
   */
  velocityBoundaryCounts: number[];
  /** NET minute-point wallet for this language (penalty-debited, floored at 0). */
  netMinutes: number;
  /** Sorted-card counts per utcm band, keyed by band label. Provisional cards excluded. */
  bandCounts: Record<string, number>;
}

/**
 * The profiled account's study stats — ONE PANEL, for their SELECTED (active) language.
 *
 * `languages` is an array for contract stability (it used to carry one panel per
 * language with a non-zero wallet) but now always holds exactly one entry: the
 * account's selected language, drawn even at a zero balance because the header says
 * they are studying it. See docs/USER_PROFILE_PAGE.md § Stats.
 *
 * `velocityWindowDays` and `activeWorlds` sit OUTSIDE the array because they are
 * account-wide: the window is a constant, and the reading/writing goals are per-account
 * opt-ins (`users.readingGoal` / `writingGoal`), not per-language ones.
 */
export interface ProfileStats {
  /** The velocity window's length, so the client can label it without hard-coding 7. */
  velocityWindowDays: number;
  /** Which mastery bars their goals make active — the badges' source of truth. */
  activeWorlds: MasteryWorldId[];
  /** Exactly one entry: the selected language. */
  languages: ProfileLanguageStats[];
}

/** GET /api/users/:userId/profile */
export interface UserProfileResponse {
  identity: ProfileIdentity;
  stats: ProfileStats;
  relationship: ProfileRelationship;
}
