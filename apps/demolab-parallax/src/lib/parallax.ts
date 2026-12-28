import { CHAPTERS, type ChapterSpec, type DepthPlaneId } from "../data/chapters";

export interface PointerOffset {
  /** Normalized -1..1 horizontal pointer position */
  x: number;
  /** Normalized -1..1 vertical pointer position */
  y: number;
}

export interface PlaneTransform {
  id: DepthPlaneId;
  tx: number;
  ty: number;
  scale: number;
  cssTransform: string;
}

export interface ChapterRenderState {
  chapter: ChapterSpec;
  visible: boolean;
  /** Normalized progress within this chapter (0..1) */
  localP: number;
  /** 0..1 wipe reveal amount */
  reveal: number;
  clipPath: string;
  copyOpacity: number;
  copyTranslateY: number;
  planes: Record<DepthPlaneId, PlaneTransform>;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge1 === edge0) return x >= edge1 ? 1 : 0;
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function getActiveChapterIndex(p: number): number {
  const cp = clamp(p, 0, 1);
  for (let i = CHAPTERS.length - 1; i >= 0; i--) {
    const ch = CHAPTERS[i];
    const threshold = ch.wipeIn ? (ch.wipeIn.start + ch.wipeIn.end) / 2 : ch.startP;
    if (cp >= threshold) return i;
  }
  return 0;
}

export function computeCoverTitleState(
  p: number,
  pointer: PointerOffset,
  reducedMotion: boolean
): { opacity: number; translateY: number; translateX: number; visible: boolean } {
  const cp = clamp(p, 0, 1);
  if (cp > 0.23) {
    return { opacity: 0, translateY: -60, translateX: 0, visible: false };
  }
  const fadeOut = 1 - smoothstep(0.05, 0.19, cp);
  const ty = reducedMotion ? 0 : -cp * 360;
  const tx = reducedMotion ? 0 : pointer.x * -10;
  return {
    opacity: fadeOut,
    translateY: ty,
    translateX: tx,
    visible: fadeOut > 0.01,
  };
}

export function computeChapterState(
  p: number,
  chapter: ChapterSpec,
  pointer: PointerOffset,
  reducedMotion: boolean
): ChapterRenderState {
  const cp = clamp(p, 0, 1);

  // Strict wipe-in boundary: never activate before wipeIn.start (prevents pre-wipe flashes)
  let reveal = 1;
  let clipPath = "inset(0% 0% 0% 0%)";
  if (chapter.wipeIn) {
    const { start, end, direction } = chapter.wipeIn;
    if (cp < start) {
      reveal = 0;
    } else {
      reveal = smoothstep(start, end, cp);
    }
    const hiddenPct = ((1 - reveal) * 100).toFixed(2);
    if (direction === "up") {
      clipPath = `inset(${hiddenPct}% 0% 0% 0%)`;
    } else if (direction === "left") {
      clipPath = `inset(0% 0% 0% ${hiddenPct}%)`;
    } else {
      clipPath = `inset(0% ${hiddenPct}% 0% 0%)`;
    }
  }

  // Cull outgoing chapter strictly after the next chapter finishes wiping in
  const nextChapter = CHAPTERS[chapter.index + 1];
  const occludedByNext = Boolean(nextChapter?.wipeIn && cp > nextChapter.wipeIn.end + 0.01);
  const visible = reveal > 0.001 && !occludedByNext;

  const spanStart = chapter.wipeIn ? chapter.wipeIn.start : chapter.startP;
  const spanEnd = nextChapter?.wipeIn ? nextChapter.wipeIn.end : chapter.endP;
  const localP = clamp((cp - spanStart) / Math.max(0.001, spanEnd - spanStart), 0, 1);

  // Copy fades in cleanly after wipe settles and fades out before next chapter wipes in
  let copyOpacity = 1;
  if (chapter.index === 0) {
    // Chapter 1 body beat fades in slightly after cover or stays legible at p=0
    const outFade = nextChapter?.wipeIn
      ? 1 - smoothstep(nextChapter.wipeIn.start - 0.03, nextChapter.wipeIn.start + 0.02, cp)
      : 1;
    copyOpacity = outFade;
  } else {
    const inFade = chapter.wipeIn ? smoothstep(chapter.wipeIn.start + 0.02, chapter.wipeIn.end + 0.02, cp) : 1;
    const outFade = nextChapter?.wipeIn
      ? 1 - smoothstep(nextChapter.wipeIn.start - 0.03, nextChapter.wipeIn.start + 0.02, cp)
      : 1;
    copyOpacity = Math.min(inFade, outFade);
  }

  const copyTranslateY = reducedMotion ? 0 : (1 - copyOpacity) * 18;

  // Per-plane transforms inside the 16:9 overscan stage (scale >= 1.12 prevents edge gaps)
  const centeredLocal = localP - 0.5;
  const planes = {} as Record<DepthPlaneId, PlaneTransform>;
  for (const layer of chapter.layers) {
    const baseScale = layer.id === "scene" ? 1.14 : layer.id === "mid" ? 1.10 : 1.08;
    const scrollShiftY = reducedMotion ? 0 : -centeredLocal * 36 * layer.speedScroll;
    const scrollShiftX = reducedMotion
      ? 0
      : (chapter.index % 2 === 0 ? 1 : -1) * centeredLocal * 18 * layer.speedScroll;
    const ptrX = reducedMotion ? 0 : pointer.x * layer.speedPointer;
    const ptrY = reducedMotion ? 0 : pointer.y * (layer.speedPointer * 0.55);

    const tx = Number((scrollShiftX + ptrX).toFixed(2));
    const ty = Number((scrollShiftY + ptrY).toFixed(2));
    const scale = Number((baseScale + (reducedMotion ? 0 : localP * 0.03 * layer.speedScroll * 0.35)).toFixed(4));

    planes[layer.id] = {
      id: layer.id,
      tx,
      ty,
      scale,
      cssTransform: `translate3d(${tx}px, ${ty}px, 0) scale(${scale})`,
    };
  }

  return {
    chapter,
    visible,
    localP,
    reveal,
    clipPath,
    copyOpacity,
    copyTranslateY,
    planes,
  };
}
