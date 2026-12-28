import { Eye, EyeOff, Layers, Sparkles, X } from "lucide-react";
import type { ChapterSpec, DepthPlaneId } from "../data/chapters";
import type { ChapterRenderState } from "../lib/parallax";

interface LayerInspectorProps {
  open: boolean;
  xrayMode: boolean;
  onToggleXray: () => void;
  onClose: () => void;
  visiblePlanes: Record<DepthPlaneId, boolean>;
  onTogglePlane: (id: DepthPlaneId) => void;
  activeChapter: ChapterSpec;
  renderState: ChapterRenderState;
}

const PLANE_COLORS: Record<DepthPlaneId, string> = {
  scene: "text-sky-300 border-sky-400/40 bg-sky-500/10",
  mid: "text-amber-300 border-amber-400/40 bg-amber-500/10",
  near: "text-rose-300 border-rose-400/40 bg-rose-500/10",
};

export function LayerInspector({
  open,
  xrayMode,
  onToggleXray,
  onClose,
  visiblePlanes,
  onTogglePlane,
  activeChapter,
  renderState,
}: LayerInspectorProps) {
  if (!open) return null;

  return (
    <aside
      aria-label="Layer Inspector and Depth X-Ray"
      className="fixed bottom-5 left-5 z-50 w-[340px] max-w-[calc(100vw-2.5rem)] rounded-2xl border border-amber-200/20 bg-[#120d0c]/92 p-4 text-[#f6efe4] shadow-2xl backdrop-blur-md"
    >
      <div className="flex items-center justify-between border-b border-amber-200/12 pb-3">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-amber-400" />
          <span className="font-mono-tech text-xs font-semibold tracking-wider text-amber-200 uppercase">
            Layer Inspector · {activeChapter.numberLabel}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Layer Inspector"
          className="rounded-lg p-1 text-stone-300 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 flex items-center justify-between rounded-xl border border-amber-300/20 bg-amber-500/10 px-3 py-2.5">
        <div>
          <p className="text-xs font-semibold text-amber-100">2.5D Depth X-Ray</p>
          <p className="text-[11px] text-amber-200/80">
            Tilt &amp; separate transparent RGBA planes
          </p>
        </div>
        <button
          type="button"
          onClick={onToggleXray}
          aria-pressed={xrayMode}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono-tech text-xs font-semibold transition ${
            xrayMode
              ? "bg-amber-400 text-[#140d09]"
              : "border border-amber-300/40 bg-black/40 text-amber-200 hover:bg-amber-400/20"
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          {xrayMode ? "X-RAY ON" : "X-RAY OFF"}
        </button>
      </div>

      <div className="mt-3 space-y-2">
        {[...activeChapter.layers].reverse().map((layer) => {
          const enabled = visiblePlanes[layer.id];
          const tf = renderState.planes[layer.id];
          return (
            <div
              key={layer.id}
              className="rounded-xl border border-white/10 bg-black/35 p-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`rounded border px-1.5 py-0.5 font-mono-tech text-[10px] font-semibold ${PLANE_COLORS[layer.id]}`}
                  >
                    z-{layer.id}
                  </span>
                  <span className="truncate text-xs font-medium text-stone-100">
                    {layer.label.split("·")[1]?.trim() ?? layer.label}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onTogglePlane(layer.id)}
                  aria-label={`Toggle ${layer.label}`}
                  className="rounded-md p-1 text-stone-300 transition hover:bg-white/10 hover:text-white"
                >
                  {enabled ? <Eye className="h-3.5 w-3.5 text-amber-300" /> : <EyeOff className="h-3.5 w-3.5 text-stone-500" />}
                </button>
              </div>
              <p className="mt-1 text-[11px] leading-snug text-stone-300/85">
                {layer.description}
              </p>
              <div className="mt-1.5 flex items-center justify-between font-mono-tech text-[10px] text-amber-200/80">
                <span>speed {layer.speedScroll.toFixed(2)}×</span>
                <span>
                  Δx {tf.tx >= 0 ? "+" : ""}
                  {tf.tx.toFixed(1)}px · Δy {tf.ty >= 0 ? "+" : ""}
                  {tf.ty.toFixed(1)}px
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {activeChapter.index === 0 && (
        <p className="mt-3 rounded-lg border border-amber-300/15 bg-black/30 px-2.5 py-2 text-[11px] text-stone-300">
          <span className="font-semibold text-amber-300">Z-Sandwiched Title:</span>{" "}
          Cover display type sits at <code className="font-mono-tech text-amber-200">z-25</code>{" "}
          between <code className="font-mono-tech text-sky-300">z-scene</code> and{" "}
          <code className="font-mono-tech text-rose-300">z-near</code>.
        </p>
      )}
    </aside>
  );
}
