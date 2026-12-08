import { useStoredChoice } from "./useStoredChoice";
import { READER_COLLECTIONS, type ReaderCollection } from "./readerListOrder";

/**
 * Which collection key (Documents / Journal / Adventures — the last only with FEATURE_FLAGS.cyoa on) is selected on `/reader` — always one,
 * Documents by default (a stored value from an older build, e.g. 'all', reads as
 * Documents). Per DEVICE (localStorage), so finishing a new journal entry and pressing Back
 * returns to the Journal view it was started from.
 *
 * Docs: docs/USER_DOCUMENT_FEATURE_SUMMARY.md § "Collections (Documents / Journal / Adventures)".
 * Layer: feature hook (src/features/reader). Depended on by: ReaderPage.tsx (which also adopts router state `readerCollection` on arrival).
 */
export function useReaderCollection(): [ReaderCollection, (next: ReaderCollection) => void] {
    return useStoredChoice("reader.collection", READER_COLLECTIONS, "document");
}
