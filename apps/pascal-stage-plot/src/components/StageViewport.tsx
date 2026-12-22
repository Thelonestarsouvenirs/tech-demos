import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Grid, Html, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { useScene, type AnyNode, type AnyNodeId, type WallNode } from "@pascal-app/core";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import {
  CAMERA_PRESETS,
  extractStageZones,
  type CameraPresetId,
  type ProductionLayer,
  type StageZoneRecord,
} from "../data/austinClub";

interface StageViewportProps {
  selectedId: AnyNodeId | null;
  onSelect: (id: AnyNodeId | null) => void;
  visibleLayers: Record<ProductionLayer, boolean>;
  cameraPreset: CameraPresetId;
  cameraTrigger: number;
}

function CameraRig({
  presetId,
  trigger,
}: {
  presetId: CameraPresetId;
  trigger: number;
}) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera } = useThree();
  const desiredPos = useRef(new THREE.Vector3(9.8, 8.2, 10.6));
  const desiredTarget = useRef(new THREE.Vector3(0, 0.9, -1.0));
  const isAnimating = useRef(false);

  useEffect(() => {
    const preset = CAMERA_PRESETS.find((p) => p.id === presetId) ?? CAMERA_PRESETS[0];
    desiredPos.current.set(...preset.position);
    desiredTarget.current.set(...preset.target);
    isAnimating.current = true;
  }, [presetId, trigger]);

  useFrame((_, delta) => {
    if (!isAnimating.current || !controlsRef.current) return;
    const t = Math.min(1, delta * 6.5);
    camera.position.lerp(desiredPos.current, t);
    controlsRef.current.target.lerp(desiredTarget.current, t);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(desiredPos.current) < 0.03 &&
      controlsRef.current.target.distanceTo(desiredTarget.current) < 0.03
    ) {
      camera.position.copy(desiredPos.current);
      controlsRef.current.target.copy(desiredTarget.current);
      controlsRef.current.update();
      isAnimating.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={2.5}
      maxDistance={28}
      maxPolarAngle={Math.PI / 2 - 0.03}
      onStart={() => {
        isAnimating.current = false;
      }}
    />
  );
}

function ArchitecturalWalls({ walls }: { walls: WallNode[] }) {
  return (
    <group name="pascal-architecture">
      {/* Main club concrete floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[12.2, 14.2]} />
        <meshStandardMaterial color="#141419" roughness={0.88} metalness={0.08} />
      </mesh>

      {walls.map((wall) => {
        const [x1, z1] = wall.start;
        const [x2, z2] = wall.end;
        const dx = x2 - x1;
        const dz = z2 - z1;
        const length = Math.hypot(dx, dz);
        const cx = (x1 + x2) / 2;
        const cz = (z1 + z2) / 2;
        const angle = -Math.atan2(dz, dx);
        const height = wall.height ?? 4.2;
        const thickness = wall.thickness ?? 0.28;
        const finish = (wall.metadata as Record<string, unknown> | undefined)?.finish;

        const color =
          finish === "brick"
            ? "#311e1d"
            : finish === "cutaway"
            ? "#1e1f26"
            : "#1b1c22";

        return (
          <group key={wall.id} position={[cx, height / 2, cz]} rotation={[0, angle, 0]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[length, height, thickness]} />
              <meshStandardMaterial color={color} roughness={0.86} metalness={0.06} />
            </mesh>
            {/* Dark baseboard trim */}
            <mesh position={[0, -height / 2 + 0.08, 0]}>
              <boxGeometry args={[length + 0.02, 0.16, thickness + 0.04]} />
              <meshStandardMaterial color="#0d0d11" roughness={0.7} />
            </mesh>
            {/* Acoustic treatment panels on side walls */}
            {finish === "acoustic" &&
              [-4.2, -1.4, 1.4, 4.2].map((offset, idx) => (
                <mesh key={idx} position={[offset, 0.1, 0]}>
                  <boxGeometry args={[1.6, 1.9, thickness + 0.05]} />
                  <meshStandardMaterial color="#252732" roughness={0.92} />
                </mesh>
              ))}
          </group>
        );
      })}

      {/* Austin Club warm neon backdrop accent on upstage brick wall */}
      <group position={[0, 3.05, -6.82]}>
        <mesh>
          <boxGeometry args={[4.4, 0.62, 0.08]} />
          <meshStandardMaterial color="#181214" roughness={0.5} metalness={0.3} />
        </mesh>
        <mesh position={[0, 0, 0.05]}>
          <boxGeometry args={[4.1, 0.06, 0.04]} />
          <meshStandardMaterial
            color="#f59e0b"
            emissive="#f59e0b"
            emissiveIntensity={2.2}
          />
        </mesh>
        <mesh position={[0, -0.22, 0.05]}>
          <boxGeometry args={[2.8, 0.04, 0.04]} />
          <meshStandardMaterial
            color="#ec4899"
            emissive="#ec4899"
            emissiveIntensity={1.9}
          />
        </mesh>
      </group>
    </group>
  );
}

function StageEquipmentModel({
  zone,
  isSelected,
  isHovered,
}: {
  zone: StageZoneRecord;
  isSelected: boolean;
  isHovered: boolean;
}) {
  const { kind, width, depth, height, accentColor } = zone.meta;
  const emissiveBoost = isSelected ? 0.35 : isHovered ? 0.18 : 0;

  switch (kind) {
    case "stage-riser":
      return (
        <group>
          {/* Main hardwood stage deck */}
          <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[width, height, depth]} />
            <meshStandardMaterial
              color="#473322"
              roughness={0.62}
              metalness={0.08}
              emissive={accentColor}
              emissiveIntensity={emissiveBoost * 0.4}
            />
          </mesh>
          {/* Black stage fascia skirt */}
          <mesh position={[0, height * 0.42, 0]}>
            <boxGeometry args={[width + 0.02, height * 0.84, depth + 0.02]} />
            <meshStandardMaterial color="#18181b" roughness={0.85} />
          </mesh>
          {/* Top hardwood surface slab */}
          <mesh position={[0, height - 0.03, 0]} receiveShadow>
            <boxGeometry args={[width + 0.04, 0.06, depth + 0.04]} />
            <meshStandardMaterial color="#6e4b30" roughness={0.55} metalness={0.06} />
          </mesh>
          {/* Amber downstage safety edge strip */}
          <mesh position={[0, height - 0.01, depth / 2 + 0.02]}>
            <boxGeometry args={[width, 0.04, 0.04]} />
            <meshStandardMaterial
              color="#f59e0b"
              emissive="#f59e0b"
              emissiveIntensity={0.9 + emissiveBoost}
            />
          </mesh>
          {/* Stage-left access stairs */}
          <mesh position={[-width / 2 - 0.35, height * 0.25, depth / 2 - 0.6]} castShadow>
            <boxGeometry args={[0.7, height * 0.5, 0.9]} />
            <meshStandardMaterial color="#27272a" roughness={0.8} />
          </mesh>
        </group>
      );

    case "drum-riser":
      return (
        <group>
          {/* Carpeted riser deck */}
          <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[width, height, depth]} />
            <meshStandardMaterial
              color="#262630"
              roughness={0.92}
              emissive={accentColor}
              emissiveIntensity={emissiveBoost * 0.5}
            />
          </mesh>
          {/* Kick drum */}
          <mesh
            position={[0, height + 0.34, 0.15]}
            rotation={[Math.PI / 2, 0, 0]}
            castShadow
          >
            <cylinderGeometry args={[0.32, 0.32, 0.48, 24]} />
            <meshStandardMaterial color="#991b1b" roughness={0.35} metalness={0.4} />
          </mesh>
          {/* Kick resonant head */}
          <mesh position={[0, height + 0.34, 0.4]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.29, 0.29, 0.02, 24]} />
            <meshStandardMaterial color="#e7e5e4" roughness={0.6} />
          </mesh>
          {/* Snare drum */}
          <mesh position={[-0.38, height + 0.48, -0.05]} castShadow>
            <cylinderGeometry args={[0.17, 0.17, 0.12, 18]} />
            <meshStandardMaterial color="#d4d4d8" roughness={0.3} metalness={0.7} />
          </mesh>
          {/* Rack toms */}
          <mesh position={[-0.18, height + 0.72, 0.08]} castShadow>
            <cylinderGeometry args={[0.14, 0.14, 0.18, 16]} />
            <meshStandardMaterial color="#991b1b" roughness={0.35} metalness={0.4} />
          </mesh>
          <mesh position={[0.18, height + 0.7, 0.08]} castShadow>
            <cylinderGeometry args={[0.16, 0.16, 0.2, 16]} />
            <meshStandardMaterial color="#991b1b" roughness={0.35} metalness={0.4} />
          </mesh>
          {/* Floor tom */}
          <mesh position={[0.52, height + 0.34, -0.08]} castShadow>
            <cylinderGeometry args={[0.21, 0.21, 0.42, 18]} />
            <meshStandardMaterial color="#991b1b" roughness={0.35} metalness={0.4} />
          </mesh>
          {/* Cymbals (hi-hat, crash, ride) */}
          {[
            [-0.65, height + 0.88, -0.02, 0.18],
            [-0.58, height + 1.12, 0.28, 0.24],
            [0.64, height + 1.05, 0.24, 0.28],
          ].map(([cx, cy, cz, r], i) => (
            <group key={i}>
              <mesh position={[cx, height + (cy - height) / 2, cz]}>
                <cylinderGeometry args={[0.015, 0.015, cy - height, 8]} />
                <meshStandardMaterial color="#a1a1aa" metalness={0.85} roughness={0.2} />
              </mesh>
              <mesh position={[cx, cy, cz]} castShadow>
                <cylinderGeometry args={[r, r, 0.018, 20]} />
                <meshStandardMaterial color="#eab308" metalness={0.85} roughness={0.25} />
              </mesh>
            </group>
          ))}
          {/* Drum throne */}
          <mesh position={[0, height + 0.42, -0.52]} castShadow>
            <cylinderGeometry args={[0.16, 0.16, 0.08, 16]} />
            <meshStandardMaterial color="#18181b" roughness={0.8} />
          </mesh>
        </group>
      );

    case "guitar-amp":
      return (
        <group>
          {/* 4x12 or combo cabinet */}
          <mesh position={[0, height * 0.42, -0.08]} castShadow receiveShadow>
            <boxGeometry args={[width * 0.62, height * 0.72, depth * 0.48]} />
            <meshStandardMaterial
              color="#27201c"
              roughness={0.75}
              emissive={accentColor}
              emissiveIntensity={emissiveBoost * 0.5}
            />
          </mesh>
          {/* Speaker grille cloth */}
          <mesh position={[0, height * 0.42, depth * 0.17]}>
            <boxGeometry args={[width * 0.54, height * 0.6, 0.03]} />
            <meshStandardMaterial color="#a1825e" roughness={0.9} />
          </mesh>
          {/* Amp head on top */}
          <mesh position={[0, height * 0.88, -0.08]} castShadow>
            <boxGeometry args={[width * 0.56, height * 0.22, depth * 0.36]} />
            <meshStandardMaterial color="#18181b" roughness={0.5} metalness={0.3} />
          </mesh>
          {/* Amber tube pilot light */}
          <mesh position={[width * 0.18, height * 0.88, depth * 0.11]}>
            <sphereGeometry args={[0.035, 10, 10]} />
            <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={2.5} />
          </mesh>
          {/* Pedalboard in front */}
          <mesh position={[0, 0.04, depth * 0.36]} castShadow>
            <boxGeometry args={[width * 0.55, 0.07, 0.28]} />
            <meshStandardMaterial color="#1e293b" roughness={0.6} />
          </mesh>
          {/* Colorful pedals */}
          {[-0.22, -0.07, 0.08, 0.23].map((px, i) => (
            <mesh key={i} position={[px, 0.095, depth * 0.36]}>
              <boxGeometry args={[0.09, 0.04, 0.13]} />
              <meshStandardMaterial
                color={["#ef4444", "#22c55e", "#3b82f6", "#eab308"][i]}
                roughness={0.4}
              />
            </mesh>
          ))}
        </group>
      );

    case "bass-rig":
      return (
        <group>
          {/* 4x10 Bass Cabinet */}
          <mesh position={[0, height * 0.44, 0]} castShadow receiveShadow>
            <boxGeometry args={[width * 0.68, height * 0.82, depth * 0.58]} />
            <meshStandardMaterial
              color="#1c1c22"
              roughness={0.82}
              emissive={accentColor}
              emissiveIntensity={emissiveBoost * 0.5}
            />
          </mesh>
          {/* 4 speaker cones */}
          {[
            [-0.18, height * 0.28],
            [0.18, height * 0.28],
            [-0.18, height * 0.6],
            [0.18, height * 0.6],
          ].map(([sx, sy], i) => (
            <mesh key={i} position={[sx, sy, depth * 0.3]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.13, 0.1, 0.04, 16]} />
              <meshStandardMaterial color="#3f3f46" roughness={0.5} metalness={0.3} />
            </mesh>
          ))}
          {/* Bass amp head */}
          <mesh position={[0, height * 0.92, 0]} castShadow>
            <boxGeometry args={[width * 0.6, height * 0.16, depth * 0.44]} />
            <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.6} />
          </mesh>
          <mesh position={[width * 0.18, height * 0.92, depth * 0.23]}>
            <sphereGeometry args={[0.032, 10, 10]} />
            <meshStandardMaterial color="#06b6d4" emissive="#06b6d4" emissiveIntensity={2.5} />
          </mesh>
        </group>
      );

    case "pa-main":
      return (
        <group>
          {/* Dual 18" Subwoofer */}
          <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
            <boxGeometry args={[width * 0.85, 0.9, depth * 0.85]} />
            <meshStandardMaterial
              color="#14161c"
              roughness={0.78}
              emissive={accentColor}
              emissiveIntensity={emissiveBoost * 0.5}
            />
          </mesh>
          {/* Steel speaker pole */}
          <mesh position={[0, 1.32, 0]} castShadow>
            <cylinderGeometry args={[0.035, 0.035, 0.9, 12]} />
            <meshStandardMaterial color="#71717a" metalness={0.85} roughness={0.25} />
          </mesh>
          {/* 15" Active PA Top Cabinet */}
          <mesh position={[0, 1.92, 0.03]} rotation={[0.08, 0, 0]} castShadow>
            <boxGeometry args={[width * 0.62, 0.82, depth * 0.56]} />
            <meshStandardMaterial color="#1e222b" roughness={0.65} metalness={0.2} />
          </mesh>
          {/* Cyan active power LED */}
          <mesh position={[0, 1.62, depth * 0.32]}>
            <boxGeometry args={[0.14, 0.03, 0.02]} />
            <meshStandardMaterial color="#06b6d4" emissive="#06b6d4" emissiveIntensity={2.4} />
          </mesh>
        </group>
      );

    case "vocal-monitors":
      return (
        <group>
          {[-width * 0.36, 0, width * 0.36].map((wx, i) => (
            <group key={i} position={[wx, 0, 0]}>
              {/* Angled floor wedge */}
              <mesh position={[0, 0.16, 0.12]} rotation={[-0.45, 0, 0]} castShadow>
                <boxGeometry args={[0.62, 0.28, 0.38]} />
                <meshStandardMaterial
                  color="#181b22"
                  roughness={0.8}
                  emissive={accentColor}
                  emissiveIntensity={emissiveBoost * 0.6}
                />
              </mesh>
              {/* Mic stand base & shaft */}
              <mesh position={[0, 0.02, -0.14]}>
                <cylinderGeometry args={[0.16, 0.18, 0.04, 14]} />
                <meshStandardMaterial color="#27272a" metalness={0.6} roughness={0.4} />
              </mesh>
              <mesh position={[0, 0.72, -0.14]} castShadow>
                <cylinderGeometry args={[0.015, 0.015, 1.4, 8]} />
                <meshStandardMaterial color="#71717a" metalness={0.8} roughness={0.25} />
              </mesh>
              {/* Boom arm & vocal mic */}
              <mesh position={[0, 1.42, -0.02]} rotation={[1.25, 0, 0]}>
                <cylinderGeometry args={[0.012, 0.012, 0.38, 8]} />
                <meshStandardMaterial color="#a1a1aa" metalness={0.8} roughness={0.25} />
              </mesh>
            </group>
          ))}
        </group>
      );

    case "foh-booth":
      return (
        <group>
          {/* FOH barrier & desk */}
          <mesh position={[0, height * 0.45, 0]} castShadow receiveShadow>
            <boxGeometry args={[width, height * 0.9, depth * 0.85]} />
            <meshStandardMaterial
              color="#1b1d24"
              roughness={0.75}
              emissive={accentColor}
              emissiveIntensity={emissiveBoost * 0.5}
            />
          </mesh>
          {/* Digital mixing console */}
          <mesh position={[0, height * 0.96, -0.05]} rotation={[0.18, 0, 0]} castShadow>
            <boxGeometry args={[width * 0.65, 0.14, depth * 0.52]} />
            <meshStandardMaterial color="#0f172a" roughness={0.45} metalness={0.4} />
          </mesh>
          {/* Glowing meter bridge & iPad display */}
          <mesh position={[-0.25, height + 0.08, -0.24]} rotation={[0.35, 0, 0]}>
            <boxGeometry args={[width * 0.36, 0.16, 0.03]} />
            <meshStandardMaterial color="#0ea5e9" emissive="#0ea5e9" emissiveIntensity={1.6} />
          </mesh>
          <mesh position={[0.55, height + 0.09, -0.2]} rotation={[0.3, -0.15, 0]}>
            <boxGeometry args={[0.34, 0.24, 0.025]} />
            <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.4} />
          </mesh>
        </group>
      );

    case "lighting-truss":
      return (
        <group>
          {/* Horizontal aluminum box truss */}
          <mesh position={[0, height / 2, 0]} castShadow>
            <boxGeometry args={[width, height * 0.65, depth * 0.55]} />
            <meshStandardMaterial
              color="#94a3b8"
              metalness={0.85}
              roughness={0.28}
              emissive={accentColor}
              emissiveIntensity={emissiveBoost * 0.6}
            />
          </mesh>
          {/* Left & Right slim support towers down to floor */}
          {[-width / 2 + 0.15, width / 2 - 0.15].map((tx, i) => (
            <mesh key={i} position={[tx, -zone.meta.elevation / 2, 0]}>
              <boxGeometry args={[0.14, zone.meta.elevation, 0.14]} />
              <meshStandardMaterial color="#52525b" metalness={0.75} roughness={0.35} />
            </mesh>
          ))}
          {/* 4 hanging wash fixtures + soft volumetric beams */}
          {[-0.36, -0.12, 0.12, 0.36].map((frac, i) => {
            const fx = width * frac;
            const beamColor = i % 2 === 0 ? "#a855f7" : "#f59e0b";
            return (
              <group key={i} position={[fx, -0.12, 0]}>
                <mesh castShadow>
                  <cylinderGeometry args={[0.11, 0.14, 0.24, 14]} />
                  <meshStandardMaterial color="#18181b" metalness={0.5} roughness={0.4} />
                </mesh>
                {/* Glowing LED lens */}
                <mesh position={[0, -0.13, 0]}>
                  <cylinderGeometry args={[0.1, 0.1, 0.03, 14]} />
                  <meshStandardMaterial
                    color={beamColor}
                    emissive={beamColor}
                    emissiveIntensity={2.8}
                  />
                </mesh>
                {/* Soft volumetric light cone */}
                <mesh position={[0, -1.55, 0]}>
                  <coneGeometry args={[0.95, 2.8, 16, 1, true]} />
                  <meshBasicMaterial
                    color={beamColor}
                    transparent
                    opacity={0.1}
                    side={THREE.DoubleSide}
                    depthWrite={false}
                  />
                </mesh>
              </group>
            );
          })}
        </group>
      );

    case "crowd-floor":
      return (
        <group>
          <mesh position={[0, 0.015, 0]} receiveShadow>
            <boxGeometry args={[width, 0.03, depth]} />
            <meshStandardMaterial
              color="#1c1d24"
              roughness={0.9}
              transparent
              opacity={0.65}
              emissive={accentColor}
              emissiveIntensity={emissiveBoost * 0.5}
            />
          </mesh>
        </group>
      );

    default:
      return (
        <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[width, height, depth]} />
          <meshStandardMaterial color={accentColor} roughness={0.6} />
        </mesh>
      );
  }
}

function InteractiveZoneNode({
  zone,
  isSelected,
  onSelect,
}: {
  zone: StageZoneRecord;
  isSelected: boolean;
  onSelect: (id: AnyNodeId) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const { center, elevation, width, depth, height, rotationDeg, accentColor, kind } =
    zone.meta;
  const rotRad = (-rotationDeg * Math.PI) / 180;

  const outlineGeo = useMemo(() => {
    const hw = width / 2 + 0.06;
    const hd = depth / 2 + 0.06;
    const pts = [
      new THREE.Vector3(-hw, 0.025, -hd),
      new THREE.Vector3(hw, 0.025, -hd),
      new THREE.Vector3(hw, 0.025, hd),
      new THREE.Vector3(-hw, 0.025, hd),
      new THREE.Vector3(-hw, 0.025, -hd),
    ];
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, [width, depth]);

  useEffect(() => {
    return () => {
      outlineGeo.dispose();
    };
  }, [outlineGeo]);

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect(zone.id);
  };

  return (
    <group
      name={zone.id}
      position={[center[0], elevation, center[1]]}
      rotation={[0, rotRad, 0]}
      onClick={handleClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = "auto";
      }}
    >
      <StageEquipmentModel zone={zone} isSelected={isSelected} isHovered={hovered} />

      {/* Pascal zone footprint outline */}
      <lineLoop geometry={outlineGeo}>
        <lineBasicMaterial
          color={isSelected ? "#ffffff" : hovered ? "#fde68a" : accentColor}
          transparent
          opacity={isSelected ? 1 : hovered ? 0.9 : kind === "crowd-floor" ? 0.35 : 0.65}
        />
      </lineLoop>

      {/* Subtle selection ring */}
      {isSelected && (
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[width + 0.18, depth + 0.18]} />
          <meshBasicMaterial
            color={accentColor}
            transparent
            opacity={0.18}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Clean floating label only when selected */}
      {isSelected && (
        <Html
          position={[0, height + 0.45, 0]}
          center
          distanceFactor={14}
          style={{ pointerEvents: "none" }}
        >
          <div className="whitespace-nowrap rounded-md border border-zinc-700/90 bg-zinc-950/90 px-2.5 py-1 text-xs font-medium text-zinc-100 shadow-lg backdrop-blur">
            <span
              className="mr-1.5 inline-block h-2 w-2 rounded-full"
              style={{ backgroundColor: accentColor }}
            />
            {zone.name}
          </div>
        </Html>
      )}
    </group>
  );
}

export function StageViewport({
  selectedId,
  onSelect,
  visibleLayers,
  cameraPreset,
  cameraTrigger,
}: StageViewportProps) {
  const nodes = useScene((s) => s.nodes);

  const walls = useMemo(
    () =>
      Object.values(nodes).filter(
        (n): n is WallNode => (n as AnyNode).type === "wall"
      ),
    [nodes]
  );

  const zones = useMemo(() => extractStageZones(nodes), [nodes]);
  const visibleZones = useMemo(
    () => zones.filter((z) => z.visible && visibleLayers[z.meta.layer]),
    [zones, visibleLayers]
  );

  const lightingActive = visibleLayers.lighting;

  return (
    <div className="relative h-full w-full bg-[#090a0f]">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [9.8, 8.2, 10.6], fov: 44, near: 0.1, far: 120 }}
        gl={{
          antialias: true,
          preserveDrawingBuffer: true,
          powerPreference: "high-performance",
        }}
        onPointerMissed={() => onSelect(null)}
      >
        <color attach="background" args={["#090a0f"]} />
        <fog attach="fog" args={["#090a0f", 24, 52]} />

        {/* Venue ambient & key lighting */}
        <hemisphereLight args={["#b4c6ef", "#1e1b24", 0.65]} />
        <ambientLight intensity={0.35} />
        <directionalLight
          position={[8, 14, 9]}
          intensity={1.15}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-10}
          shadow-camera-right={10}
          shadow-camera-top={10}
          shadow-camera-bottom={-10}
        />

        {/* Stage production wash lights when Lighting layer is visible */}
        {lightingActive && (
          <>
            <pointLight
              position={[-2.6, 3.3, -3.5]}
              intensity={6}
              distance={12}
              color="#f59e0b"
            />
            <pointLight
              position={[2.6, 3.3, -3.5]}
              intensity={6}
              distance={12}
              color="#a855f7"
            />
            <pointLight
              position={[0, 3.4, -5.6]}
              intensity={5}
              distance={11}
              color="#ec4899"
            />
          </>
        )}

        {/* Architectural reference floor grid */}
        <Grid
          position={[0, -0.02, 0]}
          args={[34, 34]}
          cellSize={1}
          cellThickness={0.5}
          cellColor="#1e2230"
          sectionSize={4}
          sectionThickness={1}
          sectionColor="#2d3348"
          fadeDistance={30}
          fadeStrength={1.2}
        />

        <ArchitecturalWalls walls={walls} />

        {visibleZones.map((zone) => (
          <InteractiveZoneNode
            key={zone.id}
            zone={zone}
            isSelected={selectedId === zone.id}
            onSelect={(id) => onSelect(id)}
          />
        ))}

        <CameraRig presetId={cameraPreset} trigger={cameraTrigger} />
      </Canvas>

      {/* Bottom-left subtle viewport legend */}
      <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-3 rounded-lg border border-zinc-800/80 bg-zinc-950/80 px-3 py-1.5 text-[11px] text-zinc-400 backdrop-blur">
        <span>Drag to orbit</span>
        <span className="text-zinc-700">•</span>
        <span>Scroll to zoom</span>
        <span className="text-zinc-700">•</span>
        <span>Click any zone to inspect</span>
      </div>
    </div>
  );
}
