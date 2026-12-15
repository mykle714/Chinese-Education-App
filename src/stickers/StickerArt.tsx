import type { SxProps, Theme } from "@mui/material";
import BracketFlame from "../minutePoints/BracketFlame";
import TrophySticker from "./TrophySticker";
import { flameMinutesFor } from "./stickerArt";
import type { StickerKind, FlameTier } from "../api/stickers";

/**
 * StickerArt — draws one sticker by its kind (docs/CALENDAR_STICKERS.md § 2, § 2a):
 * the live `BracketFlame` at its tier's floor, or the arena promotion `TrophySticker`.
 * The one place that maps a kind to its art, so a new kind is added here once.
 *
 * LAYER: client presentational component (src/stickers). Used by StickerLayer (the board)
 * and StickerScene (the prompt's preview).
 */
interface StickerArtProps {
    kind: StickerKind;
    tier: FlameTier | null;
    size: number;
    phaseOffsetMs?: number;
    className?: string;
    sx?: SxProps<Theme>;
}

export default function StickerArt({ kind, tier, size, phaseOffsetMs, className, sx }: StickerArtProps) {
    if (kind === "trophy") {
        return <TrophySticker className={className} size={size} phaseOffsetMs={phaseOffsetMs} sx={sx} />;
    }
    return <BracketFlame className={className} minutes={flameMinutesFor(tier)} size={size} phaseOffsetMs={phaseOffsetMs} sx={sx} />;
}
