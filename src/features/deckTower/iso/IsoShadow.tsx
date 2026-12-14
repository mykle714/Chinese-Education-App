import React from "react";
import { flatPath, type WorldRect } from "./geometry";
import { SHADOW_GLAZE_OPACITY, centredShadowFootprint, cloudShadowFootprint, shadowFootprint, shadowTone, type IsoSurface } from "./light";
import { useIsoProjector } from "./sceneContext";
import { translucentShadow } from "../../../components/footerCastShadow";

/**
 * IsoShadow — the ONLY way a shadow is drawn in the iso framework
 * (docs/ISO_ART_FRAMEWORK.md § "Light and shadows").
 *
 * Given what casts it (a footprint and the height of its underside) and what it falls
 * on, it applies light.ts's one rule: slide the footprint along the light, lay it flat
 * on the receiver stretched on its front edges (light.ts → `shadowSpread`), and paint it in the
 * receiver's colour one shadow step darker. Hard edged, never blurred — the style never
 * blurs.
 *
 * A CLOUD passes `cloudPuffs` instead: one footprint per puff, each at its own underside
 * height, slid by the cloud skew (light.ts → `cloudShadowFootprint`: the same direction, a
 * much shorter slide). The puffs are drawn as ONE path — every outline is projected with
 * the same winding, so under the nonzero fill rule their overlaps fill once and a glaze
 * does not double-darken where two puffs cross.
 *
 * Every object that stands on something renders one of these first, so the object
 * itself covers the part of its shadow that would be hidden.
 *
 * `seeThrough` paints the shadow as translucent black tuned to darken the receiver to the
 * same shade (components/footerCastShadow.ts → `translucentShadow`), for a receiver that is
 * NOT really drawn in the svg but is the DOM backdrop behind it: the sky ground plane under
 * the Deck Tower's platform. That backdrop eases to a new colour over SpaceBackdrop's
 * SKY_FADE_MS (weather arriving, a twilight), while `receiver.color` jumps at once, so an
 * opaque shadow showed the NEW sky's shade on the OLD sky for ten seconds. A see-through
 * shadow darkens whatever sky is actually on screen.
 */
type IsoShadowProps = {
    /** The surface the shadow falls on. */
    receiver: IsoSurface;
    className?: string;
    /**
     * Paint it as a see-through glaze of this colour rather than the opaque tone, for a
     * receiver with something printed on it (the top card's label and count). The pawn's
     * floor shadow keeps the decal copy instead: a floor decal has a shaded version to draw.
     */
    glaze?: string;
    /**
     * Paint it as translucent black that darkens `receiver.color` to its shadow tone, so it
     * follows the backdrop it lies on instead of painting a fixed colour (see the header).
     * Ignored with `glaze`.
     */
    seeThrough?: boolean;
} & (
    | {
          /** The caster's underside outline, in world units. */
          footprint: WorldRect;
          /** World z of the caster's underside. */
          casterZ: number;
          /**
           * The caster's own height. Optional: a very short caster passes it so its contact
           * sliver shrinks to match (light.ts → `contactLift`); without it, the full sliver.
           */
          casterHeight?: number;
          /**
           * Lay the shadow straight under the footprint instead of sliding it along the
           * light (light.ts → `centredShadowFootprint`). For a caster drawn alone on a flat
           * UI surface (ReaderKeycapPawn), never for one inside a lit iso scene.
           */
          centred?: boolean;
          cloudPuffs?: never;
      }
    | {
          /** A cloud's puffs: each one's underside outline and the world z of that underside. */
          cloudPuffs: { footprint: WorldRect; casterZ: number }[];
          footprint?: never;
          casterZ?: never;
      }
);

const IsoShadow: React.FC<IsoShadowProps> = (props) => {
    const proj = useIsoProjector();
    const { receiver, className, glaze, seeThrough } = props;
    let d: string;
    if (props.cloudPuffs) {
        d = props.cloudPuffs.map((p) => flatPath(proj, cloudShadowFootprint(p.footprint, p.casterZ, receiver), receiver.z)).join("");
    } else {
        const landed = props.centred
            ? centredShadowFootprint(props.footprint)
            : shadowFootprint(props.footprint, props.casterZ, receiver, props.casterHeight);
        d = flatPath(proj, landed, receiver.z);
    }
    return (
        <path
            className={className ?? "iso-shadow"}
            d={d}
            fill={glaze ?? (seeThrough ? translucentShadow(receiver.color, shadowTone(receiver.color)) : shadowTone(receiver.color))}
            fillOpacity={glaze ? SHADOW_GLAZE_OPACITY : undefined}
        />
    );
};

export default IsoShadow;
