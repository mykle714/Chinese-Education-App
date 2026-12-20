import { Box, CircularProgress, InputBase } from "@mui/material";
import Icon from "../../components/Icon";
import { apiGet } from "../../api/http";
import { usePagedLookup } from "../../hooks/usePagedLookup";
import type { DictionaryEntry } from "../../types";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { SIZE } from "../../theme/scale";
import ImposterLookupResults from "./ImposterLookupResults";

/**
 * ImposterQuickDictionary — the lookup tray above the emitted-word and guess boxes
 * (docs/IMPOSTER_GAME.md § 5). English or pinyin in, Chinese words out.
 *
 * REVIVED from Immersive World's composer (`IWComposer.tsx`, `archive/night-market-immersive-world`):
 * only its query + paging state machine came across, not the composer around it.
 *
 *   - Search is the ordinary `GET /api/dictionary/search` with `rankBy=english-first`
 *     (server/contracts/wire.ts → DictionarySearchRanking): the interleaved head shows both the
 *     English and the pinyin reading of the term in the first slots. This tray is that ranking's
 *     planned reader (DEFERRED_WORK § 18 (c)).
 *   - Query + paging state: hooks/usePagedLookup.ts (shared with Sentence Tiles' word sheet).
 *
 * Placement (§ 5): above the word boxes only, never chat. Coexistence with the Beginner Keyboard
 * is the owner's to adjust; the field is an ordinary eligible field.
 *
 * Referenced by: src/features/imposter/ImposterWordBox.tsx.
 */
const LOOKUP_PAGE_SIZE = 16;
const LOOKUP_RANK_BY = "english-first";

interface SearchResponse {
    entries: DictionaryEntry[];
    pagination?: { page: number; limit: number; total: number; totalPages: number };
}

const fetchPage = (term: string, page: number) =>
    apiGet<SearchResponse>("/api/dictionary/search", {
        params: { term, language: "zh", limit: LOOKUP_PAGE_SIZE, page, rankBy: LOOKUP_RANK_BY },
    }).then((data) => ({ items: data.entries ?? [], totalPages: data.pagination?.totalPages ?? 1 }));
const keyOf = (entry: DictionaryEntry) => entry.id;

export interface ImposterQuickDictionaryProps {
    /** A result was tapped. */
    onSelect(word: string): void;
}

export default function ImposterQuickDictionary({ onSelect }: ImposterQuickDictionaryProps) {
    const { query, setQuery, results, looking, loadingMore, loadMore } = usePagedLookup(fetchPage, keyOf);

    return (
        <Box className="imposter-lookup" sx={{ display: "flex", flexDirection: "column", gap: 0.5 }}>
            <Box className="imposter-lookup__field" sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
                <Icon name="search" size={16} color={COLORS.textSecondary} />
                <InputBase
                    className="imposter-lookup__input"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Quick dictionary — English or pinyin"
                    sx={{ flex: 1, fontFamily: FONTS.sans, fontSize: SIZE.body, color: COLORS.onSurface }}
                />
                {looking && <CircularProgress size={12} />}
            </Box>
            {results.length > 0 && (
                <ImposterLookupResults results={results} loadingMore={loadingMore} onSelect={onSelect} onReachEnd={loadMore} />
            )}
        </Box>
    );
}
