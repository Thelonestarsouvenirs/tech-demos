import { describe, expect, it } from "bun:test";
import { STAGE_PRESETS, getPresetById, lerpPreset, sunDirectionFromAngles } from "../data/presets";
import { computeOverlayAlpha, DEFAULT_OVERLAY_TIMING } from "./overlay";
import { INITIAL_CAMERA, stepCamera, cameraBasis } from "./camera";

describe("stage presets", () => {
  it("defines all 4 required live-stage presets with normalized sun vectors", () => {
    const ids = STAGE_PRESETS.map((p) => p.id);
    expect(ids).toEqual(["golden-hour", "austin-night", "storm", "neon"]);

    for (const preset of STAGE_PRESETS) {
      const sun = sunDirectionFromAngles(preset.sunAzimuth, preset.sunElevation);
      const len = Math.hypot(sun[0], sun[1], sun[2]);
      expect(len).toBeCloseTo(1, 3);
      expect(sun[1]).toBeGreaterThan(0);
    }
  });

  it("interpolates smoothly between presets", () => {
    const a = getPresetById("golden-hour");
    const b = getPresetById("neon");
    const mid = lerpPreset(a, b, 0.5);
    expect(mid.density).toBeCloseTo((a.density + b.density) / 2, 4);
    expect(mid.sunColor[0]).toBeCloseTo((a.sunColor[0] + b.sunColor[0]) / 2, 4);
  });
});

describe("intermittent band overlay timing", () => {
  it("starts hidden, fades in, holds at 1, fades out, and stays clear most of the cycle", () => {
    const cfg = DEFAULT_OVERLAY_TIMING;
    // Clear sky during initial lead-in
    expect(computeOverlayAlpha(0, "intermittent", cfg)).toBe(0);
    expect(computeOverlayAlpha(cfg.initialDelaySec - 0.1, "intermittent", cfg)).toBe(0);

    // Mid fade-in
    const midIn = computeOverlayAlpha(cfg.initialDelaySec + cfg.fadeInSec * 0.5, "intermittent", cfg);
    expect(midIn).toBeGreaterThan(0.2);
    expect(midIn).toBeLessThan(0.8);

    // Full hold
    const hold = computeOverlayAlpha(cfg.initialDelaySec + cfg.fadeInSec + 1.0, "intermittent", cfg);
    expect(hold).toBe(1);

    // Mid fade-out
    const midOut = computeOverlayAlpha(
      cfg.initialDelaySec + cfg.fadeInSec + cfg.holdSec + cfg.fadeOutSec * 0.5,
      "intermittent",
      cfg
    );
    expect(midOut).toBeGreaterThan(0.2);
    expect(midOut).toBeLessThan(0.8);

    // Clear sky after fade-out
    const clearSky = computeOverlayAlpha(
      cfg.initialDelaySec + cfg.fadeInSec + cfg.holdSec + cfg.fadeOutSec + 2.0,
      "intermittent",
      cfg
    );
    expect(clearSky).toBe(0);

    // Mode overrides
    expect(computeOverlayAlpha(0, "always", cfg)).toBe(1);
    expect(computeOverlayAlpha(5, "off", cfg)).toBe(0);
  });
});

describe("camera flight & basis", () => {
  it("drifts forward smoothly and clamps altitude inside the sky corridor", () => {
    const next = stepCamera(
      INITIAL_CAMERA,
      0.05,
      1.0,
      { forward: 0, right: 0, up: 0, yawDelta: 0, pitchDelta: 0 },
      true
    );
    expect(next.origin[2]).not.toBe(INITIAL_CAMERA.origin[2]);
    expect(next.origin[1]).toBeGreaterThanOrEqual(460);
    expect(next.origin[1]).toBeLessThanOrEqual(3450);

    const basis = cameraBasis(next);
    expect(basis.length).toBe(9);
  });
});
