import {
  BuildingNode,
  LevelNode,
  SiteNode,
  SlabNode,
  WallNode,
  ZoneNode,
  useScene,
  type AnyNode,
  type AnyNodeId,
} from "@pascal-app/core";

export type ProductionLayer = "stage" | "audio" | "lighting";

export type StageEquipmentKind =
  | "stage-riser"
  | "drum-riser"
  | "guitar-amp"
  | "bass-rig"
  | "vocal-monitors"
  | "pa-main"
  | "foh-booth"
  | "lighting-truss"
  | "crowd-floor";

export interface StagePlotMeta {
  layer: ProductionLayer;
  kind: StageEquipmentKind;
  center: [number, number];
  elevation: number;
  width: number;
  depth: number;
  height: number;
  rotationDeg: number;
  notes: string;
  accentColor: string;
}

export type CameraPresetId = "overview" | "foh" | "topdown" | "stage";

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  shortLabel: string;
  position: [number, number, number];
  target: [number, number, number];
}

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: "overview",
    label: "Overview",
    shortLabel: "Overview",
    position: [9.8, 8.2, 10.6],
    target: [0, 0.9, -1.0],
  },
  {
    id: "foh",
    label: "FOH View",
    shortLabel: "FOH",
    position: [0, 2.35, 5.1],
    target: [0, 1.35, -4.6],
  },
  {
    id: "topdown",
    label: "Top-Down Plot",
    shortLabel: "Top-Down",
    position: [0, 17.5, 0.01],
    target: [0, 0, -0.3],
  },
  {
    id: "stage",
    label: "Stage / Drummer View",
    shortLabel: "Drummer",
    position: [0, 2.25, -5.85],
    target: [0, 1.1, 3.2],
  },
];

export const LAYER_CONFIG: Record<
  ProductionLayer,
  { label: string; color: string; badgeClass: string; dotClass: string }
> = {
  stage: {
    label: "Stage",
    color: "#f59e0b",
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    dotClass: "bg-amber-400",
  },
  audio: {
    label: "Audio",
    color: "#06b6d4",
    badgeClass: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
    dotClass: "bg-cyan-400",
  },
  lighting: {
    label: "Lighting",
    color: "#a855f7",
    badgeClass: "bg-purple-500/15 text-purple-300 border-purple-500/30",
    dotClass: "bg-purple-400",
  },
};

export const VENUE_BOUNDS = {
  minX: -5.8,
  maxX: 5.8,
  minZ: -6.8,
  maxZ: 6.8,
  width: 12,
  depth: 14,
  wallHeight: 4.2,
};

/**
 * Computes a rotated 2D footprint polygon [x, z][] for a Pascal ZoneNode.
 */
export function rectPolygon(
  cx: number,
  cz: number,
  width: number,
  depth: number,
  rotationDeg = 0
): [number, number][] {
  const hw = width / 2;
  const hd = depth / 2;
  const rad = (rotationDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const corners: [number, number][] = [
    [-hw, -hd],
    [hw, -hd],
    [hw, hd],
    [-hw, hd],
  ];

  return corners.map(([lx, lz]) => {
    const rx = cx + lx * cos - lz * sin;
    const rz = cz + lx * sin + lz * cos;
    return [Number(rx.toFixed(3)), Number(rz.toFixed(3))];
  });
}

interface PresetZoneSpec {
  id: string;
  name: string;
  meta: StagePlotMeta;
}

const AUSTIN_CLUB_ZONES: PresetZoneSpec[] = [
  {
    id: "zone_stage_riser",
    name: "Stage Riser",
    meta: {
      layer: "stage",
      kind: "stage-riser",
      center: [0, -4.6],
      elevation: 0,
      width: 8.6,
      depth: 4.2,
      height: 0.78,
      rotationDeg: 0,
      accentColor: "#f59e0b",
      notes: "28 ft x 13.5 ft hardwood deck, 30 in elevation, matte black fascia & stage-left steps.",
    },
  },
  {
    id: "zone_drum_riser",
    name: "Drum Riser",
    meta: {
      layer: "stage",
      kind: "drum-riser",
      center: [0, -5.55],
      elevation: 0.78,
      width: 2.5,
      depth: 2.0,
      height: 0.34,
      rotationDeg: 0,
      accentColor: "#fbbf24",
      notes: "8 ft x 6.5 ft carpeted riser. 5-piece kit, kick/snare/OH mics, dedicated 120V drop.",
    },
  },
  {
    id: "zone_guitar_backline",
    name: "Guitar Backline",
    meta: {
      layer: "stage",
      kind: "guitar-amp",
      center: [-2.8, -5.0],
      elevation: 0.78,
      width: 1.4,
      depth: 1.1,
      height: 1.05,
      rotationDeg: 14,
      accentColor: "#f97316",
      notes: "Left-handed Gretsch/Fender rig, Budda/Marshall combo & cab, pedalboard + quad box.",
    },
  },
  {
    id: "zone_bass_rig",
    name: "Bass Rig",
    meta: {
      layer: "stage",
      kind: "bass-rig",
      center: [2.8, -5.0],
      elevation: 0.78,
      width: 1.35,
      depth: 1.05,
      height: 1.18,
      rotationDeg: -14,
      accentColor: "#eab308",
      notes: "4x10 bass cabinet + head, XLR post-EQ DI feed to FOH channel 8.",
    },
  },
  {
    id: "zone_crowd_floor",
    name: "Crowd Floor",
    meta: {
      layer: "stage",
      kind: "crowd-floor",
      center: [0, 1.5],
      elevation: 0,
      width: 10.2,
      depth: 6.2,
      height: 0.03,
      rotationDeg: 0,
      accentColor: "#78716c",
      notes: "Standing room ~165 cap. Clear sightlines from bar rail and front floor.",
    },
  },
  {
    id: "zone_pa_left",
    name: "PA Main Left & Sub",
    meta: {
      layer: "audio",
      kind: "pa-main",
      center: [-4.85, -2.55],
      elevation: 0,
      width: 1.05,
      depth: 0.95,
      height: 2.35,
      rotationDeg: 12,
      accentColor: "#06b6d4",
      notes: "15 in active line-array top pole-mounted on dual-18 in sub, 12 deg inward toe-in.",
    },
  },
  {
    id: "zone_pa_right",
    name: "PA Main Right & Sub",
    meta: {
      layer: "audio",
      kind: "pa-main",
      center: [4.85, -2.55],
      elevation: 0,
      width: 1.05,
      depth: 0.95,
      height: 2.35,
      rotationDeg: -12,
      accentColor: "#06b6d4",
      notes: "15 in active line-array top pole-mounted on dual-18 in sub, -12 deg inward toe-in.",
    },
  },
  {
    id: "zone_vocal_monitors",
    name: "Vocal Monitors",
    meta: {
      layer: "audio",
      kind: "vocal-monitors",
      center: [0, -3.15],
      elevation: 0.78,
      width: 5.2,
      depth: 0.75,
      height: 0.45,
      rotationDeg: 0,
      accentColor: "#22d3ee",
      notes: "3 x 12 in floor wedges (SL/Center/SR) + 3 boom stands with Shure SM58s.",
    },
  },
  {
    id: "zone_foh_booth",
    name: "FOH Sound Booth",
    meta: {
      layer: "audio",
      kind: "foh-booth",
      center: [0, 5.55],
      elevation: 0,
      width: 2.9,
      depth: 1.45,
      height: 1.18,
      rotationDeg: 0,
      accentColor: "#0ea5e9",
      notes: "QSC TouchMix-16 / 32ch digital console, iPad Wi-Fi router, 24x8 stage snake return.",
    },
  },
  {
    id: "zone_front_truss",
    name: "Front Wash Truss",
    meta: {
      layer: "lighting",
      kind: "lighting-truss",
      center: [0, -2.35],
      elevation: 3.55,
      width: 9.2,
      depth: 0.55,
      height: 0.34,
      rotationDeg: 0,
      accentColor: "#a855f7",
      notes: "30 ft aluminum box truss at 11.6 ft trim. 4 x warm-white/amber LED wash fixtures.",
    },
  },
  {
    id: "zone_back_truss",
    name: "Backlight Truss",
    meta: {
      layer: "lighting",
      kind: "lighting-truss",
      center: [0, -6.15],
      elevation: 3.65,
      width: 8.8,
      depth: 0.55,
      height: 0.34,
      rotationDeg: 0,
      accentColor: "#c084fc",
      notes: "Upstage truss at 12 ft trim. 4 x RGBW beam/wash fixtures + hazer DMX ch. 40.",
    },
  },
];

export interface PascalStageScenePayload {
  format: "pascal-stage-plot/v1";
  venueName: string;
  exportedAt: string;
  rootNodeIds: AnyNodeId[];
  nodes: Record<AnyNodeId, AnyNode>;
}

/**
 * Builds the default Small Austin Club venue using real @pascal-app/core node schemas.
 */
export function createAustinClubScene(): {
  nodes: Record<AnyNodeId, AnyNode>;
  rootNodeIds: AnyNodeId[];
} {
  const siteId = "site_austin_club" as AnyNodeId;
  const buildingId = "building_red_river" as AnyNodeId;
  const levelId = "level_main_room" as AnyNodeId;

  const walls = [
    WallNode.parse({
      id: "wall_back",
      name: "Upstage Brick Wall",
      parentId: levelId,
      start: [-6, -7],
      end: [6, -7],
      height: 4.2,
      thickness: 0.28,
      metadata: { role: "architecture", finish: "brick" },
    }),
    WallNode.parse({
      id: "wall_stage_left",
      name: "Stage Left Wall",
      parentId: levelId,
      start: [-6, -7],
      end: [-6, 7],
      height: 4.2,
      thickness: 0.28,
      metadata: { role: "architecture", finish: "acoustic" },
    }),
    WallNode.parse({
      id: "wall_stage_right",
      name: "Stage Right Wall",
      parentId: levelId,
      start: [6, -7],
      end: [6, 7],
      height: 4.2,
      thickness: 0.28,
      metadata: { role: "architecture", finish: "acoustic" },
    }),
    WallNode.parse({
      id: "wall_front_cutaway",
      name: "Entry Wall (Cutaway)",
      parentId: levelId,
      start: [-6, 7],
      end: [6, 7],
      height: 0.95,
      thickness: 0.24,
      metadata: { role: "architecture", finish: "cutaway" },
    }),
  ];

  const floorSlab = SlabNode.parse({
    id: "slab_club_floor",
    name: "Main Club Floor",
    parentId: levelId,
    polygon: [
      [-6, -7],
      [6, -7],
      [6, 7],
      [-6, 7],
    ],
    elevation: 0,
    metadata: { role: "architecture" },
  });

  const zones = AUSTIN_CLUB_ZONES.map((spec) =>
    ZoneNode.parse({
      id: spec.id,
      name: spec.name,
      parentId: levelId,
      polygon: rectPolygon(
        spec.meta.center[0],
        spec.meta.center[1],
        spec.meta.width,
        spec.meta.depth,
        spec.meta.rotationDeg
      ),
      color: spec.meta.accentColor,
      visible: true,
      metadata: { ...spec.meta },
    })
  );

  const levelChildren = [
    ...walls.map((w) => w.id),
    floorSlab.id,
    ...zones.map((z) => z.id),
  ];

  const site = SiteNode.parse({
    id: siteId,
    name: "Austin Red River District",
    children: [buildingId],
  });

  const building = BuildingNode.parse({
    id: buildingId,
    name: "Small Austin Club",
    parentId: siteId,
    children: [levelId],
  });

  const level = LevelNode.parse({
    id: levelId,
    name: "Main Room (Level 0)",
    parentId: buildingId,
    level: 0,
    children: levelChildren,
  });

  const nodes: Record<AnyNodeId, AnyNode> = {
    [site.id]: site,
    [building.id]: building,
    [level.id]: level,
    [floorSlab.id]: floorSlab,
  };

  for (const w of walls) {
    nodes[w.id] = w;
  }
  for (const z of zones) {
    nodes[z.id] = z;
  }

  return { nodes, rootNodeIds: [site.id] };
}

export function loadAustinClubIntoStore(): void {
  const { nodes, rootNodeIds } = createAustinClubScene();
  useScene.getState().setScene(nodes, rootNodeIds);
  useScene.temporal.getState().clear();
}

export function isStagePlotMeta(value: unknown): value is StagePlotMeta {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    (v.layer === "stage" || v.layer === "audio" || v.layer === "lighting") &&
    typeof v.kind === "string" &&
    Array.isArray(v.center) &&
    v.center.length === 2 &&
    typeof v.width === "number" &&
    typeof v.depth === "number" &&
    typeof v.height === "number"
  );
}

export interface StageZoneRecord {
  id: AnyNodeId;
  name: string;
  color: string;
  visible: boolean;
  polygon: [number, number][];
  meta: StagePlotMeta;
}

export function extractStageZones(
  nodes: Record<AnyNodeId, AnyNode>
): StageZoneRecord[] {
  const result: StageZoneRecord[] = [];
  for (const node of Object.values(nodes)) {
    if (node.type === "zone" && isStagePlotMeta(node.metadata)) {
      result.push({
        id: node.id,
        name: node.name ?? "Untitled Zone",
        color: node.color ?? node.metadata.accentColor,
        visible: node.visible ?? true,
        polygon: node.polygon as [number, number][],
        meta: node.metadata,
      });
    }
  }
  return result;
}

export function updateStageZone(
  id: AnyNodeId,
  patch: Partial<StagePlotMeta> & { name?: string }
): void {
  const state = useScene.getState();
  const node = state.nodes[id];
  if (!node || node.type !== "zone" || !isStagePlotMeta(node.metadata)) return;

  const current = node.metadata;
  const nextMeta: StagePlotMeta = {
    ...current,
    ...patch,
    center: patch.center ?? current.center,
  };

  // Clamp center within venue bounds
  nextMeta.center = [
    Number(Math.max(VENUE_BOUNDS.minX, Math.min(VENUE_BOUNDS.maxX, nextMeta.center[0])).toFixed(2)),
    Number(Math.max(VENUE_BOUNDS.minZ, Math.min(VENUE_BOUNDS.maxZ, nextMeta.center[1])).toFixed(2)),
  ];
  nextMeta.width = Number(Math.max(0.4, Math.min(11.5, nextMeta.width)).toFixed(2));
  nextMeta.depth = Number(Math.max(0.35, Math.min(13.0, nextMeta.depth)).toFixed(2));
  nextMeta.height = Number(Math.max(0.03, Math.min(4.0, nextMeta.height)).toFixed(2));
  nextMeta.elevation = Number(Math.max(0, Math.min(4.0, nextMeta.elevation)).toFixed(2));

  const polygon = rectPolygon(
    nextMeta.center[0],
    nextMeta.center[1],
    nextMeta.width,
    nextMeta.depth,
    nextMeta.rotationDeg
  );

  state.updateNode(id, {
    ...(patch.name !== undefined ? { name: patch.name } : {}),
    polygon,
    metadata: nextMeta as unknown as Record<string, unknown>,
  } as Partial<AnyNode>);
}

export function serializeStagePlot(): string {
  const { nodes, rootNodeIds } = useScene.getState();
  const payload: PascalStageScenePayload = {
    format: "pascal-stage-plot/v1",
    venueName: "Small Austin Club",
    exportedAt: new Date().toISOString(),
    rootNodeIds,
    nodes,
  };
  return JSON.stringify(payload, null, 2);
}

export function deserializeStagePlot(rawJson: string): {
  ok: true;
  zoneCount: number;
} | {
  ok: false;
  error: string;
} {
  try {
    const parsed = JSON.parse(rawJson) as Partial<PascalStageScenePayload>;
    if (!parsed || typeof parsed !== "object" || !parsed.nodes || !Array.isArray(parsed.rootNodeIds)) {
      return { ok: false, error: "Invalid file format: missing Pascal scene nodes or rootNodeIds." };
    }

    const validatedNodes: Record<AnyNodeId, AnyNode> = {};
    let zoneCount = 0;

    for (const [id, rawNode] of Object.entries(parsed.nodes)) {
      if (!rawNode || typeof rawNode !== "object" || !("type" in rawNode)) continue;
      const t = (rawNode as { type: string }).type;
      let node: AnyNode;
      if (t === "site") node = SiteNode.parse(rawNode);
      else if (t === "building") node = BuildingNode.parse(rawNode);
      else if (t === "level") node = LevelNode.parse(rawNode);
      else if (t === "wall") node = WallNode.parse(rawNode);
      else if (t === "slab") node = SlabNode.parse(rawNode);
      else if (t === "zone") {
        node = ZoneNode.parse(rawNode);
        if (isStagePlotMeta(node.metadata)) zoneCount++;
      } else {
        node = rawNode as AnyNode;
      }
      validatedNodes[id as AnyNodeId] = node;
    }

    if (zoneCount === 0) {
      return { ok: false, error: "No valid stage-plot zones found in JSON." };
    }

    useScene.getState().setScene(validatedNodes, parsed.rootNodeIds as AnyNodeId[]);
    return { ok: true, zoneCount };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to parse JSON.",
    };
  }
}
