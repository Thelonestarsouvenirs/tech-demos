export type OverlayMode = "intermittent" | "always" | "off";

export interface OverlayTimingConfig {
  /** Initial clear-sky lead-in before first fade-in (seconds) */
  initialDelaySec: number;
  /** Full repeat cycle duration (seconds) */
  cycleSec: number;
  /** Smooth fade-in duration (seconds) */
  fadeInSec: number;
  /** Full-visibility hold duration (seconds) */
  holdSec: number;
  /** Smooth fade-out duration (seconds) */
  fadeOutSec: number;
}

export const DEFAULT_OVERLAY_TIMING: OverlayTimingConfig = {
  initialDelaySec: 2.5,
  cycleSec: 28,
  fadeInSec: 2.2,
  holdSec: 6.5,
  fadeOutSec: 2.2,
};

function smoothstep01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/**
 * Pure function returning 0..1 opacity for the band title overlay.
 * In "intermittent" mode, the band info gently fades in, holds for several seconds,
 * fades out, and leaves clear sky for the majority of the cycle.
 */
export function computeOverlayAlpha(
  elapsedSec: number,
  mode: OverlayMode,
  config: OverlayTimingConfig = DEFAULT_OVERLAY_TIMING
): number {
  if (mode === "off") return 0;
  if (mode === "always") return 1;
  if (elapsedSec < config.initialDelaySec) return 0;

  const activeWindow = config.fadeInSec + config.holdSec + config.fadeOutSec;
  const cycle = Math.max(activeWindow + 1, config.cycleSec);
  const phase = (elapsedSec - config.initialDelaySec) % cycle;

  if (phase < config.fadeInSec) {
    return smoothstep01(phase / config.fadeInSec);
  }
  if (phase < config.fadeInSec + config.holdSec) {
    return 1;
  }
  if (phase < activeWindow) {
    const outT = (phase - config.fadeInSec - config.holdSec) / config.fadeOutSec;
    return 1 - smoothstep01(outT);
  }
  return 0;
}
