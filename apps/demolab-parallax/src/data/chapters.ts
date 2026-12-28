export type DepthPlaneId = "scene" | "mid" | "near";

export interface LayerSpec {
  id: DepthPlaneId;
  label: string;
  src: string;
  speedScroll: number;
  speedPointer: number;
  zIndex: number;
  description: string;
}

export interface ChapterSpec {
  id: string;
  index: number;
  numberLabel: string;
  timeStamp: string;
  venueLine: string;
  kicker: string;
  title: string;
  body: string;
  startP: number;
  endP: number;
  /** Scroll range where this chapter wipes in over the previous one */
  wipeIn?: { start: number; end: number; direction: "up" | "left" | "right" };
  copyAlign: "cover-left" | "right" | "left" | "center";
  accentHex: string;
  headlineHex: string;
  bodyHex: string;
  pocketBgHex: string;
  layers: LayerSpec[];
}

export const CHAPTERS: ChapterSpec[] = [
  {
    id: "skyline",
    index: 0,
    numberLabel: "01",
    timeStamp: "7:45 PM · DUSK",
    venueLine: "CONGRESS AVE & SIXTH ST · AUSTIN, TX",
    kicker: "CHAPTER 01 · TWILIGHT ARRIVAL",
    title: "Austin Skyline at Dusk",
    body: "The sun drops behind the Hill Country, Congress Avenue bats spill into the burnt-orange sky, and Sixth Street neon flickers awake before the van pulls up to the curb.",
    startP: 0.0,
    endP: 0.25,
    copyAlign: "cover-left",
    accentHex: "#fbbf24",
    headlineHex: "#fff7ed",
    bodyHex: "#f3e8d8",
    pocketBgHex: "#120c18",
    layers: [
      {
        id: "scene",
        label: "z-scene · Skyline & Dusk",
        src: "./layers/s1-scene.svg",
        speedScroll: 1.0,
        speedPointer: 8,
        zIndex: 10,
        description: "Lady Bird Lake, Frost Bank Tower, twilight sunset gradient",
      },
      {
        id: "mid",
        label: "z-mid · Bridge & Bats",
        src: "./layers/s1-mid.svg",
        speedScroll: 1.85,
        speedPointer: -18,
        zIndex: 30,
        description: "Congress Ave bridge arches, warm streetlamps, sweeping bat ribbon",
      },
      {
        id: "near",
        label: "z-near · Sixth St Marquee",
        src: "./layers/s1-near.svg",
        speedScroll: 2.9,
        speedPointer: -36,
        zIndex: 40,
        description: "Brick balcony corner, neon LIVE MUSIC sign, guitar headstock overlapping cover type",
      },
    ],
  },
  {
    id: "load-in",
    index: 1,
    numberLabel: "02",
    timeStamp: "8:30 PM · SOUNDCHECK",
    venueLine: "SPEAKEASY STAGE · BACKLINE & MIX",
    kicker: "CHAPTER 02 · LOAD-IN & SOUNDCHECK",
    title: "Brick Walls & Warm Tubes",
    body: "Flight cases snap open under Edison bulbs. Tube amps warm up on the hardwood riser, XLR snakes uncoil across the lip of the stage, and the first snare crack tests the room.",
    startP: 0.25,
    endP: 0.50,
    wipeIn: { start: 0.21, end: 0.29, direction: "up" },
    copyAlign: "right",
    accentHex: "#f59e0b",
    headlineHex: "#fff7ed",
    bodyHex: "#ede0cf",
    pocketBgHex: "#100a09",
    layers: [
      {
        id: "scene",
        label: "z-scene · Brick Club Interior",
        src: "./layers/s2-scene.svg",
        speedScroll: 1.0,
        speedPointer: 8,
        zIndex: 10,
        description: "Exposed brick wall, Edison string bulbs, acoustic stage curtain",
      },
      {
        id: "mid",
        label: "z-mid · Amps, Drums & Cases",
        src: "./layers/s2-mid.svg",
        speedScroll: 1.8,
        speedPointer: -16,
        zIndex: 30,
        description: "4x12 guitar stack, Lonestar kick drum, road cases, digital mixer glow",
      },
      {
        id: "near",
        label: "z-near · Cables & Boom Mic",
        src: "./layers/s2-near.svg",
        speedScroll: 2.8,
        speedPointer: -32,
        zIndex: 40,
        description: "Coiled XLR stage snake, boom mic stand, guitar body in near foreground",
      },
    ],
  },
  {
    id: "stage-lights",
    index: 2,
    numberLabel: "03",
    timeStamp: "10:15 PM · DOWNBEAT",
    venueLine: "MAIN ROOM · FULL HOUSE",
    kicker: "CHAPTER 03 · STAGE LIGHTS & FIRST CHORD",
    title: "Sweeping Beams, First Chord",
    body: "The house lights kill to black. Overhead amber and crimson beams cut through stage haze, vacuum tubes saturate, and the opening power chord locks the whole room in.",
    startP: 0.50,
    endP: 0.75,
    wipeIn: { start: 0.46, end: 0.54, direction: "left" },
    copyAlign: "left",
    accentHex: "#fb7185",
    headlineHex: "#fff7ed",
    bodyHex: "#f2e5d8",
    pocketBgHex: "#0b0710",
    layers: [
      {
        id: "scene",
        label: "z-scene · Truss & Spotlights",
        src: "./layers/s3-scene.svg",
        speedScroll: 1.0,
        speedPointer: 10,
        zIndex: 10,
        description: "Overhead lighting truss, volumetric amber/crimson/cobalt light cones",
      },
      {
        id: "mid",
        label: "z-mid · Backlit Band",
        src: "./layers/s3-mid.svg",
        speedScroll: 1.9,
        speedPointer: -20,
        zIndex: 30,
        description: "Rim-lit silhouettes of lead singer/guitarist, drummer, and bassist",
      },
      {
        id: "near",
        label: "z-near · Wedges & Pedalboard",
        src: "./layers/s3-near.svg",
        speedScroll: 2.95,
        speedPointer: -34,
        zIndex: 40,
        description: "Stage monitor wedges and glowing emerald/amber/red pedalboard LEDs",
      },
    ],
  },
  {
    id: "encore",
    index: 3,
    numberLabel: "04",
    timeStamp: "12:40 AM · ENCORE",
    venueLine: "THE LONESTAR SOUVENIRS · AUSTIN, TX",
    kicker: "CHAPTER 04 · THE CROWD & ENCORE",
    title: "Hands Up for One More",
    body: "Every chorus comes back louder from the floor. Warm gold and crimson wash over raised hands, guitars ring out into the rafters, and nobody is ready for the lights to come up.",
    startP: 0.75,
    endP: 1.0,
    wipeIn: { start: 0.71, end: 0.79, direction: "up" },
    copyAlign: "center",
    accentHex: "#fbbf24",
    headlineHex: "#fff7ed",
    bodyHex: "#f5eadc",
    pocketBgHex: "#14080d",
    layers: [
      {
        id: "scene",
        label: "z-scene · Encore Stage Wash",
        src: "./layers/s4-scene.svg",
        speedScroll: 1.0,
        speedPointer: 8,
        zIndex: 10,
        description: "Radiant gold-and-crimson club wash with floating ceiling bokeh orbs",
      },
      {
        id: "mid",
        label: "z-mid · Packed Dancefloor",
        src: "./layers/s4-mid.svg",
        speedScroll: 1.85,
        speedPointer: -18,
        zIndex: 30,
        description: "Dense Austin crowd silhouettes, raised arms, glowing phone lights",
      },
      {
        id: "near",
        label: "z-near · Front-Row Silhouettes",
        src: "./layers/s4-near.svg",
        speedScroll: 2.85,
        speedPointer: -36,
        zIndex: 40,
        description: "Close rim-lit foreground hands and warm golden dust motes",
      },
    ],
  },
];
