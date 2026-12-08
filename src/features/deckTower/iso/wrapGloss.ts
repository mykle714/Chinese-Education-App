/**
 * wrapGloss.ts — line-breaking for an English gloss printed in SVG (which cannot wrap text):
 * IsoCardWordPrint's gloss lines. Pure. Tests: __tests__/cardSweep.test.ts.
 */

/** Roughly how many gloss characters fit across an IsoCard's panel at IsoCardWordPrint's gloss size. */
const GLOSS_LINE_CHARS = 17;
/** The most lines a gloss takes. */
const GLOSS_LINES = 2;

/**
 * Greedy word wrap into at most `maxLines` lines of about `lineChars` characters. A word
 * longer than a line, and the last line of a gloss that does not fit, end in "…".
 */
export function wrapGloss(gloss: string, lineChars = GLOSS_LINE_CHARS, maxLines = GLOSS_LINES): string[] {
    const words = gloss.trim().split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let i = 0;
    while (i < words.length && lines.length < maxLines) {
        let line = words[i++];
        while (i < words.length && line.length + 1 + words[i].length <= lineChars) line += ` ${words[i++]}`;
        lines.push(line);
    }
    const ellipsis = (line: string) => `${line.slice(0, lineChars - 1).trimEnd()}…`;
    const out = lines.map((line) => (line.length > lineChars ? ellipsis(line) : line));
    const last = out.length - 1;
    if (i < words.length && last >= 0 && !out[last].endsWith("…")) out[last] = ellipsis(out[last]);
    return out;
}
