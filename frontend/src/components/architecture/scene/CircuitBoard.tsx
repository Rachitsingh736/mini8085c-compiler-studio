import { RoundedBox } from "@react-three/drei";

const TRACES: [number, number, number, number, number][] = [
  [-1.3, 0.02, 0.55, 2.4, 0.025],
  [-0.2, 0.02, -0.15, 0.03, 1.1],
  [0.85, 0.02, 0.2, 1.1, 0.02],
  [0.4, 0.02, -0.55, 1.6, 0.018],
  [-1.15, 0.02, -0.35, 0.02, 0.7],
];

export function CircuitBoard({ lift = 0 }: { lift?: number }) {
  return (
    <group position={[0, -0.48 + lift, 0]}>
      <RoundedBox args={[4.7, 0.08, 3.05]} radius={0.05} smoothness={3} receiveShadow>
        <meshStandardMaterial color="#1f4d32" roughness={0.78} metalness={0.12} />
      </RoundedBox>
      {TRACES.map((trace, index) => (
        <mesh key={index} position={[trace[0], 0.045, trace[2]]}>
          <boxGeometry args={[trace[3], 0.008, trace[4]]} />
          <meshStandardMaterial color={index % 2 ? "#c9862a" : "#d4a24a"} metalness={0.8} roughness={0.32} />
        </mesh>
      ))}
      {[[-2.05, 1.2], [2.05, 1.2], [-2.05, -1.2], [2.05, -1.2]].map(([x, z]) => (
        <mesh key={`${x}-${z}`} position={[x, 0.05, z]}>
          <cylinderGeometry args={[0.06, 0.06, 0.02, 16]} />
          <meshStandardMaterial color="#d7d2c6" metalness={0.4} roughness={0.45} />
        </mesh>
      ))}
      <mesh position={[0, -0.08, 0]}>
        <boxGeometry args={[3.7, 0.08, 1.55]} />
        <meshStandardMaterial color="#c5c8cc" metalness={0.72} roughness={0.28} />
      </mesh>
      <mesh position={[0, -0.02, 0]}>
        <boxGeometry args={[3.45, 0.06, 1.28]} />
        <meshStandardMaterial color="#121416" roughness={0.85} />
      </mesh>
      <group position={[-1.7, 0.1, 0.95]}>
        <RoundedBox args={[0.7, 0.12, 0.32]} radius={0.02} smoothness={2} castShadow>
          <meshStandardMaterial color="#16181b" roughness={0.55} metalness={0.08} />
        </RoundedBox>
      </group>
      <group position={[1.7, 0.1, 0.95]}>
        <RoundedBox args={[0.7, 0.12, 0.32]} radius={0.02} smoothness={2} castShadow>
          <meshStandardMaterial color="#16181b" roughness={0.55} metalness={0.08} />
        </RoundedBox>
      </group>
    </group>
  );
}
