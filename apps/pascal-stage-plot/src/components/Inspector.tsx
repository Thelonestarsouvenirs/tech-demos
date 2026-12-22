import { Compass, Maximize2, Move, RotateCw, StickyNote } from "lucide-react";
import {
  LAYER_CONFIG,
  updateStageZone,
  VENUE_BOUNDS,
  type StageZoneRecord,
} from "../data/austinClub";

interface InspectorProps {
  zone: StageZoneRecord | null;
  totalNodes: number;
}

export function Inspector({ zone, totalNodes }: InspectorProps) {
  if (!zone) {
    return (
      <aside className="flex h-full w-72 shrink-0 flex-col border-l border-zinc-800/90 bg-zinc-950/95 p-4">
        <div className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
          Venue Inspector
        </div>
        <div className="rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-3.5">
          <h2 className="text-sm font-semibold text-zinc-100">
            Small Austin Club
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-zinc-400">
            Click any riser, speaker, truss, or zone in the 3D viewport or
            sidebar to inspect and reposition it live in the Pascal scene graph.
          </p>
          <dl className="mt-3.5 grid grid-cols-2 gap-2 border-t border-zinc-800 pt-3 text-xs">
            <div>
              <dt className="text-[10px] uppercase text-zinc-500">Room Size</dt>
              <dd className="font-medium text-zinc-200">12m × 14m</dd>
            </div>
            <div>
              <dt className="text-[10px] uppercase text-zinc-500">Ceiling</dt>
              <dd className="font-medium text-zinc-200">4.2m (13.8 ft)</dd>
            </div>
            <div>
              <dt className="text-[10px] uppercase text-zinc-500">Capacity</dt>
              <dd className="font-medium text-zinc-200">~165 Standing</dd>
            </div>
            <div>
              <dt className="text-[10px] uppercase text-zinc-500">Pascal Nodes</dt>
              <dd className="font-medium text-emerald-400">{totalNodes} active</dd>
            </div>
          </dl>
        </div>
      </aside>
    );
  }

  const { meta } = zone;
  const cfg = LAYER_CONFIG[meta.layer];

  const nudge = (dx: number, dz: number) => {
    updateStageZone(zone.id, {
      center: [meta.center[0] + dx, meta.center[1] + dz],
    });
  };

  return (
    <aside className="flex h-full w-72 shrink-0 flex-col overflow-y-auto border-l border-zinc-800/90 bg-zinc-950/95 p-4">
      {/* Header */}
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span
            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${cfg.badgeClass}`}
          >
            {cfg.label}
          </span>
          <h2 className="mt-1.5 truncate text-sm font-semibold text-zinc-50">
            {zone.name}
          </h2>
          <p className="font-mono text-[10px] text-zinc-500">{zone.id}</p>
        </div>
      </div>

      {/* Position X / Z */}
      <section className="mb-4 rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-3">
        <div className="mb-2.5 flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            <Move className="h-3.5 w-3.5 text-amber-400" />
            Position (m)
          </span>
          <div className="flex gap-1">
            <button
              type="button"
              data-testid="nudge-x-minus"
              onClick={() => nudge(-0.4, 0)}
              className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-300 hover:bg-zinc-700"
            >
              -X
            </button>
            <button
              type="button"
              data-testid="nudge-x-plus"
              onClick={() => nudge(0.4, 0)}
              className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-300 hover:bg-zinc-700"
            >
              +X
            </button>
            <button
              type="button"
              data-testid="nudge-z-minus"
              onClick={() => nudge(0, -0.4)}
              className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-300 hover:bg-zinc-700"
            >
              -Z
            </button>
            <button
              type="button"
              data-testid="nudge-z-plus"
              onClick={() => nudge(0, 0.4)}
              className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-300 hover:bg-zinc-700"
            >
              +Z
            </button>
          </div>
        </div>

        <div className="space-y-2.5">
          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <label className="text-zinc-400">Left / Right (X)</label>
              <span className="font-mono text-zinc-200">
                {meta.center[0].toFixed(2)} m
              </span>
            </div>
            <input
              type="range"
              min={VENUE_BOUNDS.minX}
              max={VENUE_BOUNDS.maxX}
              step={0.1}
              value={meta.center[0]}
              onChange={(e) =>
                updateStageZone(zone.id, {
                  center: [Number(e.target.value), meta.center[1]],
                })
              }
              className="w-full accent-amber-500"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <label className="text-zinc-400">Up / Downstage (Z)</label>
              <span className="font-mono text-zinc-200">
                {meta.center[1].toFixed(2)} m
              </span>
            </div>
            <input
              type="range"
              min={VENUE_BOUNDS.minZ}
              max={VENUE_BOUNDS.maxZ}
              step={0.1}
              value={meta.center[1]}
              onChange={(e) =>
                updateStageZone(zone.id, {
                  center: [meta.center[0], Number(e.target.value)],
                })
              }
              className="w-full accent-amber-500"
            />
          </div>
        </div>
      </section>

      {/* Rotation */}
      <section className="mb-4 rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            <RotateCw className="h-3.5 w-3.5 text-cyan-400" />
            Rotation
          </span>
          <span className="font-mono text-xs text-zinc-200">
            {Math.round(meta.rotationDeg)}°
          </span>
        </div>
        <input
          type="range"
          min={-180}
          max={180}
          step={1}
          value={meta.rotationDeg}
          onChange={(e) =>
            updateStageZone(zone.id, { rotationDeg: Number(e.target.value) })
          }
          className="w-full accent-cyan-400"
        />
        <div className="mt-2 flex gap-1.5">
          {[-45, 0, 45, 90].map((deg) => (
            <button
              key={deg}
              type="button"
              onClick={() => updateStageZone(zone.id, { rotationDeg: deg })}
              className="flex-1 rounded bg-zinc-800 py-1 text-[10px] font-medium text-zinc-300 hover:bg-zinc-700"
            >
              {deg}°
            </button>
          ))}
        </div>
      </section>

      {/* Dimensions */}
      <section className="mb-4 rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-3">
        <div className="mb-2.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
          <Maximize2 className="h-3.5 w-3.5 text-purple-400" />
          Dimensions (m)
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="mb-1 block text-[10px] text-zinc-500">Width</label>
            <input
              type="number"
              step={0.1}
              min={0.4}
              max={11.5}
              value={meta.width}
              onChange={(e) =>
                updateStageZone(zone.id, { width: Number(e.target.value) || 0.5 })
              }
              className="w-full rounded-md border border-zinc-700 bg-zinc-950 px-2 py-1 font-mono text-xs text-zinc-100 focus:border-amber-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[10px] text-zinc-500">Depth</label>
            <input
              type="number"
              step={0.1}
              min={0.35}
              max={13}
              value={meta.depth}
              onChange={(e) =>
                updateStageZone(zone.id, { depth: Number(e.target.value) || 0.5 })
              }
              className="w-full rounded-md border border-zinc-700 bg-zinc-950 px-2 py-1 font-mono text-xs text-zinc-100 focus:border-amber-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[10px] text-zinc-500">Height</label>
            <input
              type="number"
              step={0.05}
              min={0.03}
              max={4}
              value={meta.height}
              onChange={(e) =>
                updateStageZone(zone.id, { height: Number(e.target.value) || 0.1 })
              }
              className="w-full rounded-md border border-zinc-700 bg-zinc-950 px-2 py-1 font-mono text-xs text-zinc-100 focus:border-amber-500 focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Production Notes */}
      <section className="mb-4 rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-3">
        <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
          <StickyNote className="h-3.5 w-3.5 text-emerald-400" />
          Production Notes
        </div>
        <textarea
          rows={3}
          value={meta.notes}
          onChange={(e) => updateStageZone(zone.id, { notes: e.target.value })}
          className="w-full resize-none rounded-md border border-zinc-700 bg-zinc-950 p-2 text-xs leading-relaxed text-zinc-200 focus:border-amber-500 focus:outline-none"
          placeholder="Add patch, power, or riser notes..."
        />
      </section>

      {/* Live Pascal Polygon Readout */}
      <section className="rounded-xl border border-zinc-800/60 bg-zinc-900/30 p-3">
        <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
          <Compass className="h-3 w-3" />
          Pascal Zone Polygon
        </div>
        <div className="grid grid-cols-2 gap-1 font-mono text-[10px] text-zinc-400">
          {zone.polygon.map(([px, pz], idx) => (
            <div key={idx} className="rounded bg-zinc-950/80 px-1.5 py-0.5">
              P{idx + 1}: ({px.toFixed(1)}, {pz.toFixed(1)})
            </div>
          ))}
        </div>
      </section>
    </aside>
  );
}
