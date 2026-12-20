/// <reference types="vite/client" />

declare module "@shared/isa-spec.json" {
  const value: {
    name: string;
    note: string;
    flags: Record<string, string>;
    psw_layout: string;
    unsupported_policy: string;
    instructions: {
      mnemonic: string;
      opcode: number;
      size: number;
      tstates: number;
      tstates_taken?: number;
      group: string;
      operand?: string;
      flags: string;
      description: string;
    }[];
  };
  export default value;
}
