import { describe, expect, it } from "vitest";
import {
  EDITOR_MODELS,
  assemblyMismatch,
  commitEditorChange,
  isAssemblyDocument,
  isMiniDocument,
  restoreEditorDocuments,
  sourceMismatch,
  textFor,
  textForAssemble,
  textForCompile,
  type EditorBuffers,
} from "./documents";

const MINI = `var a, b, c;
a = 5;
b = 3;
c = a + b;
`;

const GENERATED = `; Mini8085C generated 8085 assembly
; Program origin 0000H, variables 2050H
        ORG 0000H
; a = ... (source line 2)
        MVI A,05H
        STA 2050H
        HLT
        END
`;

const PLAYGROUND = `        ORG 0000H
        MVI A,55H
        OUT 03H
        HLT
        END
`;

const buffers = (): EditorBuffers => ({ mini: MINI, generated: GENERATED, playground: PLAYGROUND });

describe("independent editor documents", () => {
  it("gives Source, Generated, and Playground distinct Monaco model ids and languages", () => {
    const paths = Object.values(EDITOR_MODELS).map((model) => model.path);
    expect(new Set(paths).size).toBe(3);
    expect(EDITOR_MODELS.mini.language).toBe("mini8085c");
    expect(EDITOR_MODELS.generated.language).toBe("asm8085");
    expect(EDITOR_MODELS.playground.language).toBe("asm8085");
    expect(EDITOR_MODELS.generated.readOnly).toBe(true);
    expect(EDITOR_MODELS.mini.readOnly).toBe(false);
  });

  it("shows each buffer only on its own tab", () => {
    const docs = buffers();
    expect(textFor("mini", docs)).toBe(MINI);
    expect(textFor("generated", docs)).toBe(GENERATED);
    expect(textFor("playground", docs)).toBe(PLAYGROUND);
    expect(textFor("mini", docs)).not.toContain("ORG");
  });

  it("does not copy generated assembly into Source when the read-only model echoes its text", () => {
    const docs = buffers();
    const next = commitEditorChange("generated", GENERATED, docs);
    expect(next).toBe(docs);
    expect(next.mini).toBe(MINI);
    expect(commitEditorChange("generated", GENERATED + "\n; extra\n", docs).mini).toBe(MINI);
  });

  it("keeps unsaved Source and Playground text when the other tab changes", () => {
    const docs = buffers();
    const edited = commitEditorChange("mini", MINI + "a = 1;\n", docs);
    expect(edited.mini).toContain("a = 1;");
    expect(edited.playground).toBe(PLAYGROUND);
    expect(edited.generated).toBe(GENERATED);
    const played = commitEditorChange("playground", PLAYGROUND + "        NOP\n", edited);
    expect(played.mini).toBe(edited.mini);
    expect(played.playground).toContain("NOP");
  });

  it("compiles the Mini8085C buffer even while Generated is visible", () => {
    const docs = buffers();
    expect(textForCompile(docs)).toBe(MINI);
    expect(textFor("generated", docs)).toContain("...");
    expect(textForCompile(docs)).not.toContain("...");
  });

  it("assembles the playground or the generated listing, never the high-level source", () => {
    const docs = buffers();
    expect(textForAssemble("playground", docs)).toBe(PLAYGROUND);
    expect(textForAssemble("generated", docs)).toBe(GENERATED);
    expect(textForAssemble("mini", docs)).toBe(GENERATED);
    expect(textForAssemble("mini", docs)).not.toContain("var ");
  });
});

describe("language checks", () => {
  it("recognises generated assembly and the dots in its comments", () => {
    expect(isAssemblyDocument(GENERATED)).toBe(true);
    expect(isMiniDocument(GENERATED)).toBe(false);
    expect(sourceMismatch(GENERATED)).toMatch(/assembly comments/);
    expect(sourceMismatch(MINI)).toBeNull();
  });

  it("warns when Mini8085C is pasted into the assembler", () => {
    expect(isMiniDocument(MINI)).toBe(true);
    expect(assemblyMismatch(MINI)).toMatch(/Compile/);
    expect(assemblyMismatch(PLAYGROUND)).toBeNull();
  });
});

describe("localStorage restoration", () => {
  it("does not restore generated assembly as the Mini8085C source", () => {
    const custom = "        ORG 0100H\n        NOP\n        HLT\n        END\n";
    const restored = restoreEditorDocuments(
      { mini: GENERATED, asm: custom },
      { mini: MINI, asm: PLAYGROUND },
    );
    expect(restored.mini).toBe(MINI);
    expect(restored.asm).toBe(custom);
    expect(isMiniDocument(restored.mini)).toBe(true);
    expect(restored.note).toMatch(/Playground was left unchanged/);
  });

  it("moves leaked assembly into an untouched playground", () => {
    const restored = restoreEditorDocuments(
      { mini: GENERATED, asm: PLAYGROUND },
      { mini: MINI, asm: PLAYGROUND },
    );
    expect(restored.mini).toBe(MINI);
    expect(restored.asm).toBe(GENERATED);
    expect(restored.note).toMatch(/Assembly Playground/);
  });

  it("keeps a real Mini8085C source and a separate playground", () => {
    const restored = restoreEditorDocuments({ mini: MINI, asm: PLAYGROUND }, { mini: "default", asm: "default asm" });
    expect(restored.mini).toBe(MINI);
    expect(restored.asm).toBe(PLAYGROUND);
    expect(restored.note).toBeNull();
  });
});
