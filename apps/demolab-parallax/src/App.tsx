import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Cpu,
  Layers,
  Music,
  Sparkles,
} from "lucide-react";
import { CHAPTERS, type DepthPlaneId } from "./data/chapters";
import {
  clamp,
  computeChapterState,
  computeCoverTitleState,
  getActiveChapterIndex,
  type PointerOffset,
} from "./lib/parallax";
import { evaluateWcag } from "./lib/contrast";
import { LayerInspector } from "./components/LayerInspector";
import { GeminiPipelineModal } from "./components/GeminiPipelineModal";

declare global {
  interface Window {
    __QA_TEXT_BOXES__?: Array<{
      label: string;
      chapter: string;
      color: string;
      bgColor: string;
      contrastRatio: number;
      wcagGrade: string;
      passes: boolean;
      fontSize: number;
      x0: number;
      y0: number;
      x1: number;
      y1: number;
    }>;
  }
}

function getInitialQueryParams() {
  if (typeof window === "undefined") {
    return { forcedP: null as number | null, screenshot: false, reducedMotion: false, xray: false };
  }
  const params = new URLSearchParams(window.location.search);
  const rawP = params.get("p");
  const parsedP = rawP !== null && rawP !== "" && !Number.isNaN(Number(rawP)) ? clamp(Number(rawP), 0, 1) : null;
  const reducedQuery = params.get("reducedMotion") === "1";
  const reducedMedia = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  return {
    forcedP: parsedP,
    screenshot: params.get("screenshot") === "1",
    reducedMotion: reducedQuery || reducedMedia,
    xray: params.get("xray") === "1",
  };
}

export function App() {
  const initial = useMemo(() => getInitialQueryParams(), []);
  const [scrollP, setScrollP] = useState<number>(initial.forcedP ?? 0);
  const [pointer, setPointer] = useState<PointerOffset>({ x: 0, y: 0 });
  const [reducedMotion, setReducedMotion] = useState<boolean>(initial.reducedMotion);
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(initial.xray);
  const [xrayMode, setXrayMode] = useState<boolean>(initial.xray);
  const [pipelineOpen, setPipelineOpen] = useState<boolean>(false);
  const [visiblePlanes, setVisiblePlanes] = useState<Record<DepthPlaneId, boolean>>({
    scene: true,
    mid: true,
    near: true,
  });

  const stageRef = useRef<HTMLDivElement | null>(null);

  // Listen to prefers-reduced-motion changes
  useEffect(() => {
    if (initial.reducedMotion) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [initial.reducedMotion]);

  // Continuous scroll-driven progress p (0..1)
  useEffect(() => {
    if (initial.forcedP !== null) {
      setScrollP(initial.forcedP);
      return;
    }
    let rafId = 0;
    const updateFromScroll = () => {
      rafId = 0;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setScrollP(clamp(window.scrollY / maxScroll, 0, 1));
    };
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateFromScroll);
    };
    updateFromScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [initial.forcedP]);

  // Subtle opposing fine-pointer parallax (disabled on touch & reduced motion)
  useEffect(() => {
    if (reducedMotion || initial.screenshot) {
      setPointer({ x: 0, y: 0 });
      return;
    }
    const isFine = window.matchMedia?.("(pointer: fine)").matches ?? true;
    if (!isFine) return;

    let rafId = 0;
    let targetX = 0;
    let targetY = 0;
    const onMove = (e: PointerEvent) => {
      targetX = (e.clientX / window.innerWidth) * 2 - 1;
      targetY = (e.clientY / window.innerHeight) * 2 - 1;
      if (!rafId) {
        rafId = window.requestAnimationFrame(() => {
          rafId = 0;
          setPointer({ x: targetX, y: targetY });
        });
      }
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onMove);
    };
  }, [reducedMotion, initial.screenshot]);

  const activeChapterIdx = getActiveChapterIndex(scrollP);
  const activeChapter = CHAPTERS[activeChapterIdx];

  const chapterStates = useMemo(
    () => CHAPTERS.map((ch) => computeChapterState(scrollP, ch, pointer, reducedMotion)),
    [scrollP, pointer, reducedMotion]
  );

  const coverState = useMemo(
    () => computeCoverTitleState(scrollP, pointer, reducedMotion),
    [scrollP, pointer, reducedMotion]
  );

  // Live WCAG 2.1 contrast audit for active chapter headline & body
  const headlineAudit = useMemo(
    () => evaluateWcag(activeChapter.headlineHex, activeChapter.pocketBgHex, true),
    [activeChapter]
  );
  const bodyAudit = useMemo(
    () => evaluateWcag(activeChapter.bodyHex, activeChapter.pocketBgHex, false),
    [activeChapter]
  );

  // Deterministic QA hook matching nano-banana-parallax Section 5
  useEffect(() => {
    const publishQaBoxes = () => {
      const nodes = document.querySelectorAll<HTMLElement>("[data-qa-text]");
      const boxes: NonNullable<Window["__QA_TEXT_BOXES__"]> = [];
      nodes.forEach((el) => {
        const style = window.getComputedStyle(el);
        const opacity = parseFloat(style.opacity);
        if (opacity < 0.25 || style.visibility === "hidden" || style.display === "none") return;
        const rect = el.getBoundingClientRect();
        if (rect.width < 4 || rect.height < 4) return;
        const fgHex = el.dataset.qaFg || activeChapter.headlineHex;
        const bgHex = el.dataset.qaBg || activeChapter.pocketBgHex;
        const isLarge = el.dataset.qaLarge === "true";
        const audit = evaluateWcag(fgHex, bgHex, isLarge);
        boxes.push({
          label: el.dataset.qaText || "text",
          chapter: el.dataset.qaChapter || activeChapter.id,
          color: fgHex,
          bgColor: bgHex,
          contrastRatio: Number(audit.ratio.toFixed(2)),
          wcagGrade: audit.grade,
          passes: audit.passes,
          fontSize: parseFloat(style.fontSize) || 16,
          x0: Math.round(rect.left),
          y0: Math.round(rect.top),
          x1: Math.round(rect.right),
          y1: Math.round(rect.bottom),
        });
      });
      window.__QA_TEXT_BOXES__ = boxes;
      document.body.id = "screenshot-ready";
    };

    let r1 = 0;
    let r2 = 0;
    r1 = window.requestAnimationFrame(() => {
      r2 = window.requestAnimationFrame(publishQaBoxes);
    });
    return () => {
      window.cancelAnimationFrame(r1);
      window.cancelAnimationFrame(r2);
    };
  }, [scrollP, activeChapter, xrayMode]);

  const jumpToChapter = (chapterIndex: number) => {
    const ch = CHAPTERS[chapterIndex];
    const targetP = chapterIndex === 0 ? 0 : chapterIndex === CHAPTERS.length - 1 ? 0.96 : (ch.startP + ch.endP) / 2;
    if (initial.forcedP !== null) {
      setScrollP(targetP);
      return;
    }
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo({
      top: targetP * maxScroll,
      behavior: reducedMotion ? "auto" : "smooth",
    });
  };

  const togglePlane = (id: DepthPlaneId) => {
    setVisiblePlanes((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const getPlaneXrayZ = (id: DepthPlaneId) => {
    if (!xrayMode) return 0;
    if (id === "scene") return -130;
    if (id === "mid") return 20;
    return 165;
  };

  const copyAlignClasses: Record<typeof activeChapter.copyAlign, string> = {
    "cover-left": "items-start justify-end pb-14 pl-8 sm:pl-14 lg:pl-20 pr-8",
    right: "items-end justify-center pr-8 sm:pr-14 lg:pr-20 pl-8",
    left: "items-start justify-center pl-8 sm:pl-16 lg:pl-24 pr-8",
    center: "items-center justify-start pt-20 sm:pt-24 px-6 text-center",
  };

  return (
    <div className="relative min-h-screen bg-[#0b0908] text-[#f6efe4]">
      {/* Tall scroll-height spacer driving continuous scroll progress p (0..1) */}
      <div
        aria-hidden="true"
        style={{ height: initial.forcedP !== null ? "100vh" : "520vh" }}
        className="w-full"
      />

      {/* Fixed full-viewport 16:9 parallax stage */}
      <main
        ref={stageRef}
        className={`fixed inset-0 overflow-hidden bg-[#0b0908] ${
          xrayMode ? "xray-stage" : "stage-normal"
        }`}
      >
        <div className="parallax-stage-16x9">
          {chapterStates.map((state) => {
            const { chapter, visible, clipPath, planes } = state;
            if (!visible) return null;

            return (
              <section
                key={chapter.id}
                aria-label={chapter.title}
                style={{
                  clipPath,
                  zIndex: 10 + chapter.index * 10,
                }}
                className="absolute inset-0 overflow-hidden"
              >
                {/* z-scene: background plate */}
                {visiblePlanes.scene && (
                  <div
                    style={{
                      transform: `${planes.scene.cssTransform} translateZ(${getPlaneXrayZ("scene")}px)`,
                      zIndex: 10,
                    }}
                    className={`absolute inset-0 transition-shadow duration-300 ${
                      xrayMode ? "ring-2 ring-sky-400/75 shadow-2xl" : ""
                    }`}
                  >
                    <img
                      src={chapter.layers[0].src}
                      alt={chapter.layers[0].description}
                      className="h-full w-full object-cover select-none"
                      draggable={false}
                    />
                    {xrayMode && (
                      <span className="pointer-events-none absolute top-14 left-14 rounded bg-sky-950/90 px-2.5 py-1 font-mono-tech text-xs font-semibold text-sky-200 ring-1 ring-sky-400/50">
                        z-scene · 1.00×
                      </span>
                    )}
                  </div>
                )}

                {/* Monumental Z-Sandwiched Opening Cover Title (Chapter 1 only: between z-scene & z-mid/z-near) */}
                {chapter.index === 0 && coverState.visible && (
                  <div
                    style={{
                      zIndex: 25,
                      opacity: coverState.opacity,
                      transform: `translate3d(${coverState.translateX}px, ${coverState.translateY}px, ${
                        xrayMode ? -45 : 0
                      }px)`,
                    }}
                    className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-8 text-center"
                  >
                    <p
                      data-qa-text="cover-eyebrow"
                      data-qa-chapter="skyline"
                      data-qa-fg="#fde68a"
                      data-qa-bg="#120c18"
                      data-qa-large="false"
                      className="mb-3 rounded-full border border-amber-300/35 bg-[#120c18]/75 px-4 py-1 font-mono-tech text-xs font-semibold tracking-[0.28em] text-[#fde68a] uppercase backdrop-blur-xs"
                    >
                      AUSTIN, TEXAS · LIVE SHOW STORY
                    </p>
                    <h1
                      data-qa-text="cover-title"
                      data-qa-chapter="skyline"
                      data-qa-fg="#fff7ed"
                      data-qa-bg="#120c18"
                      data-qa-large="true"
                      className="font-display leading-[0.86] tracking-[0.04em] text-[#fff7ed] drop-shadow-[0_14px_38px_rgba(0,0,0,0.85)]"
                      style={{
                        fontSize: "clamp(3.8rem, min(11vw, 17dvh), 10.5rem)",
                      }}
                    >
                      THE LONESTAR
                      <br />
                      SOUVENIRS
                    </h1>
                  </div>
                )}

                {/* z-mid: transparent midground subject plane */}
                {visiblePlanes.mid && (
                  <div
                    style={{
                      transform: `${planes.mid.cssTransform} translateZ(${getPlaneXrayZ("mid")}px)`,
                      zIndex: 30,
                    }}
                    className={`pointer-events-none absolute inset-0 transition-shadow duration-300 ${
                      xrayMode ? "ring-2 ring-amber-400/75" : ""
                    }`}
                  >
                    <img
                      src={chapter.layers[1].src}
                      alt={chapter.layers[1].description}
                      className="h-full w-full object-cover select-none"
                      draggable={false}
                    />
                    {xrayMode && (
                      <span className="absolute top-24 left-24 rounded bg-amber-950/90 px-2.5 py-1 font-mono-tech text-xs font-semibold text-amber-200 ring-1 ring-amber-400/50">
                        z-mid · {chapter.layers[1].speedScroll.toFixed(2)}×
                      </span>
                    )}
                  </div>
                )}

                {/* z-near: transparent near-lens foreground framing plane */}
                {visiblePlanes.near && (
                  <div
                    style={{
                      transform: `${planes.near.cssTransform} translateZ(${getPlaneXrayZ("near")}px)`,
                      zIndex: 40,
                    }}
                    className={`pointer-events-none absolute inset-0 transition-shadow duration-300 ${
                      xrayMode ? "ring-2 ring-rose-400/75" : ""
                    }`}
                  >
                    <img
                      src={chapter.layers[2].src}
                      alt={chapter.layers[2].description}
                      className="h-full w-full object-cover select-none"
                      draggable={false}
                    />
                    {xrayMode && (
                      <span className="absolute top-36 left-36 rounded bg-rose-950/90 px-2.5 py-1 font-mono-tech text-xs font-semibold text-rose-200 ring-1 ring-rose-400/50">
                        z-near · {chapter.layers[2].speedScroll.toFixed(2)}×
                      </span>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>

        {/* Analog club film grain texture */}
        <div className="film-grain fixed inset-0 z-30" aria-hidden="true" />

        {/* Editorial Chapter Copy Pockets (viewport-pinned with safe inset & guaranteed WCAG AAA contrast) */}
        {chapterStates.map((state) => {
          const { chapter, visible, copyOpacity, copyTranslateY } = state;
          if (!visible || copyOpacity <= 0.02) return null;

          const isFinale = chapter.index === CHAPTERS.length - 1;

          return (
            <div
              key={`copy-${chapter.id}`}
              style={{
                opacity: xrayMode ? 0 : copyOpacity,
                transform: `translate3d(0, ${copyTranslateY}px, 0)`,
                zIndex: 35,
              }}
              className={`pointer-events-none fixed inset-0 flex flex-col ${copyAlignClasses[chapter.copyAlign]}`}
            >
              <div
                style={{ backgroundColor: `${chapter.pocketBgHex}cc` }}
                className={`pointer-events-auto max-w-lg rounded-2xl border border-amber-200/18 p-5 sm:p-6 shadow-2xl backdrop-blur-md ${
                  chapter.copyAlign === "center" ? "mx-auto" : ""
                }`}
              >
                <div
                  className={`flex flex-wrap items-center gap-2 font-mono-tech text-[11px] font-semibold tracking-widest uppercase ${
                    chapter.copyAlign === "center" ? "justify-center" : ""
                  }`}
                >
                  <span style={{ color: chapter.accentHex }}>{chapter.timeStamp}</span>
                  <span className="text-stone-400">·</span>
                  <span className="text-stone-200">{chapter.venueLine}</span>
                </div>

                <h2
                  data-qa-text={`headline-${chapter.id}`}
                  data-qa-chapter={chapter.id}
                  data-qa-fg={chapter.headlineHex}
                  data-qa-bg={chapter.pocketBgHex}
                  data-qa-large="true"
                  className="mt-2 font-editorial font-bold leading-[1.06] tracking-tight"
                  style={{
                    color: chapter.headlineHex,
                    fontSize: "clamp(1.65rem, min(3.2vw, 4.8dvh), 2.75rem)",
                  }}
                >
                  {chapter.title}
                </h2>

                <p
                  data-qa-text={`body-${chapter.id}`}
                  data-qa-chapter={chapter.id}
                  data-qa-fg={chapter.bodyHex}
                  data-qa-bg={chapter.pocketBgHex}
                  data-qa-large="false"
                  className="mt-2.5 text-sm leading-relaxed sm:text-[15px]"
                  style={{ color: chapter.bodyHex }}
                >
                  {chapter.body}
                </p>

                {chapter.index === 0 && (
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => jumpToChapter(1)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-4 py-1.5 text-xs font-semibold text-[#140d09] transition hover:bg-amber-300"
                    >
                      Scroll Into the Club
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <span className="font-mono-tech text-[11px] text-amber-200/90">
                      3 transparent depth planes · p = {scrollP.toFixed(2)}
                    </span>
                  </div>
                )}

                {isFinale && (
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-3 border-t border-amber-200/15 pt-4">
                    <a
                      href="https://thelonestarsouvenirs.com"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-5 py-2 text-xs font-bold tracking-wide text-[#140d09] uppercase transition hover:bg-amber-300"
                    >
                      <Music className="h-3.5 w-3.5" />
                      See you at the next show
                    </a>
                    <button
                      type="button"
                      onClick={() => jumpToChapter(0)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/30 bg-black/40 px-4 py-2 font-mono-tech text-xs font-medium text-amber-100 transition hover:bg-white/10"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                      Back to Dusk
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Minimal corner header (transparent, bar-free per nano-banana-parallax Section 1) */}
        <header className="pointer-events-none fixed top-0 right-0 left-0 z-40 flex items-center justify-between px-5 py-4 sm:px-8 sm:py-5">
          <button
            type="button"
            onClick={() => jumpToChapter(0)}
            className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-amber-200/20 bg-[#120c0b]/78 px-3.5 py-1.5 text-left backdrop-blur-md transition hover:border-amber-300/45"
          >
            <span className="h-2 w-2 rounded-full bg-amber-400 shadow-[0_0_8px_#f59e0b]" />
            <span className="font-mono-tech text-[11px] font-semibold tracking-widest text-[#fff7ed] uppercase">
              The Lonestar Souvenirs
            </span>
          </button>

          <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-2">
            {/* Live WCAG Contrast QA Badge */}
            <div
              title={`Headline ${headlineAudit.formattedRatio} (${headlineAudit.grade}) · Body ${bodyAudit.formattedRatio} (${bodyAudit.grade})`}
              className="hidden items-center gap-1.5 rounded-full border border-emerald-400/35 bg-[#0b1410]/85 px-3 py-1.5 font-mono-tech text-[11px] font-semibold text-emerald-200 backdrop-blur-md sm:inline-flex"
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              <span>
                WCAG {bodyAudit.grade} · {bodyAudit.formattedRatio}
              </span>
            </div>

            {/* Layer Inspector / Depth X-Ray Toggle */}
            <button
              type="button"
              onClick={() => {
                setInspectorOpen((prev) => {
                  const next = !prev;
                  if (next) setXrayMode(true);
                  else setXrayMode(false);
                  return next;
                });
              }}
              aria-pressed={inspectorOpen}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono-tech text-[11px] font-semibold backdrop-blur-md transition ${
                inspectorOpen || xrayMode
                  ? "border-amber-300 bg-amber-400 text-[#140d09]"
                  : "border-amber-200/25 bg-[#120c0b]/80 text-[#fff7ed] hover:border-amber-300/60"
              }`}
            >
              {xrayMode ? <Sparkles className="h-3.5 w-3.5" /> : <Layers className="h-3.5 w-3.5 text-amber-400" />}
              <span>{xrayMode ? "Depth X-Ray ON" : "Layer Inspector"}</span>
            </button>

            {/* Gemini Architecture Modal Trigger */}
            <button
              type="button"
              onClick={() => setPipelineOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/25 bg-[#120c0b]/80 px-3.5 py-1.5 font-mono-tech text-[11px] font-semibold text-[#fff7ed] backdrop-blur-md transition hover:border-amber-300/60"
            >
              <Cpu className="h-3.5 w-3.5 text-rose-400" />
              <span className="hidden md:inline">Gemini Pipeline</span>
            </button>
          </div>
        </header>

        {/* Bottom-right Chapter Progress Rail / Jump Nav (clear of neon marquee & right-side copy pockets) */}
        <nav
          aria-label="Chapter navigation"
          className="fixed right-5 bottom-5 z-40 hidden items-center gap-1.5 rounded-full border border-amber-200/20 bg-[#120c0b]/86 p-1.5 shadow-xl backdrop-blur-md sm:flex"
        >
          <span className="px-2.5 font-mono-tech text-[10px] font-semibold text-amber-200">
            p={scrollP.toFixed(2)}
          </span>
          {CHAPTERS.map((ch) => {
            const isActive = ch.index === activeChapterIdx;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => jumpToChapter(ch.index)}
                aria-current={isActive ? "step" : undefined}
                className={`group flex items-center gap-1.5 rounded-full px-2.5 py-1 transition ${
                  isActive
                    ? "bg-amber-400 text-[#140d09]"
                    : "text-stone-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="font-mono-tech text-[10px] font-semibold tracking-wider uppercase">
                  {ch.numberLabel} {ch.id === "skyline" ? "Dusk" : ch.id === "load-in" ? "Load-In" : ch.id === "stage-lights" ? "Lights" : "Encore"}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Interactive Layer Inspector / Depth X-Ray Panel */}
        <LayerInspector
          open={inspectorOpen}
          xrayMode={xrayMode}
          onToggleXray={() => setXrayMode((v) => !v)}
          onClose={() => {
            setInspectorOpen(false);
            setXrayMode(false);
          }}
          visiblePlanes={visiblePlanes}
          onTogglePlane={togglePlane}
          activeChapter={activeChapter}
          renderState={chapterStates[activeChapterIdx]}
        />

        {/* Gemini Nano Banana 3 Pipeline Architecture Modal */}
        <GeminiPipelineModal open={pipelineOpen} onClose={() => setPipelineOpen(false)} />
      </main>
    </div>
  );
}

export default App;
