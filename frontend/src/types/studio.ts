export type Diagnostic = {
  severity: string;
  message: string;
  line: number;
  column: number;
  phase?: string;
};

export type Token = {
  type: string;
  value: string;
  line: number;
  column: number;
};

export type SymbolRow = {
  name: string;
  address: number;
  address_hex: string;
  kind: string;
  initialized: boolean;
};

export type ListingEntry = {
  address: number;
  address_hex: string;
  bytes: number[];
  bytes_hex: string;
  assembly: string;
  size: number;
  source_line: number;
  source_map_line: number | null;
};

export type AssembleResult = {
  success: boolean;
  origin: number;
  origin_hex: string;
  bytes: number[];
  bytes_hex: string[];
  machine_code_hex: string;
  listing: ListingEntry[];
  labels: Record<string, { address: number; address_hex: string }>;
  diagnostics: Diagnostic[];
  end_address: number;
  program_size: number;
  image: Record<string, number>;
};

export type CompileResult = {
  success: boolean;
  tokens: Token[];
  ast: unknown;
  symbols: SymbolRow[];
  assembly: string;
  source_map: { assembly: string; source_line: number; emit_index?: number }[];
  diagnostics: Diagnostic[];
  stats: Record<string, number>;
  assemble?: AssembleResult;
};

export type ExecState =
  | "idle"
  | "compiling"
  | "compiled"
  | "assembled"
  | "loaded"
  | "running"
  | "paused"
  | "breakpoint"
  | "halted"
  | "error";

export type Speed = "slow" | "normal" | "fast";
export type Radix = "hex" | "dec" | "bin";
export type EditorMode = "mini" | "generated" | "playground";
export type HealthState = "connecting" | "connected" | "disconnected" | "error";

export type TraceEntry = {
  step: number;
  pc: number;
  nextPc?: number;
  opcode: number;
  opcodeHex: string;
  mnemonic: string;
  changedRegs: string[];
  changedFlags: string[];
  write: [number, number] | null;
  io: { dir: string; port: number; value: number } | null;
  tstates: number;
};
