import { useMemo } from "react";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";

function useChipFace() {
  return useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 420;
    const g = canvas.getContext("2d");
    if (!g) return null;
    g.fillStyle = "#1a1c1f";
    g.fillRect(0, 0, 1024, 420);
    g.strokeStyle = "#3a3d42";
    g.lineWidth = 4;
    g.strokeRect(18, 18, 988, 384);
    g.fillStyle = "#e6e1d6";
    g.font = "700 128px sans-serif";
    g.fillText("8085", 56, 168);
    g.font = "500 40px sans-serif";
    g.fillText("8-BIT MICROPROCESSOR", 56, 230);
    g.fillStyle = "#a8adb4";
    g.font = "500 28px sans-serif";
    g.fillText("MINI8085C ARCHITECTURE LAB", 64, 270);
    g.font = "400 22px sans-serif";
    g.fillText("Educational model  ·  not a certified device", 64, 318);
    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 8;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
}

export function ProcessorPins() {
  const geometry = useMemo(() => new THREE.CylinderGeometry(0.028, 0.022, 0.72, 6), []);
  const material = useMemo(() => new THREE.MeshStandardMaterial({ color: "#e6cc8e", metalness: 0.94, roughness: 0.18 }), []);
  const pins = [];
  for (let i = 0; i < 40; i++) {
    const side = i < 20 ? -1 : 1;
    const index = i % 20;
    const x = -1.48 + index * (2.96 / 19);
    pins.push(<mesh key={i} geometry={geometry} material={material} position={[x, -0.28, side * 0.72]} castShadow />);
  }
  return <group>{pins}</group>;
}

export function SolidPackage({ onSelect }: { onSelect: () => void }) {
  const face = useChipFace();
  return (
    <group onClick={(event) => { event.stopPropagation(); onSelect(); }}>
      <RoundedBox args={[3.25, 0.38, 1.08]} radius={0.04} smoothness={4} castShadow receiveShadow>
        <meshStandardMaterial color="#1b1d20" roughness={0.55} metalness={0.08} />
      </RoundedBox>
      {face && (
        <mesh position={[0, 0.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.6, 0.74]} />
          <meshStandardMaterial map={face} roughness={0.7} metalness={0.04} />
        </mesh>
      )}
      <mesh position={[-1.42, 0.2, -0.36]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.05, 16]} />
        <meshStandardMaterial color="#e7e1d6" roughness={0.35} />
      </mesh>
      <mesh position={[-1.62, 0.2, 0]}>
        <boxGeometry args={[0.07, 0.02, 0.22]} />
        <meshStandardMaterial color="#0c0d0f" roughness={0.8} />
      </mesh>
    </group>
  );
}

export function ProcessorBody({ onSelect }: { onSelect: () => void }) {
  return (
    <group onClick={(event) => { event.stopPropagation(); onSelect(); }}>
      <RoundedBox args={[3.25, 0.14, 1.08]} radius={0.03} smoothness={3} position={[0, -0.08, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#141618" roughness={0.7} metalness={0.06} />
      </RoundedBox>
      {[[0, 0.5], [0, -0.5]].map(([x, z]) => (
        <mesh key={`long-${z}`} position={[x, 0.02, z]} castShadow>
          <boxGeometry args={[3.05, 0.14, 0.07]} />
          <meshStandardMaterial color="#1c1e22" roughness={0.62} metalness={0.08} />
        </mesh>
      ))}
      {[[-1.55, 0], [1.55, 0]].map(([x, z]) => (
        <mesh key={`end-${x}`} position={[x, 0.02, z]} castShadow>
          <boxGeometry args={[0.08, 0.14, 0.96]} />
          <meshStandardMaterial color="#1c1e22" roughness={0.62} metalness={0.08} />
        </mesh>
      ))}
    </group>
  );
}

export function PackageLid({ open, onSelect }: { open: boolean; onSelect: () => void }) {
  const face = useChipFace();
  return (
    <group onClick={(event) => { event.stopPropagation(); onSelect(); }}>
      <RoundedBox args={[3.25, 0.16, 1.08]} radius={0.035} smoothness={4} castShadow>
        <meshStandardMaterial color="#1b1d20" roughness={0.55} metalness={0.08} emissive={open ? "#1a1c20" : "#000"} emissiveIntensity={open ? 0.25 : 0} />
      </RoundedBox>
      {face && (
        <mesh position={[0, open ? -0.09 : 0.09, 0]} rotation={[open ? Math.PI / 2 : -Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.55, 0.72]} />
          <meshStandardMaterial map={face} roughness={0.72} metalness={0.04} />
        </mesh>
      )}
      <mesh position={[-1.42, 0.09, -0.36]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.05, 16]} />
        <meshStandardMaterial color="#e7e1d6" roughness={0.35} />
      </mesh>
      <mesh position={[-1.62, 0.09, 0]}>
        <boxGeometry args={[0.06, 0.02, 0.2]} />
        <meshStandardMaterial color="#0c0d0f" roughness={0.8} />
      </mesh>
    </group>
  );
}
