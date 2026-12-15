import React, { useState } from "react";
import BankingAvatarButton from "../../minutePoints/dailyBanking/BankingAvatarButton";
import AccountSheet from "../../pages/AccountSheet";

/**
 * DeckTowerAvatar — the learner's profile picture in the Deck Tower header's far-right
 * corner (MobileTabScreen `headerTrailingActions`, right of the minute-points flame;
 * docs/DECK_TOWER.md § "Layers"). A tap raises the AccountSheet — the app's only
 * route to Account, Settings and sign-out.
 *
 * Tappable only because DeckTowerPage lifts its header above the scene's scroller
 * (`wrapHeader`); without that the scroller, which covers the header, swallows the tap.
 *
 * Skin: HeaderAvatarButton's own — a floating plate (theme/floatingPlate.ts, td's menu-row
 * skin) the size of the AccountSheet's avatar square, its cast shadow darkened by td's
 * `nightShare` so it reads on the sky and on space.
 *
 * BANKING: drawn through `BankingAvatarButton`, so it is the daily banking run's ember
 * destination and wears its flame-orange glow (docs/DAILY_MINUTE_BANKING.md § 3) — td
 * mounts the `DailyBankingProvider`. The glow is a layer behind the plate.
 *
 * Layer: page-private component (feature module `src/features/deckTower`); data comes
 * from AuthContext via HeaderAvatarButton / AccountSheet, the run from DailyBankingContext.
 *
 * Depended on by: DeckTowerPage.tsx; docs/DECK_TOWER.md, docs/DAILY_MINUTE_BANKING.md.
 */

interface DeckTowerAvatarProps {
    /** td's night share (TowerLight.nightShare): deepens the plate's cast shadow on the night sky. */
    nightShare: number;
}

const DeckTowerAvatar: React.FC<DeckTowerAvatarProps> = ({ nightShare }) => {
    const [accountOpen, setAccountOpen] = useState(false);
    return (
        <>
            <BankingAvatarButton
                className="deck-tower-page__avatar-button"
                onClick={() => setAccountOpen(true)}
                nightShare={nightShare}
            />
            {/* Portaled to the frame's overlay host by SheetPanel, so where it sits in
                this tree does not affect its geometry. */}
            {accountOpen && <AccountSheet onClose={() => setAccountOpen(false)} />}
        </>
    );
};

export default DeckTowerAvatar;
