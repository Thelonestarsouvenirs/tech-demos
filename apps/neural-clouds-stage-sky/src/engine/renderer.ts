import {
  BLUR_GLSL,
  CLOUD_GLSL,
  FINISH_GLSL,
  FULLSCREEN_VERTEX_GLSL,
  NETWORK_GLSL,
  SUN_GLSL,
} from "./shaders";
import { generateCloudVolumes } from "./volumes";
import {
  QUALITY_PRESETS,
  sunDirectionFromAngles,
  type QualityId,
  type StagePreset,
} from "../data/presets";
import { cameraBasis, projectSunToScreen, type CameraPose } from "../lib/camera";

interface CompiledProgram {
  program: WebGLProgram;
  uniforms: Record<string, WebGLUniformLocation | null>;
}

export interface DrawOptions {
  pose: CameraPose;
  preset: StagePreset;
  quality: QualityId;
  useNeural: boolean;
  time: number;
  resetHistory?: boolean;
}

export interface CloudRenderer {
  gl: WebGL2RenderingContext;
  resize: (displayW: number, displayH: number, quality: QualityId) => void;
  draw: (opts: DrawOptions) => void;
  dispose: () => void;
}

function compileProgram(gl: WebGL2RenderingContext, fragmentSource: string, label: string): CompiledProgram {
  const prog = gl.createProgram();
  if (!prog) throw new Error(`Could not create WebGL program (${label})`);

  const pairs: Array<[number, string]> = [
    [gl.VERTEX_SHADER, FULLSCREEN_VERTEX_GLSL],
    [gl.FRAGMENT_SHADER, fragmentSource],
  ];
  for (const [type, src] of pairs) {
    const sh = gl.createShader(type);
    if (!sh) throw new Error(`Could not create shader (${label})`);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(sh) || "Unknown shader compile error";
      gl.deleteShader(sh);
      gl.deleteProgram(prog);
      throw new Error(`Shader compile error in ${label}: ${log}`);
    }
    gl.attachShader(prog, sh);
    gl.deleteShader(sh);
  }

  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(prog) || "Unknown link error";
    gl.deleteProgram(prog);
    throw new Error(`Program link error in ${label}: ${log}`);
  }

  const uniforms: Record<string, WebGLUniformLocation | null> = {};
  const count = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i++) {
    const info = gl.getActiveUniform(prog, i);
    if (info) uniforms[info.name] = gl.getUniformLocation(prog, info.name);
  }

  gl.useProgram(prog);
  const textureUnits: Array<[string, number]> = [
    ["field", 0],
    ["fine", 1],
    ["probes", 2],
    ["noiseMap", 3],
    ["history", 4],
    ["frame", 5],
    ["sunVolume", 6],
    ["sunBlur", 8],
    ["shape", 10],
  ];
  for (const [name, unit] of textureUnits) {
    if (uniforms[name] !== undefined && uniforms[name] !== null) {
      gl.uniform1i(uniforms[name], unit);
    }
  }

  return { program: prog, uniforms };
}

function createTexture(
  gl: WebGL2RenderingContext,
  target: number,
  unit: number,
  wrapS: number,
  wrapT = wrapS,
  wrapR = wrapS
): WebGLTexture {
  gl.activeTexture(gl.TEXTURE0 + unit);
  const tex = gl.createTexture();
  if (!tex) throw new Error("Could not allocate WebGL texture");
  gl.bindTexture(target, tex);
  gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(target, gl.TEXTURE_WRAP_S, wrapS);
  gl.texParameteri(target, gl.TEXTURE_WRAP_T, wrapT);
  if (target === gl.TEXTURE_3D) {
    gl.texParameteri(target, gl.TEXTURE_WRAP_R, wrapR);
  }
  return tex;
}

export function createCloudRenderer(canvas: HTMLCanvasElement): CloudRenderer {
  const maybeGl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    preserveDrawingBuffer: true,
    powerPreference: "high-performance",
  });
  if (!maybeGl) {
    throw new Error("WebGL 2 is required for Neural Clouds Stage Sky.");
  }
  const gl: WebGL2RenderingContext = maybeGl;

  const cloudSource = CLOUD_GLSL.replace("// NETWORK", NETWORK_GLSL);
  const cloudProg = compileProgram(gl, cloudSource, "cloud+network");
  const sunProg = compileProgram(gl, SUN_GLSL, "sun");
  const blurProg = compileProgram(gl, BLUR_GLSL, "blur");
  const finishProg = compileProgram(gl, FINISH_GLSL, "finish");

  // Upload procedural 3D volumes
  const vols = generateCloudVolumes();
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

  const fieldTex = createTexture(gl, gl.TEXTURE_3D, 0, gl.REPEAT, gl.CLAMP_TO_EDGE, gl.REPEAT);
  gl.texImage3D(
    gl.TEXTURE_3D,
    0,
    gl.R8,
    vols.field.w,
    vols.field.h,
    vols.field.d,
    0,
    gl.RED,
    gl.UNSIGNED_BYTE,
    vols.field.data
  );

  const fineTex = createTexture(gl, gl.TEXTURE_3D, 1, gl.REPEAT, gl.REPEAT, gl.REPEAT);
  gl.texImage3D(
    gl.TEXTURE_3D,
    0,
    gl.R8,
    vols.fine.w,
    vols.fine.h,
    vols.fine.d,
    0,
    gl.RED,
    gl.UNSIGNED_BYTE,
    vols.fine.data
  );

  const probesTex = createTexture(gl, gl.TEXTURE_3D, 2, gl.REPEAT, gl.CLAMP_TO_EDGE, gl.REPEAT);
  gl.texImage3D(
    gl.TEXTURE_3D,
    0,
    gl.RGBA8,
    vols.probes.w,
    vols.probes.h,
    vols.probes.d,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    vols.probes.data
  );

  const shapeTex = createTexture(gl, gl.TEXTURE_3D, 10, gl.REPEAT, gl.CLAMP_TO_EDGE, gl.REPEAT);
  gl.texImage3D(
    gl.TEXTURE_3D,
    0,
    gl.RGBA8,
    vols.shape.w,
    vols.shape.h,
    vols.shape.d,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    vols.shape.data
  );

  // 256x256 deterministic noise map for cirrus
  const noise = new Uint8Array(256 * 256);
  let seed = 11456;
  for (let i = 0; i < noise.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    noise[i] = seed >>> 24;
  }
  const noiseTex = createTexture(gl, gl.TEXTURE_2D, 3, gl.REPEAT);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, noise);

  // Sun volume + separable blur targets (units 6, 8, 9)
  const sunDepthTex = createTexture(gl, gl.TEXTURE_3D, 6, gl.REPEAT, gl.REPEAT, gl.CLAMP_TO_EDGE);
  const sunFilteredTex = createTexture(gl, gl.TEXTURE_3D, 8, gl.REPEAT, gl.REPEAT, gl.CLAMP_TO_EDGE);
  const sunScratchTex = createTexture(gl, gl.TEXTURE_3D, 9, gl.REPEAT, gl.REPEAT, gl.CLAMP_TO_EDGE);

  let sunLayers = 0;
  let lastSunKey = "";
  const sunPlaneFbs = new Map<WebGLTexture, WebGLFramebuffer[]>();

  function freeSunPlanes() {
    for (const list of sunPlaneFbs.values()) {
      for (const fb of list) gl.deleteFramebuffer(fb);
    }
    sunPlaneFbs.clear();
  }

  function allocateSunPlanes(tex: WebGLTexture, count: number) {
    const list: WebGLFramebuffer[] = [];
    for (let i = 0; i < count; i++) {
      const fb = gl.createFramebuffer()!;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, tex, 0, i);
      list.push(fb);
    }
    sunPlaneFbs.set(tex, list);
  }

  function updateSunMaps(sun: [number, number, number], densityScale: number, targetLayers: number) {
    const key = `${targetLayers}:${densityScale.toFixed(2)}:${sun[0].toFixed(3)},${sun[1].toFixed(3)},${sun[2].toFixed(3)}`;
    if (key === lastSunKey) return;
    lastSunKey = key;

    const width = targetLayers * 3;
    if (sunLayers !== targetLayers) {
      sunLayers = targetLayers;
      freeSunPlanes();
      gl.activeTexture(gl.TEXTURE6);
      gl.texImage3D(gl.TEXTURE_3D, 0, gl.RG8, width, width, targetLayers, 0, gl.RG, gl.UNSIGNED_BYTE, null);
      for (const unit of [8, 9]) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.texImage3D(
          gl.TEXTURE_3D,
          0,
          gl.RG8,
          width / 2,
          width / 2,
          targetLayers / 2,
          0,
          gl.RG,
          gl.UNSIGNED_BYTE,
          null
        );
      }
      allocateSunPlanes(sunDepthTex, targetLayers);
      allocateSunPlanes(sunFilteredTex, targetLayers / 2);
      allocateSunPlanes(sunScratchTex, targetLayers / 2);
    }

    // Pass 1: raymarch sun optical depth & transmittance
    const u = sunProg.uniforms;
    gl.useProgram(sunProg.program);
    gl.viewport(0, 0, width, width);
    gl.uniform3fv(u.sun, sun);
    gl.uniform1f(u.extent, width);
    gl.uniform1f(u.densityScale, densityScale);
    gl.uniform1f(u.strideMeters, targetLayers >= 32 ? 64 : 90);

    const depthSlices = sunPlaneFbs.get(sunDepthTex)!;
    for (let i = 0; i < targetLayers; i++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, depthSlices[i]);
      gl.uniform1f(u.altitude, (4096 * (i + 0.5)) / targetLayers);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    // Pass 2: separable visibility blur (fine 89m + wide 390m for neural inputs)
    const b = blurProg.uniforms;
    gl.useProgram(blurProg.program);
    gl.viewport(0, 0, width / 2, width / 2);
    gl.uniform1f(b.extent, width / 2);
    for (let axis = -1; axis < 3; axis++) {
      gl.uniform1i(b.filterSource, axis === -1 ? 6 : axis % 2 === 0 ? 9 : 8);
      gl.uniform1i(b.axis, axis);
      const target = sunPlaneFbs.get(axis % 2 === 0 ? sunFilteredTex : sunScratchTex)!;
      for (let i = 0; i < targetLayers / 2; i++) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, target[i]);
        gl.uniform1f(b.slice, ((i + 0.5) * 2) / targetLayers);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    }
  }

  // Ping-pong temporal render targets
  const floatExt =
    gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float");
  const targets = [0, 1].map(() => ({
    fb: gl.createFramebuffer()!,
    tex: createTexture(gl, gl.TEXTURE_2D, 4, gl.CLAMP_TO_EDGE),
  }));

  let renderW = 0;
  let renderH = 0;
  let displayW = 1280;
  let displayH = 720;
  let frameCount = 0;
  let lastPose: { origin: [number, number, number]; camera: number[] } | null = null;

  function resize(w: number, h: number, quality: QualityId) {
    displayW = Math.max(2, Math.floor(w));
    displayH = Math.max(2, Math.floor(h));
    if (canvas.width !== displayW || canvas.height !== displayH) {
      canvas.width = displayW;
      canvas.height = displayH;
    }

    const scale = QUALITY_PRESETS[quality].renderScale;
    const nextW = Math.max(160, Math.floor(displayW * scale));
    const nextH = Math.max(90, Math.floor(displayH * scale));
    if (nextW === renderW && nextH === renderH) return;

    renderW = nextW;
    renderH = nextH;
    lastPose = null;
    frameCount = 0;

    gl.activeTexture(gl.TEXTURE4);
    for (const target of targets) {
      gl.bindTexture(gl.TEXTURE_2D, target.tex);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        floatExt ? gl.RGBA16F : gl.RGBA8,
        renderW,
        renderH,
        0,
        gl.RGBA,
        floatExt ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE,
        null
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target.tex, 0);
    }
  }

  function draw({ pose, preset, quality, useNeural, time, resetHistory }: DrawOptions) {
    if (renderW === 0 || renderH === 0) return;

    const qSpec = QUALITY_PRESETS[quality];
    const sun = sunDirectionFromAngles(preset.sunAzimuth, preset.sunElevation);
    updateSunMaps(sun, preset.density, qSpec.sunLayers);

    if (resetHistory) {
      lastPose = null;
      frameCount = 0;
    }

    const cam = cameraBasis(pose);
    const prev = lastPose ?? { origin: pose.origin, camera: cam };
    const write = targets[frameCount % 2];
    const read = targets[1 - (frameCount % 2)];

    gl.useProgram(cloudProg.program);
    gl.viewport(0, 0, renderW, renderH);
    gl.bindFramebuffer(gl.FRAMEBUFFER, write.fb);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_3D, fieldTex);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_3D, fineTex);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_3D, probesTex);
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, noiseTex);
    gl.activeTexture(gl.TEXTURE4);
    gl.bindTexture(gl.TEXTURE_2D, read.tex);
    gl.activeTexture(gl.TEXTURE6);
    gl.bindTexture(gl.TEXTURE_3D, sunDepthTex);
    gl.activeTexture(gl.TEXTURE8);
    gl.bindTexture(gl.TEXTURE_3D, sunFilteredTex);
    gl.activeTexture(gl.TEXTURE10);
    gl.bindTexture(gl.TEXTURE_3D, shapeTex);

    const u = cloudProg.uniforms;
    gl.uniform2f(u.resolution, renderW, renderH);
    gl.uniformMatrix3fv(u.camera, false, cam);
    gl.uniformMatrix3fv(u.previousCamera, false, prev.camera);
    gl.uniform3fv(u.origin, pose.origin);
    gl.uniform3fv(u.previousOrigin, prev.origin);
    gl.uniform3fv(u.sun, sun);
    gl.uniform1f(u.dusk, preset.dusk);
    gl.uniform1f(u.warmth, preset.warmth);
    gl.uniform1f(u.time, time);
    gl.uniform1f(u.stepScale, qSpec.stepScale);
    gl.uniform1f(u.densityScale, preset.density);
    gl.uniform1f(u.exposure, preset.exposure);
    gl.uniform1i(u.useNeural, useNeural ? 1 : 0);
    gl.uniform1f(u.jitter, (frameCount * 0.61803398875) % 1);
    gl.uniform2f(
      u.offset,
      (((frameCount + 0.5) * 0.754877666) % 1) - 0.5,
      (((frameCount + 0.5) * 0.569840296) % 1) - 0.5
    );
    gl.uniform1f(u.reuse, Math.min(frameCount / (frameCount + 1), 0.72));

    gl.uniform3fv(u.uSunColor, preset.sunColor);
    gl.uniform3fv(u.uScatteredSun, preset.scatteredSun);
    gl.uniform3fv(u.uScatteredSky, preset.scatteredSky);
    gl.uniform3fv(u.uAmbient, preset.ambient);
    gl.uniform3fv(u.uSkyTop, preset.skyTop);
    gl.uniform3fv(u.uSkyMid, preset.skyMid);
    gl.uniform3fv(u.uSkyHorizon, preset.skyHorizon);
    gl.uniform3fv(u.uSkyLower, preset.skyLower);
    gl.uniform3fv(u.uSunGlow, preset.sunGlow);

    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // Resolve to screen with bloom, glare & subtle grain
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.useProgram(finishProg.program);
    gl.activeTexture(gl.TEXTURE5);
    gl.bindTexture(gl.TEXTURE_2D, write.tex);
    gl.generateMipmap(gl.TEXTURE_2D);

    const fu = finishProg.uniforms;
    gl.uniform1f(fu.warmth, preset.warmth);
    gl.uniform3fv(fu.sunGlowColor, preset.sunGlow);
    const sunScreen = projectSunToScreen(cam, sun, renderW / renderH);
    gl.uniform2fv(fu.sunCenter, sunScreen);
    gl.viewport(0, 0, displayW, displayH);
    gl.uniform2f(fu.displaySize, displayW, displayH);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    lastPose = { origin: [...pose.origin], camera: cam };
    frameCount++;
  }

  function dispose() {
    freeSunPlanes();
    for (const t of targets) {
      gl.deleteFramebuffer(t.fb);
      gl.deleteTexture(t.tex);
    }
    for (const tex of [fieldTex, fineTex, probesTex, shapeTex, noiseTex, sunDepthTex, sunFilteredTex, sunScratchTex]) {
      gl.deleteTexture(tex);
    }
    for (const p of [cloudProg, sunProg, blurProg, finishProg]) {
      gl.deleteProgram(p.program);
    }
  }

  return { gl, resize, draw, dispose };
}
