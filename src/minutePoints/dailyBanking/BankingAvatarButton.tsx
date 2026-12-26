import HeaderAvatarButton from "../../components/HeaderAvatarButton";
import { useBankingAnchorRef, useBankingFrame } from "./DailyBankingContext";
import { flameToneFor } from "../progressBracket";

/**
 * The td header's profile picture, wired into the daily banking run
 * (docs/DAILY_MINUTE_BANKING.md § 3): it is the embers' destination (registered as the
 * `avatar` anchor) and it wears the run's charge as a halo in the last-landed ember's
 * progress-bracket colour (`BankingFrame.glowMinute` → `flameToneFor`), drawn on a
 * layer behind HeaderAvatarButton's floating plate.
 *
 * A separate leaf rather than the host passing `glowPx` itself, so the run's 60fps frames
 * re-render this button only — never DeckTowerAvatar (and the AccountSheet it may hold
 * open) or the page around it.
 *
 * Depended on by: src/features/deckTower/DeckTowerAvatar.tsx; docs/DAILY_MINUTE_BANKING.md.
 */
interface BankingAvatarButtonProps {
    onClick: () => void;
    /** td's night share, forwarded to the plate's cast shadow (HeaderAvatarButton). */
    nightShare?: number;
    /** Forwarded to HeaderAvatarButton's notification badge. */
    notifyCount?: number;
    className?: string;
}

function BankingAvatarButton({ onClick, nightShare, notifyCount, className }: BankingAvatarButtonProps) {
    const frame = useBankingFrame();
    const anchorRef = useBankingAnchorRef("avatar");
    return (
        <HeaderAvatarButton
            className={className}
            onClick={onClick}
            nightShare={nightShare}
            notifyCount={notifyCount}
            glowPx={frame?.glowPx ?? 0}
            // The halo holds the colour of the last ember to land; before the first lands
            // there is no glow to colour, so the default orange never shows.
            glowColor={frame?.glowMinute != null ? flameToneFor(frame.glowMinute) : undefined}
            buttonRef={anchorRef}
        />
    );
}

export default BankingAvatarButton;
