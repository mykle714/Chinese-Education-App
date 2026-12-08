import { Navigate } from "react-router-dom";
import { ADVENTURES_LIST_PATH, ADVENTURES_LIST_STATE } from "../../routes/adventuresPaths";

/**
 * `/adventures` — no longer a page: the story list is the Reader's Adventures collection
 * (since 2026-11-27, owner's call; docs/CYOA_FEATURE.md § 7). An old link or bookmark lands
 * here and is REPLACED by `/reader` with Adventures selected, so Back does not bounce
 * through it.
 *
 * Layer: feature route shim (src/features/reader — the Reader owns the list it forwards to).
 * Bound by: src/routes/registry.ts.
 */
function AdventuresRedirect() {
    return <Navigate to={ADVENTURES_LIST_PATH} replace state={ADVENTURES_LIST_STATE} />;
}

export default AdventuresRedirect;
