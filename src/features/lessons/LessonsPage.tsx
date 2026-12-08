import MobileTabScreen from "../../components/MobileTabScreen";
import ComingSoonPlate from "../../components/ComingSoonPlate";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useTier2Look } from "../../timeOfDay/useTier2Look";

/**
 * Lessons — the second footer tab (`/lessons`), which took Arena's slot on 2026-11-10.
 *
 * A placeholder: the lessons feature is not designed yet, so the page only says
 * "Coming soon" (the shared `ComingSoonPlate`). Styled as a Deck Tower (td) Tier-2 page,
 * like the Dictionary (docs/SHELF_REDESIGN.md § 7b): the time-of-day ground and ink from
 * `useTier2Look` (which also lends its colours to the slab footer while the page is up).
 * A plain footer-tab root otherwise: no back arrow, no slide.
 *
 * Docs: docs/NAVIGATION.md (footer tabs).
 * LAYER: feature page (renders only; no server calls).
 */
function LessonsPage() {
    usePageTitle("Lessons");
    // Call once per page (see useTier2Look): it claims the CpcdPopup/status-bar chrome.
    const look = useTier2Look();

    return (
        <MobileTabScreen
            title="Lessons"
            contentClassName="lessons-page"
            surfaceColor={look.ground}
            headerTitleColor={look.ink}
            scrollable={false}
        >
            <ComingSoonPlate look={look} icon="school" classBlock="lessons-page" />
        </MobileTabScreen>
    );
}

export default LessonsPage;
