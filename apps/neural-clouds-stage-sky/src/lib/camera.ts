import type { Vec3 } from "../data/presets";

export interface CameraPose {
  origin: Vec3;
  yaw: number;
  pitch: number;
  fov: number;
}

export interface FlightInput {
  forward: number;
  right: number;
  up: number;
  yawDelta: number;
  pitchDelta: number;
}

export const INITIAL_CAMERA: CameraPose = {
  origin: [5400, 1480, 2100],
  yaw: 8,
  pitch: 7,
  fov: 54,
};

const WORLD_XZ = 12288;

function wrapCoord(v: number, span: number): number {
  return ((v % span) + span) % span;
}

/**
 * Advances camera pose with gentle autonomous cloud-corridor drift plus
 * user keyboard/mouse fly-through input.
 */
export function stepCamera(
  pose: CameraPose,
  dt: number,
  elapsedSec: number,
  input: FlightInput,
  autoDrift: boolean
): CameraPose {
  const clampedDt = Math.min(0.1, Math.max(0, dt));
  const yaw = pose.yaw + input.yawDelta;
  const pitch = Math.max(-45, Math.min(55, pose.pitch + input.pitchDelta));

  const yawRad = (yaw * Math.PI) / 180;
  const pitchRad = (pitch * Math.PI) / 180;

  const fwdX = Math.sin(yawRad) * Math.cos(pitchRad);
  const fwdY = Math.sin(pitchRad);
  const fwdZ = Math.cos(yawRad) * Math.cos(pitchRad);

  const rightX = Math.cos(yawRad);
  const rightZ = -Math.sin(yawRad);

  const userSpeed = 360;
  const driftSpeed = autoDrift ? 62 : 0;

  const dx = (fwdX * (input.forward * userSpeed + driftSpeed) + rightX * input.right * userSpeed) * clampedDt;
  const dy =
    (fwdY * input.forward * userSpeed +
      input.up * 260 +
      (autoDrift ? Math.sin(elapsedSec * 0.22) * 14 : 0)) *
    clampedDt;
  const dz = (fwdZ * (input.forward * userSpeed + driftSpeed) + rightZ * input.right * userSpeed) * clampedDt;

  return {
    origin: [
      wrapCoord(pose.origin[0] + dx, WORLD_XZ),
      Math.max(460, Math.min(3450, pose.origin[1] + dy)),
      wrapCoord(pose.origin[2] + dz, WORLD_XZ),
    ],
    yaw: yaw + (autoDrift ? Math.cos(elapsedSec * 0.11) * 1.4 * clampedDt : 0),
    pitch,
    fov: pose.fov,
  };
}

/**
 * Builds the 3x3 column-major camera basis matching Kyle McDonald's renderer.js
 */
export function cameraBasis(pose: CameraPose): number[] {
  const rad = Math.PI / 180;
  const a = pose.yaw * rad;
  const b = pose.pitch * rad;
  const f = 0.5 / Math.tan(pose.fov * rad * 0.5);
  return [
    Math.cos(a),
    0,
    -Math.sin(a),
    -Math.sin(a) * Math.sin(b),
    Math.cos(b),
    -Math.cos(a) * Math.sin(b),
    f * Math.sin(a) * Math.cos(b),
    f * Math.sin(b),
    f * Math.cos(a) * Math.cos(b),
  ];
}

export function projectSunToScreen(camera: number[], sun: Vec3, aspect: number): [number, number] {
  const dot = (i: number, v: Vec3) => camera[i] * v[0] + camera[i + 1] * v[1] + camera[i + 2] * v[2];
  const z = dot(6, sun);
  if (z <= 0) return [-1, -1];
  const scale = (camera[6] ** 2 + camera[7] ** 2 + camera[8] ** 2) / z;
  return [0.5 + (scale * dot(0, sun)) / aspect, 0.5 + scale * dot(3, sun)];
}
