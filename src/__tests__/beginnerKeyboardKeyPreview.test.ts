/**
 * The key-press balloon's geometry (src/features/beginnerKeyboard/keyPreviewLayout.ts →
 * layoutPreview). Docs: docs/BEGINNER_KEYBOARD.md § 6z-17.
 */
import { describe, expect, it } from 'vitest';
import { layoutPreview } from '../features/beginnerKeyboard/keyPreviewLayout';

const FRAME = { left: 0, right: 402 };
const key = (left: number, width = 40, height = 44, top = 600) => ({ left, top, width, height });

describe('layoutPreview', () => {
  it('centres the head over a mid-frame key, flaring past both sides', () => {
    const k = key(180);
    const out = layoutPreview(k, FRAME, 1);
    const headCentre = out.left + out.width / 2;
    expect(headCentre).toBeCloseTo(k.left + k.width / 2, 5);
    expect(out.left).toBeLessThan(k.left);
    expect(out.left + out.width).toBeGreaterThan(k.left + k.width);
  });

  it('ends the silhouette exactly at the given key box’s bottom edge', () => {
    const k = key(180);
    const out = layoutPreview(k, FRAME, 1);
    expect(out.top + out.height).toBeCloseTo(k.top + k.height, 5);
    expect(out.top).toBeLessThan(k.top);
  });

  it('clamps an edge key’s head inside the frame without cutting into the key', () => {
    const left = layoutPreview(key(6), FRAME, 1);
    expect(left.left).toBeGreaterThanOrEqual(4);
    expect(left.left).toBeLessThanOrEqual(6);

    const k = key(356);
    const right = layoutPreview(k, FRAME, 1);
    expect(right.left + right.width).toBeLessThanOrEqual(FRAME.right - 4);
    expect(right.left + right.width).toBeGreaterThanOrEqual(k.left + k.width);
  });

  it('widens the head for a multi-character word chip', () => {
    const single = layoutPreview(key(150, 60, 38), FRAME, 1);
    const word = layoutPreview(key(150, 60, 38), FRAME, 4);
    expect(word.width).toBeGreaterThan(single.width);
  });

  it('draws one closed path', () => {
    const { path } = layoutPreview(key(180), FRAME, 1);
    expect(path.startsWith('M ')).toBe(true);
    expect(path.trim().endsWith('Z')).toBe(true);
    expect(path).not.toMatch(/NaN/);
  });
});
