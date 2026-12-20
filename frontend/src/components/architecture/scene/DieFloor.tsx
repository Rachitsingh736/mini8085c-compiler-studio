import { Html, RoundedBox } from "@react-three/drei";
import { useMemo } from "react";
import * as THREE from "three";
import type { ModuleId } from "./layout";
import { MODULE_POS } from "./layout";

const BUSES: [Exclude<ModuleId, "PACKAGE">, Exclude<ModuleId, "PACKAGE">][] = [
  ["A", "ALU"],
  ["B", "ALU"],
  ["ALU", "FLAGS"],
  ["A", "MEM"],
  ["PC", "DECODER"],
  ["IR", "DECODER"],
  ["DECODER", "CONTROL"],
  ["SP", "MEM"],
  ["H", "MEM"],
];

function AluBody({ hot }: { hot: boolean }) {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.28, -0.16);
    shape.lineTo(0.28, -0.16);
    shape.lineTo(0.16, 0.16);
    shape.lineTo(-0.16, 0.16);
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 1 });
  }, []);
  return (
    <mesh geometry={geometry} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} castShadow>
      <meshStandardMaterial color={hot ? "#e8a23a" : "#6a5a42"} metalness={0.45} roughness={0.32} emissive={hot ? "#b45309" : "#000"} emissiveIntensity={hot ? 0.35 : 0} />
    </mesh>
  );
}

export function DieFloor({
  hot,
  selected,
  labels,
  onSelect,
}: {
  hot: Set<string>;
  selected: string | null;
  labels: Record<string, string>;
  onSelect: (id: ModuleId) => void;
}) {
  return (
    <group>
      <RoundedBox args={[2.55, 0.04, 0.72]} radius={0.02} smoothness={2} position={[0, 0, 0.02]}>
        <meshStandardMaterial color="#3d3832" roughness={0.62} metalness={0.22} />
      </RoundedBox>
      {BUSES.map(([from, to]) => {
        const a = MODULE_POS[from];
        const b = MODULE_POS[to];
        const mid: [number, number, number] = [(a[0] + b[0]) / 2, 0.045, (a[2] + b[2]) / 2];
        const len = Math.hypot(a[0] - b[0], a[2] - b[2]);
        const angle = Math.atan2(b[0] - a[0], b[2] - a[2]);
        const active = hot.has(from) || hot.has(to);
        return (
          <mesh key={`${from}-${to}`} position={mid} rotation={[0, angle, 0]}>
            <boxGeometry args={[0.025, 0.012, Math.max(0.08, len)]} />
            <meshStandardMaterial color={active ? "#67e8f9" : "#8a6a3b"} emissive={active ? "#0891b2" : "#000"} emissiveIntensity={active ? 0.45 : 0} metalness={0.6} roughness={0.35} />
          </mesh>
        );
      })}
      {(Object.keys(MODULE_POS) as (keyof typeof MODULE_POS)[]).map((id) => {
        const pos = MODULE_POS[id];
        const active = hot.has(id) || selected === id;
        return (
          <group key={id} position={pos} onClick={(event) => { event.stopPropagation(); onSelect(id); }}>
            {id === "ALU" ? <AluBody hot={active} /> : (
              <RoundedBox args={id === "A" ? [0.42, 0.08, 0.18] : [0.24, 0.07, 0.16]} radius={0.015} smoothness={2} castShadow>
                <meshStandardMaterial
                  color={active ? "#f4f7fb" : "#b7c0c8"}
                  emissive={active ? "#38bdf8" : "#000"}
                  emissiveIntensity={active ? 0.25 : 0}
                  roughness={0.45}
                  metalness={0.25}
                />
              </RoundedBox>
            )}
            {(active || id === "A" || id === "ALU" || id === "PC" || id === "SP" || id === "MEM" || id === "FLAGS") && (
              <Html position={[0, 0.14, 0]} center wrapperClass="arch-label" style={{ pointerEvents: "none", fontFamily: "IBM Plex Mono, monospace", fontSize: 10, color: "#1c1917", whiteSpace: "nowrap" }}>
                <div style={{ background: "rgba(255,252,247,0.9)", border: "1px solid rgba(28,25,23,0.16)", borderRadius: 4, padding: "1px 4px" }}>
                  {id} {labels[id] ? labels[id] : ""}
                </div>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
}
