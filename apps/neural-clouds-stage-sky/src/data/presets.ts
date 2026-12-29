export type PresetId = "golden-hour" | "austin-night" | "storm" | "neon";
export type QualityId = "performance" | "balanced" | "crisp";

export type Vec3 = [number, number, number];

export interface StagePreset {
  id: PresetId;
  name: string;
  shortLabel: string;
  hotkey: string;
  tagline: string;
  /** Sun azimuth in degrees (0 = +Z) */
  sunAzimuth: number;
  /** Sun elevation in degrees (above horizon) */
  sunElevation: number;
  /** Cloud optical density multiplier */
  density: number;
  /** Post-process solar bloom warmth (0..1) */
  warmth: number;
  /** Dusk/horizon blend (0..1) */
  dusk: number;
  /** Overall exposure multiplier */
  exposure: number;
  /** Direct sun beam color */
  sunColor: Vec3;
  /** Neural scattered sunlight color (bounce.x) */
  scatteredSun: Vec3;
  /** Neural scattered diffuse sky light (bounce.y) */
  scatteredSky: Vec3;
  /** Ambient base inside deep shadow */
  ambient: Vec3;
  /** Sky zenith color */
  skyTop: Vec3;
  /** Sky mid-altitude color */
  skyMid: Vec3;
  /** Sky horizon airlight color */
  skyHorizon: Vec3;
  /** Below-horizon haze color */
  skyLower: Vec3;
  /** Sun halo / forward-scatter glow color */
  sunGlow: Vec3;
  /** Accent hex for UI pill */
  swatchHex: string;
}

export interface QualityPreset {
  id: QualityId;
  label: string;
  renderScale: number;
  stepScale: number;
  sunLayers: number;
  description: string;
}

export const QUALITY_PRESETS: Record<QualityId, QualityPreset> = {
  performance: {
    id: "performance",
    label: "Performance (0.5×)",
    renderScale: 0.5,
    stepScale: 1.15,
    sunLayers: 20,
    description: "Fastest framerate for laptops & projectors",
  },
  balanced: {
    id: "balanced",
    label: "Balanced (0.75×)",
    renderScale: 0.75,
    stepScale: 0.85,
    sunLayers: 24,
    description: "Sharp clouds with smooth stage motion",
  },
  crisp: {
    id: "crisp",
    label: "Crisp (1.0×)",
    renderScale: 1.0,
    stepScale: 0.65,
    sunLayers: 32,
    description: "Full native resolution volumetric detail",
  },
};

export const STAGE_PRESETS: StagePreset[] = [
  {
    id: "golden-hour",
    name: "Golden Hour",
    shortLabel: "Golden Hour",
    hotkey: "1",
    tagline: "Low Hill Country sun, warm amber silver linings",
    sunAzimuth: 18,
    sunElevation: 12,
    density: 1.05,
    warmth: 0.92,
    dusk: 0.85,
    exposure: 1.08,
    sunColor: [1.55, 0.88, 0.42],
    scatteredSun: [1.25, 0.68, 0.34],
    scatteredSky: [0.68, 0.62, 0.82],
    ambient: [0.055, 0.038, 0.055],
    skyTop: [0.11, 0.17, 0.36],
    skyMid: [0.36, 0.33, 0.48],
    skyHorizon: [0.96, 0.58, 0.34],
    skyLower: [0.32, 0.24, 0.26],
    sunGlow: [1.0, 0.62, 0.24],
    swatchHex: "#f59e0b",
  },
  {
    id: "austin-night",
    name: "Austin Night",
    shortLabel: "Austin Night",
    hotkey: "2",
    tagline: "Moonlit cobalt towers over warm downtown haze",
    sunAzimuth: -38,
    sunElevation: 24,
    density: 0.95,
    warmth: 0.22,
    dusk: 0.72,
    exposure: 0.95,
    sunColor: [0.58, 0.74, 1.18],
    scatteredSun: [0.42, 0.58, 1.02],
    scatteredSky: [0.24, 0.34, 0.64],
    ambient: [0.022, 0.032, 0.072],
    skyTop: [0.02, 0.035, 0.11],
    skyMid: [0.06, 0.11, 0.25],
    skyHorizon: [0.38, 0.24, 0.28],
    skyLower: [0.08, 0.07, 0.14],
    sunGlow: [0.52, 0.68, 1.0],
    swatchHex: "#60a5fa",
  },
  {
    id: "storm",
    name: "Storm",
    shortLabel: "Storm",
    hotkey: "3",
    tagline: "Dense towering thunderheads & cool silver breaks",
    sunAzimuth: 52,
    sunElevation: 28,
    density: 1.55,
    warmth: 0.15,
    dusk: 0.55,
    exposure: 0.92,
    sunColor: [0.92, 0.98, 1.12],
    scatteredSun: [0.68, 0.78, 0.94],
    scatteredSky: [0.36, 0.44, 0.56],
    ambient: [0.03, 0.04, 0.055],
    skyTop: [0.05, 0.08, 0.13],
    skyMid: [0.14, 0.19, 0.26],
    skyHorizon: [0.34, 0.40, 0.48],
    skyLower: [0.10, 0.13, 0.18],
    sunGlow: [0.74, 0.86, 1.0],
    swatchHex: "#94a3b8",
  },
  {
    id: "neon",
    name: "Neon",
    shortLabel: "Neon",
    hotkey: "4",
    tagline: "Stage-wash magenta & electric cyan bounce light",
    sunAzimuth: -16,
    sunElevation: 16,
    density: 1.18,
    warmth: 0.65,
    dusk: 0.9,
    exposure: 1.12,
    sunColor: [1.55, 0.34, 0.96],
    scatteredSun: [1.28, 0.30, 0.92],
    scatteredSky: [0.18, 0.86, 1.08],
    ambient: [0.055, 0.025, 0.095],
    skyTop: [0.05, 0.03, 0.18],
    skyMid: [0.16, 0.08, 0.34],
    skyHorizon: [0.78, 0.22, 0.58],
    skyLower: [0.09, 0.16, 0.28],
    sunGlow: [1.0, 0.32, 0.78],
    swatchHex: "#ec4899",
  },
];

export function getPresetById(id: PresetId): StagePreset {
  return STAGE_PRESETS.find((p) => p.id === id) ?? STAGE_PRESETS[0];
}

export function sunDirectionFromAngles(azimuthDeg: number, elevationDeg: number): Vec3 {
  const az = (azimuthDeg * Math.PI) / 180;
  const el = (elevationDeg * Math.PI) / 180;
  const cosEl = Math.cos(el);
  return [Math.sin(az) * cosEl, Math.max(0.05, Math.sin(el)), Math.cos(az) * cosEl];
}

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpVec3(a: Vec3, b: Vec3, t: number): Vec3 {
  return [lerpNum(a[0], b[0], t), lerpNum(a[1], b[1], t), lerpNum(a[2], b[2], t)];
}

export function lerpPreset(a: StagePreset, b: StagePreset, rawT: number): StagePreset {
  const t = Math.max(0, Math.min(1, rawT));
  return {
    ...b,
    id: t < 0.5 ? a.id : b.id,
    name: t < 0.5 ? a.name : b.name,
    shortLabel: t < 0.5 ? a.shortLabel : b.shortLabel,
    sunAzimuth: lerpNum(a.sunAzimuth, b.sunAzimuth, t),
    sunElevation: lerpNum(a.sunElevation, b.sunElevation, t),
    density: lerpNum(a.density, b.density, t),
    warmth: lerpNum(a.warmth, b.warmth, t),
    dusk: lerpNum(a.dusk, b.dusk, t),
    exposure: lerpNum(a.exposure, b.exposure, t),
    sunColor: lerpVec3(a.sunColor, b.sunColor, t),
    scatteredSun: lerpVec3(a.scatteredSun, b.scatteredSun, t),
    scatteredSky: lerpVec3(a.scatteredSky, b.scatteredSky, t),
    ambient: lerpVec3(a.ambient, b.ambient, t),
    skyTop: lerpVec3(a.skyTop, b.skyTop, t),
    skyMid: lerpVec3(a.skyMid, b.skyMid, t),
    skyHorizon: lerpVec3(a.skyHorizon, b.skyHorizon, t),
    skyLower: lerpVec3(a.skyLower, b.skyLower, t),
    sunGlow: lerpVec3(a.sunGlow, b.sunGlow, t),
  };
}
