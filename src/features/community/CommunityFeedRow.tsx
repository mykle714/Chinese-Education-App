import { useCallback, useEffect, useRef, useState } from "react";
import { Box, Typography } from "@mui/material";
import CommunityDesignCard from "./CommunityDesignCard";
import type { VoteChange } from "./designVote";
import CommunityDesignZoom from "./CommunityDesignZoom";
import { designKey } from "../../types";
import type { CommunityDesign, Language } from "../../types";
import type { GridCardSize } from "../../components/MiniVocabCardGrid";
import { communitySectionTitleSx, communitySkyTextSx, type CommunityLook } from "./communityStyles";
import type { DesignLibraryState, DesignLibraryStatus } from "./designLibraryState";
import { useDragScroll } from "../../hooks/useDragScroll";
import { useScrollStretch } from "../../hooks/useScrollStretch";

const PAGE_SIZE = 10;
/** The space between neighbouring tiles in a row, px (docs/COMMUNITY_PAGE.md § Look). */
const FEED_TILE_GAP_PX = 20;

/**
 * A titled, horizontally-scrolling, infinitely-paginated feed of community designs
 * (docs/COMMUNITY_PAGE.md). Tracks the set of already-shown design keys and passes them as the
 * server's exclude lists so pages never repeat. A trailing sentinel + IntersectionObserver loads
 * the next page as it scrolls into view. Owns the zoom for a tapped design.
 *
 * Each tile is `CommunityDesignCard`: td's mini preview card (`MiniVocabCard`, at the page's
 * card size — regular, or large from the search bar's size toggle), on td's two-sided card
 * stock (`TOWER_CARD_STOCKS`) — with the designer's name, the vote plate and the Add plate under it.
 *
 * On the sky (CommunityPage → `look.sky`): the title in the sky's ink, the empty hint and the
 * "Loading…" line as plain soft-ink text (no spinners, as on the Reader list).
 */
const CommunityFeedRow: React.FC<{
  /** The page's look (CommunityPage); the row paints on its `sky` half. */
  look: CommunityLook;
  /** The tiles' face size: the page's card-size toggle (useGridCardSize). */
  cardSize: GridCardSize;
  title: string;
  fetchPage: (excludeAuthors: string[], excludeKeys: string[], limit: number) => Promise<CommunityDesign[]>;
  votedKeys: Set<string>;
  voteDeltas: Map<string, number>;
  onVoteChange: VoteChange;
  /** The page's design-library session store, passed to every tile's Add key and the zoom (migration 210). */
  library: DesignLibraryState;
  onLibraryChange: (design: CommunityDesign, status: DesignLibraryStatus) => void;
  language: Language;
  emptyHint: string;
}> = ({ look, cardSize, title, fetchPage, votedKeys, voteDeltas, onVoteChange, library, onLibraryChange, language, emptyHint }) => {
  const [designs, setDesigns] = useState<CommunityDesign[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [loadedOnce, setLoadedOnce] = useState(false);
  const [zoomed, setZoomed] = useState<CommunityDesign | null>(null);

  // Seen design keys (ownerUserId|entryKey) — the no-duplicates contract. A ref so the loader
  // closure always reads the current set without re-subscribing the observer.
  const seenRef = useRef<Set<string>>(new Set());
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const loadingRef = useRef(false);

  // Design cards spread apart while the strip is scrolled and close back up when it
  // stops (docs/UX_AND_NAVIGATION.md § "Scroll stretch").
  useScrollStretch(scrollRef, { axis: "x" });

  // Desktop mouse click-and-drag panning (touch/trackpad already scroll natively via touchAction).
  useDragScroll(scrollRef);

  const loadMore = useCallback(async () => {
    if (loadingRef.current || !hasMore) return;
    loadingRef.current = true;
    setLoading(true);
    try {
      const seen = seenRef.current;
      // Exclude by (author, entryKey), not (owner, entryKey): a design and every copy of it made
      // by other users share an author, so this suppresses the copies on later pages too.
      const excludeAuthors: string[] = [];
      const excludeKeys: string[] = [];
      for (const d of designs) {
        excludeAuthors.push(d.authorUserId ?? d.ownerUserId);
        excludeKeys.push(d.entryKey);
      }
      const page = await fetchPage(excludeAuthors, excludeKeys, PAGE_SIZE);
      // Guard against any server-side overlap: only append genuinely-new designs.
      const fresh = page.filter((d) => !seen.has(designKey(d)));
      fresh.forEach((d) => seen.add(designKey(d)));
      setDesigns((prev) => [...prev, ...fresh]);
      if (page.length < PAGE_SIZE) setHasMore(false);
    } catch {
      setHasMore(false); // stop hammering a failing endpoint
    } finally {
      loadingRef.current = false;
      setLoading(false);
      setLoadedOnce(true);
    }
  }, [designs, fetchPage, hasMore]);

  // Initial page.
  useEffect(() => {
    loadMore();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Infinite scroll: load the next page when the trailing sentinel enters the scroll viewport.
  useEffect(() => {
    const sentinel = sentinelRef.current;
    const root = scrollRef.current;
    if (!sentinel || !root) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) loadMore();
      },
      { root, rootMargin: "0px 200px 0px 0px" }, // prefetch a bit before the edge
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadMore]);

  return (
    <Box className="community-feed-row" sx={{ mb: 3 }}>
      {title && (
        <Typography
          className="community-feed-row__title"
          sx={{ ...communitySectionTitleSx(look.sky), px: 2, mb: 1 }}
        >
          {title}
        </Typography>
      )}

      {!loadedOnce ? (
        // First page in flight: the Reader list's plain "Loading…" line, not a spinner.
        <Typography className="community-feed-row__loading" sx={{ ...communitySkyTextSx(look.sky), py: 2 }}>
          Loading…
        </Typography>
      ) : designs.length === 0 ? (
        <Typography
          className="community-feed-row__empty"
          sx={{ ...communitySkyTextSx(look.sky), textAlign: "left", px: 2, py: 1 }}
        >
          {emptyHint}
        </Typography>
      ) : (
        <Box
          ref={scrollRef}
          className="community-feed-row__scroll"
          sx={{
            display: "flex",
            // Between tiles (owner 2026-12-10: 12px → 20px); also clears each card's wall and shadow.
            gap: `${FEED_TILE_GAP_PX}px`,
            px: 2,
            py: 1,
            overflowX: "auto",
            // Horizontal scrolling is opt-in here (the app shell uses touchAction: none).
            touchAction: "pan-x",
            scrollbarWidth: "none",
            "&::-webkit-scrollbar": { display: "none" },
          }}
        >
          {designs.map((d) => (
            <CommunityDesignCard
              key={designKey(d)}
              look={look}
              design={d}
              size={cardSize}
              voted={votedKeys.has(designKey(d))}
              voteDeltas={voteDeltas}
              language={language}
              onVoteChange={onVoteChange}
              onOpen={setZoomed}
              library={library}
              onLibraryChange={onLibraryChange}
            />
          ))}

          {/* Trailing sentinel; a muted ellipsis while the next page loads. */}
          <Box
            ref={sentinelRef}
            className="community-feed-row__sentinel"
            sx={{ flexShrink: 0, width: 40, display: "flex", alignItems: "center", justifyContent: "center" }}
          >
            {loading && hasMore && (
              <Typography className="community-feed-row__loading-more" sx={{ ...communitySkyTextSx(look.sky), py: 0 }}>
                …
              </Typography>
            )}
          </Box>
        </Box>
      )}

      {zoomed && (
        <CommunityDesignZoom
          look={look}
          design={zoomed}
          voted={votedKeys.has(designKey(zoomed))}
          voteDeltas={voteDeltas}
          language={language}
          onClose={() => setZoomed(null)}
          onVoteChange={onVoteChange}
          library={library}
          onLibraryChange={onLibraryChange}
        />
      )}
    </Box>
  );
};

export default CommunityFeedRow;
