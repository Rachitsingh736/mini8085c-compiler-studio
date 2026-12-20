import { Component, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import { useStudio } from "../../hooks/useStudio";
import { themeById } from "../../themes/presets";
import { CpuScene } from "./CpuScene";

type BlockProps = {
  position: [number, number, number];
  color: string;
  hot: boolean;
  label: string;
  showLabel: boolean;
  onPick: () => void;
};

function Block({ position, color, hot, label, showLabel, onPick }: BlockProps) {
  return (
    <mesh position={position} onClick={(e) => { e.stopPropagation(); onPick(); }}>
      {showLabel && (
        <Html center position={[0, 0.32, 0]} style={{ pointerEvents: "none", fontSize: 10, color: "#e2e8f0", fontFamily: "IBM Plex Mono, monospace" }}>
          {label}
        </Html>
      )}
      <boxGeometry args={[0.72, 0.22, 0.42]} />
      <meshStandardMaterial color={hot ? "#f59e0b" : color} roughness={0.42} metalness={0.25} />
      <mesh position={[0, 0.16, 0]}>
        <boxGeometry args={[0.5, 0.02, 0.02]} />
        <meshBasicMaterial color={hot ? "#fde68a" : "#e2e8f0"} />
      </mesh>
    </mesh>
  );
}

function Architecture({ onPick, exploded, labels }: { onPick: (id: string) => void; exploded: boolean; labels: boolean }) {
  const { cpu, themeId } = useStudio();
  const theme = themeById(themeId);
  const changed = useMemo(() => new Set(cpu?.changedRegs ?? []), [cpu?.changedRegs]);
  const aluLive = /^(ADD|ADC|SUB|SBB|ANA|ORA|XRA|CMP|INR|DCR)/.test(cpu?.lastInstruction?.mnemonic ?? "");
  const hot = (id: string) => (id === "ALU" ? aluLive : changed.has(id));
  const k = exploded ? 1.45 : 1;
  const block = (id: string, position: [number, number, number], color: string) => (
    <Block
      position={[position[0] * k, position[1], position[2] * k]}
      color={color}
      hot={hot(id)}
      label={id}
      showLabel={labels}
      onPick={() => onPick(id)}
    />
  );
  return (
    <>
      <color attach="background" args={[theme.bg]} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[3, 5, 2]} intensity={1.15} />
      <mesh position={[0, -0.05, 0]} receiveShadow>
        <boxGeometry args={[3.4, 0.18, 2.3]} />
        <meshStandardMaterial color={theme.panel} metalness={0.35} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.18, 0.15]} rotation={[0, 0, Math.PI / 2]}>
        <boxGeometry args={[0.04, 1.6, 0.04]} />
        <meshStandardMaterial color={aluLive ? theme.warning : theme.border} emissive={aluLive ? theme.warning : "#000"} emissiveIntensity={aluLive ? 0.35 : 0} />
      </mesh>
      {block("A", [-1.05, 0.2, 0.55], theme.accent)}
      {block("B", [-0.2, 0.2, 0.55], theme.accent2)}
      {block("C", [0.65, 0.2, 0.55], theme.accent2)}
      {block("ALU", [-0.2, 0.2, -0.15], theme.muted)}
      {block("PC", [0.9, 0.2, -0.55], theme.success)}
      {block("SP", [-0.9, 0.2, -0.55], theme.warning)}
      {exploded && block("IR", [1.55, 0.45, 0.15], theme.accent)}
      {exploded && block("CTRL", [-1.7, 0.45, -0.1], theme.accent2)}
      {exploded && block("MEM", [1.65, 0.2, 0.9], theme.success)}
      <OrbitControls makeDefault enableDamping dampingFactor={0.12} />
    </>
  );
}

class WebglBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function hexByte(n: number): string {
  return n.toString(16).toUpperCase().padStart(2, "0") + "H";
}

function hexWord(n: number): string {
  return (n & 0xffff).toString(16).toUpperCase().padStart(4, "0") + "H";
}

const CAMERAS = {
  iso: [2.4, 2.1, 2.6] as [number, number, number],
  top: [0.1, 4.4, 0.2] as [number, number, number],
  front: [0.1, 1.1, 4.4] as [number, number, number],
};

export function CpuScene3D({ stage = false }: { stage?: boolean }) {
  const { cpu, explanation, setRightTab } = useStudio();
  const [mode, setMode] = useState<"3d" | "2d">("3d");
  const [picked, setPicked] = useState<string | null>(null);
  const [exploded, setExploded] = useState(false);
  const [labels, setLabels] = useState(true);
  const [camera, setCamera] = useState<keyof typeof CAMERAS>("iso");
  const frame = useRef<HTMLDivElement>(null);
  const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const detail = (() => {
    if (!cpu || !picked) return "Click a block. Values are the worker CPU, not a separate animation.";
    if (picked === "A") return `Accumulator ${hexByte(cpu.registers.A)} (${cpu.registers.A}). Last instruction: ${cpu.lastInstruction?.mnemonic ?? "none"}.`;
    if (picked === "B") return `Register B ${hexByte(cpu.registers.B)} (${cpu.registers.B}).`;
    if (picked === "C") return `Register C ${hexByte(cpu.registers.C)} (${cpu.registers.C}).`;
    if (picked === "PC") return `Program counter ${hexWord(cpu.pc)}. This is the next fetch address.`;
    if (picked === "SP") return `Stack pointer ${hexWord(cpu.sp)}.`;
    if (picked === "ALU") return `Last ALU-related instruction: ${cpu.lastInstruction?.mnemonic ?? "none"}. ${explanation || ""}`;
    if (picked === "IR") return `Instruction register shows the last opcode: ${cpu.lastInstruction?.mnemonic ?? "none"}.`;
    if (picked === "CTRL") return "Control unit is shown as the decoder that selected this instruction. Pin timing is not simulated.";
    if (picked === "MEM") return `Memory writes recorded this session: ${cpu.memoryChanged.length}.`;
    return "Educational architecture model. Not a silicon die.";
  })();

  return (
    <div ref={frame} className={`flex h-full flex-col ${stage ? "min-h-0" : "min-h-[16rem]"}`}>
      <div className="flex flex-wrap items-center gap-2 border-b border-app-border px-2 py-1 text-xs">
        <button className={mode === "3d" ? "text-app-accent" : "text-app-muted"} onClick={() => setMode("3d")}>3D</button>
        <button className={mode === "2d" ? "text-app-accent" : "text-app-muted"} onClick={() => setMode("2d")}>2D</button>
        <button className={exploded ? "text-app-accent" : "text-app-muted"} onClick={() => setExploded((v) => !v)}>Exploded</button>
        <button className={labels ? "text-app-accent" : "text-app-muted"} onClick={() => setLabels((v) => !v)}>Labels</button>
        {(Object.keys(CAMERAS) as (keyof typeof CAMERAS)[]).map((name) => (
          <button key={name} className={camera === name ? "text-app-accent" : "text-app-muted"} onClick={() => setCamera(name)}>{name}</button>
        ))}
        <button className="text-app-muted" onClick={() => frame.current?.requestFullscreen?.()}>Full screen</button>
        <span className="text-app-muted">Not a transistor die.</span>
        {!stage && <button className="ml-auto text-app-muted" onClick={() => setRightTab("memory")}>Memory</button>}
      </div>
      {mode === "2d" ? (
        <CpuScene />
      ) : (
        <WebglBoundary fallback={<CpuScene />}>
          <div className="relative min-h-[14rem] flex-1">
            <Canvas
              key={camera}
              dpr={[1, 1.5]}
              camera={{ position: CAMERAS[camera], fov: 42 }}
              gl={{ antialias: true, powerPreference: "low-power", failIfMajorPerformanceCaveat: false }}
              frameloop={reduced ? "demand" : "always"}
            >
              <Architecture onPick={setPicked} exploded={exploded} labels={labels} />
            </Canvas>
            <div className="pointer-events-none absolute left-2 top-2 rounded bg-black/55 px-2 py-1 font-mono text-[10px] text-white">
              A {cpu ? hexByte(cpu.registers.A) : "--"} · B {cpu ? hexByte(cpu.registers.B) : "--"} · PC {cpu ? hexWord(cpu.pc) : "----"}
            </div>
          </div>
        </WebglBoundary>
      )}
      <p className="border-t border-app-border px-2 py-1 text-xs text-app-muted">{detail}</p>
    </div>
  );
}
