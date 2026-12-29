import { useCallback, useEffect, useRef, useState } from "react";
import {
  Cloud,
  Eye,
  EyeOff,
  Gauge,
  Maximize2,
  Minimize2,
  Navigation,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Type,
} from "lucide-react";
import {
  getPresetById,
  lerpPreset,
  QUALITY_PRESETS,
  STAGE_PRESETS,
  type PresetId,
  type QualityId,
  type StagePreset,
} from "./data/presets";
import {
  computeOverlayAlpha,
  DEFAULT_OVERLAY_TIMING,
  type OverlayMode,
} from "./lib/overlay";
import { INITIAL_CAMERA, stepCamera, type CameraPose } from "./lib/camera";
import { createCloudRenderer, type CloudRenderer } from "./engine/renderer";

declare global {
  interface Window {
    __STAGE_SKY_QA__?: {
      ready: boolean;
      error: string | null;
      renderFrame: (opts: {
        presetId: PresetId;
        blendToId?: PresetId;
        blendT?: number;
        useNeural?: boolean;
        quality?: QualityId;
        overlayAlpha?: number | null;
        hideUi?: boolean;
        time?: number;
        pose?: CameraPose;
        resetHistory?: boolean;
      }) => void;
    };
  }
}

function isQaMode(): boolean {
  if (typeof window === "undefined") return false;
  return new URLSearchParams(window.location.search).get("qa") === "1";
}

export function App() {
  const qaMode = isQaMode();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<CloudRenderer | null>(null);

  const [webglError, setWebglError] = useState<string | null>(null);
  const [activePresetId, setActivePresetId] = useState<PresetId>("golden-hour");
  const [useNeural, setUseNeural] = useState<boolean>(true);
  const [quality, setQuality] = useState<QualityId>("balanced");
  const [autoDrift, setAutoDrift] = useState<boolean>(true);
  const [hideUi, setHideUi] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [showOverlayPanel, setShowOverlayPanel] = useState<boolean>(false);

  // Band overlay state (default: intermittent fade-in / hold / fade-out)
  const [overlayMode, setOverlayMode] = useState<OverlayMode>("intermittent");
  const [bandName, setBandName] = useState<string>("The Lonestar Souvenirs");
  const [bandSite, setBandSite] = useState<string>("thelonestarsouvenirs.com");
  const [songTitle, setSongTitle] = useState<string>("");
  const [overlayAlpha, setOverlayAlpha] = useState<number>(0);

  // Mutable animation refs
  const poseRef = useRef<CameraPose>({ ...INITIAL_CAMERA, origin: [...INITIAL_CAMERA.origin] });
  const currentPresetRef = useRef<StagePreset>(getPresetById("golden-hour"));
  const targetPresetRef = useRef<StagePreset>(getPresetById("golden-hour"));
  const presetTransitionRef = useRef<{ from: StagePreset; to: StagePreset; startMs: number; durMs: number } | null>(
    null
  );
  const keysRef = useRef<Set<string>>(new Set());
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });
  const pendingLookRef = useRef<{ yaw: number; pitch: number }>({ yaw: 0, pitch: 0 });
  const overlayEpochRef = useRef<number>(0);
  const qaOverlayOverrideRef = useRef<number | null>(null);
  const useNeuralRef = useRef<boolean>(useNeural);
  const qualityRef = useRef<QualityId>(quality);
  const autoDriftRef = useRef<boolean>(autoDrift);
  const overlayModeRef = useRef<OverlayMode>(overlayMode);

  useEffect(() => {
    useNeuralRef.current = useNeural;
  }, [useNeural]);
  useEffect(() => {
    qualityRef.current = quality;
  }, [quality]);
  useEffect(() => {
    autoDriftRef.current = autoDrift;
  }, [autoDrift]);
  useEffect(() => {
    overlayModeRef.current = overlayMode;
  }, [overlayMode]);

  const selectPreset = useCallback((id: PresetId) => {
    const next = getPresetById(id);
    setActivePresetId(id);
    presetTransitionRef.current = {
      from: { ...currentPresetRef.current },
      to: next,
      startMs: performance.now(),
      durMs: 1100,
    };
    targetPresetRef.current = next;
  }, []);

  const resetCamera = useCallback(() => {
    poseRef.current = { ...INITIAL_CAMERA, origin: [...INITIAL_CAMERA.origin] };
  }, []);

  const triggerOverlayPreview = useCallback(() => {
    setOverlayMode("intermittent");
    // Jump right to start of fade-in
    overlayEpochRef.current = performance.now() / 1000 - DEFAULT_OVERLAY_TIMING.initialDelaySec;
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen denial in restricted environments
    }
  }, []);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  // Keyboard shortcuts & WASD fly-through
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;

      const k = e.key.toLowerCase();
      keysRef.current.add(k);

      if (k === "1") selectPreset("golden-hour");
      else if (k === "2") selectPreset("austin-night");
      else if (k === "3") selectPreset("storm");
      else if (k === "4") selectPreset("neon");
      else if (k === "h") setHideUi((v) => !v);
      else if (k === "m") setUseNeural((v) => !v);
      else if (k === "f") void toggleFullscreen();
      else if (k === "r") resetCamera();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [selectPreset, toggleFullscreen, resetCamera]);

  // Initialize WebGL 2 renderer & main loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: CloudRenderer;
    try {
      renderer = createCloudRenderer(canvas);
      rendererRef.current = renderer;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setWebglError(msg);
      window.__STAGE_SKY_QA__ = {
        ready: false,
        error: msg,
        renderFrame: () => {},
      };
      return;
    }

    const doResize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      renderer.resize(window.innerWidth * dpr, window.innerHeight * dpr, qualityRef.current);
    };
    doResize();
    window.addEventListener("resize", doResize);

    // Expose deterministic QA controller for headless verification & frame-by-frame video export
    window.__STAGE_SKY_QA__ = {
      ready: true,
      error: null,
      renderFrame: ({
        presetId,
        blendToId,
        blendT = 0,
        useNeural: neuralOverride,
        quality: qOverride,
        overlayAlpha: alphaOverride,
        hideUi: hideOverride,
        time = 0,
        pose,
        resetHistory = false,
      }) => {
        const base = getPresetById(presetId);
        const blended = blendToId ? lerpPreset(base, getPresetById(blendToId), blendT) : base;
        currentPresetRef.current = blended;
        setActivePresetId(blendT >= 0.5 && blendToId ? blendToId : presetId);
        if (neuralOverride !== undefined) {
          useNeuralRef.current = neuralOverride;
          setUseNeural(neuralOverride);
        }
        if (qOverride !== undefined) {
          qualityRef.current = qOverride;
          setQuality(qOverride);
        }
        if (hideOverride !== undefined) setHideUi(hideOverride);
        if (alphaOverride !== undefined) {
          qaOverlayOverrideRef.current = alphaOverride;
          if (alphaOverride !== null) setOverlayAlpha(alphaOverride);
        }
        const activeQ = qOverride ?? qualityRef.current;
        renderer.resize(window.innerWidth, window.innerHeight, activeQ);
        renderer.draw({
          pose: pose ?? poseRef.current,
          preset: blended,
          quality: activeQ,
          useNeural: neuralOverride ?? useNeuralRef.current,
          time,
          resetHistory,
        });
      },
    };

    if (qaMode) {
      // Draw one initial frame and let QA harness drive subsequent frames deterministically
      renderer.resize(window.innerWidth, window.innerHeight, qualityRef.current);
      renderer.draw({
        pose: poseRef.current,
        preset: currentPresetRef.current,
        quality: qualityRef.current,
        useNeural: useNeuralRef.current,
        time: 0,
        resetHistory: true,
      });
      return () => {
        window.removeEventListener("resize", doResize);
        renderer.dispose();
        rendererRef.current = null;
      };
    }

    let rafId = 0;
    let lastMs = performance.now();
    const startSec = lastMs / 1000;
    overlayEpochRef.current = startSec;

    const tick = (nowMs: number) => {
      rafId = window.requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastMs) / 1000));
      lastMs = nowMs;
      const elapsedSec = nowMs / 1000 - startSec;

      // Preset crossfade
      if (presetTransitionRef.current) {
        const tr = presetTransitionRef.current;
        const rawT = (nowMs - tr.startMs) / tr.durMs;
        if (rawT >= 1) {
          currentPresetRef.current = tr.to;
          presetTransitionRef.current = null;
        } else {
          const eased = rawT * rawT * (3 - 2 * rawT);
          currentPresetRef.current = lerpPreset(tr.from, tr.to, eased);
        }
      }

      // Keyboard + mouse flight
      const keys = keysRef.current;
      const forward =
        (keys.has("w") || keys.has("arrowup") ? 1 : 0) - (keys.has("s") || keys.has("arrowdown") ? 1 : 0);
      const right =
        (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0);
      const up = (keys.has("e") ? 1 : 0) - (keys.has("q") ? 1 : 0);
      const yawDelta = pendingLookRef.current.yaw;
      const pitchDelta = pendingLookRef.current.pitch;
      pendingLookRef.current.yaw = 0;
      pendingLookRef.current.pitch = 0;

      poseRef.current = stepCamera(
        poseRef.current,
        dt,
        elapsedSec,
        { forward, right, up, yawDelta, pitchDelta },
        autoDriftRef.current
      );

      // Update intermittent band overlay alpha
      if (qaOverlayOverrideRef.current === null) {
        const overlayElapsed = Math.max(0, nowMs / 1000 - overlayEpochRef.current);
        const nextAlpha = computeOverlayAlpha(overlayElapsed, overlayModeRef.current, DEFAULT_OVERLAY_TIMING);
        setOverlayAlpha((prev) => (Math.abs(prev - nextAlpha) > 0.004 ? nextAlpha : prev));
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      renderer.resize(window.innerWidth * dpr, window.innerHeight * dpr, qualityRef.current);
      renderer.draw({
        pose: poseRef.current,
        preset: currentPresetRef.current,
        quality: qualityRef.current,
        useNeural: useNeuralRef.current,
        time: elapsedSec,
      });
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", doResize);
      renderer.dispose();
      rendererRef.current = null;
    };
  }, [qaMode]);

  // Pointer drag look-around on canvas
  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    pendingLookRef.current.yaw += dx * 0.16;
    pendingLookRef.current.pitch -= dy * 0.14;
  };
  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current.active = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const activePreset = getPresetById(activePresetId);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#07070b]">
      {/* Full-screen WebGL 2 Volumetric Neural Clouds Canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="block h-full w-full cursor-grab active:cursor-grabbing"
      />

      {/* WebGL fallback error notice */}
      {webglError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#07070b]/95 p-6">
          <div className="max-w-md rounded-2xl border border-amber-300/25 bg-[#121018] p-6 text-center">
            <Cloud className="mx-auto h-10 w-10 text-amber-400" />
            <h1 className="mt-3 text-lg font-semibold text-white">WebGL 2 Renderer Unavailable</h1>
            <p className="mt-2 text-sm text-stone-300">{webglError}</p>
          </div>
        </div>
      )}

      {/* Intermittent Band Title Overlay (fades gently in, holds, fades out -> clear sky most of the time) */}
      {overlayAlpha > 0.005 && (bandName.trim() || bandSite.trim() || songTitle.trim()) && (
        <div
          aria-live="polite"
          style={{
            opacity: overlayAlpha,
            transform: `translate3d(0, ${((1 - overlayAlpha) * 14).toFixed(1)}px, 0)`,
          }}
          className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-center px-8 text-center"
        >
          <div className="max-w-4xl rounded-3xl px-10 py-6" style={{ background: "radial-gradient(ellipse at center, rgba(8,7,12,0.42) 0%, rgba(8,7,12,0.18) 55%, rgba(8,7,12,0) 78%)" }}>
            {songTitle.trim() && (
              <p className="mb-3 font-mono-tech text-xs font-semibold tracking-[0.34em] text-amber-200/90 uppercase drop-shadow-[0_4px_18px_rgba(0,0,0,0.85)] sm:text-sm">
                {songTitle}
              </p>
            )}
            {bandName.trim() && (
              <h1
                className="font-stage font-bold tracking-[0.08em] text-[#fffaf2] uppercase drop-shadow-[0_10px_38px_rgba(0,0,0,0.82)]"
                style={{ fontSize: "clamp(2.2rem, 6.2vw, 5.4rem)", lineHeight: 1.06 }}
              >
                {bandName}
              </h1>
            )}
            {bandSite.trim() && (
              <div className="mt-4 inline-flex items-center gap-3">
                <span className="h-px w-8 bg-amber-300/60" />
                <p className="font-mono-tech text-xs font-medium tracking-[0.26em] text-amber-100/95 uppercase drop-shadow-[0_4px_18px_rgba(0,0,0,0.88)] sm:text-sm">
                  {bandSite}
                </p>
                <span className="h-px w-8 bg-amber-300/60" />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Stage Mode wake button (only appears when hovering top-right corner while UI is hidden) */}
      {hideUi && (
        <div className="fixed top-4 right-4 z-40 opacity-0 transition-opacity duration-300 hover:opacity-100">
          <button
            type="button"
            onClick={() => setHideUi(false)}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/70 px-3.5 py-1.5 font-mono-tech text-[11px] font-medium text-white backdrop-blur-md"
          >
            <Eye className="h-3.5 w-3.5 text-amber-400" />
            Show Controls (H)
          </button>
        </div>
      )}

      {/* Stage Controls HUD (hidden completely in Stage Mode) */}
      {!hideUi && (
        <>
          {/* Top bar: status & Stage Mode / Fullscreen */}
          <header className="pointer-events-none fixed top-0 right-0 left-0 z-30 flex items-center justify-between gap-3 px-4 py-4 sm:px-6">
            <div className="pointer-events-auto flex items-center gap-2.5 rounded-full border border-white/15 bg-[#0b0a10]/72 px-3.5 py-1.5 backdrop-blur-md">
              <span
                className="h-2.5 w-2.5 rounded-full shadow-sm"
                style={{ backgroundColor: activePreset.swatchHex, boxShadow: `0 0 10px ${activePreset.swatchHex}` }}
              />
              <span className="font-mono-tech text-[11px] font-semibold tracking-wider text-stone-100 uppercase">
                Neural Clouds · {activePreset.name}
              </span>
              <span className="hidden font-mono-tech text-[10px] text-stone-400 md:inline">
                194-param GLSL MLP (MIT)
              </span>
            </div>

            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onClick={() => setUseNeural((v) => !v)}
                aria-pressed={useNeural}
                title="Toggle Kyle McDonald's 194-parameter neural multiple-scattering network (M)"
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono-tech text-[11px] font-semibold backdrop-blur-md transition ${
                  useNeural
                    ? "border-amber-300/60 bg-amber-400/90 text-[#120d08]"
                    : "border-white/20 bg-[#0b0a10]/78 text-stone-200 hover:border-white/40"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Multi-Scatter: {useNeural ? "ON" : "OFF"}</span>
              </button>

              <button
                type="button"
                onClick={() => setHideUi(true)}
                title="Hide controls for projector / stage backdrop (H)"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/18 bg-[#0b0a10]/75 px-3 py-1.5 font-mono-tech text-[11px] font-medium text-stone-100 backdrop-blur-md transition hover:border-amber-300/50"
              >
                <EyeOff className="h-3.5 w-3.5 text-amber-300" />
                <span className="hidden sm:inline">Stage Mode (H)</span>
              </button>

              <button
                type="button"
                onClick={() => void toggleFullscreen()}
                aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
                title="Toggle Fullscreen (F)"
                className="rounded-full border border-white/18 bg-[#0b0a10]/75 p-2 text-stone-200 backdrop-blur-md transition hover:border-amber-300/50 hover:text-white"
              >
                {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              </button>
            </div>
          </header>

          {/* Optional Overlay & Quality Popover */}
          {showOverlayPanel && (
            <aside
              aria-label="Band Overlay and Quality Settings"
              className="fixed right-4 bottom-20 z-30 w-[340px] max-w-[calc(100vw-2rem)] rounded-2xl border border-white/15 bg-[#0c0b12]/90 p-4 text-stone-100 shadow-2xl backdrop-blur-xl sm:right-6"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                <div className="flex items-center gap-2">
                  <Type className="h-4 w-4 text-amber-400" />
                  <span className="font-mono-tech text-xs font-semibold tracking-wider uppercase">
                    Band Overlay &amp; Quality
                  </span>
                </div>
                <button
                  type="button"
                  onClick={triggerOverlayPreview}
                  className="rounded-md border border-amber-300/35 bg-amber-400/15 px-2 py-0.5 font-mono-tech text-[10px] font-semibold text-amber-200 transition hover:bg-amber-400/25"
                >
                  Preview Fade
                </button>
              </div>

              {/* Overlay mode pills */}
              <div className="mt-3">
                <p className="font-mono-tech text-[10px] font-semibold tracking-wider text-stone-400 uppercase">
                  Band Info Mode
                </p>
                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                  {(["intermittent", "always", "off"] as OverlayMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setOverlayMode(mode)}
                      className={`rounded-lg border py-1.5 font-mono-tech text-[11px] font-semibold capitalize transition ${
                        overlayMode === mode
                          ? "border-amber-300/70 bg-amber-400 text-[#120d08]"
                          : "border-white/12 bg-black/35 text-stone-300 hover:bg-white/10"
                      }`}
                    >
                      {mode === "intermittent" ? "Now & Then" : mode}
                    </button>
                  ))}
                </div>
                <p className="mt-1 text-[11px] text-stone-400">
                  Now &amp; Then gently fades in every ~28s, holds 6.5s, then leaves clear sky.
                </p>
              </div>

              {/* Editable band & song fields */}
              <div className="mt-3 space-y-2">
                <label className="block">
                  <span className="font-mono-tech text-[10px] text-stone-400 uppercase">Band Name</span>
                  <input
                    type="text"
                    value={bandName}
                    onChange={(e) => setBandName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-white/15 bg-black/45 px-2.5 py-1.5 text-xs text-white outline-none focus:border-amber-300/70"
                  />
                </label>
                <label className="block">
                  <span className="font-mono-tech text-[10px] text-stone-400 uppercase">Website / Subtitle</span>
                  <input
                    type="text"
                    value={bandSite}
                    onChange={(e) => setBandSite(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-white/15 bg-black/45 px-2.5 py-1.5 text-xs text-white outline-none focus:border-amber-300/70"
                  />
                </label>
                <label className="block">
                  <span className="font-mono-tech text-[10px] text-stone-400 uppercase">Song Title (Optional)</span>
                  <input
                    type="text"
                    placeholder="e.g. Austin Nights"
                    value={songTitle}
                    onChange={(e) => setSongTitle(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-white/15 bg-black/45 px-2.5 py-1.5 text-xs text-white placeholder:text-stone-500 outline-none focus:border-amber-300/70"
                  />
                </label>
              </div>

              {/* Resolution / quality */}
              <div className="mt-3.5 border-t border-white/10 pt-3">
                <div className="flex items-center gap-1.5 font-mono-tech text-[10px] font-semibold tracking-wider text-stone-400 uppercase">
                  <Gauge className="h-3.5 w-3.5 text-amber-400" />
                  Resolution &amp; Quality
                </div>
                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                  {(Object.keys(QUALITY_PRESETS) as QualityId[]).map((qId) => (
                    <button
                      key={qId}
                      type="button"
                      onClick={() => setQuality(qId)}
                      className={`rounded-lg border py-1.5 font-mono-tech text-[10px] font-semibold transition ${
                        quality === qId
                          ? "border-amber-300/70 bg-amber-400 text-[#120d08]"
                          : "border-white/12 bg-black/35 text-stone-300 hover:bg-white/10"
                      }`}
                    >
                      {qId === "performance" ? "0.5× Fast" : qId === "balanced" ? "0.75× Bal" : "1.0× Crisp"}
                    </button>
                  ))}
                </div>
              </div>

              {/* Attribution */}
              <p className="mt-3 border-t border-white/10 pt-2.5 text-[10px] leading-relaxed text-stone-400">
                Powered by{" "}
                <a
                  href="https://github.com/kylemcdonald/neural-clouds"
                  target="_blank"
                  rel="noreferrer"
                  className="text-amber-300 underline decoration-amber-300/40 underline-offset-2"
                >
                  Kyle McDonald&apos;s Neural Clouds
                </a>{" "}
                194-parameter GLSL scattering shader (MIT).
              </p>
            </aside>
          )}

          {/* Bottom stage dock: 4 presets + flight + overlay drawer toggle */}
          <footer className="pointer-events-none fixed right-0 bottom-0 left-0 z-30 flex flex-wrap items-center justify-between gap-2 px-4 py-4 sm:px-6">
            {/* 4 Live Stage Presets */}
            <div
              role="group"
              aria-label="Stage sky presets"
              className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-full border border-white/15 bg-[#0b0a10]/78 p-1.5 backdrop-blur-md"
            >
              {STAGE_PRESETS.map((preset) => {
                const active = preset.id === activePresetId;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => selectPreset(preset.id)}
                    aria-pressed={active}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono-tech text-[11px] font-semibold transition ${
                      active
                        ? "bg-white text-[#0b0a10] shadow-md"
                        : "text-stone-200 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: preset.swatchHex }}
                    />
                    <span>{preset.shortLabel}</span>
                    <span className="hidden text-[9px] opacity-60 sm:inline">[{preset.hotkey}]</span>
                  </button>
                );
              })}
            </div>

            {/* Flight + Overlay/Quality controls */}
            <div className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0b0a10]/78 p-1.5 backdrop-blur-md">
              <button
                type="button"
                onClick={() => setAutoDrift((v) => !v)}
                aria-pressed={autoDrift}
                title="Toggle slow autonomous cloud drift (WASD / drag to fly)"
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono-tech text-[11px] font-medium transition ${
                  autoDrift ? "bg-white/15 text-amber-200" : "text-stone-300 hover:bg-white/10"
                }`}
              >
                <Navigation className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Drift: {autoDrift ? "ON" : "OFF"}</span>
              </button>

              <button
                type="button"
                onClick={resetCamera}
                title="Reset camera view (R)"
                className="rounded-full p-1.5 text-stone-300 transition hover:bg-white/10 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setShowOverlayPanel((v) => !v)}
                aria-pressed={showOverlayPanel}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono-tech text-[11px] font-semibold transition ${
                  showOverlayPanel
                    ? "bg-amber-400 text-[#120d08]"
                    : "text-stone-100 hover:bg-white/10"
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Band Info &amp; Quality</span>
              </button>
            </div>
          </footer>
        </>
      )}
    </div>
  );
}

export default App;
