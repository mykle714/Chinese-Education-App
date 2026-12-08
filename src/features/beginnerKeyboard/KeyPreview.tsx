/**
 * KeyPreview — the iOS-style key-press balloon: while a finger (or the mouse) is down on a
 * key that WRITES something, an enlarged copy of what it writes rises above it in a
 * keyhole-shaped balloon grown out of the key itself.
 *
 * LAYER: client feature, presentational. Knows nothing about what a key does; the caller
 * (through useKeyPreview.tsx) hands it the pressed element, the content to enlarge, and the
 * key's colours. Split in three: this file draws the balloon, keyPreviewLayout.ts does the
 * geometry, useKeyPreview.tsx holds the show / hide state.
 *
 * Spec: docs/BEGINNER_KEYBOARD.md § 6z-17 (the key preview).
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * WHICH KEYS GET ONE (owner, 2026-11-29)
 *
 * Every tap that writes to the text box or to the parts collection — and only those:
 *   - ā pad: the 24 tone-vowel keys (PinyinToneKeyboard). NOT ⌫ / ← → / the action key —
 *     iOS gives utility keys no preview either.
 *   - 写 surface: every candidate chip (CandidateRow — glyph mode appends a part, result mode
 *     and the direct chip commit to the field) and every parts chip (ComponentBuffer —
 *     removal is a write to the parts collection too).
 *   - NOT the hint bubbles (they are already balloons) and NOT Clear / Undo / Redo (they
 *     only touch the canvas ink).
 * Touch AND mouse (owner's call; iOS is touch-only, but the app runs in a desktop frame).
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * THE SHAPE — one silhouette, key and balloon together
 *
 *        ╭──────────╮   ← head: the enlarged glyph
 *        │    á     │
 *        ╰─╮      ╭─╯   ← neck: an S-curve with vertical tangents at both ends
 *          │      │     ← the key's own footprint (blank, like iOS)
 *          ╰──────╯
 *          ▔▔▔▔▔▔▔▔     ← the key's lip, redrawn under the whole silhouette
 *
 * The bottom of the silhouette lies EXACTLY over the key's RESTING face (the key itself
 * snaps down KEY_LIP px on press — keycapPress.ts — but it is hidden under the balloon, so
 * the balloon reads as the key growing upward, not as a second object). The resting box is
 * read off the key's bounding rect minus its own current translateY, so it is right whether
 * or not the press class landed before we measured.
 *
 * It is painted with the key's own look (keycapStyle.ts → keycapShadow), in SVG because a
 * box-shadow cannot follow a keyhole outline:
 *   lip (silhouette shifted KEY_LIP down) → fillet (shifted 0.5px, face/lip mix) → face →
 *   rim light (the inset top highlight: face over a rim-coloured copy shifted down) →
 *   1px inset outline ring (a 2px stroke clipped to the silhouette).
 * Colour = the key's colour (owner, 2026-11-29): the ā pad's pale ramp surfaces, white chips.
 *
 * EDGE KEYS. The head is centred on the key, then clamped inside the frame; the neck's two
 * S-curves are drawn independently, so a clamped head makes the lopsided iOS balloon.
 *
 * WHERE IT MOUNTS. Portalled to the phone frame (overlayHost.ts → frameOverlayHost), as
 * `absolute`: the keyboard surface is inside MUI `Slide`'s transform (no containing block for
 * `fixed`), and the part / candidate scrollers clip vertically, so the balloon cannot live
 * beside the key. Coordinates are measured once at show time, so the balloon survives the
 * key re-rendering or unmounting under it (a commit replaces the whole candidate row).
 * `pointer-events: none` throughout, so it never steals a tap or a hit test
 * (PinyinToneKeyboard's slide tracking uses `elementFromPoint` straight through it).
 *
 * Rendered by: useKeyPreview.tsx (the hook PinyinToneKeyboard, CandidateRow and ComponentBuffer use).
 * Depends on: keycapStyle.ts (KEY_LIP), theme/roundedEdge.ts (rim light + fillet colours and
 * widths), keyPreviewLayout.ts.
 */
import { useId } from 'react';
import { createPortal } from 'react-dom';
import { Box } from '@mui/material';
import { COLORS, SIZE } from '../../theme';
import { RIM_LIGHT_PX, ROUNDED_EDGE_FILLET_PX, filletColor, rimLightColor } from '../../theme/roundedEdge';
import { KEY_LIP } from './keycapStyle';
import { KEYBOARD_COLORS } from './keyboardColors';
import type { PreviewLayout } from './keyPreviewLayout';

/** Glyph size in the head: one character at display size, a word at heading size. */
const GLYPH_SIZE_SINGLE = SIZE.display; // 40px
const GLYPH_SIZE_WORD = SIZE.heading; // 28px
/** Above the keyboard surface (BeginnerKeyboardHost's 1300). */
const PREVIEW_Z_INDEX = 1350;

/** The balloon itself: the SVG silhouette with the glyph centred in its head. */
export default function KeyPreviewBalloon({ layout }: { layout: PreviewLayout }) {
  const { host, left, top, width, height, path, headHeight, spec } = layout;
  const clipId = `key-preview-clip-${useId().replace(/:/g, '')}`;
  const outline = spec.outline ?? KEYBOARD_COLORS.outline;
  const multi = (spec.length ?? 1) > 1;

  return createPortal(
    <Box
      className="key-preview"
      aria-hidden
      sx={{
        position: 'absolute',
        left,
        top,
        width,
        // The lip paints KEY_LIP below the silhouette.
        height: height + KEY_LIP,
        zIndex: PREVIEW_Z_INDEX,
        pointerEvents: 'none',
      }}
    >
      <svg
        className="key-preview__silhouette"
        width={width}
        height={height + KEY_LIP}
        viewBox={`0 0 ${width} ${height + KEY_LIP}`}
        style={{ position: 'absolute', inset: 0, overflow: 'visible' }}
      >
        <defs>
          <clipPath id={clipId}>
            <path d={path} />
          </clipPath>
        </defs>
        {/* Lip, then the 0.5px fillet over its top — keycapShadow's `0 Npx 0 lip` + filletDown. */}
        <path d={path} transform={`translate(0 ${KEY_LIP})`} style={{ fill: spec.lip }} />
        <path d={path} transform={`translate(0 ${ROUNDED_EDGE_FILLET_PX})`} style={{ fill: filletColor(spec.face, spec.lip) }} />
        <g clipPath={`url(#${clipId})`}>
          {/* Rim light: the inset `0 (ring + 1)px` highlight — the face over a rim-coloured
              copy, shifted down, leaves the light only along upward-facing edges. */}
          <path d={path} style={{ fill: rimLightColor(spec.face) }} />
          <path d={path} transform={`translate(0 ${RIM_LIGHT_PX + 1})`} style={{ fill: spec.face }} />
          {/* The 1px inset outline ring: a 2px stroke, half of it clipped away. */}
          <path d={path} style={{ fill: 'none', stroke: outline, strokeWidth: 2 }} />
        </g>
      </svg>
      <Box
        className="key-preview__glyph"
        sx={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          height: headHeight,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: spec.fontFamily,
          fontSize: multi ? GLYPH_SIZE_WORD : GLYPH_SIZE_SINGLE,
          lineHeight: 1,
          color: COLORS.onSurface,
          whiteSpace: 'nowrap',
        }}
      >
        {spec.content}
      </Box>
    </Box>,
    host,
  );
}
