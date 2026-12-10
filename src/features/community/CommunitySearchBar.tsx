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
import GridCardSizeToggle from "../../components/GridCardSizeToggle";
import CommunityWordScopeToggle from "./CommunityWordScopeToggle";
import type { GridCardSize } from "../../components/MiniVocabCardGrid";
import { COLORS } from "../../theme/colors";
import { SIZE } from "../../theme/scale";
import { communitySkyTextSx, type CommunityLook } from "./communityStyles";
import type { CommunityDesign, CommunityFeedScope, DictionaryEntry, Language } from "../../types";
import type { DesignLibraryState, DesignLibraryStatus } from "./designLibraryState";

// Supplementary to the dictionary page's own search — no pagination UI, just enough results to
// head a handful of per-entry design rows.
const SEARCH_LIMIT = 20;

/** The dividers between search groups: a faint line of the sky's soft ink. */
const SKY_DIVIDER_OPACITY = 0.4;

/**
 * One matched dictionary entry and its designs feed. The HEADER is the entry exactly as the
 * Dictionary page lists it (owner 2026-12-07): one `DictionaryEntryRow variant="slab"` on its
 * own white `DictionaryResultSlab`, in the page's look — headword with tone-coloured pinyin
 * (the sense the term hit, resolveSearchRowView), every sense's dd on one line, the chevron.
 * Tapping it opens the word's eip (`onOpenEntry`, as the Dictionary page does); tapping the
 * headword copies it instead. The gloss does not swipe: that needs `pan-x` on the page
 * scroller (MobileTabScreen `horizontalPan`), which NodePage leaves off. The slab is cut from
 * the look's PAPER (white at every hour, owner 2026-12-10); its designs row stands on the sky.
 */
const EntryDesignsSection: React.FC<{
  look: CommunityLook;
  cardSize: GridCardSize;
  entry: DictionaryEntry;
  onOpenEntry: (entry: DictionaryEntry) => void;
  language: Language;
  votedKeys: Set<string>;
  voteDeltas: Map<string, number>;
  onVoteChange: VoteChange;
  library: DesignLibraryState;
  onLibraryChange: (design: CommunityDesign, status: DesignLibraryStatus) => void;
}> = ({ look, cardSize, entry, onOpenEntry, language, votedKeys, voteDeltas, onVoteChange, library, onLibraryChange }) => {
  return (
    <Box className="community-search-bar__entry-section" sx={{ mb: 2 }}>
      <Box className="community-search-bar__entry-heading" sx={{ px: 2, mb: 0.5 }}>
        <DictionaryResultSlab className="community-search-bar__entry-slab" look={look.paper}>
          <DictionaryEntryRow
            entry={entry}
            onClick={onOpenEntry}
            language={language}
            variant="slab"
            tones={look.paper}
            headwordTapToCopy
          />
        </DictionaryResultSlab>
      </Box>
      <CommunityFeedRow
        look={look}
        cardSize={cardSize}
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
 * LOOK (since 2026-12-10, owner: "match the cards page"): the cards page's search row
 * (deckTower/TowerCardsPage → `tower-cards-page__search`) — the small SearchField with a paper
 * fill and 8px corners on its input root, and beside it the WORD-SCOPE toggle
 * (CommunityWordScopeToggle, the outlined button in the sky's ink): designs for all words ⇄
 * only words in the viewer's deck, for the Top and New rows (not the search rows). Then the
 * card-size toggle (GridCardSizeToggle, same skin): regular cards ⇄ the cards page's big
 * ones, for every row on the page. Loading / no-results are plain lines on the sky.
 * (2026-12-07 → 12-10 it was the Dictionary's 50px well field, with no toggle.)
 */
const CommunitySearchBar: React.FC<{
  look: CommunityLook;
  /** Every row's tile size, and its toggle (CommunityPage → useGridCardSize). */
  cardSize: GridCardSize;
  onToggleCardSize: () => void;
  /** The Top / New rows' word scope, and its toggle (CommunityPage → useCommunityWordScope). */
  wordScope: CommunityFeedScope;
  onToggleWordScope: () => void;
  language: Language;
  votedKeys: Set<string>;
  voteDeltas: Map<string, number>;
  onVoteChange: VoteChange;
  /** The page's design-library session store, passed through to every row's zoom. */
  library: DesignLibraryState;
  onLibraryChange: (design: CommunityDesign, status: DesignLibraryStatus) => void;
  onActiveChange: (active: boolean) => void;
}> = ({ look, cardSize, onToggleCardSize, wordScope, onToggleWordScope, language, votedKeys, voteDeltas, onVoteChange, library, onLibraryChange, onActiveChange }) => {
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
      {/* The cards page's search row: the field flexes, the toggle keeps its size. On the
          page's 16px gutter (not the cards page's 28px column), so it lines up with the rows. */}
      <Box
        className="community-search-bar__row"
        sx={{ px: 2, mt: 2, mb: 2, display: "flex", alignItems: "center", gap: "10px" }}
      >
        <Box className="community-search-bar__field-wrapper" sx={{ flex: 1, minWidth: 0 }}>
          <SearchField
            className="community-search-bar__input"
            placeholder={`Search ${language.toUpperCase()} dictionary for designs...`}
            value={searchInput}
            onChange={setSearchInput}
            onClear={clearSearch}
            inputRef={searchInputRef}
            // As on the cards page: fill and radius on the INPUT root, so the outline's curve
            // and the fill's coincide (on the wrapper the fill shows outside the outline's corner).
            sx={{ "& .MuiOutlinedInput-root": { backgroundColor: COLORS.background, borderRadius: "8px" } }}
          />
        </Box>
        {/* Scope first, then size (owner 2026-12-10). */}
        <CommunityWordScopeToggle scope={wordScope} onToggle={onToggleWordScope} ink={look.sky.ink} />
        <GridCardSizeToggle
          className="community-search-bar__card-size-toggle"
          cardSize={cardSize}
          onToggle={onToggleCardSize}
          ink={look.sky.ink}
        />
      </Box>

      {loading && (
        <Typography className="community-search-bar__loading" sx={{ ...communitySkyTextSx(look.sky), py: 2 }}>
          Searching…
        </Typography>
      )}

      {!loading && isSegmentMode && segmentGroups.length > 0 && (
        <Box>
          {segmentGroups.filter((g) => g.exactEntries.length > 0).map((group, idx) => (
            <Box key={`exact-${group.segment}`}>
              {idx > 0 && <Divider className="community-search-bar__divider" sx={{ my: 2, borderColor: look.sky.inkSoft, opacity: SKY_DIVIDER_OPACITY }} />}
              {group.exactEntries.map((entry) => (
                <EntryDesignsSection
                  key={entry.id}
                  look={look}
                  cardSize={cardSize}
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
                sx={{ my: 1.5, "&::before, &::after": { borderColor: look.sky.inkSoft, opacity: SKY_DIVIDER_OPACITY } }}
              >
                <Typography sx={{ ...communitySkyTextSx(look.sky), fontSize: SIZE.caption, py: 0 }}>
                  Starts with "{group.segment}"
                </Typography>
              </Divider>
              {group.prefixEntries.map((entry) => (
                <EntryDesignsSection
                  key={entry.id}
                  look={look}
                  cardSize={cardSize}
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
              cardSize={cardSize}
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
        <Typography className="community-search-bar__no-results" sx={{ ...communitySkyTextSx(look.sky), py: 2 }}>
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
