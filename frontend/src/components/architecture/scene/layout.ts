export type ModuleId =
  | "A" | "B" | "C" | "D" | "E" | "H" | "L"
  | "ALU" | "FLAGS" | "PC" | "SP" | "IR" | "DECODER" | "CONTROL" | "MEM" | "IO" | "PACKAGE";

export const MODULE_POS: Record<Exclude<ModuleId, "PACKAGE">, [number, number, number]> = {
  B: [-1.05, 0.05, -0.22],
  C: [-0.72, 0.05, -0.22],
  D: [-0.28, 0.05, -0.22],
  E: [0.05, 0.05, -0.22],
  H: [0.42, 0.05, -0.22],
  L: [0.75, 0.05, -0.22],
  A: [-0.95, 0.06, 0.02],
  ALU: [-0.28, 0.07, 0.02],
  FLAGS: [0.32, 0.05, 0.02],
  MEM: [0.85, 0.05, 0.08],
  IO: [0.85, 0.05, -0.22],
  IR: [-0.95, 0.05, 0.26],
  DECODER: [-0.4, 0.05, 0.26],
  CONTROL: [0.15, 0.05, 0.26],
  PC: [0.62, 0.05, 0.26],
  SP: [1.05, 0.05, 0.26],
};

export const MODULE_NAME: Record<ModuleId, string> = {
  A: "Accumulator",
  B: "Register B",
  C: "Register C",
  D: "Register D",
  E: "Register E",
  H: "Register H",
  L: "Register L",
  ALU: "Arithmetic logic unit",
  FLAGS: "Flag register",
  PC: "Program counter",
  SP: "Stack pointer",
  IR: "Instruction register",
  DECODER: "Instruction decoder",
  CONTROL: "Timing and control",
  MEM: "Memory interface",
  IO: "I/O interface",
  PACKAGE: "8085 package",
};

export const CAMERA_PRESETS: Record<string, { pos: [number, number, number]; target: [number, number, number] }> = {
  iso: { pos: [2.8, 2.55, 3.15], target: [0, -0.02, 0] },
  top: { pos: [0.01, 3.4, 0.02], target: [0, 0, 0] },
  front: { pos: [0, 0.7, 3.4], target: [0, 0.05, 0] },
  side: { pos: [3.6, 0.85, 0.2], target: [0, 0.04, 0] },
  rear: { pos: [0.1, 0.9, -3.35], target: [0, 0.04, 0] },
  alu: { pos: [0.4, 1.15, 1.55], target: [-0.28, 0.08, 0.02] },
  registers: { pos: [-0.15, 1.25, 1.7], target: [-0.2, 0.06, -0.1] },
  memory: { pos: [1.7, 1.1, 1.15], target: [0.85, 0.06, 0] },
  pins: { pos: [1.9, 0.55, 1.7], target: [0.4, -0.05, 0.4] },
};
