import React from "react";
import IsoText from "./IsoText";
import { type WorldRect } from "./geometry";
import { FONTS } from "../../../theme/fonts";
import { WEIGHT } from "../../../theme/scale";
import { getToneColor } from "../../../utils/toneColors";
import { wrapGloss } from "./wrapGloss";

/**
 * IsoCardWordPrint — a real flashcard's face printed on an IsoCard (docs/ISO_ART_FRAMEWORK.md
 * § "IsoCard" → "Word face"): the card's icon, its headword, its tone-coloured pinyin and its
 * English, stacked down the card's panel. Drawn by IsoCard (`word`) inside its face transform,
 * in world units on the card's own plane (x across the card, y down it from the head).
 *
 * One fixed layout for every card, not the card's own icon arrangement (docs/CARD_ICON_LAYOUT.md):
 * it prints on the cards flying into and out of the focus lever (IsoCardSweep, IsoCardLaunch),
 * which are only full size for a moment. Plain SVG text, so the pinyin cannot go through
 * ForeignText; it takes the app's tone colours (utils/toneColors.ts → `TONE_COLORS`) per
 * syllable, as cpcd does.
 */
export interface IsoCardWord {
    /** The headword. */
    word: string;
    /** Tone-marked pinyin, space-separated syllables; null prints none. */
    pinyin: string | null;
    /** The display definition. */
    gloss: string;
    /** The icon image's URL (our own copy); null prints none. */
    iconHref: string | null;
}

/** The icon's side, and its gap from the panel's top (world units). */
const ICON_SIZE = 2.1;
const ICON_TOP = 0.45;
/** The headword's largest size, and the width it must fit in (shrunk to fit a long word). */
const WORD_MAX_SIZE = 1.5;
const WORD_FIT_W = 3.6;
const PINYIN_SIZE = 0.5;
const GLOSS_SIZE = 0.46;
const GLOSS_LINE = 0.6;

const IsoCardWordPrint: React.FC<{ panel: WorldRect; word: IsoCardWord; ink: string }> = ({ panel, word, ink }) => {
    const cx = panel.x + panel.w / 2;
    const glossLines = wrapGloss(word.gloss);
    const wordSize = Math.min(WORD_MAX_SIZE, WORD_FIT_W / Math.max(1, [...word.word].length));

    // The text block (headword, pinyin, gloss) sits under the icon, or centres on the panel
    // when there is no icon.
    const blockH = WORD_MAX_SIZE + (word.pinyin ? 0.9 : 0) + 0.75 + glossLines.length * GLOSS_LINE;
    const top = word.iconHref ? panel.y + ICON_TOP + ICON_SIZE + 0.35 : panel.y + (panel.d - blockH) / 2;
    const wordY = top + WORD_MAX_SIZE / 2;
    const pinyinY = wordY + WORD_MAX_SIZE / 2 + 0.5;
    const glossY = (word.pinyin ? pinyinY + 0.75 : wordY + WORD_MAX_SIZE / 2 + 0.55) + GLOSS_SIZE / 2;

    return (
        <g className="iso-card-word">
            {word.iconHref && (
                <image
                    className="iso-card-word__icon"
                    href={word.iconHref}
                    x={cx - ICON_SIZE / 2}
                    y={panel.y + ICON_TOP}
                    width={ICON_SIZE}
                    height={ICON_SIZE}
                    preserveAspectRatio="xMidYMid meet"
                />
            )}
            <IsoText className="iso-card-word__headword" x={cx} y={wordY} fontSize={wordSize} fontWeight={WEIGHT.bold} textAnchor="middle" fill={ink}>
                {word.word}
            </IsoText>
            {word.pinyin && (
                <IsoText className="iso-card-word__pinyin" x={cx} y={pinyinY} fontSize={PINYIN_SIZE} fontWeight={WEIGHT.bold} textAnchor="middle" fontFamily={FONTS.sans}>
                    {word.pinyin.split(/\s+/).map((syllable, i) => (
                        <tspan key={i} fill={getToneColor(syllable)}>
                            {i > 0 ? ` ${syllable}` : syllable}
                        </tspan>
                    ))}
                </IsoText>
            )}
            {glossLines.map((line, i) => (
                <IsoText
                    key={i}
                    className="iso-card-word__gloss"
                    x={cx}
                    y={glossY + i * GLOSS_LINE}
                    fontSize={GLOSS_SIZE}
                    textAnchor="middle"
                    fontFamily={FONTS.sans}
                    fill={ink}
                    opacity={0.7}
                >
                    {line}
                </IsoText>
            ))}
        </g>
    );
};

export default IsoCardWordPrint;
