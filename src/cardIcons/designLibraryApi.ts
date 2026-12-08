// Thin client for the design library + USE mode endpoints (migration 210):
// docs/COMMUNITY_PAGE.md § "Design library & use mode", docs/CARD_ICON_LAYOUT.md § "Use mode".
//
// Lives in src/cardIcons/ rather than features/community/ because it has two consumers: the
// Community zoom ("Add to Designs" / "Add to Design and use") and the card editor's use tray
// (useDesignTray). The routes are mounted only while FEATURE_FLAGS.community is on.
//
// All calls go through src/api/http.ts (auth header read at call time — no `token` param).

import { apiPost } from "../api/http";
import type { AddDesignResult, CommunityDesign, Language, RemoveDesignResult } from "../types";

/** The identity of a design: its owner's vet row for one word. */
export interface DesignKey {
  ownerUserId: string;
  entryKey: string;
  language: Language;
}

/**
 * Save a design to the library. With `use`, also link the viewer's card for that word to it
 * (USE mode). `use` fails (404) when the viewer has no card for the word — nothing is saved.
 */
export function addDesign(key: DesignKey, use: boolean): Promise<AddDesignResult> {
  return apiPost<AddDesignResult>("/api/community/designs/add", { ...key, use });
}

/** Remove a design from the library; unlinks the card if it was using it (`wasUsing`). */
export function removeDesign(key: DesignKey): Promise<RemoveDesignResult> {
  return apiPost<RemoveDesignResult>("/api/community/designs/remove", key);
}

/** The viewer's saved designs for one word, newest first (incl. ones no longer available). */
export async function fetchDesignsForEntry(entryKey: string, language: Language): Promise<CommunityDesign[]> {
  const data = await apiPost<{ designs?: CommunityDesign[] }>("/api/community/designs/forEntry", { entryKey, language });
  return data.designs ?? [];
}
