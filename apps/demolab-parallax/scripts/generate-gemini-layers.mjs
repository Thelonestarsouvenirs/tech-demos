#!/usr/bin/env node
/**
 * Optional Gemini Nano Banana 3 Layer Regeneration Pipeline
 * Modeled on google-gemini/demolab/skills/nano-banana-parallax/scripts/layer_pipeline.mjs
 *
 * The demo runs 100% offline out-of-the-box using pre-rendered transparent layers in
 * public/layers/. If you export GEMINI_API_KEY, this script regenerates any chapter's
 * 3 transparent 16:9 RGBA planes (z-scene, z-mid, z-near) via Gemini Nano Banana 3.
 *
 * Usage:
 *   GEMINI_API_KEY=... node scripts/generate-gemini-layers.mjs --chapter s1
 */

import fs from "node:fs/promises";
import path from "node:path";

const PROMPTS = {
  s1: {
    scene:
      "Wide 16:9 twilight photograph of Austin Texas skyline and Frost Bank Tower over Lady Bird Lake at dusk, burnt orange to deep indigo sky, calm dark upper-left sky pocket, 35mm editorial film grain, no text",
    mid:
      "Transparent RGBA cutout of Congress Avenue Bridge stone arches across the lower third with warm vintage streetlamps and a ribbon of Mexican free-tailed bats flying right, matching dusk lighting, alpha transparent sky",
    near:
      "Transparent RGBA foreground frame: weathered Austin limestone brick balcony corner on left edge and glowing vintage neon LIVE MUSIC sign on right edge, shallow depth of field, open transparent center",
  },
  s2: {
    scene:
      "Wide 16:9 warm moody photograph of an exposed brick Austin live music club interior before doors open, Edison tungsten string bulbs, dark acoustic stage curtain on right side",
    mid:
      "Transparent RGBA cutout of a hardwood stage riser with dual guitar tube amp stacks, 5-piece drum kit, open flight cases, and glowing digital mixer",
    near:
      "Transparent RGBA near-lens foreground props: coiled black XLR stage cables bottom-left, boom mic stand silhouette left edge, electric guitar body leaning bottom-right",
  },
  s3: {
    scene:
      "Wide 16:9 atmospheric live rock club stage with overhead truss and sweeping volumetric amber, crimson, and cobalt spotlight beams cutting through stage haze, dark calm upper-left pocket",
    mid:
      "Transparent RGBA cutout of a 3-piece rock band silhouetted on stage with warm golden rim light: lead singer/guitarist leaning into mic, drummer behind cymbals, bassist",
    near:
      "Transparent RGBA foreground stage monitor wedges on bottom-left and bottom-right and a glowing guitar pedalboard with emerald, amber, and red LEDs at bottom center",
  },
  s4: {
    scene:
      "Wide 16:9 encore stage wash in a packed Austin rock club, warm crimson and burnished gold radiant beams with soft ceiling bokeh orbs, dark calm upper-center pocket",
    mid:
      "Transparent RGBA cutout of a joyous packed Austin club crowd from shoulders up across the bottom 40% with raised hands and warm phone lights catching golden rim light",
    near:
      "Transparent RGBA ultra-close foreground raised hands framing bottom-left and bottom-right corners with warm golden dust motes and bokeh",
  },
};

const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
if (!apiKey) {
  console.log("No GEMINI_API_KEY set. The demo already ships with pre-rendered transparent layers in public/layers/.");
  console.log("To regenerate with Gemini Nano Banana 3, run:");
  console.log("  GEMINI_API_KEY=your_key node scripts/generate-gemini-layers.mjs --chapter s1");
  process.exit(0);
}

const chapterArgIdx = process.argv.indexOf("--chapter");
const target = chapterArgIdx !== -1 ? process.argv[chapterArgIdx + 1] : "s1";
const spec = PROMPTS[target];
if (!spec) {
  console.error(`Unknown chapter "${target}". Expected one of: ${Object.keys(PROMPTS).join(", ")}`);
  process.exit(1);
}

const model = process.env.GEMINI_IMAGE_MODEL || "gemini-3-pro-image-preview";
const outDir = path.resolve("public/layers");
await fs.mkdir(outDir, { recursive: true });

for (const [plane, prompt] of Object.entries(spec)) {
  const background = plane === "scene" ? "opaque" : "transparent";
  console.log(`[Nano Banana 3] Generating ${target}-${plane}.png (background=${background}, model=${model})...`);
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseModalities: ["IMAGE"],
          imageConfig: { aspectRatio: "16:9", imageSize: "4K", background },
        },
      }),
    }
  );
  if (!res.ok) {
    throw new Error(`Gemini API error (${res.status}): ${await res.text()}`);
  }
  const data = await res.json();
  const part = data.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
  if (!part) throw new Error(`No image returned for ${target}-${plane}`);
  const outPath = path.join(outDir, `${target}-${plane}.png`);
  await fs.writeFile(outPath, Buffer.from(part.inlineData.data, "base64"));
  console.log(`Saved ${outPath}`);
}
