import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Box } from "@mui/material";
import type { SxProps, Theme } from "@mui/material/styles";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../AuthContext";
import GridCardSizeToggle from "../../components/GridCardSizeToggle";
import LeafPage from "../../components/LeafPage";
import MiniVocabCardGrid, { type GridCardSize } from "../../components/MiniVocabCardGrid";
import { GROUND_SHADOW_VAR_NAME, TOWER_CARD_STOCKS } from "../../components/miniCardStock";
import { useGridCardSize } from "../../hooks/useGridCardSize";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useTestingFeatures } from "../../hooks/useTestingFeatures";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { SIZE, WEIGHT } from "../../theme/scale";
import { navigateBackOr } from "../../utils/navigateBack";
import { shadowTone } from "../deckTower/iso";
import TowerFilterKeys from "../deckTower/TowerFilterKeys";
import TowerMenuRow, { type TowerMenuItem } from "../deckTower/TowerMenuRow";
import { TOWER_WORLDS } from "../deckTower/towerWorlds";
import { useCardLibrary } from "../flashcards/useCardLibrary";
import { CURRENT_SHAPES, type SceneShapes } from "./softShapes";
import SoftTowerScene from "./SoftTowerScene";

/**
 * ShapeStudyPage — the body of the shape TEST PAGES (`/soft-shapes`, docs/SOFT_SHAPES.md;
 * `/thick-outlines`, docs/THICK_OUTLINES.md): td's menu row, platform and tower, then its cards
 * page's filter keys and mini cards (the learner's real library). The header key flips every one
 * of them between the page's experimental `look` and today's, in place. The real td and cards
 * page do not change.
 *
 * The keys and cards press but lead nowhere (the filter keys do filter the grid).
 *
 * Reached from the Menu popover's gated rows (testers with testing features on, and admins),
 * the same UX gate as TesterDashboardPage. Layer: feature page body (src/features/softShapes).
 */

/** One experimental look: what each specimen is drawn with. */
export interface ShapeStudyLook {
    /** The header key's label while the look is on. */
    name: string;
    shapes: SceneShapes;
    cardStocks: Record<GridCardSize, { rim: string; sx: SxProps<Theme> }>;
    /** The menu and filter keys' look option (TowerMenuRow, TowerFilterKeys). */
    keys: { soft?: boolean; outlined?: boolean };
}

interface ShapeStudyPageProps {
    title: string;
    /** Prefix of every class on the page, e.g. `soft-shapes-page`. */
    classPrefix: string;
    /** Where this page remembers its card size. */
    cardSizeStorageKey: string;
    /** A module constant, please: the scene and cards are memoized on its parts. */
    look: ShapeStudyLook;
}

const TODAY: ShapeStudyLook = { name: "Current", shapes: CURRENT_SHAPES, cardStocks: TOWER_CARD_STOCKS, keys: {} };

const SKY = TOWER_WORLDS.core.sky;
/** The filter keys' column: the card grid's width, as on td's cards page (TowerCardsPage `GRID_WIDTH_PX`). */
const GRID_WIDTH_PX = 364;

/** td's three menu keys (DeckTowerPage → `menuItems`), with no destinations. */
const MENU_ITEMS: readonly TowerMenuItem[] = [
    { key: "sort", label: "Add Cards", icon: "style", hue: "org", notifyCount: 1 },
    { key: "word-map", label: "Word Map", icon: "map", hue: "blu" },
    { key: "community", label: "Community", icon: "groups", hue: "grn" },
];

/** The specimen cards open nothing here. */
const ignoreCardTap = () => {};

export default function ShapeStudyPage({ title, classPrefix, cardSizeStorageKey, look }: ShapeStudyPageProps) {
    usePageTitle(title);
    const navigate = useNavigate();
    const { user, isAuthenticated } = useAuth();
    const testingFeatures = useTestingFeatures();
    useEffect(() => {
        if (isAuthenticated && user && !testingFeatures && !user.isAdmin) navigate("/", { replace: true });
    }, [isAuthenticated, user, testingFeatures, navigate]);

    const [experimental, setExperimental] = useState(true);
    const shown = experimental ? look : TODAY;
    const { cardSize, toggleCardSize } = useGridCardSize(cardSizeStorageKey);
    const library = useCardLibrary("core");
    // The menu row flies its keys into td's toggle; there is none here and the row never tucks.
    const noToggleRef = useRef<HTMLElement | null>(null);

    return (
        <LeafPage
            title={title}
            onBack={() => navigateBackOr(navigate, "/")}
            className={classPrefix}
            surfaceColor={SKY}
            rightContent={
                <Box
                    component="button"
                    type="button"
                    className={`${classPrefix}__look-toggle`}
                    aria-label={`Showing the ${shown.name} look. Show the ${(experimental ? TODAY : look).name} look`}
                    onClick={() => setExperimental((on) => !on)}
                    sx={{
                        padding: "8px 14px",
                        borderRadius: "999px",
                        border: `1px solid ${COLORS.border}`,
                        backgroundColor: COLORS.white,
                        color: COLORS.onSurface,
                        fontFamily: FONTS.sans,
                        fontSize: SIZE.body,
                        fontWeight: WEIGHT.semibold,
                        cursor: "pointer",
                    }}
                >
                    {shown.name}
                </Box>
            }
        >
            <Box
                className={`${classPrefix}__scroll`}
                // The cards' and filter keys' cast shadows read their ground's shadow tone from here.
                style={{ [GROUND_SHADOW_VAR_NAME]: shadowTone(SKY) } as CSSProperties}
                sx={{ flex: 1, minHeight: 0, overflowY: "auto", overflowX: "hidden", touchAction: "pan-y", paddingBottom: "40px" }}
            >
                <TowerMenuRow items={MENU_ITEMS} busy={false} interactive nightShare={0} shown toggleRef={noToggleRef} {...shown.keys} />
                <Box className={`${classPrefix}__tower`} sx={{ marginTop: "20px" }}>
                    <SoftTowerScene shapes={shown.shapes} className={`${classPrefix}__scene`} />
                </Box>
                <Box className={`${classPrefix}__cards`} sx={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: "28px" }}>
                    <Box className={`${classPrefix}__filters`} sx={{ width: GRID_WIDTH_PX, maxWidth: "100%", px: 3.5 }}>
                        <TowerFilterKeys
                            entries={library.collections}
                            count={library.tileCount}
                            activeKey={library.activeCollection?.key ?? null}
                            onToggle={library.toggleCardsFilter}
                            {...shown.keys}
                        />
                        <Box className={`${classPrefix}__card-size`} sx={{ display: "flex", justifyContent: "flex-end", pt: "12px" }}>
                            <GridCardSizeToggle className={`${classPrefix}__card-size-toggle`} cardSize={cardSize} onToggle={toggleCardSize} ink={COLORS.onSurface} />
                        </Box>
                    </Box>
                    <MiniVocabCardGrid
                        // A new set or size re-arrives, as on td; a look change restyles in place.
                        key={`${library.cardsFilter}:${cardSize}`}
                        entries={library.visibleCards}
                        lens="core"
                        loading={library.cardsLoading}
                        error={library.cardsError}
                        emptyMessage="No cards yet."
                        onCardClick={ignoreCardTap}
                        cardSize={cardSize}
                        cardStock={shown.cardStocks[cardSize]}
                        containerClassName={`${classPrefix}__grid`}
                        classPrefix={`${classPrefix}__cards`}
                    />
                </Box>
            </Box>
        </LeafPage>
    );
}
