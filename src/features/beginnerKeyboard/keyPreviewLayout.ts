/**
 * keyPreviewLayout — the keyboard's key-press balloon: its spec / layout types, and the
 * geometry call with the keycap's corner radius filled in. The geometry itself is shared
 * (components/keyBalloon/balloonLayout.ts).
 *
 * LAYER: client feature util. Shape and rules: KeyPreview.tsx (header). Read by:
 * useKeyPreview.tsx, KeyPreview.tsx.
 * Docs: docs/BEGINNER_KEYBOARD.md § 6z-17.
 */
import type { ReactNode } from 'react';
import { layoutBalloon } from '../../components/keyBalloon/balloonLayout';
import { KEY_RADIUS_PX } from './keycapStyle';

export { ownTranslateY } from '../../components/keyBalloon/balloonLayout';

/** What a pressed key shows in its balloon, and the key's own colours. */
export interface KeyPreviewSpec {
  /** The enlarged glyph(s): a string, or a node such as <ComponentGlyph/> (it sizes to 1em). */
  content: ReactNode;
  /** How many characters `content` holds — widens the head for a multi-character chip. Default 1. */
  length?: number;
  /** The glyph's font family (the key's own). */
  fontFamily: string;
  /** The key's face colour. */
  face: string;
  /** The key's lip colour. */
  lip: string;
  /** The key's 1px outline colour. Default KEYBOARD_COLORS.outline. */
  outline?: string;
}

/** A key's resting box and everything else needed to draw its balloon, in host coordinates. */
export interface PreviewLayout {
  host: HTMLElement;
  /** Balloon box, relative to the host's padding box. */
  left: number;
  top: number;
  width: number;
  height: number;
  /** The silhouette path, in the balloon box's own coordinates. */
  path: string;
  /** The head's vertical band inside the balloon box (where the glyph is centred). */
  headHeight: number;
  spec: KeyPreviewSpec;
}

/** Lays out the balloon for a keycap (see balloonLayout.ts → layoutBalloon). */
export function layoutPreview(
  key: { left: number; top: number; width: number; height: number },
  frame: { left: number; right: number },
  length: number,
) {
  return layoutBalloon(key, frame, length, KEY_RADIUS_PX);
}
