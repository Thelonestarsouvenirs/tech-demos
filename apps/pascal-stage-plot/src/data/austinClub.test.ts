import { describe, expect, test } from "bun:test";
import { useScene } from "@pascal-app/core";
import {
  createAustinClubScene,
  deserializeStagePlot,
  extractStageZones,
  loadAustinClubIntoStore,
  rectPolygon,
  serializeStagePlot,
  updateStageZone,
} from "./austinClub";

describe("Austin Club Pascal Scene Graph", () => {
  test("creates a valid @pascal-app/core venue scene with all 3 production layers", () => {
    const { nodes, rootNodeIds } = createAustinClubScene();
    expect(rootNodeIds).toHaveLength(1);
    const zones = extractStageZones(nodes);
    expect(zones.length).toBeGreaterThanOrEqual(11);

    const layers = new Set(zones.map((z) => z.meta.layer));
    expect(layers.has("stage")).toBe(true);
    expect(layers.has("audio")).toBe(true);
    expect(layers.has("lighting")).toBe(true);
  });

  test("updating a stage zone updates both Pascal polygon and metadata in useScene", () => {
    loadAustinClubIntoStore();
    const before = extractStageZones(useScene.getState().nodes).find(
      (z) => z.id === "zone_drum_riser"
    );
    expect(before).toBeDefined();

    updateStageZone("zone_drum_riser" as any, {
      center: [1.5, -4.8],
      rotationDeg: 15,
      notes: "Moved slightly stage-right for horn section.",
    });

    const after = extractStageZones(useScene.getState().nodes).find(
      (z) => z.id === "zone_drum_riser"
    );
    expect(after?.meta.center).toEqual([1.5, -4.8]);
    expect(after?.meta.rotationDeg).toBe(15);
    expect(after?.meta.notes).toContain("horn section");
    expect(after?.polygon).toEqual(rectPolygon(1.5, -4.8, 2.5, 2.0, 15));
  });

  test("round-trips full Pascal scene graph via JSON export/import", () => {
    loadAustinClubIntoStore();
    updateStageZone("zone_foh_booth" as any, { center: [1.2, 5.2] });
    const json = serializeStagePlot();

    // Reset and re-import
    loadAustinClubIntoStore();
    const result = deserializeStagePlot(json);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.zoneCount).toBeGreaterThanOrEqual(11);
    }

    const foh = extractStageZones(useScene.getState().nodes).find(
      (z) => z.id === "zone_foh_booth"
    );
    expect(foh?.meta.center).toEqual([1.2, 5.2]);
  });
});
