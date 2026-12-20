import { ContactShadows, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Component, useEffect, useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import type { VizEvent } from "../derive";
import { ArchitectureSchematic2D } from "../fallback/ArchitectureSchematic2D";
import { CircuitBoard } from "./CircuitBoard";
import { DieFloor } from "./DieFloor";
import { CAMERA_PRESETS, MODULE_POS, type ModuleId } from "./layout";
import { PackageLid, ProcessorBody, ProcessorPins, SolidPackage } from "./ProcessorPackage";

export type SceneMode = "exterior" | "transparent" | "exploded" | "internal" | "flow" | "pins";

function CameraRig({ preset, focus }: { preset: string; focus: ModuleId | null }) {
  const camera = useThree((state) => state.camera);
  const getControls = useThree((state) => state.controls);
  const from = useRef(new THREE.Vector3());
  const dest = useRef(new THREE.Vector3());
  const fromLook = useRef(new THREE.Vector3(0, 0.12, 0));
  const look = useRef(new THREE.Vector3(0, 0.12, 0));
  const progress = useRef(1);
  const key = useRef("");
  useFrame((_, dt) => {
    const next = `${preset}|${focus ?? ""}`;
    const controls = getControls as { target: THREE.Vector3; update: () => void } | null;
    if (key.current !== next) {
      key.current = next;
      const base = CAMERA_PRESETS[preset] ?? CAMERA_PRESETS.iso;
      const focusPos = focus && focus !== "PACKAGE" ? MODULE_POS[focus] : null;
      from.current.copy(camera.position);
      if (focusPos) dest.current.set(focusPos[0] + 0.95, 0.95, focusPos[2] + 1.2);
      else dest.current.set(base.pos[0], base.pos[1], base.pos[2]);
      if (controls?.target) fromLook.current.copy(controls.target);
      if (focusPos) look.current.set(focusPos[0], focusPos[1], focusPos[2]);
      else look.current.set(base.target[0], base.target[1], base.target[2]);
      progress.current = 0;
    }
    if (progress.current >= 1) return;
    progress.current = Math.min(1, progress.current + dt * 1.35);
    const eased = 1 - Math.pow(1 - progress.current, 3);
    camera.position.lerpVectors(from.current, dest.current, eased);
    if (controls?.target) {
      controls.target.lerpVectors(fromLook.current, look.current, eased);
      controls.update();
    }
  });
  return null;
}

function Stage({
  mode,
  hot,
  selected,
  labels,
  event,
  replay,
  animate,
  onSelect,
}: {
  mode: SceneMode;
  hot: Set<string>;
  selected: ModuleId | null;
  labels: Record<string, string>;
  event: VizEvent | null;
  replay: number;
  animate: boolean;
  onSelect: (id: ModuleId) => void;
}) {
  const exploded = mode === "exploded";
  const open = mode === "internal" || mode === "exploded" || mode === "flow" || mode === "transparent";
  const showDie = open;
  const courier = useRef<THREE.Mesh>(null);
  const lid = useRef<THREE.Group>(null);
  const die = useRef<THREE.Group>(null);
  const amount = useRef(0);
  const clock = useRef(0);
  useFrame((_, dt) => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const target = exploded ? 1 : open ? 0.62 : 0;
    amount.current = reduced ? target : THREE.MathUtils.damp(amount.current, target, 4.2, dt);
    if (lid.current) lid.current.position.y = 0.12 + amount.current * 0.85;
    if (die.current) die.current.position.y = 0.08 + amount.current * 0.42;
  });
  useEffect(() => {
    clock.current = 0;
  }, [event?.id, replay]);
  useFrame((_, dt) => {
    const mesh = courier.current;
    if (!mesh) return;
    const path = event?.transfer;
    if (!animate || !path || !(path.from in MODULE_POS) || !(path.to in MODULE_POS)) {
      mesh.visible = false;
      return;
    }
    mesh.visible = mode === "flow" || mode === "internal" || mode === "exploded";
    clock.current = Math.min(1, clock.current + dt * 0.85);
    const from = MODULE_POS[path.from as keyof typeof MODULE_POS];
    const to = MODULE_POS[path.to as keyof typeof MODULE_POS];
    mesh.position.set(
      THREE.MathUtils.lerp(from[0], to[0], clock.current),
      0.2 + Math.sin(clock.current * Math.PI) * 0.12,
      THREE.MathUtils.lerp(from[2], to[2], clock.current),
    );
  });
  return (
    <>
      <color attach="background" args={["#f7f6f3"]} />
      <ambientLight intensity={0.72} />
      <directionalLight position={[4, 6, 3]} intensity={1.35} castShadow />
      <directionalLight position={[-3, 2, -2]} intensity={0.35} />
      <CircuitBoard />
      <ProcessorPins />
      {open ? (
        <>
          <ProcessorBody onSelect={() => onSelect("PACKAGE")} />
          <group ref={lid} position={[0, 0.12, 0]}>
            <PackageLid open={open} onSelect={() => onSelect("PACKAGE")} />
          </group>
        </>
      ) : (
        <SolidPackage onSelect={() => onSelect("PACKAGE")} />
      )}
      {showDie && (
        <group ref={die} position={[0, 0.08, 0]}>
          <DieFloor hot={hot} selected={selected} labels={labels} onSelect={onSelect} />
          <mesh ref={courier} visible={false}>
            <sphereGeometry args={[0.045, 16, 16]} />
            <meshStandardMaterial color="#67e8f9" emissive="#22d3ee" emissiveIntensity={0.6} />
          </mesh>
        </group>
      )}
      <ContactShadows position={[0, -0.56, 0]} opacity={0.35} scale={8} blur={2.2} far={2} />
      <OrbitControls makeDefault enableDamping dampingFactor={0.12} maxPolarAngle={Math.PI / 2.05} minDistance={1.4} maxDistance={7} />
    </>
  );
}

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <ArchitectureSchematic2D /> : this.props.children;
  }
}

export function CpuArchitectureScene({
  mode,
  preset,
  focus,
  selected,
  hot,
  labels,
  event,
  replay,
  animate,
  quality,
  onSelect,
}: {
  mode: SceneMode;
  preset: string;
  focus: ModuleId | null;
  selected: ModuleId | null;
  hot: string[];
  labels: Record<string, string>;
  event: VizEvent | null;
  replay: number;
  animate: boolean;
  quality: "performance" | "balanced" | "high";
  onSelect: (id: ModuleId) => void;
}) {
  const hotSet = useMemo(() => new Set(hot), [hot]);
  return (
    <Boundary>
      <Canvas
        shadows={quality !== "performance"}
        dpr={quality === "high" ? [1, 2] : quality === "balanced" ? [1, 1.5] : 1}
        camera={{ position: CAMERA_PRESETS.iso.pos, fov: 30 }}
        gl={{ antialias: true, powerPreference: "high-performance", failIfMajorPerformanceCaveat: false }}
        frameloop="always"
      >
        <Stage mode={mode} hot={hotSet} selected={selected} labels={labels} event={event} replay={replay} animate={animate && quality !== "performance"} onSelect={onSelect} />
        <CameraRig preset={preset} focus={focus} />
      </Canvas>
    </Boundary>
  );
}
