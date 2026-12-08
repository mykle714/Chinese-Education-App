/**
 * adventuresPaths.ts — the Adventures (cyoa) route paths, in one place
 * (docs/CYOA_FEATURE.md § 7).
 *
 * SHARED by two features, so it lives here rather than in either feature folder
 * (docs/FRONTEND_LAYERING.md § "The rule"):
 *   - src/features/reader — the story list is the Reader's Adventures collection
 *     (since 2026-11-27), which opens stories and, for authors, creates them;
 *   - src/features/cyoa — the story pages, whose Back / "Back to Adventures" return to
 *     that list.
 *
 * The route ROWS live in src/routes/routeMeta.ts; that file spells the paths as literals
 * (every other row does), so a rename must touch it too.
 *
 * Layer: route constants (src/routes). Depended on by: features/reader/ReaderPage.tsx,
 * features/reader/ReaderStoryCollection.tsx (via ReaderPage), features/reader/AdventuresRedirect.tsx,
 * features/cyoa/StoryPlayPage.tsx, StoryEditorPage.tsx, PassageEditorPage.tsx.
 */

/**
 * The story LIST: the Reader's home with its Adventures collection selected. There is no
 * `/adventures` list page any more (owner, 2026-11-27: "move the adventures into the reader
 * alongside documents and journal"); `/adventures` itself only redirects here.
 */
export const ADVENTURES_LIST_PATH = "/reader";

/**
 * Router state that opens ADVENTURES_LIST_PATH on the Adventures collection. ReaderPage reads
 * `readerCollection` once on arrival and stores it as the device's choice. Pass it with
 * every navigation to the list, so a story reached by a deep link still returns to
 * Adventures rather than whichever collection the device last showed.
 */
export const ADVENTURES_LIST_STATE = { readerCollection: "adventure" } as const;

/** One story's reader. */
export function storyPlayPath(storyId: string): string {
    return `/adventures/${encodeURIComponent(storyId)}`;
}

/** The author's story editor (§ 5): title, icon, publish, the passage list. */
export function storyEditPath(storyId: string): string {
    return `${storyPlayPath(storyId)}/edit`;
}

/** The author's passage editor: the text, the ending name, up to four choices. */
export function passageEditPath(storyId: string, passageId: string): string {
    return `${storyEditPath(storyId)}/${encodeURIComponent(passageId)}`;
}
