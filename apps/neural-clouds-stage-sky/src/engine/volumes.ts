/**
 * Procedural 3D cumulus cloud field, Worley/fBm erosion detail, distance probes,
 * and outward slope/cover volumes matching the feature encoding of
 * kylemcdonald/neural-clouds/offline/bake.py (MIT).
 */

export interface CloudVolumes {
  field: { data: Uint8Array; w: number; h: number; d: number };
  fine: { data: Uint8Array; w: number; h: number; d: number };
  probes: { data: Uint8Array; w: number; h: number; d: number };
  shape: { data: Uint8Array; w: number; h: number; d: number };
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash3(x: number, y: number, z: number, period: number): number {
  const px = ((x % period) + period) % period;
  const py = ((y % period) + period) % period;
  const pz = ((z % period) + period) % period;
  let h = Math.imul(px, 374761393) + Math.imul(py, 668265263) + Math.imul(pz, 2147483647);
  h = (h ^ (h >>> 13)) >>> 0;
  h = Math.imul(h, 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function valueNoise3D(x: number, y: number, z: number, period: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fy = y - iy;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const uz = fz * fz * (3 - 2 * fz);

  const c000 = hash3(ix, iy, iz, period);
  const c100 = hash3(ix + 1, iy, iz, period);
  const c010 = hash3(ix, iy + 1, iz, period);
  const c110 = hash3(ix + 1, iy + 1, iz, period);
  const c001 = hash3(ix, iy, iz + 1, period);
  const c101 = hash3(ix + 1, iy, iz + 1, period);
  const c011 = hash3(ix, iy + 1, iz + 1, period);
  const c111 = hash3(ix + 1, iy + 1, iz + 1, period);

  const x00 = c000 + (c100 - c000) * ux;
  const x10 = c010 + (c110 - c010) * ux;
  const x01 = c001 + (c101 - c001) * ux;
  const x11 = c011 + (c111 - c011) * ux;

  const y0 = x00 + (x10 - x00) * uy;
  const y1 = x01 + (x11 - x01) * uy;
  return y0 + (y1 - y0) * uz;
}

function fbm3D(x: number, y: number, z: number, basePeriod: number): number {
  let sum = 0;
  let amp = 0.52;
  let freq = 1;
  for (let o = 0; o < 3; o++) {
    sum += amp * valueNoise3D(x * freq, y * freq, z * freq, basePeriod * freq);
    freq *= 2;
    amp *= 0.5;
  }
  return sum;
}

interface Puff {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
}

export function generateCloudVolumes(): CloudVolumes {
  const rng = mulberry32(790);

  // Build dramatic cumulus banks flanking a flyable central sky corridor (matching bake.py layout)
  const puffs: Puff[] = [];
  const addBank = (cx: number, cz: number, height: number, width: number, drift = 0.18) => {
    const floor = 680 + rng() * 180;
    const addPlume = (px: number, pz: number, h: number, r: number) => {
      const steps = Math.max(3, Math.floor(h / (0.62 * r)));
      for (let i = 0; i < steps; i++) {
        const t = 0.12 + (0.78 * i) / Math.max(1, steps - 1);
        const rr = Math.min(r, h * 0.52) * (0.78 + rng() * 0.34) * (1.06 - 0.22 * t);
        const y = floor + h * t;
        const ry = Math.min(rr * 1.05, Math.max(150, h * 0.28));
        const x = px + drift * t * h + (rng() - 0.5) * r * 0.28;
        const z = pz + 0.08 * t * h + (rng() - 0.5) * r * 0.28;
        puffs.push({ x, y, z, rx: rr, ry, rz: rr * (0.86 + rng() * 0.28) });
        for (let k = 0; k < 4; k++) {
          const ang = rng() * Math.PI * 2;
          const elev = (rng() - 0.35) * 0.9;
          const rad = rr * (0.34 + rng() * 0.32);
          puffs.push({
            x: x + Math.cos(ang) * rr * 0.72,
            y: y + elev * ry * 0.72,
            z: z + Math.sin(ang) * rr * 0.72,
            rx: rad,
            ry: Math.min(ry * 0.72, rad * 1.05),
            rz: rad,
          });
        }
      }
    };
    addPlume(cx, cz, height, width * 0.58);
    for (let j = 0; j < 5; j++) {
      const a = rng() * Math.PI * 2;
      const d = 0.45 + rng() * 0.65;
      addPlume(
        cx + Math.cos(a) * width * d,
        cz + Math.sin(a) * width * d * 0.8,
        height * (0.5 + rng() * 0.55) * (1.1 - 0.45 * d),
        width * (0.32 + rng() * 0.22)
      );
    }
  };

  // Towering cumulus banks around the flight path
  const bankSpecs: Array<[number, number, number, number]> = [
    [6800, 5600, 2550, 1320],
    [3400, 5100, 2350, 1280],
    [8800, 6400, 2150, 1180],
    [2200, 7400, 2400, 1350],
    [5600, 8600, 2650, 1450],
    [9600, 9200, 2200, 1240],
    [1400, 2800, 1850, 1100],
    [8200, 2900, 1950, 1150],
    [10600, 4800, 2100, 1100],
    [4100, 10800, 1900, 1180],
  ];
  for (const [x, z, h, w] of bankSpecs) {
    addBank(x, z, h, w);
  }

  // 1. Primary cumulus density field (96 x 36 x 96)
  const fw = 96;
  const fh = 36;
  const fd = 96;
  const fieldFloat = new Float32Array(fw * fh * fd);

  const worldX = 12288;
  const worldY = 4096;
  const worldZ = 12288;

  for (const p of puffs) {
    const cx = (p.x / worldX) * fw;
    const cy = (p.y / worldY) * fh;
    const cz = (p.z / worldZ) * fd;
    const rx = (p.rx / worldX) * fw;
    const ry = (p.ry / worldY) * fh;
    const rz = (p.rz / worldZ) * fd;

    const minY = Math.max(2, Math.floor(cy - ry));
    const maxY = Math.min(fh - 3, Math.ceil(cy + ry));
    const minX = Math.floor(cx - rx);
    const maxX = Math.ceil(cx + rx);
    const minZ = Math.floor(cz - rz);
    const maxZ = Math.ceil(cz + rz);

    for (let z = minZ; z <= maxZ; z++) {
      const dz = (z - cz) / rz;
      const dz2 = dz * dz;
      if (dz2 >= 1) continue;
      const wz = ((z % fd) + fd) % fd;
      const zOff = wz * fh * fw;
      for (let y = minY; y <= maxY; y++) {
        const dy = (y - cy) / ry;
        const dyz2 = dy * dy + dz2;
        if (dyz2 >= 1) continue;
        const yzOff = zOff + y * fw;
        for (let x = minX; x <= maxX; x++) {
          const dx = (x - cx) / rx;
          const r2 = dx * dx + dyz2;
          if (r2 >= 1) continue;
          const wx = ((x % fw) + fw) % fw;
          const falloff = (1 - r2) * (1 - r2);
          const idx = yzOff + wx;
          if (falloff > fieldFloat[idx]) {
            fieldFloat[idx] = falloff;
          }
        }
      }
    }
  }

  // Sculpt billowy cumulus edges with periodic 3D fBm
  const fieldData = new Uint8Array(fw * fh * fd);
  for (let z = 0; z < fd; z++) {
    for (let y = 0; y < fh; y++) {
      const altT = y / fh;
      const altMask = Math.min(1, Math.max(0, (altT - 0.09) / 0.08)) * Math.min(1, Math.max(0, (0.93 - altT) / 0.14));
      for (let x = 0; x < fw; x++) {
        const idx = (z * fh + y) * fw + x;
        const base = fieldFloat[idx] * altMask;
        if (base <= 0.01) continue;
        const n = fbm3D((x / fw) * 10, (y / fh) * 6, (z / fd) * 10, 10);
        const sculpted = Math.max(0, Math.min(1, base * 1.32 - (1 - n) * 0.36));
        fieldData[idx] = Math.round(sculpted * 255);
      }
    }
  }

  // 2. High-frequency tiling erosion detail volume (48 x 48 x 48)
  const fineN = 48;
  const fineData = new Uint8Array(fineN * fineN * fineN);
  for (let z = 0; z < fineN; z++) {
    for (let y = 0; y < fineN; y++) {
      for (let x = 0; x < fineN; x++) {
        const n = fbm3D((x / fineN) * 6, (y / fineN) * 6, (z / fineN) * 6, 6);
        fineData[(z * fineN + y) * fineN + x] = Math.round(Math.max(0, Math.min(1, n)) * 255);
      }
    }
  }

  // 3. Coarse grid (48 x 18 x 48) for probes (distance field) and shape (outward slope + cover)
  const cw = 48;
  const ch = 18;
  const cd = 48;
  const coarse = new Float32Array(cw * ch * cd);
  const occupied = new Uint8Array(cw * ch * cd);

  for (let z = 0; z < cd; z++) {
    for (let y = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++) {
        let sum = 0;
        let anyOcc = 0;
        for (let dz = 0; dz < 2; dz++) {
          for (let dy = 0; dy < 2; dy++) {
            for (let dx = 0; dx < 2; dx++) {
              const v = fieldData[((z * 2 + dz) * fh + (y * 2 + dy)) * fw + (x * 2 + dx)];
              sum += v;
              if (v > 8) anyOcc = 1;
            }
          }
        }
        const ci = (z * ch + y) * cw + x;
        coarse[ci] = sum / (8 * 255);
        occupied[ci] = anyOcc;
      }
    }
  }

  // Fast 2-pass Chamfer 3D distance to occupied clouds (periodic in X/Z)
  const distCells = new Float32Array(cw * ch * cd);
  for (let i = 0; i < distCells.length; i++) {
    distCells[i] = occupied[i] ? 0 : 99;
  }
  const idxC = (x: number, y: number, z: number) =>
    (((z + cd) % cd) * ch + Math.max(0, Math.min(ch - 1, y))) * cw + ((x + cw) % cw);

  for (let pass = 0; pass < 2; pass++) {
    for (let z = 0; z < cd; z++) {
      for (let y = 0; y < ch; y++) {
        for (let x = 0; x < cw; x++) {
          const i = (z * ch + y) * cw + x;
          let d = distCells[i];
          if (d === 0) continue;
          d = Math.min(
            d,
            distCells[idxC(x - 1, y, z)] + 1,
            distCells[idxC(x + 1, y, z)] + 1,
            distCells[idxC(x, y - 1, z)] + 0.9,
            distCells[idxC(x, y + 1, z)] + 0.9,
            distCells[idxC(x, y, z - 1)] + 1,
            distCells[idxC(x, y, z + 1)] + 1
          );
          distCells[i] = d;
        }
      }
    }
    for (let z = cd - 1; z >= 0; z--) {
      for (let y = ch - 1; y >= 0; y--) {
        for (let x = cw - 1; x >= 0; x--) {
          const i = (z * ch + y) * cw + x;
          let d = distCells[i];
          if (d === 0) continue;
          d = Math.min(
            d,
            distCells[idxC(x - 1, y, z)] + 1,
            distCells[idxC(x + 1, y, z)] + 1,
            distCells[idxC(x, y - 1, z)] + 0.9,
            distCells[idxC(x, y + 1, z)] + 0.9,
            distCells[idxC(x, y, z - 1)] + 1,
            distCells[idxC(x, y, z + 1)] + 1
          );
          distCells[i] = d;
        }
      }
    }
  }

  // Smooth coarse density for outward slope & cover
  const smooth = new Float32Array(cw * ch * cd);
  for (let z = 0; z < cd; z++) {
    for (let y = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++) {
        let s = coarse[idxC(x, y, z)] * 2;
        s += coarse[idxC(x - 1, y, z)] + coarse[idxC(x + 1, y, z)];
        s += coarse[idxC(x, y - 1, z)] + coarse[idxC(x, y + 1, z)];
        s += coarse[idxC(x, y, z - 1)] + coarse[idxC(x, y, z + 1)];
        smooth[(z * ch + y) * cw + x] = s / 8;
      }
    }
  }

  const probesData = new Uint8Array(cw * ch * cd * 4);
  const shapeData = new Uint8Array(cw * ch * cd * 4);
  const cellMeters = worldX / cw; // 256m

  for (let z = 0; z < cd; z++) {
    for (let y = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++) {
        const i = (z * ch + y) * cw + x;
        const p4 = i * 4;
        // probes.r encodes 0.625 - distanceToCloud / 2048 (matching cloud.glsl)
        const metersOut = distCells[i] * cellMeters;
        const encodedDist = occupied[i]
          ? Math.min(1, 0.625 + coarse[i] * 0.25)
          : Math.max(0, 0.625 - metersOut / 2048);
        probesData[p4] = Math.round(encodedDist * 255);
        probesData[p4 + 1] = 128;
        probesData[p4 + 2] = 128;
        probesData[p4 + 3] = 128;

        // Outward slope + local cover fraction (matching bake.py)
        const nx = smooth[idxC(x - 1, y, z)] - smooth[idxC(x + 1, y, z)];
        const ny = smooth[idxC(x, y - 1, z)] - smooth[idxC(x, y + 1, z)];
        const nz = smooth[idxC(x, y, z - 1)] - smooth[idxC(x, y, z + 1)];
        shapeData[p4] = Math.round(Math.max(0, Math.min(1, 0.5 + nx * 1.8)) * 255);
        shapeData[p4 + 1] = Math.round(Math.max(0, Math.min(1, 0.5 + ny * 1.8)) * 255);
        shapeData[p4 + 2] = Math.round(Math.max(0, Math.min(1, 0.5 + nz * 1.8)) * 255);
        shapeData[p4 + 3] = Math.round(Math.max(0, Math.min(1, smooth[i] * 1.4)) * 255);
      }
    }
  }

  return {
    field: { data: fieldData, w: fw, h: fh, d: fd },
    fine: { data: fineData, w: fineN, h: fineN, d: fineN },
    probes: { data: probesData, w: cw, h: ch, d: cd },
    shape: { data: shapeData, w: cw, h: ch, d: cd },
  };
}
