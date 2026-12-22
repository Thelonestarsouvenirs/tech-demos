import { useEffect, useMemo, useRef, useState } from "react";
import {
  Camera,
  Download,
  RotateCcw,
  Undo2,
  Redo2,
  Upload,
  Box,
} from "lucide-react";
import { useScene, type AnyNodeId } from "@pascal-app/core";
import {
  CAMERA_PRESETS,
  deserializeStagePlot,
  extractStageZones,
  loadAustinClubIntoStore,
  serializeStagePlot,
  type CameraPresetId,
  type ProductionLayer,
} from "./data/austinClub";
import { StageViewport } from "./components/StageViewport";
import { Sidebar } from "./components/Sidebar";
import { Inspector } from "./components/Inspector";

export function App() {
  const nodes = useScene((s) => s.nodes);
  const [selectedId, setSelectedId] = useState<AnyNodeId | null>(null);
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>("overview");
  const [cameraTrigger, setCameraTrigger] = useState(0);
  const [visibleLayers, setVisibleLayers] = useState<
    Record<ProductionLayer, boolean>
  >({
    stage: true,
    audio: true,
    lighting: true,
  });
  const [soloLayer, setSoloLayer] = useState<ProductionLayer | null>(null);
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Initialize Small Austin Club Pascal scene graph on first mount
  useEffect(() => {
    if (Object.keys(useScene.getState().nodes).length === 0) {
      loadAustinClubIntoStore();
    }
  }, []);

  const showToast = (msg: string) => {
    setStatusToast(msg);
    window.setTimeout(() => {
      setStatusToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const zones = useMemo(() => extractStageZones(nodes), [nodes]);
  const selectedZone = useMemo(
    () => zones.find((z) => z.id === selectedId) ?? null,
    [zones, selectedId]
  );

  const handleToggleLayer = (layer: ProductionLayer) => {
    setSoloLayer(null);
    setVisibleLayers((prev) => ({ ...prev, [layer]: !prev[layer] }));
  };

  const handleSoloLayer = (layer: ProductionLayer) => {
    if (soloLayer === layer) {
      setSoloLayer(null);
      setVisibleLayers({ stage: true, audio: true, lighting: true });
    } else {
      setSoloLayer(layer);
      setVisibleLayers({
        stage: layer === "stage",
        audio: layer === "audio",
        lighting: layer === "lighting",
      });
    }
  };

  const handleSelectCamera = (id: CameraPresetId) => {
    setCameraPreset(id);
    setCameraTrigger((n) => n + 1);
  };

  const handleExport = () => {
    const json = serializeStagePlot();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "austin-club-stage-plot.pascal.json";
    a.click();
    URL.revokeObjectURL(url);
    showToast("Exported Pascal scene graph JSON");
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const result = deserializeStagePlot(text);
    if (result.ok) {
      setSelectedId(null);
      showToast(`Loaded ${result.zoneCount} zones from ${file.name}`);
    } else {
      showToast(`Import failed: ${result.error}`);
    }
    e.target.value = "";
  };

  const handleReset = () => {
    loadAustinClubIntoStore();
    setSelectedId(null);
    setSoloLayer(null);
    setVisibleLayers({ stage: true, audio: true, lighting: true });
    handleSelectCamera("overview");
    showToast("Reset to Small Austin Club preset");
  };

  const handleUndo = () => {
    useScene.temporal.getState().undo();
  };

  const handleRedo = () => {
    useScene.temporal.getState().redo();
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-zinc-950 text-zinc-100">
      {/* Top Production Toolbar */}
      <header className="flex h-13 shrink-0 items-center justify-between border-b border-zinc-800/90 bg-zinc-950 px-4">
        {/* Brand */}
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/15 ring-1 ring-amber-500/40">
            <Box className="h-4 w-4 text-amber-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold tracking-tight text-zinc-50">
                Pascal Stage Plotter
              </h1>
              <span className="rounded-full border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-[10px] font-medium text-zinc-400">
                Small Austin Club
              </span>
            </div>
          </div>
        </div>

        {/* Camera Presets */}
        <div className="flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900/70 p-1">
          <Camera className="mx-1.5 h-3.5 w-3.5 text-zinc-500" />
          {CAMERA_PRESETS.map((preset) => {
            const active = cameraPreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                data-testid={`camera-${preset.id}`}
                onClick={() => handleSelectCamera(preset.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "bg-amber-500 text-zinc-950 shadow-sm"
                    : "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
                }`}
              >
                {preset.shortLabel}
              </button>
            );
          })}
        </div>

        {/* File & History Actions */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleUndo}
            title="Undo"
            className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-1.5 text-zinc-300 hover:bg-zinc-800 hover:text-white"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            title="Redo"
            className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-1.5 text-zinc-300 hover:bg-zinc-800 hover:text-white"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>

          <div className="mx-1 h-4 w-px bg-zinc-800" />

          <button
            type="button"
            onClick={handleExport}
            className="flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/70 px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
          >
            <Download className="h-3.5 w-3.5 text-amber-400" />
            Export
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/70 px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
          >
            <Upload className="h-3.5 w-3.5 text-cyan-400" />
            Import
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={handleReset}
            title="Reset to Small Austin Club"
            className="flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/70 px-2.5 py-1.5 text-xs font-medium text-zinc-300 hover:bg-zinc-800 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </header>

      {/* Main 3-Pane Workspace */}
      <div className="relative flex min-h-0 flex-1">
        <Sidebar
          zones={zones}
          selectedId={selectedId}
          onSelect={(id) => setSelectedId(id)}
          visibleLayers={visibleLayers}
          soloLayer={soloLayer}
          onToggleLayer={handleToggleLayer}
          onSoloLayer={handleSoloLayer}
        />

        <main className="relative min-w-0 flex-1">
          <StageViewport
            selectedId={selectedId}
            onSelect={setSelectedId}
            visibleLayers={visibleLayers}
            cameraPreset={cameraPreset}
            cameraTrigger={cameraTrigger}
          />

          {statusToast && (
            <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-amber-500/40 bg-zinc-950/90 px-4 py-1.5 text-xs font-medium text-amber-200 shadow-lg backdrop-blur">
              {statusToast}
            </div>
          )}
        </main>

        <Inspector zone={selectedZone} totalNodes={Object.keys(nodes).length} />
      </div>
    </div>
  );
}

export default App;
