import { useEffect, useState } from "react";
import { useAuth } from "../../AuthContext";
import { fetchStories } from "../../api/stories";
import { isFeatureEnabled } from "../../../server/contracts/featureFlags";
import type { StoryListItem } from "../../../server/contracts/stories";

/**
 * The Reader's ADVENTURES collection data — the story list (GET /api/stories) and whether
 * the viewer is an author (`isAuthor`, which shows the toolbar's New story key).
 *
 * Loaded once on arrival at `/reader`, beside the texts, so switching to Adventures shows
 * its cards at once rather than a "Loading…" line. With FEATURE_FLAGS.cyoa off the route
 * is not mounted server-side, so this does nothing and reports an empty list.
 *
 * The order is the server's (StoryDAL.listForViewer: most common first, then newest); the
 * Reader's sort menu does not apply to stories (owner, 2026-11-27).
 *
 * Load effect keys on `user?.id`, never `token` (CLAUDE.md ⛔ rule).
 *
 * Docs: docs/CYOA_FEATURE.md § 7; docs/USER_DOCUMENT_FEATURE_SUMMARY.md § "Collections".
 * Layer: feature hook (src/features/reader). Depended on by: ReaderPage.tsx.
 */
export interface ReaderStories {
    stories: StoryListItem[];
    isAuthor: boolean;
    loading: boolean;
    error: string | null;
}

const CYOA_ON = isFeatureEnabled("cyoa");

export function useReaderStories(): ReaderStories {
    const { user } = useAuth();
    const [stories, setStories] = useState<StoryListItem[]>([]);
    const [isAuthor, setIsAuthor] = useState(false);
    const [loading, setLoading] = useState(CYOA_ON);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!CYOA_ON || !user?.id) return;
        let cancelled = false;
        setLoading(true);
        fetchStories()
            .then((res) => {
                if (cancelled) return;
                setStories(res.stories);
                setIsAuthor(res.isAuthor);
                setError(null);
            })
            .catch((err) => {
                if (cancelled) return;
                console.error("useReaderStories: failed to load stories", err);
                setStories([]);
                setError("Couldn't load adventures. Please try again later.");
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => { cancelled = true; };
        // Keyed on the stable auth identity, not `token` (CLAUDE.md ⛔ rule).
    }, [user?.id]);

    return { stories, isAuthor, loading, error };
}
