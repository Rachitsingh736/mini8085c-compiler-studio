import spec from "@shared/isa-spec.json";

export type IsaInstruction = {
  mnemonic: string;
  opcode: number;
  opcode_hex?: string;
  size: number;
  tstates: number;
  tstates_taken?: number;
  group: string;
  operand?: string;
  flags: string;
  description: string;
};

export const ISA = spec as {
  name: string;
  note: string;
  flags: Record<string, string>;
  psw_layout: string;
  unsupported_policy: string;
  instructions: IsaInstruction[];
};

export const byOpcode = new Map<number, IsaInstruction>(
  ISA.instructions.map((i) => [i.opcode, i]),
);

export function lookupOpcode(op: number): IsaInstruction | undefined {
  return byOpcode.get(op);
}
