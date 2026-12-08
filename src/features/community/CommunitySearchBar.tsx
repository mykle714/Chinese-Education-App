import { useCallback, useEffect, useRef, useState } from "react";
import { Box, Typography, Divider } from "@mui/material";
import SearchField from "../../components/SearchField";
import DictionaryEntryRow from "../../components/DictionaryEntryRow";
import { DictionaryResultSlab } from "../../components/dictionarySearch/DictionaryResultParts";
import EipSheet from "../flashcards/FlashcardsLearnPage/EipSheet";
import { useEipTabs } from "../flashcards/FlashcardsLearnPage/useEipTabs";
import { useTTS } from "../../hooks/useTTS";
import { lookupVocabEntry } from "../../api/dictionary";
import CommunityFeedRow from "./CommunityFeedRow";
import type { VoteChange } from "./designVote";
import { fetchEntryFeed } from "./communityApi";
import { useDictionarySearch } from "../../hooks/useDictionarySearch";
import { dictionarySearchFieldSx } from "../../components/dictionarySearch/dictionarySearchField";
import type { Tier2Look } from "../../timeOfDay/tier2Look";
import { communityCaptionSx, communityMutedTextSx } from "./communityStyles";
import type { CommunityDesign, DictionaryEntry, Language } from "../../types";
import type { DesignLibraryState, DesignLibraryStatus } from "./designLibraryState";

// Supplementary to the dictionary page's own search — no pagination UI, just enough results to
// head a handful of per-entry design rows.
const SEARCH_LIMIT = 20;

/**
 * One matched dictionary entry and its designs feed. The HEADER is the entry exactly as the
 * Dictionary page lists it (owner 2026-12-07): one `DictionaryEntryRow variant="slab"` on its
 * own white `DictionaryResultSlab`, in the page's look — headword with tone-coloured pinyin
 * (the sense the term hit, resolveSearchRowView), every sense's dd on one line, the chevron.
 * Tapping it opens the word's eip (`onOpenEntry`, as the Dictionary page does); tapping the
 * headword copies it instead. The gloss does not swipe: that needs `pan-x` on the page
 * scroller (MobileTabScreen `horizontalPan`), which NodePage leaves off.
 */
const EntryDesignsSection: React.FC<{
  look: Tier2Look;
  entry: DictionaryEntry;
  onOpenEntry: (entry: DictionaryEntry) => void;
  language: Language;
  votedKeys: Set<string>;
  voteDeltas: Map<string, number>;
  onVoteChange: VoteChange;
  library: DesignLibraryState;
  onLibraryChange: (design: CommunityDesign, status: DesignLibraryStatus) => void;
}> = ({ look, entry, onOpenEntry, language, votedKeys, voteDeltas, onVoteChange, library, onLibraryChange }) => {
  return (
    <Box className="community-search-bar__entry-section" sx={{ mb: 2 }}>
      <Box className="community-search-bar__entry-heading" sx={{ px: 2, mb: 0.5 }}>
        <DictionaryResultSlab className="community-search-bar__entry-slab" look={look}>
          <DictionaryEntryRow
            entry={entry}
            onClick={onOpenEntry}
            language={language}
            variant="slab"
            tones={look}
            headwordTapToCopy
          />
        </DictionaryResultSlab>
      </Box>
      <CommunityFeedRow
        look={look}
        title=""
        fetchPage={(authors, keys, limit) => fetchEntryFeed(language, entry.word1, authors, keys, limit)}
        votedKeys={votedKeys}
        voteDeltas={voteDeltas}
        onVoteChange={onVoteChange}
        library={library}
        onLibraryChange={onLibraryChange}
        language={language}
        emptyHint="No shared designs yet for this word."
      />
    </Box>
  );
};

/**
 * Community page's search bar (docs/COMMUNITY_PAGE.md) — shares its search behavior
 * (`useDictionarySearch`) with the dictionary page: 400ms-debounced input, CJK-segment mode for
 * multi-character Chinese input, plain `/api/dictionary/search` otherwise (including
 * numbered-pinyin queries like "jian4 shen1" — see DictionaryDAL's `buildNumberedPinyinPattern`).
 * Each matched entry is drawn as the Dictionary page's own result row (its header, which opens
 * the word's eip) over a "highest rated designs for this word" feed (CommunityFeedRow, scoped
 * to that entry via /api/community/entryFeed).
 *
 * Tier 2 look (since 2026-12-07): the field is the Dictionary's (`dictionarySearchFieldSx` —
 * 50px well, ink focus ring, the look's surface), and loading / no-results are the Reader's
 * plain muted lines.
 */
const CommunitySearchBar: React.FC<{
  look: Tier2Look;
  language: Language;
  votedKeys: Set<string>;
  voteDeltas: Map<string, number>;
  onVoteChange: VoteChange;
  /** The page's design-library session store, passed through to every row's zoom. */
  library: DesignLibraryState;
  onLibraryChange: (design: CommunityDesign, status: DesignLibraryStatus) => void;
  onActiveChange: (active: boolean) => void;
}> = ({ look, language, votedKeys, voteDeltas, onVoteChange, library, onLibraryChange, onActiveChange }) => {
  const searchInputRef = useRef<HTMLInputElement>(null);

  // A section header's tap → the word's eip, as on the Dictionary page (DictionaryPage →
  // `handleEntryClick`). A search row carries only the search projection, so the tap fetches
  // the full det row first; a later tap supersedes one still loading.
  const eip = useEipTabs({ language });
  const [eipOpen, setEipOpen] = useState(false);
  const tts = useTTS();
  const pendingLookupRef = useRef<string | null>(null);
  const openEntry = useCallback(async (entry: DictionaryEntry) => {
    const word = entry.word1;
    pendingLookupRef.current = word;
    try {
      const full = await lookupVocabEntry(word, language);
      if (pendingLookupRef.current !== word) return;
      // Open ON the sense the search hit (resolveSearchRowView), as the Dictionary page does.
      eip.openForRoot(entry.matchedSense ? { ...full, selectedSense: entry.matchedSense } : full);
      setEipOpen(true);
    } catch (err) {
      console.error(`Failed to look up dictionary entry "${word}":`, err);
    } finally {
      if (pendingLookupRef.current === word) pendingLookupRef.current = null;
    }
  }, [eip, language]);
  const {
    searchInput, setSearchInput, debouncedSearchTerm, entries, segmentGroups,
    isSegmentMode, loading, clearSearch,
  } = useDictionarySearch(SEARCH_LIMIT);

  useEffect(() => {
    onActiveChange(debouncedSearchTerm.trim().length > 0);
  }, [debouncedSearchTerm, onActiveChange]);

  return (
    <Box className="community-search-bar">
      <Box sx={{ px: 2, mt: 2, mb: 2 }}>
        <SearchField
          className="community-search-bar__input"
          size="medium"
          placeholder={`Search ${language.toUpperCase()} dictionary for designs...`}
          value={searchInput}
          onChange={setSearchInput}
          onClear={clearSearch}
          inputRef={searchInputRef}
          sx={dictionarySearchFieldSx(look)}
        />
      </Box>

      {loading && (
        <Typography className="community-search-bar__loading" sx={{ ...communityMutedTextSx(look), py: 2 }}>
          Searching…
        </Typography>
      )}

      {!loading && isSegmentMode && segmentGroups.length > 0 && (
        <Box>
          {segmentGroups.filter((g) => g.exactEntries.length > 0).map((group, idx) => (
            <Box key={`exact-${group.segment}`}>
              {idx > 0 && <Divider className="community-search-bar__divider" sx={{ my: 2, borderColor: look.line }} />}
              {group.exactEntries.map((entry) => (
                <EntryDesignsSection
                  key={entry.id}
                  look={look}
                  entry={entry}
                  onOpenEntry={openEntry}
                  language={language}
                  votedKeys={votedKeys}
                  voteDeltas={voteDeltas}
                  onVoteChange={onVoteChange}
                  library={library}
                  onLibraryChange={onLibraryChange}
                />
              ))}
            </Box>
          ))}
          {segmentGroups.filter((g) => g.prefixEntries.length > 0).map((group) => (
            <Box key={`prefix-${group.segment}`}>
              <Divider
                className="community-search-bar__prefix-divider"
                sx={{ my: 1.5, "&::before, &::after": { borderColor: look.line } }}
              >
                <Typography sx={communityCaptionSx(look)}>
                  Starts with "{group.segment}"
                </Typography>
              </Divider>
              {group.prefixEntries.map((entry) => (
                <EntryDesignsSection
                  key={entry.id}
                  look={look}
                  entry={entry}
                  onOpenEntry={openEntry}
                  language={language}
                  votedKeys={votedKeys}
                  voteDeltas={voteDeltas}
                  onVoteChange={onVoteChange}
                  library={library}
                  onLibraryChange={onLibraryChange}
                />
              ))}
            </Box>
          ))}
        </Box>
      )}

      {!loading && !isSegmentMode && entries.length > 0 && (
        <Box>
          {entries.map((entry) => (
            <EntryDesignsSection
              key={entry.id}
              look={look}
              entry={entry}
              onOpenEntry={openEntry}
              language={language}
              votedKeys={votedKeys}
              voteDeltas={voteDeltas}
              onVoteChange={onVoteChange}
              library={library}
              onLibraryChange={onLibraryChange}
            />
          ))}
        </Box>
      )}

      {!loading && debouncedSearchTerm.trim() && entries.length === 0 && segmentGroups.length === 0 && (
        <Typography className="community-search-bar__no-results" sx={{ ...communityMutedTextSx(look), py: 2 }}>
          No results found for "{debouncedSearchTerm}"
        </Typography>
      )}

      {/* A header's eip — portals its own scrim + sheet, so where it sits does not matter.
          The Dictionary page's sheet, tall (a lookup is what the tap asked for). */}
      <EipSheet
        eip={eip}
        open={eipOpen}
        onClose={() => setEipOpen(false)}
        onSpeak={tts.speak}
        onSpeakSentence={tts.speakSentence}
        speakingKey={tts.speakingKey}
        showSynonymsRelated
        showWordTools
        showLearning
        defaultHeightRatio={0.8}
      />
    </Box>
  );
};

export default CommunitySearchBar;
