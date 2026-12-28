import { Cpu, Layers, ShieldCheck, Terminal, X } from "lucide-react";

interface GeminiPipelineModalProps {
  open: boolean;
  onClose: () => void;
}

export function GeminiPipelineModal({ open, onClose }: GeminiPipelineModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="gemini-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-amber-200/20 bg-[#140e0c] p-6 text-[#f6efe4] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-amber-200/12 pb-4">
          <div>
            <p className="font-mono-tech text-[11px] font-semibold tracking-widest text-amber-400 uppercase">
              google-gemini/demolab · Apache 2.0
            </p>
            <h2 id="gemini-modal-title" className="mt-1 font-editorial text-2xl font-bold text-[#fff7ed]">
              Nano Banana Parallax Architecture
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-stone-300 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-3.5 text-sm leading-relaxed text-stone-200">
          <div className="flex gap-3 rounded-xl border border-white/10 bg-black/35 p-3">
            <Layers className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <div>
              <p className="font-semibold text-[#fff7ed]">Zero-Key Offline Pre-Rendered Plates</p>
              <p className="mt-0.5 text-xs text-stone-300">
                All 12 transparent 16:9 depth plates (<code className="font-mono-tech text-amber-200">z-scene</code>,{" "}
                <code className="font-mono-tech text-amber-200">z-mid</code>,{" "}
                <code className="font-mono-tech text-amber-200">z-near</code> × 4 chapters) ship inside{" "}
                <code className="font-mono-tech text-amber-200">public/layers/</code> so{" "}
                <code className="font-mono-tech text-amber-200">bun install &amp;&amp; bun run dev</code> works immediately with no API keys.
              </p>
            </div>
          </div>

          <div className="flex gap-3 rounded-xl border border-white/10 bg-black/35 p-3">
            <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <div>
              <p className="font-semibold text-[#fff7ed]">Optional Gemini Nano Banana 3 Regeneration</p>
              <p className="mt-0.5 text-xs text-stone-300">
                Export <code className="font-mono-tech text-amber-200">GEMINI_API_KEY</code> and run the bundled pipeline script to regenerate any chapter with native RGBA transparency (<code className="font-mono-tech text-amber-200">background: &quot;transparent&quot;</code>, 4K 16:9).
              </p>
              <pre className="mt-2 overflow-x-auto rounded-lg border border-amber-300/15 bg-[#0a0706] px-3 py-2 font-mono-tech text-[11px] text-amber-200">
                GEMINI_API_KEY=your_key node scripts/generate-gemini-layers.mjs --chapter s1
              </pre>
            </div>
          </div>

          <div className="flex gap-3 rounded-xl border border-white/10 bg-black/35 p-3">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <div>
              <p className="font-semibold text-[#fff7ed]">Deterministic Playwright &amp; WCAG Contrast QA</p>
              <p className="mt-0.5 text-xs text-stone-300">
                Supports <code className="font-mono-tech text-amber-200">?p=0.50&amp;screenshot=1&amp;reducedMotion=1</code>{" "}
                and populates <code className="font-mono-tech text-amber-200">window.__QA_TEXT_BOXES__</code> for automated WCAG 2.1 contrast auditing across desktop viewports.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-amber-200/12 pt-4">
          <a
            href="https://github.com/google-gemini/demolab"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 font-mono-tech text-xs font-medium text-amber-300 underline decoration-amber-300/40 underline-offset-4 hover:text-amber-200"
          >
            <Terminal className="h-3.5 w-3.5" />
            google-gemini/demolab
          </a>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-amber-400 px-4 py-1.5 text-xs font-semibold text-[#140d09] transition hover:bg-amber-300"
          >
            Back to Story
          </button>
        </div>
      </div>
    </div>
  );
}
