/**
 * useKeyPreview — show / hide state for the key-press balloon (KeyPreview.tsx) on one
 * keyboard surface.
 *
 * LAYER: client feature hook. Measures the pressed key, keeps the balloon up for at least
 * the key press's minimum held time, and hands back the node to render.
 * Read by: PinyinToneKeyboard (useVowelSlide), CandidateRow, ComponentBuffer.
 * Depends on: keyPreviewLayout.ts, KeyPreview.tsx, keycapStyle.ts (KEY_LIP), theme/keycapPress.ts (KEYCAP_MIN_HELD_MS),
 * components/overlayHost.ts (frameOverlayHost).
 * Docs: docs/BEGINNER_KEYBOARD.md § 6z-17.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { KEYCAP_MIN_HELD_MS } from '../../theme/keycapPress';
import { frameOverlayHost } from '../../components/overlayHost';
import { KEY_LIP } from './keycapStyle';
import KeyPreviewBalloon from './KeyPreview';
import { layoutPreview, ownTranslateY, type KeyPreviewSpec, type PreviewLayout } from './keyPreviewLayout';

export type { KeyPreviewSpec };

/**
 * The preview's state for one keyboard surface. `show` raises (or moves) the balloon onto a
 * key; `hide` lowers it, but never sooner than KEYCAP_MIN_HELD_MS after it rose — the key
 * press's own floor — so even the quickest tap shows its balloon. `hide(true)` lowers it at
 * once (a scroll took the gesture over: pointercancel).
 *
 * `pressProps(spec)` is the common wiring for a key that previews on press and writes on its
 * own click (the candidate and parts chips): spread it onto the key.
 */
export function useKeyPreview() {
  const [layout, setLayout] = useState<PreviewLayout | null>(null);
  const shownAt = useRef(0);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearHideTimer = () => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = null;
  };
  useEffect(() => clearHideTimer, []);

  const show = useCallback((key: HTMLElement, spec: KeyPreviewSpec) => {
    clearHideTimer();
    const host = frameOverlayHost(key);
    const hostRect = host.getBoundingClientRect();
    const rect = key.getBoundingClientRect();
    // The HELD box: undo whatever press offset the key has right now (the press class may or
    // may not have landed), then sink it by the lip. The balloon is only ever drawn pressed down.
    const pressedTop = rect.top - ownTranslateY(key) + KEY_LIP;
    const geometry = layoutPreview(
      { left: rect.left, top: pressedTop, width: rect.width, height: rect.height },
      { left: hostRect.left, right: hostRect.right },
      spec.length ?? 1,
    );
    shownAt.current = performance.now();
    setLayout({
      host,
      ...geometry,
      // Viewport → the host's padding box (absolute positioning's origin).
      left: geometry.left - hostRect.left - host.clientLeft + host.scrollLeft,
      top: geometry.top - hostRect.top - host.clientTop + host.scrollTop,
      spec,
    });
  }, []);

  const hide = useCallback((immediately = false) => {
    clearHideTimer();
    const remaining = immediately ? 0 : KEYCAP_MIN_HELD_MS - (performance.now() - shownAt.current);
    if (remaining <= 0) {
      setLayout(null);
      return;
    }
    hideTimer.current = setTimeout(() => {
      hideTimer.current = null;
      setLayout(null);
    }, remaining);
  }, []);

  const pressProps = useCallback(
    (spec: KeyPreviewSpec) => ({
      onPointerDown: (event: React.PointerEvent<HTMLElement>) => {
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        if ((event.currentTarget as HTMLButtonElement).disabled) return;
        show(event.currentTarget, spec);
      },
      onPointerUp: () => hide(),
      // A scroll took the gesture (touch-action pan-x / pan-y): no write follows, so drop it now.
      onPointerCancel: () => hide(true),
      // Mouse dragged off the key: its click will not fire either.
      onPointerLeave: () => hide(true),
    }),
    [show, hide],
  );

  const node = layout ? <KeyPreviewBalloon layout={layout} /> : null;
  return { show, hide, pressProps, node };
}
