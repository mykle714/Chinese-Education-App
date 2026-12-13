import { createContext } from "react";

/** What ImposterPage lends every ImposterWord: the drill-in, and whether the eip is up. */
export interface ImposterWordEip {
    /** Open a word's eip (useWordEip.openWord). */
    openWord(word: string): void;
    /** The eip sheet is open: every word's popup closes and stays closed. */
    eipOpen: boolean;
}

/**
 * Provided by ImposterPage (useWordEip + EipSheet); null leaves the popup passive (no chevron,
 * no drill-in). Its own file so ImposterWord.tsx exports only a component (React Fast Refresh).
 */
export const ImposterOpenWordContext = createContext<ImposterWordEip | null>(null);
