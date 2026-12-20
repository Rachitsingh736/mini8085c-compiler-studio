import type { Diagnostic, EditorMode } from "../types/studio";

/** Three Monaco models. Paths are the model IDs; they must never be shared. */
export const EDITOR_MODELS: Record<EditorMode, { path: string; language: string; readOnly: boolean }> = {
  mini: { path: "file:///mini8085c/source.mini", language: "mini8085c", readOnly: false },
  generated: { path: "file:///mini8085c/generated.asm", language: "asm8085", readOnly: true },
  playground: { path: "file:///mini8085c/playground.asm", language: "asm8085", readOnly: false },
};

export type EditorBuffers = {
  mini: string;
  generated: string;
  playground: string;
};

const OPCODE =
  /^(?:[A-Za-z_]\w*:)?\s*(ORG|END|EQU|DB|DW|MVI|MOV|LDA|STA|LHLD|SHLD|LDAX|STAX|ADD|ADC|SUB|SBB|ANA|ORA|XRA|CMP|ADI|ACI|SUI|SBI|ANI|ORI|XRI|CPI|INR|DCR|INX|DCX|LXI|JMP|JZ|JNZ|JC|JNC|JP|JM|JPE|JPO|CALL|CC|CNC|CZ|CNZ|CP|CM|CPE|CPO|RET|RC|RNC|RZ|RNZ|RP|RM|RPE|RPO|PUSH|POP|IN|OUT|HLT|NOP|EI|DI|RIM|SIM|RST|DAD|XCHG|SPHL|PCHL|XTHL|RLC|RRC|RAL|RAR|CMA|CMC|STC|DAA)\b/i;

function codeLines(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.replace(/;.*$/, "").trim())
    .filter(Boolean);
}

/** 8085 listing: several mnemonics or directives, and no Mini8085C statements. */
export function isAssemblyDocument(text: string): boolean {
  const lines = codeLines(text);
  const opcodes = lines.filter((line) => OPCODE.test(line)).length;
  return opcodes >= 2 && !isMiniDocument(text);
}

/** Mini8085C statements. Assembly comments are ignored so `; a = ...` is not a program. */
export function isMiniDocument(text: string): boolean {
  const lines = codeLines(text);
  return lines.some((line) => /^(var|if|while)\b/.test(line) || /^[A-Za-z_]\w*\s*=/.test(line));
}

export function textFor(mode: EditorMode, buffers: EditorBuffers): string {
  if (mode === "mini") return buffers.mini;
  if (mode === "generated") return buffers.generated;
  return buffers.playground;
}

/** Compile always reads the Mini8085C buffer, never the editor's visible model. */
export function textForCompile(buffers: EditorBuffers): string {
  return buffers.mini;
}

/** Assemble reads the playground, or the generated listing when that is the assembly being viewed. */
export function textForAssemble(mode: EditorMode, buffers: EditorBuffers): string {
  return mode === "playground" ? buffers.playground : buffers.generated;
}

/**
 * Apply a Monaco content event to the buffer that owns it.
 * Generated assembly is read-only, so those events do not change any buffer.
 * This is what stops a read-only setValue of assembly from overwriting Source.
 */
export function commitEditorChange(mode: EditorMode, text: string, buffers: EditorBuffers): EditorBuffers {
  if (mode === "generated" || textFor(mode, buffers) === text) return buffers;
  if (mode === "mini") return { ...buffers, mini: text };
  return { ...buffers, playground: text };
}

export function sourceMismatch(text: string): string | null {
  if (!isAssemblyDocument(text)) return null;
  return "This Source document is 8085 assembly, not Mini8085C. ORG, mnemonics, and comments such as '; a = ...' belong in Assembly Playground. Compile still ran on this text, so the compiler diagnostics below are real. The '.' errors come from assembly comments, not from a hidden editor glitch.";
}

export function assemblyMismatch(text: string): string | null {
  if (!text.trim() || !isMiniDocument(text) || isAssemblyDocument(text)) return null;
  return "This Playground document looks like Mini8085C (var, if, while, or assignments). The assembler expects 8085 mnemonics. Switch to Source and press Compile. Assemble still ran on this text.";
}

export function languageDiagnostic(message: string, mode: EditorMode): Diagnostic {
  return { severity: "warning", message, line: 1, column: 1, phase: mode === "mini" ? "compiler" : "assembler" };
}

export function restoreEditorDocuments(
  stored: { mini: string | null; asm: string | null },
  defaults: { mini: string; asm: string },
): { mini: string; asm: string; note: string | null } {
  const mini = stored.mini ?? defaults.mini;
  const asm = stored.asm ?? defaults.asm;
  if (stored.mini && isAssemblyDocument(stored.mini)) {
    const keepPlayground = stored.asm !== null && stored.asm !== defaults.asm && !isMiniDocument(stored.asm);
    return {
      mini: defaults.mini,
      asm: keepPlayground ? asm : stored.mini,
      note: keepPlayground
        ? "Source was reset to the Mini8085C sample because the saved Source document was 8085 assembly. The Assembly Playground was left unchanged."
        : "Source was reset to the Mini8085C sample. The assembly that had replaced it is now in the Assembly Playground.",
    };
  }
  return { mini, asm, note: null };
}
