import { describe, expect, it } from "bun:test";
import { CHAPTERS } from "../data/chapters";
import {
  computeChapterState,
  computeCoverTitleState,
  getActiveChapterIndex,
} from "./parallax";
import { contrastRatio, evaluateWcag } from "./contrast";

describe("parallax engine", () => {
  it("maps scroll progress p to the 4 chapters monotonically", () => {
    expect(getActiveChapterIndex(0.0)).toBe(0);
    expect(getActiveChapterIndex(0.32)).toBe(1);
    expect(getActiveChapterIndex(0.58)).toBe(2);
    expect(getActiveChapterIndex(0.92)).toBe(3);
  });

  it("enforces strict pre-wipe culling so incoming chapters never flash early", () => {
    const ch2 = CHAPTERS[1];
    const beforeWipe = computeChapterState(0.18, ch2, { x: 0, y: 0 }, false);
    expect(beforeWipe.visible).toBe(false);
    expect(beforeWipe.reveal).toBe(0);

    const midWipe = computeChapterState(0.25, ch2, { x: 0, y: 0 }, false);
    expect(midWipe.visible).toBe(true);
    expect(midWipe.reveal).toBeGreaterThan(0.4);
    expect(midWipe.reveal).toBeLessThan(0.6);
  });

  it("gives z-near faster travel than z-mid and z-scene", () => {
    const state = computeChapterState(0.12, CHAPTERS[0], { x: 0.5, y: 0 }, false);
    expect(Math.abs(state.planes.near.tx)).toBeGreaterThan(Math.abs(state.planes.mid.tx));
    expect(Math.abs(state.planes.mid.tx)).toBeGreaterThan(Math.abs(state.planes.scene.tx));
  });

  it("zeroes motion offsets when prefers-reduced-motion is enabled", () => {
    const state = computeChapterState(0.35, CHAPTERS[1], { x: 0.8, y: -0.6 }, true);
    expect(state.planes.scene.tx).toBe(0);
    expect(state.planes.mid.ty).toBe(0);
    expect(state.planes.near.tx).toBe(0);
  });

  it("drifts and fades the Z-sandwiched cover title as scrolling begins", () => {
    const atRest = computeCoverTitleState(0, { x: 0, y: 0 }, false);
    const scrolled = computeCoverTitleState(0.14, { x: 0, y: 0 }, false);
    const past = computeCoverTitleState(0.25, { x: 0, y: 0 }, false);
    expect(atRest.opacity).toBe(1);
    expect(scrolled.opacity).toBeLessThan(0.5);
    expect(scrolled.translateY).toBeLessThan(0);
    expect(past.visible).toBe(false);
  });
});

describe("WCAG 2.1 contrast audit", () => {
  it("computes standard black-on-white contrast as 21:1", () => {
    expect(contrastRatio("#ffffff", "#000000")).toBeCloseTo(21, 1);
  });

  it("passes WCAG AA/AAA for headline and body text across all 4 chapters", () => {
    for (const ch of CHAPTERS) {
      const headlineAudit = evaluateWcag(ch.headlineHex, ch.pocketBgHex, true);
      const bodyAudit = evaluateWcag(ch.bodyHex, ch.pocketBgHex, false);
      expect(headlineAudit.passes).toBe(true);
      expect(bodyAudit.passes).toBe(true);
      expect(bodyAudit.ratio).toBeGreaterThanOrEqual(7.0);
    }
  });
});
