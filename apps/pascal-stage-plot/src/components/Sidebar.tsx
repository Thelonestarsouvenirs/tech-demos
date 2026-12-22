import { Eye, EyeOff, Layers, Radio, Sparkles, Speaker } from "lucide-react";
import type { AnyNodeId } from "@pascal-app/core";
import {
  LAYER_CONFIG,
  type ProductionLayer,
  type StageZoneRecord,
} from "../data/austinClub";

interface SidebarProps {
  zones: StageZoneRecord[];
  selectedId: AnyNodeId | null;
  onSelect: (id: AnyNodeId) => void;
  visibleLayers: Record<ProductionLayer, boolean>;
  soloLayer: ProductionLayer | null;
  onToggleLayer: (layer: ProductionLayer) => void;
  onSoloLayer: (layer: ProductionLayer) => void;
}

const LAYERS: ProductionLayer[] = ["stage", "audio", "lighting"];

function LayerIcon({ layer }: { layer: ProductionLayer }) {
  if (layer === "stage") return <Layers className="h-3.5 w-3.5 text-amber-400" />;
  if (layer === "audio") return <Speaker className="h-3.5 w-3.5 text-cyan-400" />;
  return <Sparkles className="h-3.5 w-3.5 text-purple-400" />;
}

export function Sidebar({
  zones,
  selectedId,
  onSelect,
  visibleLayers,
  soloLayer,
  onToggleLayer,
  onSoloLayer,
}: SidebarProps) {
  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-zinc-800/90 bg-zinc-950/95">
      {/* Layers Section */}
      <div className="border-b border-zinc-800/90 p-3">
        <div className="mb-2.5 flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Production Layers
          </span>
          {soloLayer && (
            <button
              type="button"
              onClick={() => onSoloLayer(soloLayer)}
              className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-medium text-amber-300 hover:bg-amber-500/30"
            >
              Clear Solo
            </button>
          )}
        </div>

        <div className="space-y-1.5">
          {LAYERS.map((layer) => {
            const cfg = LAYER_CONFIG[layer];
            const count = zones.filter((z) => z.meta.layer === layer).length;
            const isVisible = visibleLayers[layer];
            const isSolo = soloLayer === layer;

            return (
              <div
                key={layer}
                className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 transition-colors ${
                  isVisible
                    ? "border-zinc-800 bg-zinc-900/70"
                    : "border-zinc-900 bg-zinc-950/60 opacity-55"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onToggleLayer(layer)}
                  data-testid={`layer-toggle-${layer}`}
                  className="flex flex-1 items-center gap-2 text-left text-xs font-medium text-zinc-200 hover:text-white"
                >
                  <LayerIcon layer={layer} />
                  <span>{cfg.label}</span>
                  <span className="rounded bg-zinc-800 px-1.5 py-0.2 text-[10px] text-zinc-400">
                    {count}
                  </span>
                </button>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onSoloLayer(layer)}
                    data-testid={`layer-solo-${layer}`}
                    title={`Solo ${cfg.label} layer`}
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold tracking-wide transition-colors ${
                      isSolo
                        ? "bg-amber-500 text-zinc-950"
                        : "bg-zinc-800/80 text-zinc-400 hover:bg-zinc-700 hover:text-zinc-100"
                    }`}
                  >
                    S
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleLayer(layer)}
                    title={isVisible ? `Hide ${cfg.label}` : `Show ${cfg.label}`}
                    className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
                  >
                    {isVisible ? (
                      <Eye className="h-3.5 w-3.5" />
                    ) : (
                      <EyeOff className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Zones / Equipment List */}
      <div className="flex-1 overflow-y-auto p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Venue Zones ({zones.length})
          </span>
          <Radio className="h-3 w-3 text-emerald-400" />
        </div>

        <div className="space-y-1">
          {zones.map((zone) => {
            const isSelected = zone.id === selectedId;
            const isLayerVisible = visibleLayers[zone.meta.layer];
            const cfg = LAYER_CONFIG[zone.meta.layer];

            return (
              <button
                key={zone.id}
                type="button"
                data-testid={`zone-item-${zone.id}`}
                onClick={() => onSelect(zone.id)}
                className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-2 text-left transition-all ${
                  isSelected
                    ? "border-amber-500/60 bg-amber-500/10 text-zinc-50 shadow-sm"
                    : "border-transparent bg-zinc-900/40 text-zinc-300 hover:border-zinc-800 hover:bg-zinc-900/90"
                } ${!isLayerVisible ? "opacity-45" : ""}`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${cfg.dotClass}`}
                    />
                    <span className="truncate text-xs font-medium">
                      {zone.name}
                    </span>
                  </div>
                  <div className="mt-0.5 pl-4 text-[10px] text-zinc-500">
                    X {zone.meta.center[0].toFixed(1)}m • Z{" "}
                    {zone.meta.center[1].toFixed(1)}m
                  </div>
                </div>
                <span className="ml-2 shrink-0 text-[10px] uppercase text-zinc-500">
                  {zone.meta.layer.slice(0, 3)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Footer credit */}
      <div className="border-t border-zinc-800/90 px-3 py-2 text-[10px] text-zinc-500">
        Powered by <span className="font-medium text-zinc-300">@pascal-app/core</span>
      </div>
    </aside>
  );
}
