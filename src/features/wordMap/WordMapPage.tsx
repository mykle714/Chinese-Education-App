import { useNavigate } from "react-router-dom";
import NodePage from "../../components/NodePage";
import ComingSoonPlate from "../../components/ComingSoonPlate";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useTier2Look } from "../../timeOfDay/useTier2Look";
import { navigateBackOr } from "../../utils/navigateBack";

/**
 * Word Map (`/word-map`) — a PLACEHOLDER for the map of all words, reached from the Deck
 * Tower's menu row (DeckTowerPage → `menuItems`, docs/DECK_TOWER.md § "The menu row").
 * The feature is not designed yet, so the page only says "Coming soon" (`ComingSoonPlate`).
 *
 * A Node drill-in like Arena: back arrow, slide from the right, Back is a history Back
 * (else `/`), so it lands on the world td remembered. Styled as a td Tier-2 page
 * (`useTier2Look`), like Lessons and the Dictionary.
 *
 * Layer: feature page (renders only; no server calls).
 * Docs: docs/DECK_TOWER.md § "The menu row", docs/ACTIVE_DUTY_PAGES.md.
 */
function WordMapPage() {
    usePageTitle("Word Map");
    const navigate = useNavigate();
    // Call once per page (see useTier2Look): it claims the CpcdPopup/status-bar chrome.
    const look = useTier2Look();

    return (
        <NodePage
            title="Word Map"
            onBack={() => navigateBackOr(navigate, "/")}
            contentClassName="word-map-page"
            surfaceColor={look.ground}
            headerTitleColor={look.ink}
            scrollable={false}
        >
            <ComingSoonPlate look={look} icon="map" classBlock="word-map-page" />
        </NodePage>
    );
}

export default WordMapPage;
