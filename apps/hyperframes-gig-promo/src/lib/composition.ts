// Generates a self-contained HyperFrames composition (index.html) for a gig promo.
// Format follows @hyperframes/core docs/quickstart-template.html:
//  - <meta data-composition-id> identifies the composition
//  - timed elements use class="clip" + data-start / data-duration / data-track-index
//  - a paused GSAP timeline is registered on window.__timelines[compositionId]

export const COMPOSITION_ID = "gig-promo";
export const DURATION = 12;

export type ThemeId = "speakeasy-gold" | "neon-honky-tonk" | "electric-poster";
export type AspectId = "9:16" | "1:1" | "16:9";

export interface GigDetails {
  bandName: string;
  venue: string;
  city: string;
  dateTime: string;
  lineup: string;
  tagline: string;
}

export interface ThemeInfo {
  id: ThemeId;
  name: string;
  description: string;
}

export interface AspectInfo {
  id: AspectId;
  name: string;
  width: number;
  height: number;
}

export const THEMES: ThemeInfo[] = [
  { id: "speakeasy-gold", name: "Speakeasy Gold", description: "Art-deco gold on black velvet" },
  { id: "neon-honky-tonk", name: "Neon Honky-Tonk", description: "Glowing neon tubes on a brick-dark night" },
  { id: "electric-poster", name: "Electric Poster", description: "Bold gig-poster type, loud color blocks" },
];

export const ASPECTS: AspectInfo[] = [
  { id: "9:16", name: "9:16 Reel", width: 1080, height: 1920 },
  { id: "1:1", name: "1:1 Square", width: 1080, height: 1080 },
  { id: "16:9", name: "16:9 Stage", width: 1920, height: 1080 },
];

export const DEFAULT_DETAILS: GigDetails = {
  bandName: "The Lonestar Souvenirs",
  venue: "Speakeasy",
  city: "Austin, TX",
  dateTime: "Saturday, Dec 26 · 9:00 PM",
  lineup: "High-Energy Rock & Live Band Karaoke",
  tagline: "No Cover Before 10 · Come Loud",
};

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function getAspect(id: AspectId): AspectInfo {
  return ASPECTS.find((a) => a.id === id) ?? ASPECTS[0];
}

/** Split a band name so the last word can be styled as an accent line. */
function splitBandName(name: string): { lead: string; tail: string } {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length <= 1) return { lead: "", tail: words[0] ?? "" };
  return { lead: words.slice(0, -1).join(" "), tail: words[words.length - 1] };
}

const FONT_LINKS = `<link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Monoton&family=Oswald:wght@400;600;700&family=Playfair+Display:ital,wght@0,700;0,900;1,700&family=Rye&family=Cinzel:wght@600;800&display=swap" rel="stylesheet" />`;

const BASE_CSS = `
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: var(--w); height: var(--h); overflow: hidden; }
      #stage { position: relative; width: var(--w); height: var(--h); overflow: hidden; }
      .clip { position: absolute; inset: 0; visibility: hidden; }
      .scene { display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: calc(var(--u) * 8); }
      .bg-layer { position: absolute; inset: 0; }
`;

function themeCss(theme: ThemeId): string {
  switch (theme) {
    case "speakeasy-gold":
      return `
      body { background: #0b0906; color: #f4e3b2; font-family: 'Cinzel', serif; }
      .bg-base { background: radial-gradient(ellipse at 50% 35%, #2a1f10 0%, #120d07 45%, #050403 100%); }
      .bg-rays { background: repeating-conic-gradient(from 0deg at 50% 50%, rgba(212,175,55,0.10) 0deg 6deg, transparent 6deg 18deg); transform: scale(1.6); }
      .bg-grain { background-image: radial-gradient(rgba(255,220,140,0.10) 1px, transparent 1.5px); background-size: calc(var(--u) * 3) calc(var(--u) * 3); opacity: .6; }
      .frame { position: absolute; inset: calc(var(--u) * 4); border: calc(var(--u) * .35) solid #c9a24a; }
      .frame::after { content: ''; position: absolute; inset: calc(var(--u) * 1.2); border: calc(var(--u) * .12) solid rgba(201,162,74,.7); }
      .corner { position: absolute; width: calc(var(--u) * 9); height: calc(var(--u) * 9); border: calc(var(--u) * .35) solid #f1d58a; }
      .corner.tl { top: calc(var(--u) * 2.4); left: calc(var(--u) * 2.4); border-right: 0; border-bottom: 0; }
      .corner.tr { top: calc(var(--u) * 2.4); right: calc(var(--u) * 2.4); border-left: 0; border-bottom: 0; }
      .corner.bl { bottom: calc(var(--u) * 2.4); left: calc(var(--u) * 2.4); border-right: 0; border-top: 0; }
      .corner.br { bottom: calc(var(--u) * 2.4); right: calc(var(--u) * 2.4); border-left: 0; border-top: 0; }
      .kicker { font-family: 'Cinzel', serif; font-weight: 600; letter-spacing: .55em; font-size: calc(var(--u) * 3.2); color: #d8b45c; text-transform: uppercase; padding-left: .55em; }
      .band-lead { font-family: 'Playfair Display', serif; font-style: italic; font-weight: 700; font-size: calc(var(--u) * 7.5); color: #f7e7b4; line-height: 1; }
      .band-tail { font-family: 'Playfair Display', serif; font-weight: 900; font-size: calc(var(--u) * 15); line-height: .95; text-transform: uppercase; letter-spacing: .02em;
        background: linear-gradient(180deg, #fff3c4 0%, #e2be63 40%, #a87a22 60%, #f3da8c 100%); -webkit-background-clip: text; background-clip: text; color: transparent; }
      .rule { display: flex; align-items: center; gap: calc(var(--u) * 2); margin: calc(var(--u) * 3.5) 0; width: 70%; }
      .rule span { flex: 1; height: calc(var(--u) * .25); background: linear-gradient(90deg, transparent, #d8b45c, transparent); }
      .rule i { width: calc(var(--u) * 2.2); height: calc(var(--u) * 2.2); transform: rotate(45deg); border: calc(var(--u) * .3) solid #d8b45c; }
      .venue { font-family: 'Playfair Display', serif; font-weight: 900; font-size: calc(var(--u) * 16); line-height: 1; color: #f6e3a1; text-shadow: 0 calc(var(--u) * .4) 0 #5a3f10, 0 0 calc(var(--u) * 4) rgba(216,180,92,.45); }
      .city { font-family: 'Cinzel', serif; font-weight: 600; letter-spacing: .4em; font-size: calc(var(--u) * 4); color: #e8cf8a; text-transform: uppercase; padding-left: .4em; margin-top: calc(var(--u) * 2); }
      .datetime { font-family: 'Playfair Display', serif; font-style: italic; font-size: calc(var(--u) * 6); color: #fff4cf; margin-top: calc(var(--u) * 4); }
      .lineup { font-family: 'Playfair Display', serif; font-weight: 700; font-size: calc(var(--u) * 7.2); line-height: 1.15; color: #f7e7b4; max-width: 85%; }
      .tagline { margin-top: calc(var(--u) * 4); font-family: 'Cinzel', serif; font-weight: 800; letter-spacing: .25em; font-size: calc(var(--u) * 3.8); text-transform: uppercase; color: #0b0906; background: linear-gradient(180deg, #f3da8c, #c39a3d); padding: calc(var(--u) * 1.6) calc(var(--u) * 3.5); }
      .where { margin-top: calc(var(--u) * 4); display: flex; flex-direction: column; gap: calc(var(--u) * 1); font-family: 'Cinzel', serif; letter-spacing: .3em; font-size: calc(var(--u) * 3); text-transform: uppercase; color: #e8cf8a; }
      .outro-band { font-family: 'Cinzel', serif; letter-spacing: .35em; font-size: calc(var(--u) * 3.2); color: #d8b45c; text-transform: uppercase; margin-bottom: calc(var(--u) * 3); padding-left: .35em; }
      `;
    case "neon-honky-tonk":
      return `
      body { background: #07040d; color: #fff; font-family: 'Oswald', sans-serif; }
      .bg-base { background: radial-gradient(ellipse at 50% 40%, #1d0b2e 0%, #0c0616 55%, #040207 100%); }
      .bg-grid { position: absolute; left: -20%; right: -20%; bottom: 0; height: 42%;
        background-image: linear-gradient(rgba(255,45,170,.35) 2px, transparent 2px), linear-gradient(90deg, rgba(0,240,255,.30) 2px, transparent 2px);
        background-size: calc(var(--u) * 8) calc(var(--u) * 8); transform: perspective(calc(var(--u) * 60)) rotateX(62deg); transform-origin: 50% 100%; }
      .bg-stars { background-image: radial-gradient(rgba(255,255,255,.7) 1.5px, transparent 2px); background-size: calc(var(--u) * 9) calc(var(--u) * 9); opacity: .35; }
      .kicker { font-family: 'Monoton', cursive; font-size: calc(var(--u) * 5.2); color: #fff; letter-spacing: .08em;
        text-shadow: 0 0 calc(var(--u) * .6) #fff, 0 0 calc(var(--u) * 2) #00f0ff, 0 0 calc(var(--u) * 5) #00f0ff, 0 0 calc(var(--u) * 9) #00a2ff; }
      .band-lead { font-family: 'Rye', serif; font-size: calc(var(--u) * 7); color: #ffe8fb; margin-top: calc(var(--u) * 3);
        text-shadow: 0 0 calc(var(--u) * 1.5) #ff2daa, 0 0 calc(var(--u) * 4) #ff2daa; }
      .band-tail { font-family: 'Rye', serif; font-size: calc(var(--u) * 14); line-height: 1.05; color: #fff; text-transform: uppercase;
        text-shadow: 0 0 calc(var(--u) * .5) #fff, 0 0 calc(var(--u) * 2) #ff2daa, 0 0 calc(var(--u) * 5) #ff2daa, 0 0 calc(var(--u) * 10) #c4007a; }
      .rule { width: 60%; height: calc(var(--u) * .5); margin: calc(var(--u) * 3.5) 0; background: #00f0ff; box-shadow: 0 0 calc(var(--u) * 2) #00f0ff, 0 0 calc(var(--u) * 5) #00f0ff; border-radius: 99px; }
      .rule span, .rule i { display: none; }
      .venue { font-family: 'Monoton', cursive; font-size: calc(var(--u) * 13); line-height: 1.1; color: #fff;
        text-shadow: 0 0 calc(var(--u) * .6) #fff, 0 0 calc(var(--u) * 2.5) #ffb300, 0 0 calc(var(--u) * 6) #ff7b00, 0 0 calc(var(--u) * 11) #ff3c00; }
      .city { font-family: 'Oswald', sans-serif; font-weight: 600; letter-spacing: .35em; font-size: calc(var(--u) * 4.4); text-transform: uppercase; color: #d8feff; margin-top: calc(var(--u) * 3); padding-left: .35em;
        text-shadow: 0 0 calc(var(--u) * 1.5) #00f0ff, 0 0 calc(var(--u) * 4) #00f0ff; }
      .datetime { margin-top: calc(var(--u) * 4); font-family: 'Oswald', sans-serif; font-weight: 700; font-size: calc(var(--u) * 6); text-transform: uppercase; letter-spacing: .06em; color: #fff;
        border: calc(var(--u) * .35) solid #ff2daa; border-radius: calc(var(--u) * 2); padding: calc(var(--u) * 1.4) calc(var(--u) * 3.5);
        box-shadow: 0 0 calc(var(--u) * 2) #ff2daa, inset 0 0 calc(var(--u) * 2) #ff2daa; text-shadow: 0 0 calc(var(--u) * 1.2) #ff2daa; }
      .lineup { font-family: 'Rye', serif; font-size: calc(var(--u) * 7); line-height: 1.25; color: #fff; max-width: 86%;
        text-shadow: 0 0 calc(var(--u) * 1.5) #00f0ff, 0 0 calc(var(--u) * 4.5) #0090ff; }
      .tagline { margin-top: calc(var(--u) * 4.5); font-family: 'Monoton', cursive; font-size: calc(var(--u) * 4.6); color: #fff;
        text-shadow: 0 0 calc(var(--u) * .5) #fff, 0 0 calc(var(--u) * 2) #ff2daa, 0 0 calc(var(--u) * 6) #ff2daa; }
      .where { margin-top: calc(var(--u) * 4.5); display: flex; flex-direction: column; gap: calc(var(--u) * 1.2); font-family: 'Oswald', sans-serif; font-weight: 600; letter-spacing: .3em; font-size: calc(var(--u) * 3.6); text-transform: uppercase; color: #d8feff; text-shadow: 0 0 calc(var(--u) * 1.5) #00f0ff; }
      .outro-band { font-family: 'Oswald', sans-serif; font-weight: 600; letter-spacing: .4em; font-size: calc(var(--u) * 3.4); text-transform: uppercase; color: #ffe27a; margin-bottom: calc(var(--u) * 3.5); padding-left: .4em; text-shadow: 0 0 calc(var(--u) * 1.5) #ffb300; }
      `;
    case "electric-poster":
      return `
      body { background: #ffe600; color: #0a0a0a; font-family: 'Bebas Neue', Impact, sans-serif; }
      .bg-base { background: #ffe600; }
      .bg-stripes { background: repeating-linear-gradient(-45deg, rgba(10,10,10,.08) 0 calc(var(--u) * 3), transparent calc(var(--u) * 3) calc(var(--u) * 9)); }
      .bg-block { position: absolute; left: -10%; right: -10%; top: 50%; height: 34%; background: #ff2e2e; transform: translateY(-50%) rotate(-6deg); }
      .bg-block2 { position: absolute; left: -10%; right: -10%; bottom: -8%; height: 16%; background: #0a0a0a; transform: rotate(3deg); }
      .kicker { font-family: 'Bebas Neue', sans-serif; font-size: calc(var(--u) * 6); letter-spacing: .3em; background: #0a0a0a; color: #ffe600; padding: calc(var(--u) * .6) calc(var(--u) * 2.5) calc(var(--u) * .2) calc(var(--u) * 2.8); transform: rotate(-2deg); }
      .band-lead { font-family: 'Oswald', sans-serif; font-weight: 700; text-transform: uppercase; font-size: calc(var(--u) * 7); letter-spacing: .12em; margin-top: calc(var(--u) * 4); }
      .band-tail { font-family: 'Bebas Neue', sans-serif; font-size: calc(var(--u) * 30); line-height: .82; text-transform: uppercase; letter-spacing: .01em; color: #0a0a0a; -webkit-text-stroke: 0; }
      .rule { width: 40%; height: calc(var(--u) * 1.2); background: #0a0a0a; margin: calc(var(--u) * 3) 0; }
      .rule span, .rule i { display: none; }
      .venue { font-family: 'Bebas Neue', sans-serif; font-size: calc(var(--u) * 28); line-height: .85; color: #fff; text-transform: uppercase; text-shadow: calc(var(--u) * .8) calc(var(--u) * .8) 0 #0a0a0a; }
      .city { font-family: 'Bebas Neue', sans-serif; font-size: calc(var(--u) * 8); letter-spacing: .25em; color: #ffe600; background: #0a0a0a; padding: calc(var(--u) * .6) calc(var(--u) * 2.5) calc(var(--u) * .1) calc(var(--u) * 2.8); margin-top: calc(var(--u) * 3); text-transform: uppercase; transform: rotate(1.5deg); }
      .datetime { margin-top: calc(var(--u) * 5); font-family: 'Bebas Neue', sans-serif; font-size: calc(var(--u) * 9); letter-spacing: .04em; color: #0a0a0a; text-transform: uppercase; }
      .lineup { font-family: 'Bebas Neue', sans-serif; font-size: calc(var(--u) * 13); line-height: .95; text-transform: uppercase; max-width: 88%; color: #0a0a0a; }
      .tagline { margin-top: calc(var(--u) * 4); font-family: 'Bebas Neue', sans-serif; font-size: calc(var(--u) * 7); letter-spacing: .08em; text-transform: uppercase; color: #ffe600; background: #ff2e2e; padding: calc(var(--u) * 1) calc(var(--u) * 3) calc(var(--u) * .3); transform: rotate(-1.5deg); box-shadow: calc(var(--u) * .8) calc(var(--u) * .8) 0 #0a0a0a; }
      .where { margin-top: calc(var(--u) * 4); display: flex; flex-direction: column; align-items: center; gap: calc(var(--u) * .4); background: #0a0a0a; color: #ffe600; padding: calc(var(--u) * 1.6) calc(var(--u) * 3.5) calc(var(--u) * 1); font-family: 'Bebas Neue', sans-serif; font-size: calc(var(--u) * 6.5); letter-spacing: .12em; text-transform: uppercase; transform: rotate(1.5deg); }
      .outro-band { font-family: 'Oswald', sans-serif; font-weight: 700; letter-spacing: .3em; font-size: calc(var(--u) * 3.8); text-transform: uppercase; margin-bottom: calc(var(--u) * 3); }
      `;
  }
}

function aspectCss(aspect: AspectId): string {
  // Landscape has less vertical room; tighten type a little.
  if (aspect === "16:9") {
    return `
      .band-tail { font-size: calc(var(--u) * 17) !important; }
      .venue { font-size: calc(var(--u) * 17) !important; }
      .lineup { font-size: calc(var(--u) * 8) !important; }
      .scene { padding: calc(var(--u) * 6) calc(var(--u) * 14); }
    `;
  }
  return "";
}

function backgroundMarkup(theme: ThemeId): string {
  switch (theme) {
    case "speakeasy-gold":
      return `<div class="bg-layer bg-base"></div>
        <div class="bg-layer bg-rays" id="bg-rays"></div>
        <div class="bg-layer bg-grain"></div>
        <div class="frame"></div>
        <div class="corner tl"></div><div class="corner tr"></div><div class="corner bl"></div><div class="corner br"></div>`;
    case "neon-honky-tonk":
      return `<div class="bg-layer bg-base"></div>
        <div class="bg-layer bg-stars" id="bg-stars"></div>
        <div class="bg-grid" id="bg-grid"></div>`;
    case "electric-poster":
      return `<div class="bg-layer bg-base"></div>
        <div class="bg-layer bg-stripes" id="bg-stripes"></div>
        <div class="bg-block" id="bg-block"></div>
        <div class="bg-block2"></div>`;
  }
}

function backgroundTimeline(theme: ThemeId): string {
  switch (theme) {
    case "speakeasy-gold":
      return `tl.fromTo('#bg-rays', { rotation: 0, opacity: .6 }, { rotation: 40, opacity: 1, duration: 12, ease: 'none' }, 0);`;
    case "neon-honky-tonk":
      return `tl.fromTo('#bg-grid', { backgroundPosition: '0px 0px' }, { backgroundPosition: '0px 240px', duration: 12, ease: 'none' }, 0);
      tl.fromTo('#bg-stars', { opacity: .2 }, { opacity: .5, duration: 1.5, yoyo: true, repeat: 7, ease: 'sine.inOut' }, 0);`;
    case "electric-poster":
      return `tl.fromTo('#bg-stripes', { backgroundPosition: '0px 0px' }, { backgroundPosition: '260px 0px', duration: 12, ease: 'none' }, 0);
      tl.fromTo('#bg-block', { xPercent: -6 }, { xPercent: 6, duration: 12, ease: 'none' }, 0);`;
  }
}

export function generateCompositionHtml(
  details: GigDetails,
  theme: ThemeId = "speakeasy-gold",
  aspect: AspectId = "9:16",
): string {
  const { width, height } = getAspect(aspect);
  const unit = Math.min(width, height) / 100; // 1% of the short side
  const e = escapeHtml;
  const band = splitBandName(details.bandName);
  const themeName = THEMES.find((t) => t.id === theme)?.name ?? theme;

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${width}, height=${height}" />
    <meta data-composition-id="${COMPOSITION_ID}" data-width="${width}" data-height="${height}" data-duration="${DURATION}" />
    <meta name="generator" content="Gig Promo Studio · HyperFrames · ${e(themeName)}" />
    <title>${e(details.bandName)} at ${e(details.venue)} — Gig Promo</title>
    ${FONT_LINKS}
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js"></script>
    <style>
      :root { --w: ${width}px; --h: ${height}px; --u: ${unit}px; }${BASE_CSS}${themeCss(theme)}${aspectCss(aspect)}
    </style>
  </head>
  <body>
    <div id="stage" data-composition-id="${COMPOSITION_ID}" data-width="${width}" data-height="${height}">
      <!-- Background: full duration, track 0 -->
      <div id="bg" class="clip" data-start="0" data-duration="${DURATION}" data-track-index="0">
        ${backgroundMarkup(theme)}
      </div>

      <!-- Scene 1 — intro hook (0s–4.4s) -->
      <div id="scene-intro" class="clip scene" data-start="0" data-duration="4.4" data-track-index="1">
        <div class="kicker" id="intro-kicker">Live in Concert</div>
        ${band.lead ? `<div class="band-lead" id="intro-lead">${e(band.lead)}</div>` : ""}
        <div class="band-tail" id="intro-tail">${e(band.tail)}</div>
        <div class="rule" id="intro-rule"><span></span><i></i><span></span></div>
        <div class="city" id="intro-city">${e(details.city)}</div>
      </div>

      <!-- Scene 2 — venue / date drop (4s–8.4s) -->
      <div id="scene-venue" class="clip scene" data-start="4" data-duration="4.4" data-track-index="2">
        <div class="kicker" id="venue-kicker">Live at</div>
        <div class="venue" id="venue-name">${e(details.venue)}</div>
        <div class="city" id="venue-city">${e(details.city)}</div>
        <div class="datetime" id="venue-date">${e(details.dateTime)}</div>
      </div>

      <!-- Scene 3 — lineup / tagline outro (8s–12s) -->
      <div id="scene-outro" class="clip scene" data-start="8" data-duration="4" data-track-index="3">
        <div class="outro-band" id="outro-band">${e(details.bandName)}</div>
        <div class="lineup" id="outro-lineup">${e(details.lineup)}</div>
        <div class="tagline" id="outro-tagline">${e(details.tagline)}</div>
        <div class="where" id="outro-where"><span>${e(details.venue)}</span><span>${e(details.dateTime)}</span></div>
      </div>
    </div>

    <script>
      var tl = gsap.timeline({ paused: true });

      // Background motion across the whole 12 seconds
      ${backgroundTimeline(theme)}

      // Scene 1 — intro hook
      tl.fromTo('#intro-kicker', { opacity: 0, y: -40, letterSpacing: '1.2em' }, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out' }, 0.1);
      tl.fromTo('#intro-lead', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power2.out' }, 0.5);
      tl.fromTo('#intro-tail', { opacity: 0, scale: 1.35, filter: 'blur(18px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.9, ease: 'expo.out' }, 0.7);
      tl.fromTo('#intro-rule', { opacity: 0, scaleX: 0 }, { opacity: 1, scaleX: 1, duration: 0.7, ease: 'power2.inOut' }, 1.4);
      tl.fromTo('#intro-city', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out' }, 1.8);
      tl.to('#scene-intro > *', { opacity: 0, y: -50, duration: 0.4, stagger: 0.04, ease: 'power2.in' }, 3.95);

      // Scene 2 — venue / date drop
      tl.fromTo('#venue-kicker', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' }, 4.25);
      tl.fromTo('#venue-name', { opacity: 0, scale: 2.2, rotation: -4 }, { opacity: 1, scale: 1, rotation: 0, duration: 0.7, ease: 'back.out(1.6)' }, 4.45);
      tl.fromTo('#venue-city', { opacity: 0, letterSpacing: '1em' }, { opacity: 1, duration: 0.7, ease: 'power2.out' }, 5.1);
      tl.fromTo('#venue-date', { opacity: 0, y: 60, scale: 0.9 }, { opacity: 1, y: 0, scale: 1, duration: 0.6, ease: 'power3.out' }, 5.6);
      tl.to('#venue-name', { scale: 1.04, duration: 1.2, yoyo: true, repeat: 1, ease: 'sine.inOut' }, 6.2);
      tl.to('#scene-venue > *', { opacity: 0, scale: 0.92, duration: 0.4, stagger: 0.03, ease: 'power2.in' }, 7.95);

      // Scene 3 — lineup / tagline outro
      tl.fromTo('#outro-band', { opacity: 0, y: -30 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' }, 8.25);
      tl.fromTo('#outro-lineup', { opacity: 0, x: -120, skewX: -8 }, { opacity: 1, x: 0, skewX: 0, duration: 0.8, ease: 'power3.out' }, 8.45);
      tl.fromTo('#outro-tagline', { opacity: 0, scale: 0.6, rotation: -6 }, { opacity: 1, scale: 1, rotation: 0, duration: 0.6, ease: 'back.out(2)' }, 9.2);
      tl.fromTo('#outro-where', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' }, 9.8);
      tl.to('#outro-tagline', { scale: 1.06, duration: 0.5, yoyo: true, repeat: 3, ease: 'sine.inOut' }, 10.0);
      tl.to('#scene-outro > *', { opacity: 0, duration: 0.5, ease: 'power1.in' }, 11.5);

      // Hold the timeline out to the full duration.
      tl.set({}, {}, ${DURATION});

      window.__timelines = window.__timelines || {};
      window.__timelines['${COMPOSITION_ID}'] = tl;
    </script>
  </body>
</html>
`;
}
