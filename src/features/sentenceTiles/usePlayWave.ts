import { useEffect } from "react";
import { PLAY_WAVE } from "./sentenceTilesStyles";

/**
 * usePlayWave — one tile's part in a PLAY WAVE: tiles of one line hop (rise PLAY_WAVE.hopPx with a
 * small cast shadow, then drop back) one after another in reading order
 * (docs/SENTENCE_TILES_GAME.md § "Pages" → Play while judging / The last play).
 *
 * The tile owns a react-spring with `y` and `lift` (lift 0..1 = the drag's cast shadow); this
 * hook only drives those two values: ONE hop, PLAY_WAVE.stepMs × `waveIndex` after the tile joins
 * a wave, and again each time `trigger` changes. Callers: an unsent play when it is sent
 * (DraggableBoardTile), and the last play on load and every 30 s (SentenceTilesBoard → SeatedTile).
 * `waveIndex` null = not in a wave. Unmount / a change of inputs stops it and settles the tile.
 *
 * Layer: feature hook. Used by DraggableBoardTile.tsx and SentenceTilesBoard.tsx (SeatedTile).
 */

const SETTLE = { tension: 400, friction: 30 };

/**
 * The slice of a react-spring SpringRef a wave needs: start `y` + `lift`. Typed structurally so a
 * tile's spring may carry more values (a drag's x / scale) without a generic fight.
 */
interface WaveSpringApi {
    start: (props: { y: number; lift: number; config: { tension: number; friction: number } }) => unknown;
}

export function usePlayWave(api: WaveSpringApi, waveIndex: number | null, trigger: number = 0) {
    useEffect(() => {
        if (waveIndex === null) return;
        const timers: number[] = [];
        timers.push(window.setTimeout(() => {
            api.start({ y: -PLAY_WAVE.hopPx, lift: PLAY_WAVE.lift, config: PLAY_WAVE.upSpring });
            timers.push(window.setTimeout(() => api.start({ y: 0, lift: 0, config: PLAY_WAVE.downSpring }), PLAY_WAVE.upMs));
        }, PLAY_WAVE.stepMs * waveIndex));
        return () => {
            timers.forEach((t) => window.clearTimeout(t));
            api.start({ y: 0, lift: 0, config: SETTLE });
        };
    }, [api, waveIndex, trigger]);
}
